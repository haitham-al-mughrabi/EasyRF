import { api } from "./api";
import type { Settings } from "./settings";

export type BridgeClient = {
  id: string;
  browser: string;
  extension_version: string;
  url: string;
  title: string;
  tabs: { tab_id?: number | null; url: string; title: string }[];
  connected_at: number;
};

export type BridgeStatus = { running: boolean; port: number; clients: BridgeClient[] };

export type EvalResult = { kind: string; count: number; sample: { tag: string; text: string | null; id: string | null }[] };

export const BRIDGE_DEFAULT_PORT = 64231;
const PORT_KEY = "easyrf.bridge.port";

export function loadBridgePort(): number {
  try {
    const v = parseInt(localStorage.getItem(PORT_KEY) || "", 10);
    if (Number.isFinite(v) && v > 0 && v < 65536) return v;
  } catch { /* ignore */ }
  return BRIDGE_DEFAULT_PORT;
}

export function saveBridgePort(p: number) {
  try { localStorage.setItem(PORT_KEY, String(p)); } catch { /* ignore */ }
}

/** Guess xpath vs css so the Test button needs no manual kind switch. */
export function kindForSelector(selector: string): "xpath" | "css" {
  const s = selector.trim().replace(/^xpath=/, "");
  if (/^(\/\/|\(\/\/|\.\/|\/)/.test(s)) return "xpath";
  return "css";
}

/** Strip the `xpath=` prefix Browser Library tolerates but the DOM evaluator rejects. */
export function domExpression(selector: string, kind: "xpath" | "css"): string {
  const s = selector.trim();
  if (kind === "xpath") return s.replace(/^xpath=/, "");
  return s.replace(/^css=/, "");
}

export async function evalInBrowser(clientId: string, tabId: number | null, selector: string): Promise<EvalResult> {
  const kind = kindForSelector(selector);
  const data = await api.bridgeRequest(clientId, "eval", { kind, expression: domExpression(selector, kind) }, tabId ?? null, 15000);
  return data as EvalResult;
}

export async function highlightInBrowser(clientId: string, tabId: number | null, selector: string): Promise<EvalResult> {
  const kind = kindForSelector(selector);
  const data = await api.bridgeRequest(clientId, "highlight", { kind, expression: domExpression(selector, kind) }, tabId ?? null, 15000);
  return data as EvalResult;
}

export async function collectInBrowser(clientId: string, tabId: number | null, scope: string, eventType: string | null, maxItems = 45) {
  const data = await api.bridgeRequest(
    clientId, "collect",
    { scope: scope || "body", eventType: eventType || null, maxItems },
    tabId ?? null, 20000,
  );
  return (data?.candidates ?? []) as any[];
}

const XPATH_SYSTEM = [
  "You are a QA automation engineer writing resilient XPath 1.0 locators for Robot Framework Browser Library.",
  "Return JSON only: {\"xpath\": \"...\", \"reason\": \"...\"} — no markdown, no extra text.",
  "Rules:",
  "1. Target the actual interactive element (<button>, <a>, <input>, <select>, [role], [aria-haspopup], or clickable <div>), never a decorative inner <span> or <svg>.",
  "2. Never use exact text()='...'. Use .//text()[normalize-space()='ExactText'] or contains(normalize-space(.), 'Text').",
  "3. Prefer data-testid/data-test/data-qa, name, aria-label, aria-haspopup, role, placeholder, then normalized visible text.",
  "4. Never use hashed/dynamic class names or fragile positional indexes.",
  "5. Output valid XPath 1.0 only.",
].join("\n");

function parseXpathJson(raw: string): { xpath: string; reason: string } {
  const t = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const m = /\{[\s\S]*\}/.exec(t);
  if (!m) throw new Error(`AI did not return JSON: ${raw.slice(0, 200)}`);
  const p = JSON.parse(m[0]);
  if (!p.xpath || typeof p.xpath !== "string") throw new Error("AI JSON missing \"xpath\"");
  return { xpath: p.xpath.trim(), reason: String(p.reason || "") };
}

/**
 * EasyRF-AI path (mirrors the extension's Browser-AI retry loop, but the
 * model is the one configured in Settings):
 *   DOM candidates (extension) -> aiAsk -> eval in page -> retry with feedback.
 */
export async function generateViaEasyAI(opts: {
  settings: Settings; sessionKey: string;
  clientId: string; tabId: number | null;
  description: string; scope: string; eventType: string | null;
  onStep?: (msg: string) => void;
}): Promise<{ xpath: string; reason: string; matchCount: number }> {
  const { settings, sessionKey, clientId, tabId, description } = opts;
  const scope = opts.scope || "body";
  const onStep = opts.onStep ?? (() => {});
  onStep("Reading DOM candidates from the browser…");
  const candidates = await collectInBrowser(clientId, tabId, scope, opts.eventType, 45);
  if (!candidates.length) throw new Error(`No visible candidate elements found in scope "${scope}". Open the right page/tab first.`);
  const { provider, model, endpoint } = settings.ai;
  let prompt = [
    `Target: ${description}`,
    `Scope: ${scope}`,
    opts.eventType ? `Expected event: ${opts.eventType}` : "Expected event: auto",
    `Candidates (${candidates.length}):`,
    JSON.stringify(candidates),
  ].join("\n");
  for (let attempt = 1; attempt <= 3; attempt++) {
    onStep(`Asking ${provider}/${model} (attempt ${attempt}/3)…`);
    const raw = await api.aiAsk(provider, endpoint, model, sessionKey, XPATH_SYSTEM, prompt);
    const { xpath, reason } = parseXpathJson(raw);
    onStep(`Validating in the page: ${xpath.slice(0, 90)}…`);
    let count = -1;
    try {
      const r = await api.bridgeRequest(clientId, "eval", { kind: "xpath", expression: xpath }, tabId ?? null, 15000);
      count = Number(r?.count ?? -1);
    } catch {
      count = -1; // syntax error surfaces as a failed eval
    }
    if (count === 1) {
      try { await api.bridgeRequest(clientId, "highlight", { kind: "xpath", expression: xpath, silent: true }, tabId ?? null, 15000); } catch { /* best effort */ }
      return { xpath, reason, matchCount: 1 };
    }
    prompt = count === 0
      ? `XPath "${xpath}" matched 0 elements. Use .//text()[normalize-space()='...'] or contains(normalize-space(.), '...') and return a unique XPath for "${description}". Candidates:\n${JSON.stringify(candidates)}`
      : count > 1
        ? `XPath "${xpath}" matched ${count} elements (must be 1). Add an attribute or parent filter to uniquely match "${description}". Candidates:\n${JSON.stringify(candidates)}`
        : `XPath "${xpath}" has a syntax error or could not be evaluated. Return a valid unique XPath 1.0 for "${description}". Candidates:\n${JSON.stringify(candidates)}`;
  }
  throw new Error(`Could not resolve a unique XPath for "${description}" after 3 attempts.`);
}

/** Browser-AI path: the page's own built-in model does everything locally. */
export async function generateViaBrowserAI(opts: {
  clientId: string; tabId: number | null;
  description: string; scope: string; eventType: string | null;
  onStep?: (msg: string) => void;
}): Promise<{ xpath: string; reason: string; matchCount: number; tag?: string }> {
  const data = await api.bridgeRequest(opts.clientId, "generate", {
    description: opts.description,
    scope: opts.scope || "body",
    eventType: opts.eventType || null,
    maxAttempts: 3,
    timeoutMs: 8000,
  }, opts.tabId ?? null, 90000);
  if (!data?.xpath) throw new Error(data?.error || "browser AI returned no xpath");
  return { xpath: data.xpath, reason: data.reason || "", matchCount: Number(data.matchCount ?? 1), tag: data.tag };
}
