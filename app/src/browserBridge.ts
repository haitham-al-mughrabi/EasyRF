import { api } from "./api";
import type { Settings } from "./settings";
import { fileSpecFor, folderSpecFor, getIconPack, normalizeIconPack } from "./icons";

export type BridgeClient = {
  id: string;
  browser: string;
  extension_version: string;
  url: string;
  title: string;
  tabs: { tab_id?: number | null; url: string; title: string }[];
  connected_at: number;
  last_seen: number;
  active_tab?: number | null;
  instance_id?: string;
};

export type LocatorFormat = "xpath" | "css";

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

/** Theme snapshot pushed to the extension so the popup + page badges match
 *  EasyRF Settings → Appearance (any theme, custom colors, accent, icon pack). */
export type UiThemePush = {
  vars: Record<string, string>;
  mode: "dark" | "light";
  themeId: string;
  /** App locale — the extension mirrors it (including RTL). */
  lang: "en" | "ar";
  packId: string;
  packName: string;
  stroke: number;
  glyphs: { logo: string; test: string; tabs: string; history: string };
};

const THEME_VARS = ["--bg", "--panel", "--panel2", "--text", "--muted", "--faint",
  "--accent", "--accent-deep", "--border", "--green", "--red", "--yellow", "--radius"];

function resolveColor(c: string | undefined, vars: Record<string, string>, fallback: string): string {
  const t = (c || "").trim();
  if (!t) return fallback;
  const m = /^var\((--[\w-]+)\)$/.exec(t);
  if (m) return vars[m[1]] || fallback;
  return t;
}

export function readAppTheme(settings: Settings): UiThemePush {
  const vars: Record<string, string> = {};
  try {
    const cs = getComputedStyle(document.documentElement);
    for (const k of THEME_VARS) {
      const v = cs.getPropertyValue(k).trim();
      if (v) vars[k] = v;
    }
  } catch { /* ignore */ }
  const accent = vars["--accent"] || "#6b9bff";
  let packId = "lucide";
  try { packId = normalizeIconPack(settings.appearance?.iconPack); } catch { /* ignore */ }
  const pack = getIconPack(packId);
  const mode = (document.documentElement.dataset.mode === "light" ? "light" : "dark") as "dark" | "light";
  let themeId = "midnight";
  try { themeId = String(settings.appearance?.theme || "midnight"); } catch { /* ignore */ }
  let lang: "en" | "ar" = "en";
  try { lang = settings.locale?.lang === "ar" ? "ar" : "en"; } catch { /* ignore */ }
  return {
    vars,
    mode,
    themeId,
    lang,
    packId: pack.id,
    packName: pack.name,
    stroke: pack.stroke ?? 1.9,
    glyphs: {
      logo: resolveColor(folderSpecFor(packId, "POM/Locators", false)?.color, vars, accent),
      test: resolveColor(fileSpecFor(packId, "x.robot")?.color, vars, accent),
      tabs: resolveColor(pack.folderClosed.color, vars, accent),
      history: resolveColor(fileSpecFor(packId, "x.log")?.color, vars, accent),
    },
  };
}

export async function pushTheme(clientId: string, theme: UiThemePush) {
  await api.bridgeRequest(clientId, "theme", theme, null, 10000);
}

/** Auto-suggest an UPPER_SNAKE locator name from an element snapshot. */
export function suggestLocatorName(
  snap: { tag: string; text: string | null; id?: string | null; name?: string | null; ariaLabel?: string | null },
  prefix = "",
): string {
  const clean = (s: string) =>
    s.toUpperCase().replace(/[\s-]+/g, "_").replace(/[^A-Z0-9_]/g, "").replace(/^_+|_+$/g, "");
  const words = (snap.ariaLabel || snap.text || snap.name || snap.id || "")
    .replace(/[_\-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join("_");
  const tagWord =
    snap.tag === "a" ? "LINK"
    : snap.tag === "button" ? "BUTTON"
    : snap.tag === "input" ? "INPUT"
    : snap.tag === "select" ? "SELECT"
    : snap.tag === "textarea" ? "TEXTAREA"
    : snap.tag === "img" ? "IMAGE"
    : snap.tag === "h1" || snap.tag === "h2" || snap.tag === "h3" || snap.tag === "h4" ? "HEADING"
    : snap.tag ? snap.tag.toUpperCase() : "";
  const core = clean(words) || tagWord || "ELEMENT";
  const parts = [prefix ? clean(prefix) : "", core].filter(Boolean);
  let name = parts.join("_").replace(/_+/g, "_");
  if (tagWord && !name.endsWith(`_${tagWord}`) && name !== tagWord) name = `${name}_${tagWord}`;
  return name.replace(/_+/g, "_").replace(/^_+|_+$/g, "") || "LOCATOR";
}

/** A {placeholder} template can't be evaluated as-is — fair to skip, not to fail. */
export function isDynamicTemplate(value: string): boolean {
  return /\{[A-Za-z_][A-Za-z0-9_]*\}/.test(value);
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

export type PickResult = {
  ok: boolean;
  snapshot: { tag: string; text: string | null; id: string | null; frame: string; ariaLabel?: string | null };
  xpath: string[];
  css: string[];
};

/** Click-to-pick: the page waits for one click (or Esc). Long timeout — the
 *  user needs time to hover and choose. */
export async function pickElement(clientId: string, tabId: number | null, timeoutMs = 120000): Promise<PickResult> {
  const data = await api.bridgeRequest(clientId, "startPick", { timeoutMs }, tabId ?? null, 120000);
  if (!data?.snapshot) throw new Error("picker returned nothing");
  return data as PickResult;
}

export async function cancelPick(clientId: string, tabId: number | null) {
  try { await api.bridgeRequest(clientId, "cancelPick", {}, tabId ?? null, 10000); } catch { /* ignore */ }
}

export type PickManyResult = {
  ok: boolean;
  picks: { snapshot: { tag: string; text: string | null; id: string | null; frame: string; ariaLabel?: string | null }; xpath: string[]; css: string[] }[];
};

/** Multi-pick: the page collects one suggestion set per click until Esc. */
export async function pickMany(clientId: string, tabId: number | null, timeoutMs = 180000): Promise<PickManyResult> {
  const data = await api.bridgeRequest(clientId, "startPick", { timeoutMs, multi: true }, tabId ?? null, 180000);
  if (!Array.isArray(data?.picks)) throw new Error("picker returned nothing");
  return data as PickManyResult;
}

export type RecordedEvent = {
  kind: "click" | "fill" | "select";
  selector: string;
  format: LocatorFormat;
  xpath: string[]; css: string[];
  snapshot: { tag: string; text: string | null; id: string | null; frame: string; ariaLabel?: string | null };
  value: string; url: string; ts: number;
};

/** Start action recording (click/input/select journal). Returns immediately; stop with stopRecording. */
export async function startRecording(clientId: string, tabId: number | null): Promise<void> {
  await api.bridgeRequest(clientId, "startRecording", {}, tabId ?? null, 15000);
}

/** Stop recording and return the journal. Esc in the page also stops (long-poll path). */
export async function stopRecording(clientId: string, tabId: number | null): Promise<RecordedEvent[]> {
  const data = await api.bridgeRequest(clientId, "stopRecording", {}, tabId ?? null, 15000);
  return (data?.events ?? []) as RecordedEvent[];
}

export async function recordingStatus(clientId: string, tabId: number | null): Promise<{ recording: boolean; count: number }> {
  try {
    const data = await api.bridgeRequest(clientId, "recordingStatus", {}, tabId ?? null, 10000);
    return { recording: !!data?.recording, count: Number(data?.count ?? 0) };
  } catch { return { recording: false, count: 0 }; }
}

/** Deterministic attribute-first alternatives for the first element matched
 *  by a selector (no AI involved). */
export async function suggestAlternatives(clientId: string, tabId: number | null, selector: string): Promise<{ xpath: string[]; css: string[] }> {
  const kind = kindForSelector(selector);
  const data = await api.bridgeRequest(clientId, "suggest",
    { kind, expression: domExpression(selector, kind) }, tabId ?? null, 20000);
  return { xpath: data?.xpath ?? [], css: data?.css ?? [] };
}

const XPATH_SYSTEM = [
  "You are a QA automation engineer writing resilient XPath 1.0 locators for Robot Framework Browser Library.",
  "Return JSON only: {\"xpath\": \"...\", \"reason\": \"...\"} — no markdown, no extra text.",
  "Rules:",
  "1. Target the actual interactive element (<button>, <a>, <input>, <select>, [role], [aria-haspopup], or clickable <div>), never a decorative inner <span> or <svg>.",
  "2. Never use exact text()='...'. Use .//text()[normalize-space()='ExactText'] or contains(normalize-space(.), 'Text').",
  "3. Prefer data-testid/data-test/data-qa, name, aria-label, aria-haspopup, role, placeholder, then normalized visible text.",
  "4. Never use hashed/dynamic class names or fragile positional indexes.",
  "5. NEVER use an id that looks auto-generated: React useId (:r3:), hashes, css-/Mui-/emotion- prefixes, GUIDs, or trailing numbers like -r3. Candidates flagged unstableId:true MUST be ignored.",
  "6. Output valid XPath 1.0 only.",
].join("\n");

const CSS_SYSTEM = [
  "You are a QA automation engineer writing resilient CSS selectors for Robot Framework Browser Library.",
  "Return JSON only: {\"css\": \"...\", \"reason\": \"...\"} — no markdown, no extra text.",
  "Rules:",
  "1. Target the actual interactive element, never a decorative inner <span> or <svg>.",
  "2. Prefer [data-testid]/[data-test]/[data-qa], stable #id, [name], [aria-label], [role], [placeholder], then tag+class combos.",
  "3. Never use hashed/dynamic class names or fragile :nth-child() chains.",
  "4. NEVER use an id that looks auto-generated: React useId (:r3:), hashes, css-/Mui-/emotion- prefixes, GUIDs, or trailing numbers like -r3. Candidates flagged unstableId:true MUST be ignored.",
  "5. Output valid CSS only.",
].join("\n");

function parseLocatorJson(raw: string, key: "xpath" | "css"): { locator: string; reason: string } {
  const t = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const m = /\{[\s\S]*\}/.exec(t);
  if (!m) throw new Error(`AI did not return JSON: ${raw.slice(0, 200)}`);
  const p = JSON.parse(m[0]);
  if (!p[key] || typeof p[key] !== "string") throw new Error(`AI JSON missing "${key}"`);
  return { locator: p[key].trim(), reason: String(p.reason || "") };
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
  format?: LocatorFormat;
  onStep?: (msg: string) => void;
}): Promise<{ locator: string; format: LocatorFormat; reason: string; matchCount: number }> {
  const { settings, sessionKey, clientId, tabId, description, format = "xpath" } = opts;
  const scope = opts.scope || "body";
  const onStep = opts.onStep ?? (() => {});
  const system = format === "css" ? CSS_SYSTEM : XPATH_SYSTEM;
  const label = format === "css" ? "CSS selector" : "XPath";
  onStep("Reading DOM candidates from the browser…");
  const candidates = await collectInBrowser(clientId, tabId, scope, opts.eventType, 45);
  if (!candidates.length) throw new Error(`No visible candidate elements found in scope "${scope}". Open the right page/tab first.`);
  const { provider, model, endpoint } = settings.ai;
  let prompt = [
    `Target: ${description}`,
    `Scope: ${scope}`,
    opts.eventType ? `Expected event: ${opts.eventType}` : "Expected event: auto",
    `Wanted format: ${label}`,
    `Candidates (${candidates.length}):`,
    JSON.stringify(candidates),
  ].join("\n");
  for (let attempt = 1; attempt <= 3; attempt++) {
    onStep(`Asking ${provider}/${model} (attempt ${attempt}/3)…`);
    const raw = await api.aiAsk(provider, endpoint, model, sessionKey, system, prompt);
    const { locator, reason } = parseLocatorJson(raw, format);
    onStep(`Validating in the page: ${locator.slice(0, 90)}…`);
    let count = -1;
    try {
      const r = await api.bridgeRequest(clientId, "eval", { kind: format, expression: locator }, tabId ?? null, 15000);
      count = Number(r?.count ?? -1);
    } catch {
      count = -1; // syntax error surfaces as a failed eval
    }
    if (count === 1) {
      try { await api.bridgeRequest(clientId, "highlight", { kind: format, expression: locator, silent: true }, tabId ?? null, 15000); } catch { /* best effort */ }
      return { locator, format, reason, matchCount: 1 };
    }
    prompt = count === 0
      ? `"${locator}" matched 0 elements. Return a unique ${label} for "${description}". Candidates:\n${JSON.stringify(candidates)}`
      : count > 1
        ? `"${locator}" matched ${count} elements (must be 1). Add an attribute or parent filter to uniquely match "${description}". Candidates:\n${JSON.stringify(candidates)}`
        : `"${locator}" has a syntax error or could not be evaluated. Return a valid unique ${label} for "${description}". Candidates:\n${JSON.stringify(candidates)}`;
  }
  throw new Error(`Could not resolve a unique ${label} for "${description}" after 3 attempts.`);
}

/** Browser-AI path: the page's own built-in model does everything locally
 *  (isolated context first, page context as automatic fallback). */
export async function generateViaBrowserAI(opts: {
  clientId: string; tabId: number | null;
  description: string; scope: string; eventType: string | null;
  format?: LocatorFormat;
  onStep?: (msg: string) => void;
}): Promise<{ locator: string; format: LocatorFormat; reason: string; matchCount: number; tag?: string; mainWorld?: boolean }> {
  const format = opts.format ?? "xpath";
  const data = await api.bridgeRequest(opts.clientId, "generate", {
    description: opts.description,
    scope: opts.scope || "body",
    eventType: opts.eventType || null,
    maxAttempts: 3,
    timeoutMs: 8000,
    format,
  }, opts.tabId ?? null, 90000);
  const locator = data?.[format];
  if (!locator) throw new Error(data?.error || `browser AI returned no ${format}`);
  return { locator, format, reason: data.reason || "", matchCount: Number(data.matchCount ?? 1), tag: data.tag, mainWorld: !!data.mainWorld };
}
