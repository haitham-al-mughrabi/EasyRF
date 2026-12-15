import { useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { DiffEditor } from "@monaco-editor/react";
import {
  Activity, BookMarked, BookOpen, Bot, Boxes, ChevronDown, FileText, Files,
  FlaskConical, FolderSearch, History, Layers, Paperclip, Play, Plus,
  RefreshCw, ShieldCheck, Siren, Sparkles, Table, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import { api } from "./api";
import { aiBackendFor, AI_PRESETS, type Settings } from "./settings";
import { joinRoot } from "./paths";
import { useT } from "./i18n";
import { renderMd } from "./NotesPanel";
import { confirmNative, copyFallback } from "./dialog";

type Msg = { role: "user" | "assistant" | "error"; text: string; time: number };
type ChatUsage = { prompt: number; completion: number; real: boolean };
type Chat = { id: string; title: string; updated: number; messages: Msg[]; usage?: ChatUsage; pinned?: boolean };
type SavedPrompt = { id: string; title: string; body: string; updated: number; uses: number };

const CHAT_KEY = "easyrf.ai.chats.v1";
const PROMPTS_KEY = "easyrf.ai.prompts.v1";
const CHAT_CAP = 30;
const MSG_CAP = 200;
const PROMPT_CAP = 50;

/** Quick-action glyphs by label key (falls back to a spark). */
const ACTION_ICONS: Record<string, LucideIcon> = {
  "ai.explain": FileText,
  "ai.review": ShieldCheck,
  "ai.generate": Sparkles,
  "ai.writeTest": FlaskConical,
  "ai.fix": Wrench,
  "ai.document": BookOpen,
  "ai.optimize": Zap,
  "ai.toBrowser": RefreshCw,
  "ai.pageObject": Layers,
  "ai.dataDriven": Table,
  "ai.triage": Siren,
  "ai.flaky": Activity,
  "ai.reviewProject": FolderSearch,
  "ai.documentProject": BookMarked,
  "ai.dupeReview": Files,
};

/** Rough token estimate for display only (never sent): ~4 chars per token. */
function estTokens(s: string): number {
  if (!s) return 0;
  return Math.max(1, Math.ceil(s.length / 4));
}

function loadChats(root: string): Chat[] {
  try {
    const all = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "{}") as Record<string, Chat[]>;
    const list = all[root];
    if (!Array.isArray(list)) return [];
    return list
      .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
      .map((c) => ({
        id: c.id,
        title: String(c.title || "Chat").slice(0, 80),
        updated: Number(c.updated || Date.now()),
        usage: c.usage && typeof c.usage.prompt === "number"
          ? { prompt: Math.max(0, Math.floor(c.usage.prompt)), completion: Math.max(0, Math.floor(c.usage.completion ?? 0)), real: c.usage.real === true }
          : undefined,
        pinned: (c as any).pinned === true,
        messages: c.messages
          .filter((m: any) => m && (m.role === "user" || m.role === "assistant" || m.role === "error") && typeof m.text === "string")
          .slice(-MSG_CAP)
          .map((m: any) => ({ role: m.role, text: String(m.text).slice(0, 8000), time: Number(m.time || Date.now()) })),
      }))
      .slice(0, CHAT_CAP);
  } catch {
    return [];
  }
}

function storeChats(root: string, chats: Chat[]) {
  try {
    const all = JSON.parse(localStorage.getItem(CHAT_KEY) ?? "{}") as Record<string, Chat[]>;
    all[root] = chats.slice(0, CHAT_CAP);
    localStorage.setItem(CHAT_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

function loadPrompts(): SavedPrompt[] {
  try {
    const list = JSON.parse(localStorage.getItem(PROMPTS_KEY) ?? "[]") as any[];
    if (!Array.isArray(list)) return [];
    return list
      .filter((p) => p && typeof p.id === "string" && typeof p.body === "string")
      .map((p) => ({
        id: p.id,
        title: String(p.title || "Prompt").slice(0, 80),
        body: String(p.body).slice(0, 2000),
        updated: Number(p.updated || Date.now()),
        uses: Math.max(0, Math.floor(Number(p.uses) || 0)),
      }))
      .sort((a, b) => b.uses - a.uses || b.updated - a.updated)
      .slice(0, PROMPT_CAP);
  } catch {
    return [];
  }
}

function storePrompts(list: SavedPrompt[]) {
  try {
    localStorage.setItem(PROMPTS_KEY, JSON.stringify(list.slice(0, PROMPT_CAP)));
  } catch { /* ignore */ }
}

// AI panel: BYOK, local-first. Sends only the current file (+ optional
// diagnostics, plus the last few turns) with the prompt. Keys stay in
// component memory, never saved.
// All providers go through the backend (system curl) so browser CORS is a
// non-issue — notably for Anthropic.
export default function AiPanel({ settings, root, currentFile, currentContent, diagnostics, sessionKey, onSessionKey, onInsertCode, onRerunFailed, index, refreshKey, flakyMap, onReplaceFile, onSaveNewFile, onUpdateAi, onWriteFile, onGetSelection }: {
  settings: Settings; root: string; currentFile: string; currentContent: string; diagnostics?: string[];
  sessionKey: string; onSessionKey: (k: string) => void;
  onInsertCode?: (code: string) => void;
  onRerunFailed?: (xml: string, r: { suites: string[]; vars: string[] }) => void;
  index?: {
    keywords: { name: string; source: string; line: number; args: string[]; doc?: string; docType?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null;
  refreshKey?: number;
  flakyMap?: Record<string, { runs: number; fails: number; rate: number }>;
  onReplaceFile?: (code: string) => void;
  onSaveNewFile?: (relPath: string, content: string) => void;
  onUpdateAi?: (patch: Partial<{ provider: Settings["ai"]["provider"]; model: string; endpoint: string; temperature: number; maxTokens: number; stream: boolean; systemPrompt: string }>) => void;
  onWriteFile?: (absPath: string, content: string) => void;
  onGetSelection?: () => { text: string; file: string } | null;
}) {
  const { t } = useT();
  const key = sessionKey;
  const setKey = onSessionKey;
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const [inserted, setInserted] = useState<number | null>(null);
  const [includeDiag, setIncludeDiag] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  // ---- failure triage: failed tests from the latest output.xml ----
  type FailItem = { suite: string; name: string; message: string; elapsedMs: number; tags: string[] };
  type LastRun = { xml: string; passed: number; failed: number; skipped: number; when: number; suites: string[]; vars: string[] };
  const [failures, setFailures] = useState<FailItem[] | null>(null);
  const [lastRun, setLastRun] = useState<LastRun | null>(null);
  const [failLoading, setFailLoading] = useState(false);
  const [failErr, setFailErr] = useState("");
  const [includeFail, setIncludeFail] = useState(true);
  const [showFails, setShowFails] = useState(false);
  // ---- project context: workspace index (prop, auto-fresh) + related files ----
  type RelatedFile = { path: string; rel: string; content: string };
  const [related, setRelated] = useState<RelatedFile[] | null>(null);
  const [relLoading, setRelLoading] = useState(false);
  const [includeIndex, setIncludeIndex] = useState(true);
  const [includeRelated, setIncludeRelated] = useState(true);
  const relRef = useRef(0);
  // ---- apply upgrades: diff preview / replace / save-as ----
  const [preview, setPreview] = useState<{ code: string; file?: string; original?: string } | null>(null);
  const [savePath, setSavePath] = useState("");
  // ---- flaky tests from run history ----
  const [includeFlaky, setIncludeFlaky] = useState(true);
  // ---- project-wide review: top layer/import violations from validate_project ----
  const [projectBlock, setProjectBlock] = useState("");
  const [includeProject, setIncludeProject] = useState(true);
  const [projectLoading, setProjectLoading] = useState(false);
  // ---- project-wide docs + duplicates reviews ----
  const [docsBlock, setDocsBlock] = useState("");
  const [includeDocs, setIncludeDocs] = useState(true);
  const [docsLoading, setDocsLoading] = useState(false);
  const [dupeBlock, setDupeBlock] = useState("");
  const [includeDupe, setIncludeDupe] = useState(true);
  const [dupeLoading, setDupeLoading] = useState(false);
  // ---- prompt library (global, shared across projects) ----
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [showPrompts, setShowPrompts] = useState(false);
  const [promptTitle, setPromptTitle] = useState("");
  const promptFileRef = useRef<HTMLInputElement | null>(null);
  const firstRefresh = useRef(true);
  // ---- auto-trim + prompt history + chat search ----
  const [trimNote, setTrimNote] = useState("");
  const [chatQuery, setChatQuery] = useState("");
  const submittedRef = useRef<string[]>([]);
  const hiRef = useRef(-1);
  // ---- connection test ----
  const [connState, setConnState] = useState<{ busy: boolean; msg: string; ok: boolean }>({ busy: false, msg: "", ok: false });
  // ---- bulk Selenium → Browser migration ----
  type MigResult = { file: string; rel: string; code: string; original: string; error?: string };
  const [seleniumFiles, setSeleniumFiles] = useState<string[] | null>(null);
  const [seleniumLoading, setSeleniumLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migProgress, setMigProgress] = useState("");
  const [migResults, setMigResults] = useState<MigResult[]>([]);
  const [showMigrate, setShowMigrate] = useState(false);
  const migCancelRef = useRef(false);
  // ---- selection context (snapshot from the focused editor) ----
  const [selection, setSelection] = useState<{ text: string; file: string } | null>(null);
  const [includeSel, setIncludeSel] = useState(true);
  // ---- local model picker (Ollama / LM Studio) ----
  const [installedModels, setInstalledModels] = useState<string[] | null>(null);
  const [modelsLoading, setModelsLoading] = useState(false);
  const genRef = useRef(0);
  const streamIdRef = useRef<string | null>(null);
  const failLoadingRef = useRef(false);
  const unlistenRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // ---- smart autoscroll: don't yank the user while they read history ----
  const [stickBottom, setStickBottom] = useState(true);
  const { provider, model, endpoint } = settings.ai;

  const active = useMemo(() => chats.find((c) => c.id === activeId) ?? null, [chats, activeId]);
  const msgs = active?.messages ?? [];

  // Load per-project history + persisted model controls.
  useEffect(() => {
    setPrompts(loadPrompts());
  }, []);

  // Auto-refresh failures when a run finishes (parent bumps refreshKey).
  useEffect(() => {
    if (firstRefresh.current) { firstRefresh.current = false; return; }
    if (root) void loadFailures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // Load per-project history; keep one empty draft when there is none.
  useEffect(() => {
    const list = loadChats(root);
    setChats(list);
    setActiveId(list[0]?.id ?? null);
    setBusy(false);
    setStreaming(false);
    genRef.current++;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  // Failure triage: failed tests (+ messages) from the latest output.xml.
  async function loadFailures() {
    if (!root || failLoadingRef.current) return;
    failLoadingRef.current = true;
    setFailLoading(true);
    setFailErr("");
    try {
      const runs = await api.listRuns(root).catch(() => []);
      const latest = runs?.[0];
      if (!latest?.output_xml) {
        setLastRun(null);
        setFailures([]);
        return;
      }
      const [tree, sum] = await Promise.all([
        api.reportTree(latest.output_xml).catch(() => null),
        api.resultsSummary(latest.output_xml).catch(() => null),
      ]);
      const items: FailItem[] = [];
      const walk = (s: any, path: string) => {
        const suiteName = s?.name ? (path ? `${path} / ${s.name}` : String(s.name)) : path;
        for (const tst of s?.tests ?? []) {
          const st = String(tst?.status ?? "");
          if (st === "PASS" || st === "SKIP") continue;
          items.push({
            suite: suiteName || "—",
            name: String(tst?.name ?? "Unnamed"),
            message: String(tst?.message ?? "No failure message.").slice(0, 800),
            elapsedMs: Number(tst?.elapsed_ms ?? 0),
            tags: Array.isArray(tst?.tags) ? tst.tags.slice(0, 8).map(String) : [],
          });
          if (items.length >= 20) return;
        }
        for (const c of s?.suites ?? []) {
          if (items.length >= 20) return;
          walk(c, suiteName);
        }
      };
      if ((tree as any)?.root) walk((tree as any).root, "");
      setFailures(items);
      setLastRun({
        xml: latest.output_xml,
        passed: sum?.passed ?? latest.passed ?? 0,
        failed: sum?.failed ?? latest.failed ?? items.length,
        skipped: sum?.skipped ?? latest.skipped ?? 0,
        when: Number(latest.ts ?? Date.now()),
        suites: latest.suites ?? [],
        vars: latest.vars ?? [],
      });
    } catch (e: any) {
      setFailErr(String(e?.message ?? e));
    } finally {
      failLoadingRef.current = false;
      setFailLoading(false);
    }
  }

  // Refresh failures when the project changes.
  useEffect(() => {
    setFailures(null);
    setLastRun(null);
    setFailErr("");
    setShowFails(false);
    setProjectBlock("");
    setDocsBlock("");
    setDupeBlock("");
    if (root) void loadFailures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  // Related files: what the open file imports (resolved + read, truncated).
  async function loadRelated() {
    const my = ++relRef.current;
    if (!root || !currentFile) {
      setRelated([]);
      return;
    }
    setRelLoading(true);
    try {
      const parsed = await api.parseFile(currentFile).catch(() => null);
      const imports = (parsed?.imports ?? []).map((i: any) => String(i?.path ?? "")).filter(Boolean).slice(0, 6);
      const out: RelatedFile[] = [];
      for (const imp of imports) {
        try {
          const abs = await api.resolveImportFile(currentFile, imp, root || undefined);
          if (!abs || out.some((o) => o.path === abs)) continue;
          const text = await api.readFile(abs).catch(() => "");
          if (!text) continue;
          const rel = abs.startsWith(root) ? abs.slice(root.length).replace(/^[/\\]/, "") : abs;
          out.push({ path: abs, rel, content: text.slice(0, 1500) });
          if (out.length >= 5) break;
        } catch { /* skip broken import */ }
      }
      if (relRef.current !== my) return;
      setRelated(out);
    } catch {
      if (relRef.current === my) setRelated([]);
    } finally {
      if (relRef.current === my) setRelLoading(false);
    }
  }

  useEffect(() => {
    setRelated(null);
    setSelection(null);
    if (root && currentFile) void loadRelated();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, currentFile]);

  // Local model list follows the configured provider/endpoint.
  useEffect(() => {
    setInstalledModels(null);
    if (provider === "ollama" || provider === "lmstudio") void loadModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, endpoint]);

  useEffect(() => {
    if (stickBottom) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [msgs, busy, activeId, streaming, stickBottom]);

  // Cleanup listeners / timers on unmount.
  useEffect(() => () => {
    try { unlistenRef.current?.(); } catch { /* ignore */ }
    if (timerRef.current) clearInterval(timerRef.current);
    genRef.current++;
  }, []);

  // Escape closes the diff preview; otherwise it stops a running answer
  // when the caret is in the composer (same muscle memory as cancel).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT");
      if (preview) {
        if (typing) return;
        setPreview(null);
        setSavePath("");
        return;
      }
      const inComposer = !!el && el.tagName === "TEXTAREA" && !!el.closest?.(".ai-composer");
      if (busy && inComposer) {
        e.preventDefault();
        stop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, busy]);

  function startTimer() {
    stopTimer();
    const t0 = Date.now();
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed((Date.now() - t0) / 1000), 150);
  }
  function stopTimer() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }

  function persist(next: Chat[], nextActive: string | null) {
    setChats(next);
    setActiveId(nextActive);
    storeChats(root, next);
  }

  function ensureActive(): Chat {
    if (active) return active;
    const c: Chat = { id: `${Date.now()}`, title: t("ai.newChat"), updated: Date.now(), messages: [] };
    persist([c, ...chats], c.id);
    return c;
  }

  function pushMsg(chatId: string, m: Msg, title?: string) {
    setChats((prev) => {
      const next = prev.map((c) =>
        c.id === chatId
          ? { ...c, messages: [...c.messages, m].slice(-MSG_CAP), updated: Date.now(), title: title ?? c.title }
          : c,
      );
      storeChats(root, next);
      return next;
    });
  }

  /** Append a streamed delta to the trailing assistant bubble. */
  function appendChunk(chatId: string, chunk: string) {
    if (!chunk) return;
    setChats((prev) => {
      const next = prev.map((c) => {
        if (c.id !== chatId || !c.messages.length) return c;
        const last = c.messages[c.messages.length - 1];
        if (last.role !== "assistant") return c;
        const text = (last.text + chunk).slice(0, 8000);
        return { ...c, messages: [...c.messages.slice(0, -1), { ...last, text }], updated: Date.now() };
      });
      storeChats(root, next);
      return next;
    });
  }

  /** Replace the trailing assistant bubble with the final text. */
  function finalizeStream(chatId: string, full: string) {
    setChats((prev) => {
      const next = prev.map((c) => {
        if (c.id !== chatId || !c.messages.length) return c;
        const last = c.messages[c.messages.length - 1];
        if (last.role !== "assistant") return c;
        return { ...c, messages: [...c.messages.slice(0, -1), { ...last, text: full.slice(0, 8000) }], updated: Date.now() };
      });
      storeChats(root, next);
      return next;
    });
  }

  /** Drop a trailing empty assistant bubble (stream that never started). */
  function dropEmptyAssistant(chatId: string) {
    setChats((prev) => {
      const next = prev.map((c) => {
        if (c.id !== chatId || !c.messages.length) return c;
        const last = c.messages[c.messages.length - 1];
        if (last.role === "assistant" && !last.text) {
          return { ...c, messages: c.messages.slice(0, -1), updated: Date.now() };
        }
        return c;
      });
      storeChats(root, next);
      return next;
    });
  }

  function fileBlock(): string {
    return `File: ${currentFile || "(no file open)"}\n${currentContent.slice(0, 4000)}`;
  }

  function diagBlock(): string {
    return includeDiag && diagnostics?.length ? `\nOpen problems:\n${diagnostics.slice(0, 20).join("\n")}` : "";
  }

  function contextBlock(): string {
    return `${fileBlock()}${diagBlock()}`;
  }

  /** Assemble the prompt within a char budget, dropping low-priority parts
   *  first (history → related → index → flaky → project → failures → diag),
   *  then truncating the file part. Returns what was dropped for transparency. */
  function buildPrompt(userText: string, extra = ""): { prompt: string; trimmed: string[] } {
    const BUDGET = 12000;
    const task = `\nTask: ${userText}`;
    let file = fileBlock();
    const fixed: { key: string; text: () => string }[] = [
      { key: "diag", text: diagBlock },
      { key: "failures", text: failBlock },
      { key: "project", text: () => (includeProject ? projectBlock : "") },
      { key: "docs", text: () => (includeDocs ? docsBlock : "") },
      { key: "dupe", text: () => (includeDupe ? dupeBlock : "") },
      { key: "flaky", text: flakyBlock },
      { key: "index", text: indexBlock },
      { key: "related", text: relatedBlock },
      { key: "selection", text: selBlock },
    ];
    const kept = new Map<string, string>(fixed.map((f) => [f.key, f.text()]));
    let hist = historyBlock();
    const trimmed: string[] = [];
    const fits = () => (file + [...kept.values()].join("") + hist + extra + task).length <= BUDGET;
    if (!fits() && hist) {
      hist = "";
      trimmed.push("history");
    }
    for (const k of ["related", "index", "docs", "dupe", "flaky", "project", "failures", "diag", "selection"]) {
      if (fits()) break;
      if (kept.get(k)) {
        kept.delete(k);
        trimmed.push(k);
      }
    }
    if (!fits()) {
      const cur = file + [...kept.values()].join("") + hist + extra + task;
      const over = cur.length - BUDGET;
      file = file.slice(0, Math.max(1000, file.length - over - 200)) + "\n…(file truncated for budget)";
      trimmed.push("file");
    }
    return { prompt: file + [...kept.values()].join("") + hist + extra + task, trimmed };
  }

  /** Flaky tests across recent runs, sorted by failure rate. Hoisted above the
   *  prompt-size memo so the cost estimate can include the flaky block. */
  const flakyList = useMemo(() => {
    const entries = Object.entries(flakyMap ?? {});
    if (!entries.length) return [];
    return entries
      .map(([name, v]) => ({ name, runs: v.runs, fails: v.fails, rate: v.rate }))
      .filter((f) => f.runs >= 2 && f.fails > 0)
      .sort((a, b) => b.rate - a.rate || b.fails - a.fails)
      .slice(0, 8);
  }, [flakyMap]);

  const promptTokens = useMemo(() => estTokens(buildPrompt(prompt, "").prompt), // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentFile, currentContent, diagnostics, includeDiag, includeIndex, includeRelated, index, related, includeFail, failures, lastRun, includeFlaky, flakyList, includeProject, projectBlock, msgs, prompt]);

  function historyBlock(excludeTail = 0): string {
    const last = msgs.filter((m) => m.role !== "error").slice(-6, excludeTail || undefined);
    if (!last.length) return "";
    return `\nEarlier in this conversation:\n${last.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text.slice(0, 800)}`).join("\n")}\n`;
  }

  /** Failed tests from the latest run, for the prompt (capped so it can't flood the context). */
  function failBlock(): string {
    if (!includeFail || !failures?.length) return "";
    const head = lastRun
      ? `Latest run: ${lastRun.passed} passed, ${lastRun.failed} failed, ${lastRun.skipped} skipped.`
      : "Failed tests:";
    const lines = failures.slice(0, 12).map((f) =>
      `- [${f.suite}] ${f.name}${f.tags.length ? ` (tags: ${f.tags.join(", ")})` : ""}: ${f.message.slice(0, 400)}`,
    );
    return `\n${head}\nFailures (explain root cause + propose fixes with file paths):\n${lines.join("\n")}`.slice(0, 3000);
  }

  /** Flaky tests for the prompt (tiny by construction). */
  function flakyBlock(): string {
    if (!includeFlaky || !flakyList.length) return "";
    const lines = flakyList.map((f) => `- ${f.name} (failed ${f.fails}/${f.runs} recent runs, ${Math.round(f.rate * 100)}%)`);
    return `\nFlaky tests (pass sometimes, fail others — suspect order dependence or timing):\n${lines.join("\n")}`;
  }

  /** Workspace keyword/variable index: exact names first, related-file defs first. Capped. */
  function indexBlock(): string {
    if (!includeIndex || !index) return "";
    const kws = index.keywords ?? [];
    const vars = index.variables ?? [];
    if (!kws.length && !vars.length) return "";
    const relSources = new Set((related ?? []).map((r) => r.rel.replace(/\\/g, "/")));
    const ordered = [...kws].sort((a, b) => {
      const ra = relSources.has(String(a.source ?? "").replace(/\\/g, "/")) ? 0 : 1;
      const rb = relSources.has(String(b.source ?? "").replace(/\\/g, "/")) ? 0 : 1;
      return ra - rb;
    });
    const lines: string[] = [];
    let budget = 2500;
    for (const k of ordered) {
      const args = (k.args ?? []).join("  ");
      const line = `- ${k.name}${args ? `  ${args}` : ""}  [${k.source}]`;
      if (line.length + 1 > budget) break;
      lines.push(line);
      budget -= line.length + 1;
    }
    const varLines: string[] = [];
    let vbudget = 800;
    for (const v of vars) {
      const line = `- ${v.name} = ${String(v.value ?? "").slice(0, 60)}  [${v.source}]`;
      if (line.length + 1 > vbudget) break;
      varLines.push(line);
      vbudget -= line.length + 1;
    }
    if (!lines.length && !varLines.length) return "";
    return `\nWorkspace index (use these exact keyword/variable names — do not invent names):\nKeywords:\n${lines.join("\n")}${varLines.length ? `\nVariables:\n${varLines.join("\n")}` : ""}`;
  }

  /** Contents of files imported by the open file (truncated). */
  function relatedBlock(): string {
    if (!includeRelated || !related?.length) return "";
    const parts = related.slice(0, 5).map((r) => `--- ${r.rel} ---\n${r.content.slice(0, 1500)}`);
    return `\nRelated files (imported by the open file — follow their patterns):\n${parts.join("\n")}`.slice(0, 4500);
  }

  /** Editor selection snapshot (attached on demand via the button below). */
  function selBlock(): string {
    if (!includeSel || !selection?.text.trim()) return "";
    return `\nSelected code in ${selection.file || currentFile} (focus here first):\n${selection.text.slice(0, 2000)}`;
  }

  /** Snapshot the focused editor's current selection for the next prompts. */
  function attachSelection() {
    if (!onGetSelection) return;
    const s = onGetSelection();
    if (s) {
      setSelection(s);
      setIncludeSel(true);
    }
  }

  /** Locally installed models for Ollama / LM Studio (cloud stays free text). */
  async function loadModels() {
    if (provider !== "ollama" && provider !== "lmstudio") {
      setInstalledModels(null);
      return;
    }
    if (modelsLoading) return;
    setModelsLoading(true);
    try {
      const list = await api.aiModels(aiBackendFor(provider), endpoint);
      setInstalledModels(list ?? []);
    } catch {
      setInstalledModels([]);
    } finally {
      setModelsLoading(false);
    }
  }

  /** Add one answer's token cost to the chat totals (real provider counts when reported). */
  function recordUsage(chatId: string, promptToks: number, completionToks: number, real: boolean) {
    setChats((prev) => {
      const next = prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              usage: {
                prompt: (c.usage?.prompt ?? 0) + Math.max(0, Math.floor(promptToks)),
                completion: (c.usage?.completion ?? 0) + Math.max(0, Math.floor(completionToks)),
                real: (c.usage?.real ?? true) && real,
              },
              updated: Date.now(),
            }
          : c,
      );
      storeChats(root, next);
      return next;
    });
  }

  async function runAsk(chatId: string, userText: string, extra = "", preset?: { temperature?: number; maxTokens?: number }) {
    const myGen = ++genRef.current;
    setBusy(true);
    setStreaming(false);
    startTimer();
    // One id tracks this request backend-side for both paths (Stop kills it).
    const rid = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    streamIdRef.current = rid;
    const custom = settings.ai.systemPrompt.trim().slice(0, 2000);
    const sys = "You are a Robot Framework expert helping inside the Robo-H IDE. Be concise. Answer with concrete .robot/.py snippets when useful."
      + (custom ? `\n\nAdditional user instructions (follow them): ${custom}` : "");
    const built = buildPrompt(userText, extra);
    const fullPrompt = built.prompt;
    setTrimNote(built.trimmed.join(", "));
    const reqOpts = {
      temperature: preset?.temperature ?? settings.ai.temperature,
      maxTokens: preset?.maxTokens ?? settings.ai.maxTokens,
      requestId: rid,
    };
    /** Attribute token cost: real provider counts when reported, else estimates. */
    const charge = (chat: string, reported: { prompt_tokens: number; completion_tokens: number }, answerText: string) => {
      const real = (reported.prompt_tokens ?? 0) > 0 || (reported.completion_tokens ?? 0) > 0;
      recordUsage(
        chat,
        real ? reported.prompt_tokens : estTokens(fullPrompt),
        real ? reported.completion_tokens : estTokens(answerText),
        real,
      );
    };
    try {
      // Prefer live streaming: placeholder bubble fills token-by-token.
      if (settings.ai.stream) {
        const streamId = rid;
        pushMsg(chatId, { role: "assistant", text: "", time: Date.now() });
        let acc = "";
        let gotDelta = false;
        try { unlistenRef.current?.(); } catch { /* ignore */ }
        unlistenRef.current = null;
        try {
          unlistenRef.current = await listen("ai-chunk", (ev: any) => {
            const p = (ev?.payload ?? {}) as { stream_id?: string; chunk?: string; done?: boolean; full?: string };
            if (p.stream_id !== streamIdRef.current || genRef.current !== myGen) return;
            if (typeof p.chunk === "string" && p.chunk) {
              gotDelta = true;
              acc = (acc + p.chunk).slice(0, 8000);
              setStreaming(true);
              appendChunk(chatId, p.chunk);
            }
            if (p.done && typeof p.full === "string" && p.full) {
              acc = p.full.slice(0, 8000);
              finalizeStream(chatId, acc);
            }
          });
        } catch {
          unlistenRef.current = null; // old backend without events: fall through to blocking
        }
        if (unlistenRef.current) {
          try {
            const res = await api.aiAskStreamDetailed(aiBackendFor(provider), endpoint, model, key, sys, fullPrompt, streamId, reqOpts);
            if (genRef.current !== myGen) return;
            const text = (res && res.text && res.text.trim() ? res.text : acc).trim() || "(empty response)";
            finalizeStream(chatId, text);
            charge(chatId, res ?? { prompt_tokens: 0, completion_tokens: 0 }, text);
            return;
          } catch (e: any) {
            if (genRef.current !== myGen) return;
            const msg = String(e ?? "");
            const streamUnsupported = /unknown command|no deltas|retry without streaming|ai_ask_stream/i.test(msg);
            if (streamUnsupported && !gotDelta) {
              // Old backend or protocol hiccup: drop the empty bubble, use blocking call.
              dropEmptyAssistant(chatId);
            } else if (!gotDelta) {
              dropEmptyAssistant(chatId);
              pushMsg(chatId, { role: "error", text: msg, time: Date.now() });
              return;
            } else {
              // Partial stream is still useful: keep what arrived, note the tail error.
              pushMsg(chatId, { role: "error", text: msg, time: Date.now() });
              return;
            }
            // fall through to blocking fallback below
          } finally {
            try { unlistenRef.current?.(); } catch { /* ignore */ }
            unlistenRef.current = null;
            setStreaming(false);
          }
        } else {
          dropEmptyAssistant(chatId);
        }
      }
      // Blocking path (stream off, or streaming unavailable).
      const res = await api.aiAskDetailed(aiBackendFor(provider), endpoint, model, key, sys, fullPrompt, reqOpts);
      if (genRef.current !== myGen) return; // stopped or switched away
      pushMsg(chatId, { role: "assistant", text: res.text, time: Date.now() });
      charge(chatId, res ?? { prompt_tokens: 0, completion_tokens: 0 }, res.text);
    } catch (e: any) {
      if (genRef.current !== myGen) return;
      pushMsg(chatId, { role: "error", text: String(e), time: Date.now() });
    } finally {
      if (genRef.current === myGen) {
        setBusy(false);
        setStreaming(false);
        stopTimer();
        streamIdRef.current = null;
        try { unlistenRef.current?.(); } catch { /* ignore */ }
        unlistenRef.current = null;
      }
    }
  }

  /** Switch provider from the panel (same presets as Settings, written back). */
  function quickProvider(p: Settings["ai"]["provider"]) {
    if (!onUpdateAi) return;
    if (p === "custom") {
      onUpdateAi({ provider: p });
    } else {
      const preset = AI_PRESETS[p];
      onUpdateAi({ provider: p, endpoint: preset.endpoint, model: preset.model });
    }
  }

  /** Verify endpoint + model (+ key) with a tiny round-trip. */
  async function testConnection() {
    if (connState.busy) return;
    setConnState({ busy: true, msg: "", ok: false });
    try {
      const r = await api.aiTest(aiBackendFor(provider), endpoint, model, key);
      setConnState({ busy: false, msg: String(r).slice(0, 300), ok: true });
    } catch (e: any) {
      setConnState({ busy: false, msg: String(e?.message ?? e).slice(0, 300), ok: false });
    }
  }
  /** Prompt history (Up/Down in the composer). Newest last; dedupes repeats. */
  function pushHistory(q: string) {
    const h = submittedRef.current;
    if (!h.length || h[h.length - 1] !== q) {
      h.push(q);
      if (h.length > 50) h.shift();
    }
    hiRef.current = h.length;
  }

  /** Up recalls older prompts, Down goes newer. Only when the caret is on
   *  the edge line so multiline editing still works. */
  function historyKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const h = submittedRef.current;
    if (!h.length) return;
    const ta = e.currentTarget;
    const val = ta.value;
    const caret = ta.selectionStart ?? 0;
    const firstNl = val.indexOf("\n");
    const lastNl = val.lastIndexOf("\n");
    if (e.key === "ArrowUp" && (firstNl === -1 || caret <= firstNl)) {
      if (hiRef.current > 0) {
        e.preventDefault();
        hiRef.current -= 1;
        setPrompt(h[hiRef.current] ?? "");
      }
    } else if (e.key === "ArrowDown" && caret > lastNl) {
      if (hiRef.current < h.length) {
        e.preventDefault();
        hiRef.current += 1;
        setPrompt(hiRef.current >= h.length ? "" : (h[hiRef.current] ?? ""));
      }
    }
  }

  /** Confirm before sending a prompt that already exceeds the answer budget. */
  async function guardBudget(text: string): Promise<boolean> {
    const n = estTokens(buildPrompt(text, "").prompt);
    if (n <= settings.ai.maxTokens) return true;
    return confirmNative(t("ai.confirmOverBudget" as any, { n, max: settings.ai.maxTokens }));
  }

  async function ask(task: string, preset?: { temperature?: number; maxTokens?: number }) {
    const q = task.trim();
    if (busy || !q) return;
    if (!(await guardBudget(q))) return;
    const chat = ensureActive();
    const title = chat.messages.length === 0 ? q.slice(0, 40) : undefined;
    pushMsg(chat.id, { role: "user", text: q, time: Date.now() }, title);
    setPrompt("");
    pushHistory(q);
    void runAsk(chat.id, q, "", preset);
  }

  /** Project review: validate the whole project first, then ask with the top violations attached. */
  async function askReviewProject(task: string) {
    const q = task.trim();
    if (busy || !q || !root) return;
    if (!(await guardBudget(q))) return;
    const chat = ensureActive();
    const title = chat.messages.length === 0 ? q.slice(0, 40) : undefined;
    pushMsg(chat.id, { role: "user", text: q, time: Date.now() }, title);
    setPrompt("");
    pushHistory(q);
    setProjectLoading(true);
    let block = "";
    try {
      const res = await api.validateProject(root).catch(() => []);
      const lines: string[] = [];
      for (const f of res ?? []) {
        for (const d of (f as any)?.diagnostics ?? []) {
          lines.push(`- ${(f as any).file}:${(d as any).line ?? "?"} ${(d as any).message ?? ""}`.slice(0, 220));
          if (lines.length >= 15) break;
        }
        if (lines.length >= 15) break;
      }
      block = lines.length
        ? `\nProject-wide violations (top ${lines.length}):\n${lines.join("\n")}`.slice(0, 3000)
        : "\nProject-wide validation is clean — no violations found.";
      setProjectBlock(block);
      setIncludeProject(true);
    } catch {
      setProjectBlock("");
    } finally {
      setProjectLoading(false);
    }
    void runAsk(chat.id, q, block, { temperature: 0.3, maxTokens: 2048 });
  }

  /** Document project: attach the top undocumented keywords/tests, then ask for docs. */
  async function askDocumentProject(task: string) {
    const q = task.trim();
    if (busy || !q || !root) return;
    if (!(await guardBudget(q))) return;
    const chat = ensureActive();
    const title = chat.messages.length === 0 ? q.slice(0, 40) : undefined;
    pushMsg(chat.id, { role: "user", text: q, time: Date.now() }, title);
    setPrompt("");
    pushHistory(q);
    setDocsLoading(true);
    let block = "";
    try {
      const res = await api.projectDocs(root).catch(() => null);
      const lines: string[] = [];
      for (const m of (res as any)?.keywords_missing ?? []) {
        lines.push(`- keyword "${(m as any).name}" in ${(m as any).file}:${(m as any).line ?? "?"}`);
        if (lines.length >= 8) break;
      }
      for (const m of (res as any)?.tests_missing ?? []) {
        lines.push(`- test "${(m as any).name}" in ${(m as any).file}:${(m as any).line ?? "?"}`);
        if (lines.length >= 15) break;
      }
      block = lines.length
        ? `\nUndocumented items (top ${lines.length} of ${(((res as any)?.keywords_missing?.length ?? 0) + ((res as any)?.tests_missing?.length ?? 0))}):\n${lines.join("\n")}`.slice(0, 3000)
        : "\nEverything is documented — no missing [Documentation] found.";
      setDocsBlock(block);
      setIncludeDocs(true);
    } catch {
      setDocsBlock("");
    } finally {
      setDocsLoading(false);
    }
    void runAsk(chat.id, q, block, { temperature: 0.4 });
  }

  /** Duplicate review: attach the top duplicated keywords, then ask for consolidation. */
  async function askDupeReview(task: string) {
    const q = task.trim();
    if (busy || !q || !root) return;
    if (!(await guardBudget(q))) return;
    const chat = ensureActive();
    const title = chat.messages.length === 0 ? q.slice(0, 40) : undefined;
    pushMsg(chat.id, { role: "user", text: q, time: Date.now() }, title);
    setPrompt("");
    pushHistory(q);
    setDupeLoading(true);
    let block = "";
    try {
      const res = (await api.projectDuplicates(root).catch(() => [])) ?? [];
      const lines: string[] = [];
      for (const d of res) {
        const defs = ((d as any).defs ?? []).map((x: any) => `${(x as any).file}:${(x as any).line ?? "?"}`).join(", ").slice(0, 160);
        lines.push(`- ${(d as any).kind} "${(d as any).name}" defined in: ${defs}`);
        if (lines.length >= 10) break;
      }
      block = lines.length
        ? `\nDuplicated definitions (top ${lines.length} of ${res.length}):\n${lines.join("\n")}`.slice(0, 3000)
        : "\nNo duplicated keyword/variable names found.";
      setDupeBlock(block);
      setIncludeDupe(true);
    } catch {
      setDupeBlock("");
    } finally {
      setDupeLoading(false);
    }
    void runAsk(chat.id, q, block, { temperature: 0.3 });
  }

  /** Bulk migration: which project files still import SeleniumLibrary. */
  async function scanSelenium() {
    if (!root || seleniumLoading) return;
    setSeleniumLoading(true);
    try {
      const hits = await api.searchText(root, "SeleniumLibrary").catch(() => []);
      const files = [...new Set((hits ?? []).map((h: any) => String(h?.file ?? "")))]
        .filter(Boolean)
        .slice(0, 20);
      setSeleniumFiles(files);
      setShowMigrate(true);
    } catch {
      setSeleniumFiles([]);
    } finally {
      setSeleniumLoading(false);
    }
  }

  /** Migrate one file's content via the to-Browser task (blocking call, no chat spam). */
  async function migrateOne(absPath: string): Promise<MigResult> {
    const rel = absPath.startsWith(root) ? absPath.slice(root.length).replace(/^[/\\]/, "") : absPath;
    try {
      const content = await api.readFile(absPath);
      const sys = "You are a Robot Framework expert. Migrate SeleniumLibrary keywords to the Browser library. Output only the .robot code block.";
      const res = await api.aiAskDetailed(
        aiBackendFor(provider), endpoint, model, key, sys,
        `File: ${rel}\n${content.slice(0, 4000)}\nTask: ${t("ai.taskBrowser" as any)}`,
        { temperature: 0.3, maxTokens: settings.ai.maxTokens },
      );
      return { file: absPath, rel, code: codeOf(res.text), original: content.slice(0, 20000) };
    } catch (e: any) {
      return { file: absPath, rel, code: "", original: "", error: String(e?.message ?? e).slice(0, 200) };
    }
  }

  /** Migrate up to 10 Selenium files, reporting per-file progress. Cancellable. */
  async function migrateAll() {
    if (migrating || !seleniumFiles?.length) return;
    const files = seleniumFiles.slice(0, 10);
    setMigrating(true);
    migCancelRef.current = false;
    setMigResults([]);
    const out: MigResult[] = [];
    for (let i = 0; i < files.length; i++) {
      if (migCancelRef.current) break;
      setMigProgress(`${i + 1}/${files.length}`);
      const r = await migrateOne(files[i]);
      out.push(r);
      setMigResults([...out]);
    }
    setMigrating(false);
    setMigProgress("");
  }

  function stop() {
    genRef.current++;
    const sid = streamIdRef.current;
    streamIdRef.current = null;
    if (sid) {
      // Best effort: kill the backend request too (old backends just ignore it).
      void api.aiStop(sid).catch(() => {});
    }    try { unlistenRef.current?.(); } catch { /* ignore */ }
    unlistenRef.current = null;
    stopTimer();
    setBusy(false);
    setStreaming(false);
  }

  function retry() {
    if (busy || !active) return;
    const lastUser = [...active.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    // Drop a trailing error/assistant bubble, keep the question, ask again.
    setChats((prev) => {
      const next = prev.map((c) =>
        c.id === active.id && c.messages.length && c.messages[c.messages.length - 1].role !== "user"
          ? { ...c, messages: c.messages.slice(0, -1), updated: Date.now() }
          : c,
      );
      storeChats(root, next);
      return next;
    });
    void runAsk(active.id, lastUser.text);
  }

  function newChat() {
    stop();
    setTrimNote("");
    setStickBottom(true);
    const c: Chat = { id: `${Date.now()}`, title: t("ai.newChat"), updated: Date.now(), messages: [] };
    persist([c, ...chats], c.id);
    setPrompt("");
  }

  function openChat(id: string) {
    if (id === activeId) return;
    stop();
    setActiveId(id);
    setShowHistory(false);
    setStickBottom(true);
  }

  function deleteChat(id: string) {
    void confirmNative(t("ai.confirmDeleteChat")).then((ok) => {
      if (!ok) return;
      stop();
      const next = chats.filter((c) => c.id !== id);
      persist(next, activeId === id ? (next[0]?.id ?? null) : activeId);
    });
  }

  function togglePin(id: string) {
    const next = chats.map((c) => (c.id === id ? { ...c, pinned: !c.pinned, updated: Date.now() } : c));
    persist(next, activeId);
  }

  /** Fork: copy this chat up to and including message `index` into a fresh chat. */
  function forkFrom(index: number) {
    if (!active || busy) return;
    const head = msgs.slice(0, index + 1);
    if (!head.length) return;
    const c: Chat = {
      id: `${Date.now()}`,
      title: `${active.title} ⑂`.slice(0, 80),
      updated: Date.now(),
      messages: head,
      usage: active.usage ? { ...active.usage } : undefined,
      pinned: false,
    };
    persist([c, ...chats].slice(0, CHAT_CAP), c.id);
  }

  /** Export every chat of this project as one JSON backup. */
  function exportAllChats() {
    if (!chats.length) return;
    const blob = new Blob([JSON.stringify(chats, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "easyrf-ai-chats.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /** Delete every chat of this project (with confirm). */
  function clearAllChats() {
    if (!chats.length || busy) return;
    void confirmNative(t("ai.confirmClearAll" as any)).then((ok) => {
      if (!ok) return;
      stop();
      persist([], null);
      setChatQuery("");
    });
  }

  // ---- chat rename (inline) ----
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  function commitRename(id: string) {
    if (editingId !== id) return; // Enter already committed; ignore the follow-up blur.
    const title = editingTitle.trim().slice(0, 80);
    setEditingId(null);
    if (!title) return;
    const next = chats.map((c) => (c.id === id ? { ...c, title, updated: Date.now() } : c));
    persist(next, activeId);
  }

  function exportChat(c: Chat) {
    const lines = [`# ${c.title}`, ""];
    for (const m of c.messages) {
      lines.push(m.role === "user" ? "## You" : m.role === "assistant" ? "## AI" : "## Error", "", m.text, "");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-ai-${new Date(c.updated).toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /** Summarize all but the last two turns into one pair, freeing context. */
  async function compactChat() {
    if (!active || busy || msgs.length <= 6) return;
    setBusy(true);
    try {
      const keep = msgs.slice(-2);
      const transcript = msgs
        .slice(0, -2)
        .map((m) => `${m.role.toUpperCase()}: ${m.text.slice(0, 600)}`)
        .join("\n")
        .slice(0, 6000);
      const answer = await api.aiAsk(
        aiBackendFor(provider), endpoint, model, key,
        "You summarize IDE conversations. Preserve file paths, keyword/test names and decisions.",
        `Summarize this conversation in at most 8 short bullets (paths, names, decisions — no fluff):\n${transcript}`,
        { temperature: 0.2, maxTokens: 512 },
      );
      const summary = answer.trim() || "(empty summary)";
      const pair: Msg[] = [
        { role: "user", text: t("ai.compactMarker" as any), time: Date.now() },
        { role: "assistant", text: summary, time: Date.now() },
      ];
      setChats((prev) => {
        const next = prev.map((ch) =>
          ch.id === active.id ? { ...ch, messages: [...pair, ...keep].slice(-MSG_CAP), updated: Date.now() } : ch,
        );
        storeChats(root, next);
        return next;
      });
    } catch (e: any) {
      pushMsg(active.id, { role: "error", text: String(e), time: Date.now() });
    } finally {
      setBusy(false);
    }
  }

  /** Download every fenced code block of a chat as one .robot file. */
  function exportRobot(c: Chat) {
    const blocks: string[] = [];
    for (const m of c.messages) {
      if (m.role !== "assistant") continue;
      const re = /```(?:\w*\n)?([\s\S]*?)```/g;
      let g: RegExpExecArray | null;
      while ((g = re.exec(m.text))) {
        const code = (g[1] ?? "").trim();
        if (code) blocks.push(code);
      }
    }
    if (!blocks.length) return;
    const blob = new Blob([blocks.join("\n\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-ai-${new Date(c.updated).toISOString().slice(0, 10)}.robot`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /** Load a user message back into the composer, dropping it and everything after. */
  function editResend(index: number) {
    if (!active || busy) return;
    const target = msgs[index];
    if (!target || target.role !== "user") return;
    setPrompt(target.text);
    setChats((prev) => {
      const next = prev.map((ch) =>
        ch.id === active.id ? { ...ch, messages: ch.messages.slice(0, index), updated: Date.now() } : ch,
      );
      storeChats(root, next);
      return next;
    });
  }

  function persistPrompts(next: SavedPrompt[]) {
    setPrompts(next);
    storePrompts(next);
  }

  function savePrompt() {
    const body = prompt.trim().slice(0, 2000);
    if (!body) return;
    const title = promptTitle.trim().slice(0, 80) || body.split("\n")[0].slice(0, 40) || t("ai.promptFallback" as any);
    persistPrompts([{ id: `${Date.now()}`, title, body, updated: Date.now(), uses: 0 }, ...prompts].slice(0, PROMPT_CAP));
    setPromptTitle("");
    setShowPrompts(true);
  }

  /** Expand {{file}} {{selection}} {{failures}} {{diagnostics}} {{related}} in a template. */
  function expandTemplate(body: string): string {
    const repl: Record<string, string> = {
      file: currentFile ? `${currentFile}\n${currentContent.slice(0, 1500)}` : "(no file open)",
      selection: selection?.text?.trim() ? selection.text.slice(0, 2000) : "(no selection attached)",
      failures: failBlock().trim() || "(no failures)",
      diagnostics: diagnostics?.length ? diagnostics.slice(0, 20).join("\n") : "(no problems)",
      related: (related ?? []).map((r) => r.rel).join(", ") || "(no related files)",
    };
    return body.replace(/\{\{\s*(file|selection|failures|diagnostics|related)\s*\}\}/g, (_m, k: string) => repl[k] ?? "");
  }

  /** Run a library template now (counts as a use so favorites bubble up). */
  function runPrompt(p: SavedPrompt) {
    if (busy) return;
    const expanded = expandTemplate(p.body);
    void guardBudget(expanded).then((ok) => {
      if (!ok) return;
      persistPrompts(
        prompts
          .map((x) => (x.id === p.id ? { ...x, uses: x.uses + 1, updated: Date.now() } : x))
          .sort((a, b) => b.uses - a.uses || b.updated - a.updated)
          .slice(0, PROMPT_CAP),
      );
      void ask(expanded);
    });
  }

  function deletePrompt(id: string) {
    persistPrompts(prompts.filter((p) => p.id !== id));
  }

  function exportPrompts() {
    if (!prompts.length) return;
    const blob = new Blob([JSON.stringify(prompts, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "easyrf-ai-prompts.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function importPrompts(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    void (async () => {
      try {
        const raw = JSON.parse(await f.text()) as any;
        const arr = Array.isArray(raw) ? raw : [];
        const have = new Set(prompts.map((p) => p.id));
        const clean: SavedPrompt[] = [];
        for (const p of arr) {
          if (!p || typeof p.body !== "string" || typeof p.id !== "string" || have.has(p.id)) continue;
          clean.push({
            id: p.id.slice(0, 64),
            title: String(p.title || "Prompt").slice(0, 80),
            body: String(p.body).slice(0, 2000),
            updated: Number(p.updated || Date.now()),
            uses: Math.max(0, Math.floor(Number((p as any).uses) || 0)),
          });
          if (clean.length + prompts.length >= PROMPT_CAP) break;
        }
        if (clean.length) {
          persistPrompts([...clean, ...prompts].sort((a, b) => b.uses - a.uses || b.updated - a.updated).slice(0, PROMPT_CAP));
          setShowPrompts(true);
        }
      } catch { /* ignore malformed file */ }
    })();
  }

  /** Replace-file apply (with confirm): whole buffer becomes the proposed code. */
  function replaceFile(code: string) {
    if (!onReplaceFile || !currentFile) return;
    void confirmNative(t("ai.confirmReplace" as any)).then((ok) => {
      if (!ok) return;
      onReplaceFile(code);
      setPreview(null);
      setSavePath("");
    });
  }

  /** Save-as apply: write the proposed code to a new project file. */
  function saveAsNew() {
    if (!onSaveNewFile || !preview || !savePath.trim()) return;
    onSaveNewFile(savePath.trim(), preview.code);
    setPreview(null);
    setSavePath("");
  }

  /** Parse `### FILE: <project-relative path>` + fenced code sections.
   *  Fix/triage/review answers use this shape so they can be applied. */
  function parseFileBlocks(text: string): { path: string; code: string }[] {
    const out: { path: string; code: string }[] = [];
    const re = /###\s*FILE:\s*([^\n`]+)\n```(?:\w*\n)?([\s\S]*?)```/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) && out.length < 10) {
      const p = m[1].trim().replace(/\\/g, "/").replace(/^\/+/, "");
      const code = (m[2] ?? "").trim();
      if (p && code && !out.some((o) => o.path === p)) out.push({ path: p, code: code.slice(0, 20000) });
    }
    return out;
  }

  /** Apply all `### FILE:` sections of an answer after one confirmation. */
  function applyFileBlocks(text: string) {
    if (!onWriteFile || !root) return;
    const blocks = parseFileBlocks(text);
    if (!blocks.length) return;
    const names = blocks.map((b) => b.path).join("\n");
    void confirmNative(t("ai.confirmApplyFiles" as any, { n: blocks.length, files: names })).then((ok) => {
      if (!ok) return;
      for (const b of blocks) {
        try {
          onWriteFile(joinRoot(root, b.path), b.code);
        } catch { /* per-file errors surface via the file write toast */ }
      }
    });
  }

  function copyAnswer(text: string, i: number) {    const done = () => {
      setCopied(i);
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1200);
    };
    try {
      void navigator.clipboard.writeText(text).then(done).catch(() => { copyFallback(text); done(); });
    } catch {
      copyFallback(text);
      done();
    }
  }

  /** First fenced code block, else the whole answer. */
  function codeOf(text: string): string {
    const m = /```(?:\w*\n)?([\s\S]*?)```/.exec(text);
    return (m ? m[1] : text).trim();
  }

  function insertAnswer(text: string, i: number) {
    if (!onInsertCode) return;
    onInsertCode(codeOf(text));
    setInserted(i);
    setTimeout(() => setInserted((c) => (c === i ? null : c)), 1200);
  }

  const QUICKS: { labelKey: any; hintKey: any; taskKey: any; disabled?: boolean; run?: (task: string) => void; preset?: { temperature?: number; maxTokens?: number } }[] = [
    { labelKey: "ai.explain", hintKey: "ai.explainHint", taskKey: "ai.taskExplain", preset: { temperature: 0.3 } },
    { labelKey: "ai.review", hintKey: "ai.reviewHint", taskKey: "ai.taskReview", disabled: !diagnostics?.length },
    { labelKey: "ai.generate", hintKey: "ai.generateHint", taskKey: "ai.taskGenerate", preset: { temperature: 0.7 } },
    { labelKey: "ai.writeTest", hintKey: "ai.writeTestHint", taskKey: "ai.taskTest", preset: { temperature: 0.6 } },
    { labelKey: "ai.fix", hintKey: "ai.fixHint", taskKey: "ai.taskFix", disabled: !diagnostics?.length },
    { labelKey: "ai.document", hintKey: "ai.documentHint", taskKey: "ai.taskDocument", preset: { temperature: 0.4 } },
    { labelKey: "ai.optimize", hintKey: "ai.optimizeHint", taskKey: "ai.taskOptimize", preset: { temperature: 0.4 } },
    { labelKey: "ai.toBrowser", hintKey: "ai.toBrowserHint", taskKey: "ai.taskBrowser", preset: { temperature: 0.3 } },
    { labelKey: "ai.pageObject", hintKey: "ai.pageObjectHint", taskKey: "ai.taskPageObject", preset: { temperature: 0.7, maxTokens: 2048 } },
    { labelKey: "ai.dataDriven", hintKey: "ai.dataDrivenHint", taskKey: "ai.taskDataDriven", preset: { temperature: 0.6 } },
    { labelKey: "ai.triage", hintKey: "ai.triageHint", taskKey: "ai.taskTriage", disabled: !failures?.length, preset: { temperature: 0.3, maxTokens: 2048 } },
    { labelKey: "ai.flaky", hintKey: "ai.flakyHint", taskKey: "ai.taskFlaky", disabled: !flakyList.length, preset: { temperature: 0.4 } },
    { labelKey: "ai.reviewProject", hintKey: "ai.reviewProjectHint", taskKey: "ai.taskReviewProject", disabled: projectLoading, run: (t) => void askReviewProject(t) },
    { labelKey: "ai.documentProject", hintKey: "ai.documentProjectHint", taskKey: "ai.taskDocumentProject", disabled: docsLoading, run: (t) => void askDocumentProject(t) },
    { labelKey: "ai.dupeReview", hintKey: "ai.dupeReviewHint", taskKey: "ai.taskDupeReview", disabled: dupeLoading, run: (t) => void askDupeReview(t) },
  ];

  // ---- quick actions: core set visible, rest behind an expander ----
  const [showAllActions, setShowAllActions] = useState(false);
  const CORE_ACTIONS = 6;

  const lastIsError = msgs.length > 0 && msgs[msgs.length - 1].role === "error";
  const lastIsAssistant = msgs.length > 0 && msgs[msgs.length - 1].role === "assistant";
  const canRetry = !busy && !!active && (lastIsError || lastIsAssistant)
    && active.messages.some((m) => m.role === "user");

  const FOLLOW_UPS: { labelKey: any; taskKey: any }[] = [
    { labelKey: "ai.followMore", taskKey: "ai.taskFollowMore" },
    { labelKey: "ai.followExample", taskKey: "ai.taskFollowExample" },
    { labelKey: "ai.followSimple", taskKey: "ai.taskFollowSimple" },
  ];

  return (
    <div className="panel ai-panel">
      <div className="panel-card ai-setup">
        <div className="ai-head">
          <span className="ai-brand">
            <span className="ai-logo" aria-hidden><Bot size={14} /></span>
            <strong>{t("side.ai")}</strong>
            <span className="ai-model" title={`${provider} · ${model}`}>
              <i className={`ai-dot${connState.ok ? " ok" : ""}`} aria-hidden />
              <span>{provider} · {model || "…"}</span>
            </span>
          </span>
          <span className="ai-head-actions">
            <button
              className={showHistory ? "ai-hbtn on" : "ai-hbtn"}
              onClick={() => setShowHistory((s) => !s)}
              title={t("ai.historyHint")}
            >
              <History size={13} aria-hidden />{t("ai.history")} ({chats.length})
            </button>
            <button className="ai-hbtn primary" onClick={newChat} disabled={busy} title={t("ai.newChatHint")}>
              <Plus size={13} aria-hidden />{t("ai.newChat")}
            </button>
          </span>
        </div>
        {onUpdateAi && (
          <div className="ai-block ai-conn">
            <div className="ai-conn-row">
              <select
                className="ai-provider"
                value={provider}
                onChange={(e) => quickProvider(e.target.value as Settings["ai"]["provider"])}
                title={t("ai.quickSwitchHint" as any)}
              >
                {(Object.entries(AI_PRESETS) as [string, { label: string }][]).map(([id, p]) => (
                  <option key={id} value={id}>{p.label}</option>
                ))}
              </select>
              {(provider === "ollama" || provider === "lmstudio") && installedModels && installedModels.length > 0 ? (
                <select
                  className="ai-model-input"
                  value={installedModels.includes(model) ? model : ""}
                  onChange={(e) => e.target.value && onUpdateAi({ model: e.target.value })}
                  title={t("ai.quickModelHint" as any)}
                  dir="ltr"
                >
                  {!installedModels.includes(model) && <option value="">{model || "model…"}</option>}
                  {installedModels.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              ) : (
                <input
                  className="ai-model-input"
                  value={model}
                  onChange={(e) => onUpdateAi({ model: e.target.value })}
                  placeholder="model…"
                  title={t("ai.quickModelHint" as any)}
                  dir="ltr"
                />
              )}
              {(provider === "ollama" || provider === "lmstudio") && (
                <button className="ai-mini" onClick={() => void loadModels()} disabled={busy || modelsLoading} title={t("ai.reloadModelsHint" as any)}>
                  <RefreshCw size={12} aria-hidden />
                </button>
              )}
              <button className="ai-mini" onClick={() => void testConnection()} disabled={busy || connState.busy} title={t("ai.testConnHint" as any)}>
                {connState.busy ? "…" : t("ai.testConn" as any)}
              </button>
            </div>
            <div className="ai-conn-foot">
              {connState.msg ? (
                <span className={connState.ok ? "ai-conn-ok" : "ai-conn-err"} dir="auto">
                  {connState.ok ? "✓ " : "✗ "}{connState.msg}
                  {!connState.ok && <button className="ai-mini" onClick={() => setConnState({ busy: false, msg: "", ok: false })} title={t("common.clear")}>✕</button>}
                </span>
              ) : (
                <span className="muted">{t("ai.hint")}</span>
              )}
            </div>
          </div>
        )}
        {showHistory && !!chats.length && (
          <div className="ai-history">
            <div className="row" style={{ marginBottom: 4 }}>
              <input
                value={chatQuery}
                onChange={(e) => setChatQuery(e.target.value)}
                placeholder={t("ai.searchChatsPh" as any)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button onClick={exportAllChats} title={t("ai.exportAllHint" as any)}>⤓JSON</button>
              <button onClick={clearAllChats} disabled={busy} title={t("ai.clearAll" as any)} style={{ color: "var(--red)" }}>✕</button>
            </div>
            {[...chats]
              .sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false))
              .filter((c) => {
                const q = chatQuery.trim().toLowerCase();
                if (!q) return true;
                if (c.title.toLowerCase().includes(q)) return true;
                return c.messages.some((m) => m.text.toLowerCase().includes(q));
              })
              .map((c) => (
              <div key={c.id} className={`ai-history-row${c.id === activeId ? " on" : ""}`}>
                <button
                  className="ai-history-open"
                  onClick={() => openChat(c.id)}
                  title={t("ai.openChat")}
                >
                  {editingId === c.id ? (
                    <input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter") commitRename(c.id);
                        else if (e.key === "Escape") setEditingId(null);
                      }}
                      onBlur={() => commitRename(c.id)}
                      maxLength={80}
                      style={{ flex: 1, minWidth: 0, fontSize: 12 }}
                      dir="auto"
                    />
                  ) : (
                    <b dir="auto">{c.pinned ? `📌 ${c.title}` : c.title}</b>
                  )}
                  <span className="muted">
                    {c.messages.length}
                    {c.usage && (c.usage.prompt > 0 || c.usage.completion > 0)
                      ? ` · ~${c.usage.prompt + c.usage.completion} ${t("ai.tokens" as any)}${c.usage.real ? "" : "*"}`
                      : ""}
                    {" · "}{new Date(c.updated).toLocaleDateString()}
                  </span>
                </button>
                <button onClick={() => { setEditingTitle(c.title); setEditingId(c.id); }} title={t("ai.rename" as any)}>✎</button>
                <button onClick={() => togglePin(c.id)} title={c.pinned ? t("ai.unpin" as any) : t("ai.pin" as any)} style={c.pinned ? { color: "var(--accent)" } : undefined}>
                  {c.pinned ? "📍" : "📌"}
                </button>
                <button onClick={() => exportChat(c)} title={t("ai.exportChatHint")} aria-label={t("ai.exportChatHint")}>⤓</button>
                <button onClick={() => deleteChat(c.id)} title={t("ai.deleteChat")} aria-label={t("ai.deleteChat")} style={{ color: "var(--red)" }}>✕</button>
              </div>
            ))}
          </div>
        )}
        {provider !== "ollama" && provider !== "lmstudio" && (
          <input className="ai-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={t("ai.keyPh")} title={t("ai.keyHint")} />
        )}
        <section className="ai-block" aria-label={t("ai.quickActions" as any)}>
          <div className="ai-sec-head">
            <span className="ai-sec-title"><Zap size={12} aria-hidden />{t("ai.quickActions" as any)}</span>
            <span className="ai-sec-meta" title={t("ai.modelSettingsHint" as any)}>
              {settings.ai.stream ? t("ai.streamOn" as any) : t("ai.streamOff" as any)} · {settings.ai.temperature.toFixed(2)} · {settings.ai.maxTokens}
              {active?.usage && (active.usage.prompt > 0 || active.usage.completion > 0)
                ? ` · ~${active.usage.prompt + active.usage.completion}${active.usage.real ? "" : "*"}`
                : ""}
            </span>
          </div>
          <div className="ai-actions">
            {(showAllActions ? QUICKS : QUICKS.slice(0, CORE_ACTIONS)).map((q) => {
              const Icon = ACTION_ICONS[String(q.labelKey)] ?? Sparkles;
              return (
                <button
                  key={q.labelKey}
                  className="ai-action"
                  onClick={() => { if (q.run) q.run(t(q.taskKey as any)); else void ask(t(q.taskKey as any), q.preset); }}
                  disabled={busy || q.disabled}
                  title={t(q.hintKey as any)}
                >
                  <Icon size={14} aria-hidden />
                  <span className="ai-action-label">{t(q.labelKey as any)}</span>
                  {q.preset?.temperature != null && (
                    <span className="ai-temp" title={t("ai.presetTempHint" as any, { t: q.preset.temperature })}>{q.preset.temperature}</span>
                  )}
                </button>
              );
            })}
          </div>
          {QUICKS.length > CORE_ACTIONS && (
            <button
              className="ai-more"
              onClick={() => setShowAllActions((s) => !s)}
              title={t("ai.actionsHint" as any)}
              aria-expanded={showAllActions}
            >
              {showAllActions
                ? t("ai.showLess" as any)
                : t("ai.showAllActions" as any, { n: QUICKS.length - CORE_ACTIONS })}
              <ChevronDown size={13} aria-hidden className={showAllActions ? "flip" : ""} />
            </button>
          )}
        </section>
        <section className="ai-block" aria-label={t("ai.projectCtx" as any)}>
          <div className="ai-sec-head">
            <span className="ai-sec-title"><Boxes size={12} aria-hidden />{t("ai.projectCtx" as any)}</span>
            <span style={{ flex: 1 }} />
            <button className="ai-mini" onClick={() => void loadRelated()} disabled={busy || relLoading || !root || !currentFile} title={t("ai.reloadRelated" as any)}>
              <RefreshCw size={12} aria-hidden />
            </button>
          </div>
          <div className="ai-checks">
            <label className="ai-check">
              <input type="checkbox" checked={includeDiag} onChange={(e) => setIncludeDiag(e.target.checked)} />
              <span className="ai-check-label">{t("ai.includeDiag")}</span>
              <span className="ai-count">{diagnostics?.length ?? 0}</span>
            </label>
            {onGetSelection && (
              !selection ? (
                <button className="ai-attach" onClick={attachSelection} title={t("ai.attachSelHint" as any)}>
                  <Paperclip size={13} aria-hidden />{t("ai.attachSel" as any)}
                </button>
              ) : (
                <div className="ai-check-row">
                  <label className="ai-check">
                    <input type="checkbox" checked={includeSel} onChange={(e) => setIncludeSel(e.target.checked)} />
                    <span className="ai-check-label">{t("ai.includeSel" as any)} <span className="muted">({selection.text.length > 60 ? `${selection.text.slice(0, 60)}…` : selection.text})</span></span>
                  </label>
                  <button className="ai-mini" onClick={attachSelection} title={t("ai.refreshSelHint" as any)}><RefreshCw size={11} aria-hidden /></button>
                  <button className="ai-mini danger" onClick={() => setSelection(null)} title={t("ai.clearSel" as any)}>✕</button>
                </div>
              )
            )}
            {!!failures?.length && (
              <label className="ai-check">
                <input type="checkbox" checked={includeFail} onChange={(e) => setIncludeFail(e.target.checked)} />
                <span className="ai-check-label">{t("ai.attachFailures")}</span>
                <span className="ai-count bad">{failures.length}</span>
              </label>
            )}
            <label className="ai-check" title={t("ai.includeIndexHint" as any)}>
              <input type="checkbox" checked={includeIndex} onChange={(e) => setIncludeIndex(e.target.checked)} />
              <span className="ai-check-label">{t("ai.includeIndex" as any)}</span>
              <span className="ai-count">{index?.keywords.length ?? 0} · {(index?.variables.length ?? 0)}</span>
            </label>
            <label className="ai-check" title={t("ai.includeRelatedHint" as any)}>
              <input type="checkbox" checked={includeRelated} onChange={(e) => setIncludeRelated(e.target.checked)} />
              <span className="ai-check-label">{t("ai.includeRelated" as any)}</span>
              <span className="ai-count">{related?.length ?? 0}{relLoading ? "…" : ""}</span>
            </label>
            {!!related?.length && (
              <div className="ai-sub muted" dir="auto">
                {related.map((r) => r.rel.split("/").slice(-1)[0]).join(" · ")}
              </div>
            )}
            {!!projectBlock && (
              <label className="ai-check" title={t("ai.includeProjectHint" as any)}>
                <input type="checkbox" checked={includeProject} onChange={(e) => setIncludeProject(e.target.checked)} />
                <span className="ai-check-label">{t("ai.includeProject" as any)}</span>
              </label>
            )}
            {!!docsBlock && (
              <label className="ai-check">
                <input type="checkbox" checked={includeDocs} onChange={(e) => setIncludeDocs(e.target.checked)} />
                <span className="ai-check-label">{t("ai.includeDocs" as any)}</span>
              </label>
            )}
            {!!dupeBlock && (
              <label className="ai-check">
                <input type="checkbox" checked={includeDupe} onChange={(e) => setIncludeDupe(e.target.checked)} />
                <span className="ai-check-label">{t("ai.includeDupe" as any)}</span>
              </label>
            )}
            {!!flakyList.length && (
              <label className="ai-check">
                <input type="checkbox" checked={includeFlaky} onChange={(e) => setIncludeFlaky(e.target.checked)} />
                <span className="ai-check-label">{t("ai.includeFlaky" as any)}</span>
                <span className="ai-count warn">{flakyList.length}</span>
              </label>
            )}
          </div>
          {!!flakyList.length && (
            <div className="ai-fail-list">
              {flakyList.slice(0, 5).map((f) => (
                <div key={f.name} className="ai-fail-row ok" title={`${f.fails}/${f.runs} recent runs failed`}>
                  <b dir="auto">{f.name}</b>
                  <span className="muted">{t("ai.flakyRate" as any, { n: Math.round(f.rate * 100), f: f.fails, r: f.runs })}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="ai-block ai-run">
          <div className="ai-run-head">
            <i className={`ai-dot${failLoading ? "" : lastRun ? (lastRun.failed > 0 ? " bad" : " ok") : ""}`} aria-hidden />
            <span className="ai-run-title">
              {failLoading
                ? t("ai.failuresLoading" as any)
                : lastRun
                  ? t("ai.lastRun" as any, { p: lastRun.passed, f: lastRun.failed, s: lastRun.skipped })
                  : t("ai.noRuns" as any)}
            </span>
            <span style={{ flex: 1 }} />
            <button className="ai-mini" onClick={() => void loadFailures()} disabled={busy || failLoading || !root} title={t("ai.refreshFails" as any)}><RefreshCw size={11} aria-hidden /></button>
            {!!failures?.length && (
              <button className="ai-mini" onClick={() => setShowFails((s) => !s)} title={t("ai.showFailsHint" as any)}>
                {showFails ? t("ai.hideFails" as any) : t("ai.showFails" as any)} ({failures.length})
              </button>
            )}
            {!!failures?.length && onRerunFailed && lastRun && (
              <button className="primary ai-rerun" onClick={() => onRerunFailed(lastRun.xml, { suites: lastRun.suites, vars: lastRun.vars })} disabled={busy} title={t("ai.rerunFailedHint" as any)}>
                <Play size={12} aria-hidden />{t("ai.rerunFailed" as any, { n: failures.length })}
              </button>
            )}
          </div>
          {failErr && <div className="ai-err" dir="auto">{failErr}</div>}
          {lastRun && !failures?.length && !failLoading && (
            <div className="muted ai-sub">{t("ai.failuresEmpty" as any)}</div>
          )}
          {!!failures?.length && showFails && (
            <div className="ai-fail-list">
              {failures.map((f, i) => (
                <div key={`${f.suite}-${f.name}-${i}`} className="ai-fail-row" title={f.message}>
                  <b dir="auto">{f.name}</b>
                  <span className="muted">{f.suite}{f.elapsedMs ? ` · ${(f.elapsedMs / 1000).toFixed(1)}s` : ""}</span>
                  <span className="ai-fail-msg" dir="auto">{f.message.slice(0, 160)}{f.message.length > 160 ? "…" : ""}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        {/* Project context + flaky checks now live in the Context section above. */}
        <section className="ai-block">
          <div className="ai-sec-head">
            <span className="ai-sec-title">◈ {t("ai.prompts" as any)} <span className="ai-count">{prompts.length}</span></span>
            <span style={{ flex: 1 }} />
            <button className="ai-mini" onClick={() => setShowPrompts((s) => !s)} title={t("ai.promptsHint" as any)}>
              {showPrompts ? t("ai.hide" as any) : t("ai.show" as any)}
            </button>
            <button className="ai-mini" onClick={exportPrompts} disabled={!prompts.length} title={t("ai.exportPromptsHint" as any)}>⤓</button>
            <button className="ai-mini" onClick={() => promptFileRef.current?.click()} title={t("ai.importPromptsHint" as any)}>⤒</button>
            <input ref={promptFileRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={importPrompts} />
          </div>
          {showPrompts && (
            <>
              <div className="row">
                <input
                  value={promptTitle}
                  onChange={(e) => setPromptTitle(e.target.value)}
                  placeholder={t("ai.promptTitlePh" as any)}
                  style={{ flex: 1, minWidth: 0 }}
                  maxLength={80}
                />
                <button className="primary" onClick={savePrompt} disabled={busy || !prompt.trim()} title={t("ai.savePromptHint" as any)}>
                  {t("ai.savePrompt" as any)}
                </button>
              </div>
              <div className="muted" style={{ fontSize: 11 }}>{t("ai.tplVarsHint" as any)}</div>
              {!prompts.length && <div className="muted" style={{ fontSize: 11 }}>{t("ai.promptsEmpty" as any)}</div>}
              {prompts.map((p) => (
                <div key={p.id} className="ai-history-row">
                  <button className="ai-history-open" onClick={() => setPrompt(p.body)} title={p.body}>
                    <b dir="auto">{p.title}</b>
                    <span className="muted">{p.uses > 0 ? `×${p.uses} · ` : ""}{new Date(p.updated).toLocaleDateString()}</span>
                  </button>
                  <button onClick={() => runPrompt(p)} disabled={busy} title={t("ai.runPromptHint" as any)}>▶</button>
                  <button onClick={() => deletePrompt(p.id)} title={t("ai.deletePrompt" as any)} style={{ color: "var(--red)" }}>✕</button>
                </div>
              ))}
            </>
          )}
        </section>
        <section className="ai-block">
          <div className="ai-sec-head">
            <span className="ai-sec-title">⇄ {t("ai.migrateTitle" as any)}{seleniumFiles ? <span className="ai-count">{seleniumFiles.length}</span> : null}</span>
            <span style={{ flex: 1 }} />
            <button className="ai-mini" onClick={() => void scanSelenium()} disabled={busy || seleniumLoading || !root} title={t("ai.migrateScanHint" as any)}>
              {seleniumLoading ? "…" : <RefreshCw size={11} aria-hidden />}
            </button>
            {!!seleniumFiles?.length && (
              <button className="ai-mini" onClick={() => setShowMigrate((s) => !s)} title={t("ai.migrateShowHint" as any)}>
                {showMigrate ? t("ai.hide" as any) : t("ai.show" as any)}
              </button>
            )}
            {!!seleniumFiles?.length && (
              <button className="primary ai-rerun" onClick={() => void migrateAll()} disabled={busy || migrating} title={t("ai.migrateAllHint" as any)}>
                {migrating ? `${t("ai.migrating" as any)} ${migProgress}` : t("ai.migrateAll" as any)}
              </button>
            )}
            {migrating && (
              <button className="danger ai-mini" onClick={() => { migCancelRef.current = true; }} title={t("ai.stopHint" as any)}>
                {t("ai.stop" as any)}
              </button>
            )}
          </div>
          {!seleniumFiles && !seleniumLoading && (
            <div className="muted" style={{ fontSize: 11 }}>{t("ai.migrateEmpty" as any)}</div>
          )}
          {seleniumFiles && !seleniumFiles.length && (
            <div className="muted" style={{ fontSize: 11 }}>{t("ai.migrateClean" as any)}</div>
          )}
          {!!seleniumFiles?.length && showMigrate && (
            <div className="ai-fail-list">
              {seleniumFiles.map((f) => {
                const done = migResults.find((r) => r.file === f);
                const rel = f.startsWith(root) ? f.slice(root.length).replace(/^[/\\]/, "") : f;
                return (
                  <div key={f} className="ai-fail-row" title={f}>
                    <b dir="auto" style={{ overflowWrap: "anywhere" }}>{rel}</b>
                    <div className="row" style={{ marginTop: 4 }}>
                      {!done && (
                        <button
                          disabled={busy || migrating}
                          onClick={() => void (async () => {
                            setMigrating(true);
                            const r = await migrateOne(f);
                            setMigResults((prev) => [...prev.filter((x) => x.file !== f), r]);
                            setMigrating(false);
                          })()}
                          title={t("ai.migrateOneHint" as any)}
                        >
                          {t("ai.migrateOne" as any)}
                        </button>
                      )}
                      {done && !done.error && !!done.code && (
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => setPreview({ code: done.code, file: done.file, original: done.original })}
                          title={t("ai.previewHint" as any)}
                        >
                          {t("ai.preview" as any)}
                        </button>
                      )}
                      {done?.error && <span style={{ color: "var(--red)", fontSize: 11 }} dir="auto">{done.error}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="panel-card ai-chat-card">
      <div
        className="ai-chat"
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setStickBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 60);
        }}
      >
        {!msgs.length && (
          <div className="ai-empty"><span className="ai-empty-ico">✨</span><span>{t("ai.chatEmpty")}</span></div>
        )}
        {msgs.map((m, i) => (
          <div key={`${m.time}-${i}`} className={`ai-msg ai-${m.role}`}>
            <div className="ai-who">
              {m.role === "user" ? t("ai.you") : m.role === "assistant" ? t("ai.assistant") : "⚠"}
              {m.role === "assistant" && m.text ? (
                <span className="muted" style={{ fontWeight: 400, marginInlineStart: 6 }} title={t("ai.tokensHint" as any)}>
                  ~{estTokens(m.text)} {t("ai.tokens" as any)}
                </span>
              ) : null}
            </div>
            {m.role === "assistant" ? (
              <div className="md-preview" dir="auto" dangerouslySetInnerHTML={renderMd(m.text + (busy && streaming && i === msgs.length - 1 ? "\n\n▍" : ""))} />
            ) : (
              <div className="ai-text" dir="auto">{m.text}</div>
            )}
            {m.role === "assistant" && !!m.text && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={() => copyAnswer(m.text, i)} title={t("snippets.copyHint")}>
                  {copied === i ? t("snippets.copied") : t("ai.copyAnswer")}
                </button>
                {(onInsertCode || onReplaceFile || onSaveNewFile) && (
                  <button onClick={() => { setPreview({ code: codeOf(m.text) }); setSavePath(""); }} disabled={busy} title={t("ai.previewHint" as any)}>
                    {t("ai.preview" as any)}
                  </button>
                )}
                {onWriteFile && root && parseFileBlocks(m.text).length > 0 && (
                  <button
                    className="primary"
                    onClick={() => applyFileBlocks(m.text)}
                    disabled={busy}
                    title={t("ai.applyFilesHint" as any)}
                  >
                    {t("ai.applyFiles" as any, { n: parseFileBlocks(m.text).length })}
                  </button>
                )}
                {onInsertCode && (
                  <button className="primary" onClick={() => insertAnswer(m.text, i)} disabled={busy} title={t("ai.insertHint")}>
                    {inserted === i ? t("ai.inserted") : t("ai.insertCode")}
                  </button>
                )}
                <button onClick={() => forkFrom(i)} disabled={busy} title={t("ai.forkHint" as any)} style={{ fontSize: 11 }}>
                  {t("ai.fork" as any)}
                </button>
              </div>
            )}
            {m.role === "assistant" && !!m.text && !busy && i === msgs.length - 1 && (
              <div className="row" style={{ marginTop: 4 }}>
                {FOLLOW_UPS.map((f) => (
                  <button key={f.labelKey} onClick={() => ask(t(f.taskKey as any))} title={t("ai.followHint" as any)} style={{ fontSize: 11 }}>
                    {t(f.labelKey as any)}
                  </button>
                ))}
              </div>
            )}
            {m.role === "user" && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={() => editResend(i)} disabled={busy} title={t("ai.editResendHint" as any)} style={{ fontSize: 11 }}>
                  {t("ai.editResend" as any)}
                </button>
              </div>
            )}
            {m.role === "error" && (
              <div className="row" style={{ marginTop: 6 }}>
                <button onClick={retry} disabled={busy} title={t("ai.retryHint")}>{t("ai.retry")}</button>
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="muted ai-thinking" style={{ fontSize: 12, padding: "4px 2px" }}>
            {streaming ? t("ai.streaming" as any) : t("ai.thinking")} · {elapsed.toFixed(1)}s
          </div>
        )}
      </div>
      {!stickBottom && !!msgs.length && (
        <button
          className="ai-jump-latest"
          onClick={() => {
            setStickBottom(true);
            requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));
          }}
          title={t("ai.jumpLatestHint" as any)}
        >
          ↓ {t("ai.jumpLatest" as any)}
        </button>
      )}
      </div>

      <div className="panel-card ai-composer">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            historyKey(e);
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (prompt.trim()) void ask(prompt);
            }
          }}
          placeholder={t("ai.promptPh")}
          rows={3}
          style={{ width: "100%", resize: "vertical" }}
        />
        <div className="ai-budget-row" title={t("ai.budgetHint" as any)}>
          <div className="ai-budget">
            <i style={{
              width: `${Math.min(100, Math.round((promptTokens / Math.max(1, settings.ai.maxTokens)) * 100))}%`,
              background: promptTokens > settings.ai.maxTokens ? "var(--red)" : promptTokens > settings.ai.maxTokens * 0.7 ? "var(--yellow)" : "var(--green)",
            }} />
          </div>
          <span className="muted" style={{ fontSize: 11 }}>
            ~{promptTokens} / {settings.ai.maxTokens} {t("ai.tokens" as any)}
            {trimNote ? ` · ✂ ${t("ai.trimmed" as any, { n: trimNote.split(", ").length })}` : ""}
          </span>
        </div>
        {trimNote && (
          <div className="muted" style={{ fontSize: 11, marginTop: 2 }} title={trimNote}>
            ✂ {t("ai.trimmedHint" as any)}
          </div>
        )}
        <div className="row" style={{ marginTop: 6 }}>
          <span className="muted" style={{ fontSize: 11 }} title={t("ai.tokensHint" as any)}>
            {t("ai.context", { f: (currentFile || "").split("/").slice(-1)[0] || "—" } as any)} · ~{estTokens(contextBlock() + indexBlock() + relatedBlock() + failBlock() + flakyBlock())} {t("ai.tokens" as any)}{prompt ? ` · ~${promptTokens} ${t("ai.promptTokens" as any)}` : ""}
          </span>
          <span style={{ flex: 1 }} />
          {!!msgs.length && msgs.length > 6 && (
            <button onClick={() => void compactChat()} disabled={busy} title={t("ai.compactHint" as any)}>
              {t("ai.compact" as any)}
            </button>
          )}
          {active && msgs.some((m) => m.role === "assistant" && /```/.test(m.text)) && (
            <button onClick={() => exportRobot(active)} disabled={busy} title={t("ai.exportRobotHint" as any)}>
              ⤓.robot
            </button>
          )}
          {!!msgs.length && <button onClick={() => newChat()} disabled={busy} title={t("ai.clearHint")}>{t("ai.clearChat")}</button>}
          {busy ? (
            <button className="danger" onClick={stop} title={t("ai.stopHint")}>{t("ai.stop")}</button>
          ) : (
            <>
              {canRetry && <button onClick={retry} title={t("ai.retryHint")}>{t("ai.retry")}</button>}
              <button className="primary" onClick={() => prompt.trim() && ask(prompt)} disabled={!prompt.trim()}>
                {t("ai.askShort")}
              </button>
            </>
          )}
        </div>
      </div>
      {preview && (
        <div className="modal-back" onClick={() => { setPreview(null); setSavePath(""); }}>
          <div className="modal" style={{ width: 900, maxWidth: "96vw", height: "80vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 8 }}>
              <strong>{t("ai.previewTitle" as any, { f: ((preview.file ?? currentFile) || "").split("/").slice(-1)[0] || "—" })}</strong>
              <span style={{ flex: 1 }} />
              <button onClick={() => { setPreview(null); setSavePath(""); }}>{t("common.close")}</button>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <DiffEditor
                height="100%"
                theme="vs-dark"
                language="robotframework"
                original={preview.original ?? currentContent}
                modified={preview.code}
                options={{ readOnly: true, renderSideBySide: true, automaticLayout: true, minimap: { enabled: false } } as any}
              />
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <span className="muted" style={{ fontSize: 11 }} title={t("ai.tokensHint" as any)}>
                ~{estTokens(preview.code)} {t("ai.tokens" as any)}
              </span>
              {onInsertCode && (!preview.file || preview.file === currentFile) && (
                <button onClick={() => { onInsertCode(preview.code); setPreview(null); setSavePath(""); }} title={t("ai.insertHint")}>
                  {t("ai.insertAtCursor" as any)}
                </button>
              )}
              {((!preview.file && onReplaceFile && currentFile) || (preview.file && preview.file !== currentFile && onWriteFile)) && (
                <button
                  className="danger"
                  onClick={() => {
                    if (preview.file && preview.file !== currentFile) {
                      const target = preview.file;
                      const code = preview.code;
                      void confirmNative(t("ai.confirmReplaceFile" as any, { f: target.split("/").slice(-1)[0] })).then((ok) => {
                        if (!ok || !onWriteFile) return;
                        onWriteFile(target, code);
                        setPreview(null);
                        setSavePath("");
                      });
                    } else {
                      replaceFile(preview.code);
                    }
                  }}
                  title={t("ai.replaceHint" as any)}
                >
                  {t("ai.replaceFile" as any)}
                </button>
              )}
              {onSaveNewFile && (
                <>
                  <input
                    value={savePath}
                    onChange={(e) => setSavePath(e.target.value)}
                    placeholder={t("ai.savePathPh" as any)}
                    style={{ flex: 1, minWidth: 120, fontFamily: "var(--mono)", fontSize: 12 }}
                    dir="ltr"
                  />
                  <button className="primary" onClick={saveAsNew} disabled={!savePath.trim()} title={t("ai.saveAsHint" as any)}>
                    {t("ai.saveAsNew" as any)}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
