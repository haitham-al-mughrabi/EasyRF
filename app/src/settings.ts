export type AiProvider =
  | "openai" | "anthropic" | "ollama" | "custom"
  | "deepseek" | "groq" | "openrouter" | "mistral" | "lmstudio";

/** Backend only speaks ollama / openai-compatible / anthropic.
 *  Extra presets are OpenAI-compatible endpoints, sent as "custom",
 *  so no backend change is needed to add providers. */
export const AI_PRESETS: Record<AiProvider, { backend: "openai" | "anthropic" | "ollama" | "custom"; endpoint: string; model: string; label: string }> = {
  ollama: { backend: "ollama", endpoint: "http://localhost:11434", model: "llama3.1", label: "Ollama (local)" },
  openai: { backend: "openai", endpoint: "https://api.openai.com", model: "gpt-4o-mini", label: "OpenAI" },
  anthropic: { backend: "anthropic", endpoint: "https://api.anthropic.com", model: "claude-sonnet-4-20250514", label: "Anthropic" },
  deepseek: { backend: "custom", endpoint: "https://api.deepseek.com", model: "deepseek-chat", label: "DeepSeek" },
  groq: { backend: "custom", endpoint: "https://api.groq.com/openai", model: "llama-3.3-70b-versatile", label: "Groq" },
  openrouter: { backend: "custom", endpoint: "https://openrouter.ai/api", model: "meta-llama/llama-3.1-8b-instruct:free", label: "OpenRouter" },
  mistral: { backend: "custom", endpoint: "https://api.mistral.ai", model: "mistral-large-latest", label: "Mistral" },
  lmstudio: { backend: "custom", endpoint: "http://localhost:1234", model: "local-model", label: "LM Studio (local)" },
  custom: { backend: "custom", endpoint: "", model: "", label: "Custom (OpenAI-compatible)" },
};

/** Provider id stored in settings → provider id the backend understands. */
export function aiBackendFor(p: string): "openai" | "anthropic" | "ollama" | "custom" {
  return (AI_PRESETS as Record<string, { backend: "openai" | "anthropic" | "ollama" | "custom" }>)[p]?.backend
    ?? (p === "openai" || p === "anthropic" || p === "ollama" ? p : "custom");
}

export const AI_MAX_TOKENS_CHOICES = [256, 512, 1024, 2048, 4096, 8192];

export type AiSettings = {
  provider: AiProvider; model: string; endpoint: string;
  /** 0 = precise, 2 = creative. Applied to every AI call. */
  temperature: number;
  /** Cap on the answer length. */
  maxTokens: number;
  /** Render answers token-by-token (falls back to blocking when unsupported). */
  stream: boolean;
  /** Extra instructions appended to the built-in system prompt. */
  systemPrompt: string;
};

export function sanitizeAiSettings(raw: unknown): AiSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS.ai;
  const provider = typeof r.provider === "string" && (AI_PRESETS as Record<string, unknown>)[r.provider]
    ? (r.provider as AiProvider)
    : d.provider;
  const model = typeof r.model === "string" && r.model.trim() ? r.model.trim().slice(0, 200) : d.model;
  const endpoint = typeof r.endpoint === "string" ? r.endpoint.trim().slice(0, 500) : d.endpoint;
  const t = typeof r.temperature === "number" && Number.isFinite(r.temperature) ? r.temperature : d.temperature;
  const temperature = Math.round(Math.min(2, Math.max(0, t)) * 100) / 100;
  const maxTokens = typeof r.maxTokens === "number" && AI_MAX_TOKENS_CHOICES.includes(Math.round(r.maxTokens))
    ? Math.round(r.maxTokens)
    : d.maxTokens;
  const stream = typeof r.stream === "boolean" ? r.stream : d.stream;
  const systemPrompt = typeof r.systemPrompt === "string" ? r.systemPrompt.slice(0, 2000) : d.systemPrompt;
  return { provider, model, endpoint, temperature, maxTokens, stream, systemPrompt };
}

export type Theme = "dark" | "light";
/** UI theme id, e.g. "midnight" | "dracula" | ... | "daybreak". Legacy "dark"/"light" migrate. */
export type AppThemeId = string;
/** Monaco editor theme id ("auto" follows the UI theme) or "easyrf-<appId>". */
export type EditorThemeId = string;
/** Accent override: "auto" (theme default) or "#rrggbb". */
export type AccentId = string;
/** User-controlled solid colors for Custom Dark / Custom Light (key = CSS var, value = #rrggbb). */
export type CustomColors = Record<string, string>;
export type Lang = "en" | "ar";
// Display-only digit shaping. Never touches code, files or commands.
export type Numerals = "latn" | "arab";
// Display-only calendar for dates. Hijri uses the Umm al-Qura calendar.
export type CalendarKind = "gregory" | "hijri";

export type DockZone = "left" | "right" | "bottom";
export type DockOrient = "horizontal" | "vertical";
export type PanelId =
  | "explorer" | "keywords" | "ai"
  | "results" | "search" | "notes" | "kanban" | "terminal" | "git" | "filehistory" | "stats" | "problems"
  | "tags" | "bookmarks" | "snippets" | "profiles" | "imports" | "vars" | "docs" | "dupes" | "health" | "libs" | "widgets" | "datagen" | "performance"
  | "outline" | "suites" | "debug"
  | "history" | "coverage" | "env" | "db" | "trace" | "evidence" | "todos"
  | "clipboard" | "codeeditor";

export type DockLayout = {
  zones: Record<DockZone, PanelId[]>;
  active: Record<DockZone, PanelId>;
  sizes: { left: number; right: number; bottom: number };
  hidden: Record<DockZone, boolean>;
  /** Collapse the dock when interaction moves elsewhere (opt-in per dock). */
  autoHide: Record<DockZone, boolean>;
  /** Tab-strip direction per dock. `vertical` renders a VS Code-style icon activity bar. */
  orient: Record<DockZone, DockOrient>;
  /** Horizontal docks render icon-only tabs (labels in tooltips). Vertical docks are always icons-only. */
  iconsOnly: Record<DockZone, boolean>;
};

export const ALL_PANELS: PanelId[] = [
  "explorer", "keywords", "ai",
  "results", "search", "notes", "kanban", "terminal", "git", "filehistory", "stats", "problems",
  "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "performance",
  "outline", "suites", "debug",
  "history", "coverage", "env", "db", "trace", "evidence", "todos",
  "clipboard", "codeeditor",
];

export const DEFAULT_DOCK_LAYOUT: DockLayout = {
  zones: {
    left: ["explorer", "outline", "suites"],
    right: ["keywords", "ai", "debug", "codeeditor"],
    bottom: ["results", "search", "notes", "kanban", "terminal", "git", "filehistory", "stats", "problems", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "performance", "history", "coverage", "env", "db", "trace", "evidence", "todos", "clipboard"],
  },
  active: { left: "explorer", right: "keywords", bottom: "results" },
  sizes: { left: 284, right: 348, bottom: 238 },
  hidden: { left: false, right: false, bottom: false },
  autoHide: { left: false, right: false, bottom: false },
  orient: { left: "vertical", right: "vertical", bottom: "horizontal" },
  iconsOnly: { left: false, right: false, bottom: false },
};

// Persona presets: one-click dock layouts for the panels tab.
// Writer = authoring keywords/tests, Runner = executing + triage,
// Reviewer = quality + traceability. Applied via Settings → Panels.
export const LAYOUT_PRESETS: { id: string; zones: Record<DockZone, PanelId[]>; active: Record<DockZone, PanelId> }[] = [
  {
    id: "writer",
    zones: {
      left: ["explorer", "outline"],
      right: ["keywords", "vars", "snippets", "ai"],
      bottom: ["problems", "search", "docs", "imports", "results", "notes", "kanban", "terminal", "git", "filehistory", "stats", "tags", "bookmarks", "profiles", "dupes", "health", "libs", "widgets", "datagen", "performance", "suites", "debug", "history", "coverage", "env", "db", "trace", "evidence", "todos", "clipboard"],
    },
    active: { left: "explorer", right: "keywords", bottom: "problems" },
  },
  {
    id: "runner",
    zones: {
      left: ["explorer", "suites"],
      right: ["debug", "history", "env", "profiles", "ai"],
      bottom: ["results", "terminal", "evidence", "coverage", "performance", "problems", "search", "notes", "kanban", "git", "filehistory", "stats", "tags", "bookmarks", "snippets", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "outline", "keywords", "db", "trace", "todos", "clipboard"],
    },
    active: { left: "suites", right: "history", bottom: "results" },
  },
  {
    id: "reviewer",
    zones: {
      left: ["explorer", "trace"],
      right: ["coverage", "health", "todos", "git"],
      bottom: ["problems", "dupes", "docs", "stats", "history", "evidence", "results", "search", "notes", "kanban", "terminal", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "libs", "widgets", "datagen", "performance", "outline", "suites", "debug", "env", "db", "keywords", "ai", "filehistory", "clipboard"],
    },
    active: { left: "trace", right: "coverage", bottom: "problems" },
  },
];

const clampSize = (v: unknown, lo: number, hi: number, fb: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fb;

export function sanitizeDockLayout(raw: unknown): DockLayout {
  const zones: Record<DockZone, PanelId[]> = { left: [], right: [], bottom: [] };
  const seen = new Set<PanelId>();
  const r = (raw ?? {}) as Partial<DockLayout>;
  for (const z of ["left", "right", "bottom"] as DockZone[]) {
    const list = Array.isArray((r.zones as any)?.[z]) ? (r.zones as any)[z] as unknown[] : [];
    for (const p of list) {
      if (typeof p === "string" && (ALL_PANELS as string[]).includes(p) && !seen.has(p as PanelId)) {
        seen.add(p as PanelId);
        zones[z].push(p as PanelId);
      }
    }
  }
  // Every panel must live in exactly one zone (append missing to their default home).
  for (const p of ALL_PANELS) {
    if (!seen.has(p)) {
      const home = (Object.keys(DEFAULT_DOCK_LAYOUT.zones) as DockZone[])
        .find((z) => DEFAULT_DOCK_LAYOUT.zones[z].includes(p)) ?? "bottom";
      zones[home].push(p);
    }
  }
  const active = { ...DEFAULT_DOCK_LAYOUT.active, ...((r.active ?? {}) as Partial<Record<DockZone, PanelId>>) };
  for (const z of ["left", "right", "bottom"] as DockZone[]) {
    if (!zones[z].includes(active[z])) active[z] = zones[z][0] ?? DEFAULT_DOCK_LAYOUT.active[z];
  }
  const sizes = {
    left: clampSize((r.sizes as any)?.left, 180, 720, DEFAULT_DOCK_LAYOUT.sizes.left),
    right: clampSize((r.sizes as any)?.right, 180, 720, DEFAULT_DOCK_LAYOUT.sizes.right),
    bottom: clampSize((r.sizes as any)?.bottom, 120, 640, DEFAULT_DOCK_LAYOUT.sizes.bottom),
  };
  const hidden = {
    left: (r.hidden as any)?.left === true,
    right: (r.hidden as any)?.right === true,
    bottom: (r.hidden as any)?.bottom === true,
  };
  const autoHide = {
    left: (r.autoHide as any)?.left === true,
    right: (r.autoHide as any)?.right === true,
    bottom: (r.autoHide as any)?.bottom === true,
  };
  const orient = {
    left: (r.orient as any)?.left === "vertical" ? "vertical" : (r.orient as any)?.left === "horizontal" ? "horizontal" : DEFAULT_DOCK_LAYOUT.orient.left,
    right: (r.orient as any)?.right === "vertical" ? "vertical" : (r.orient as any)?.right === "horizontal" ? "horizontal" : DEFAULT_DOCK_LAYOUT.orient.right,
    bottom: (r.orient as any)?.bottom === "vertical" ? "vertical" : "horizontal",
  } as Record<DockZone, DockOrient>;
  const iconsOnly = {
    left: (r.iconsOnly as any)?.left === true,
    right: (r.iconsOnly as any)?.right === true,
    bottom: (r.iconsOnly as any)?.bottom === true,
  };
  return { zones, active, sizes, hidden, autoHide, orient, iconsOnly };
}

export type StatusBarSettings = {
  showDate: boolean;
  showTime: boolean;
  showWeekday: boolean;
  showSeconds: boolean;
  showTimer: boolean;
  showStopwatch: boolean;
  use24Hour: boolean;
};

/** Toast stack position. */
export type ToastPosition =
  | "top-left" | "top-right" | "bottom-left" | "bottom-right" | "top-center" | "bottom-center";
/** Toast visual style. */
export type ToastDesign =
  | "glass" | "solid" | "outline"
  | "pill" | "filled" | "minimal" | "neon" | "soft"
  | "rail" | "banner" | "center" | "compact" | "titled"
  | "panel" | "mono" | "underline" | "striped" | "ghost";
/** Toast notification preferences (this machine). */
export type NotificationSettings = {
  position: ToastPosition;
  /** Auto-dismiss delay in ms (1500–10000). Errors stay 1.5× longer. */
  durationMs: number;
  design: ToastDesign;
  /** Quiet mode: suppress toast popups (errors can still break through). */
  quiet: boolean;
  /** When quiet, errors still show a popup. */
  quietAllowErrors: boolean;
  /** Max persisted notification-center entries (20–200). */
  historyLimit: number;
};
/** Toast severity. */
export type ToastKind = "success" | "error" | "info" | "warning";

/** File-explorer icon pack id (see icons.ts). "none" hides icons. */
export type IconPackId = string;

/** Performance monitoring preferences (this machine). Controls the
 *  Performance panel sampling cost and the status-bar mini readout. */
export type PerformanceSettings = {
  /** Master switch: when off the Performance panel shows a paused state and no timers run. */
  enabled: boolean;
  /** Live re-sample on an interval. Off = manual Refresh only (cheapest). */
  autoRefresh: boolean;
  /** Sampling interval in ms (1000–10000). */
  refreshMs: number;
  /** Sparkline history length (10–120 points). */
  historyLen: number;
  /** Show a tiny heap/DOM readout in the status bar. */
  showInStatusbar: boolean;
  /** Include project disk usage (walks the project dir, capped) in samples. */
  includeProjectSize: boolean;
  /** Include OS CPU/RAM + live process list (python/robot/pabot/…) in samples. */
  includeProcesses: boolean;
  /** Low-overhead mode: skips FPS probing + resource-entry scans. */
  lowOverhead: boolean;
};

export type FolderViewSettings = {
  /** Master switch: double-clicking a folder opens the manager view. */
  enabled: boolean;
  /** Root-relative path column in each row. */
  showPaths: boolean;
  /** Item counts (badges, totals, "N items" labels). */
  showCounts: boolean;
  /** Clickable subfolder chips under each folder row. */
  showSubfolders: boolean;
  /** Fast hover preview cards (200ms). Off = native tooltips. */
  hoverPreview: boolean;
  /** Row checkboxes + bulk delete bar. */
  multiSelect: boolean;
  /** Allow switching to the grid layout. */
  allowGrid: boolean;
  /** Sort control (name/size/date). Off = server order. */
  sorting: boolean;
  /** New file / new folder buttons (header, rows, empty state). */
  quickCreate: boolean;
  /** Show dotfiles (.*). Off hides them from the listing. */
  showHidden: boolean;
  /** "Open with system app" row action. */
  systemOpen: boolean;
  /** "Details" row action (opens the file details dialog). */
  details: boolean;
  /** Preferred layout. */
  defaultView: "list" | "grid" | "details";
  /** Preferred sort key. */
  sortKey: "name" | "size" | "modified";
  /** Preferred sort direction. */
  sortDesc: boolean;
};

import type { ShortcutMap } from "./shortcuts";
import { DEFAULT_SHORTCUTS, sanitizeShortcutMap } from "./shortcuts";

/** Terminal feature toggles (this machine). Every terminal enhancement
 *  ships behind one of these so it can be turned on/off individually. */
export type TerminalSettings = {
  /** file.robot:12 in output opens the editor at that line. */
  links: boolean;
  /** Render ANSI SGR colors instead of stripping them. */
  ansiColors: boolean;
  /** Git branch + dirty dot + last exit code chips in the prompt. */
  richPrompt: boolean;
  /** Ctrl+F find bar with highlight + jump. */
  findBar: boolean;
  /** Ctrl+R reverse history search. */
  historySearch: boolean;
  /** Auto duration pill per finished command. */
  autoTiming: boolean;
  /** Accent dot on background tabs with new output. */
  unreadDots: boolean;
  /** [HH:MM:SS] prefix on command echo lines. */
  timestamps: boolean;
  /** Wrap long output lines (off = horizontal scroll). */
  wordWrap: boolean;
  /** Ctrl+= / Ctrl+- / Ctrl+0 font zoom. */
  fontShortcuts: boolean;
  /** Fish-style ghost suggestion from history (Tab/→ accepts). */
  ghostText: boolean;
  /** Gutter line numbers on scrollback output. */
  lineNumbers: boolean;
  /** Jump-to-bottom pill when scrolled up and output grows. */
  scrollPill: boolean;
  /** Drop a file/folder onto the prompt to insert its project path. */
  dropPath: boolean;
  /** Alt+Up/Down cycles panes and focuses the prompt. */
  paneKeys: boolean;
  /** Flash the pane when a slow command (>10s) finishes. */
  flashDone: boolean;
  /** Collapse runs of 3+ blank output lines. */
  compactOutput: boolean;
  /** Linkify bare file paths too (no :line required). */
  linksBare: boolean;
  /** Linkify http(s) URLs (open externally). */
  linksUrls: boolean;
  /** Funnel button in the find bar: show only matching lines. */
  filterOutput: boolean;
  /** New split panes start in the focused pane's folder. */
  splitInheritCwd: boolean;
  /** Maximize/restore button on split panes. */
  paneZoom: boolean;
  /** Ctrl+D on an empty prompt closes the pane/tab (like q). */
  eofClose: boolean;
  /** Keep unsubmitted prompt input across reloads. */
  keepDraft: boolean;
  /** Ticking seconds next to "running" while a command runs. */
  liveElapsed: boolean;
  /** Clear the pane before robot runs (rn/test/rerun/…). */
  clearBeforeRun: boolean;
  /** Confirm before wiping non-empty output (clear/reset). */
  confirmClear: boolean;
  /** Kept transcript lines per pane (100–2000). */
  scrollback: number;
  /** Slow-command threshold in seconds for flash + beep (1–300). */
  slowSeconds: number;
  /** Submitting a command also runs it in the term's other idle panes. */
  linkInput: boolean;
  /** Clicking a pane body focuses its prompt. */
  clickFocus: boolean;
  /** Clicking a folder pill copies the full path. */
  copyCwd: boolean;
  /** Show the running command in headers and tab tooltips. */
  runningCmd: boolean;
  /** Alt+PgUp/PgDn jumps between command echoes. */
  jumpEcho: boolean;
  /** Alt+. inserts the last arg of the previous command. */
  yankArg: boolean;
  /** Ctrl+U / Ctrl+K line editing in the prompt. */
  emacsKeys: boolean;
  /** Red border on panes whose last command failed. */
  failBorder: boolean;
  /** Focus the prompt when switching tabs/panes. */
  focusOnSwitch: boolean;
  /** Flash red on any failed command (not just slow ones). */
  flashError: boolean;
  /** Un-renamed tabs follow the focused pane's folder. */
  autoTabCwd: boolean;
  /** Confirm closing tabs/panes with a running command. */
  confirmBusyClose: boolean;
  /** Beep when a slow (>10s) command finishes. */
  bellDone: boolean;
  /** Collapse runs of 3+ identical output lines. */
  dedupLines: boolean;
  /** Collapse older command blocks, keep the latest open. */
  foldOld: boolean;
  /** Sticky header showing the command you're scrolled into. */
  stickEcho: boolean;
  /** Append ✓/✗ (+duration) to the echo line when a command finishes. */
  echoStatus: boolean;
  /** Dedupe repeated commands in history (off keeps every run). */
  histDedupe: boolean;
  /** Tab-completes project-relative file paths. */
  pathComplete: boolean;
  /** Auto-copy text selections to the clipboard. */
  copyOnSelect: boolean;
  /** Confirm before opening http(s) links externally. */
  confirmUrl: boolean;
  /** Keep failed command blocks expanded when folding. */
  expandErrors: boolean;
  /** Right-click menu on output (copy / find / clear). */
  ctxMenu: boolean;
  /** `re:` prefix enables regex in find. */
  findRegex: boolean;
  /** Jump to the first failure line when a command fails. */
  jumpToError: boolean;
  /** Auto-contrast ANSI colors on light terminal backgrounds. */
  ansiContrast: boolean;
  /** Confirm closing the window while a command runs. */
  confirmWindowClose: boolean;
};

export const DEFAULT_TERMINAL_SETTINGS: TerminalSettings = {
  links: true,
  ansiColors: true,
  richPrompt: true,
  findBar: true,
  historySearch: true,
  autoTiming: true,
  unreadDots: true,
  timestamps: false,
  wordWrap: true,
  fontShortcuts: true,
  ghostText: true,
  lineNumbers: false,
  scrollPill: true,
  dropPath: true,
  paneKeys: true,
  flashDone: true,
  compactOutput: false,
  linksBare: false,
  linksUrls: true,
  filterOutput: true,
  splitInheritCwd: true,
  paneZoom: true,
  eofClose: true,
  keepDraft: true,
  liveElapsed: true,
  clearBeforeRun: false,
  confirmClear: true,
  scrollback: 1000,
  slowSeconds: 10,
  linkInput: false,
  clickFocus: true,
  copyCwd: true,
  runningCmd: true,
  jumpEcho: true,
  yankArg: true,
  emacsKeys: true,
  failBorder: true,
  autoTabCwd: true,
  confirmBusyClose: true,
  bellDone: false,
  dedupLines: false,
  focusOnSwitch: true,
  flashError: true,
  foldOld: false,
  stickEcho: true,
  echoStatus: true,
  histDedupe: true,
  pathComplete: true,
  copyOnSelect: false,
  confirmUrl: false,
  expandErrors: true,
  ctxMenu: true,
  findRegex: false,
  jumpToError: false,
  ansiContrast: true,
  confirmWindowClose: true,
};

export function sanitizeTerminalSettings(raw: unknown): TerminalSettings {
  const r = (raw ?? {}) as Partial<TerminalSettings>;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  const d = DEFAULT_TERMINAL_SETTINGS;
  return {
    links: bool(r.links, d.links),
    ansiColors: bool(r.ansiColors, d.ansiColors),
    richPrompt: bool(r.richPrompt, d.richPrompt),
    findBar: bool(r.findBar, d.findBar),
    historySearch: bool(r.historySearch, d.historySearch),
    autoTiming: bool(r.autoTiming, d.autoTiming),
    unreadDots: bool(r.unreadDots, d.unreadDots),
    timestamps: bool(r.timestamps, d.timestamps),
    wordWrap: bool(r.wordWrap, d.wordWrap),
    fontShortcuts: bool(r.fontShortcuts, d.fontShortcuts),
    ghostText: bool(r.ghostText, d.ghostText),
    lineNumbers: bool(r.lineNumbers, d.lineNumbers),
    scrollPill: bool(r.scrollPill, d.scrollPill),
    dropPath: bool(r.dropPath, d.dropPath),
    paneKeys: bool(r.paneKeys, d.paneKeys),
    flashDone: bool(r.flashDone, d.flashDone),
    compactOutput: bool(r.compactOutput, d.compactOutput),
    linksBare: bool(r.linksBare, d.linksBare),
    linksUrls: bool(r.linksUrls, d.linksUrls),
    filterOutput: bool(r.filterOutput, d.filterOutput),
    splitInheritCwd: bool(r.splitInheritCwd, d.splitInheritCwd),
    paneZoom: bool(r.paneZoom, d.paneZoom),
    eofClose: bool(r.eofClose, d.eofClose),
    keepDraft: bool(r.keepDraft, d.keepDraft),
    liveElapsed: bool(r.liveElapsed, d.liveElapsed),
    clearBeforeRun: bool(r.clearBeforeRun, d.clearBeforeRun),
    confirmClear: bool(r.confirmClear, d.confirmClear),
    scrollback: typeof r.scrollback === "number" && Number.isFinite(r.scrollback)
      ? Math.min(2000, Math.max(100, Math.round(r.scrollback)))
      : d.scrollback,
    slowSeconds: typeof r.slowSeconds === "number" && Number.isFinite(r.slowSeconds)
      ? Math.min(300, Math.max(1, Math.round(r.slowSeconds)))
      : d.slowSeconds,
    linkInput: bool(r.linkInput, d.linkInput),
    clickFocus: bool(r.clickFocus, d.clickFocus),
    copyCwd: bool(r.copyCwd, d.copyCwd),
    runningCmd: bool(r.runningCmd, d.runningCmd),
    jumpEcho: bool(r.jumpEcho, d.jumpEcho),
    yankArg: bool(r.yankArg, d.yankArg),
    emacsKeys: bool(r.emacsKeys, d.emacsKeys),
    failBorder: bool(r.failBorder, d.failBorder),
    autoTabCwd: bool(r.autoTabCwd, d.autoTabCwd),
    confirmBusyClose: bool(r.confirmBusyClose, d.confirmBusyClose),
    bellDone: bool(r.bellDone, d.bellDone),
    dedupLines: bool(r.dedupLines, d.dedupLines),
    focusOnSwitch: bool(r.focusOnSwitch, d.focusOnSwitch),
    flashError: bool(r.flashError, d.flashError),
    foldOld: bool(r.foldOld, d.foldOld),
    stickEcho: bool(r.stickEcho, d.stickEcho),
    echoStatus: bool(r.echoStatus, d.echoStatus),
    histDedupe: bool(r.histDedupe, d.histDedupe),
    pathComplete: bool(r.pathComplete, d.pathComplete),
    copyOnSelect: bool(r.copyOnSelect, d.copyOnSelect),
    confirmUrl: bool(r.confirmUrl, d.confirmUrl),
    expandErrors: bool(r.expandErrors, d.expandErrors),
    ctxMenu: bool(r.ctxMenu, d.ctxMenu),
    findRegex: bool(r.findRegex, d.findRegex),
    jumpToError: bool(r.jumpToError, d.jumpToError),
    ansiContrast: bool(r.ansiContrast, d.ansiContrast),
    confirmWindowClose: bool(r.confirmWindowClose, d.confirmWindowClose),
  };
}

export type EditorSettings = {
  fontSize: number;
  fontFamily: string;
  lineHeight: number;
  cursorStyle: "line" | "block" | "underline" | "line-thin" | "block-outline" | "underline-thin";
  cursorBlinking: "blink" | "smooth" | "phase" | "expand" | "solid";
  wordWrap: boolean;
  minimap: boolean;
  spellcheck: boolean;
  completion: boolean;
  completionArgs: boolean;
  autoImport: boolean;
  inlayHints: boolean;
  customWords: string[];
  formatOnSave: boolean;
  trimTrailingWhitespace: boolean;
  mouseWheelZoom: boolean;
  renderWhitespace: "none" | "boundary" | "selection" | "trailing" | "all";
  rulers: number[];
  glyphMargin: boolean;
  codeLens: boolean;
  errorLens: boolean;
  fontLigatures: boolean;
  stickyScroll: boolean;
  bracketColorization: boolean;
  indentGuides: boolean;
  tabSize: number;
  insertSpaces: boolean;
  trimAutoWhitespace: boolean;
  smoothScrolling: boolean;
  lineNumbers: "on" | "off" | "relative" | "interval";
  inlineCompletions: boolean;
  colorPreview: boolean;
  autoCloseEnd: boolean;
  /** RF-aware Enter: continue `...` without trailing spaces, new steps keep
   *  block indent, empty `...` dedents. OFF = plain Monaco newline. */
  smartEnter: boolean;
  alignOnSave: boolean;
  cellNavOnTab: boolean;
  semanticHighlight: boolean;
  vimMode: boolean;
  trustedWorkspace: boolean;
  formatter: "builtin" | "robotidy" | "robocop";
  perLangTabSize: boolean;
  /** Apply matching root .editorconfig indent/trim overrides per file (never persisted). */
  useEditorconfig: boolean;
  unicodeHighlight: boolean;
  blameLens: boolean;
  coverageLens: boolean;
  flakyLens: boolean;
  dryRunLint: boolean;
  dropPaste: boolean;
  keywordTiming: boolean;
  docPreview: boolean;
  tagLens: boolean;
  locatorLens: boolean;
  // ---- Code Editor master switches (every feature can be turned off) ----
  /** Hover docs on keywords/variables/settings. No hover popups when off. */
  hover: boolean;
  /** Parameter hints while typing `Keyword  arg`. Needs completion index. */
  signatureHelp: boolean;
  /** Outline / breadcrumbs / Cmd+Shift+O symbols (sections, tests, keywords, vars). */
  documentSymbols: boolean;
  /** Cmd+T workspace symbols (keywords + variables across files). Needs index. */
  workspaceSymbols: boolean;
  /** Code folding for sections, test/keyword blocks and FOR/IF/TRY..END. */
  folding: boolean;
  /** Expand selection: variable -> cell -> line -> control block -> test/keyword. */
  selectionRanges: boolean;
  /** Highlight same variable/keyword + matching FOR/IF <-> END under cursor. */
  codeHighlights: boolean;
  /** F12 / Ctrl+Click jump for keywords, variables and import paths. */
  definition: boolean;
  /** Shift+F12 same-file references peek. Project-wide Find Usages modal still works. */
  references: boolean;
  /** Incoming (who calls this) / outgoing (what does this call) hierarchy. */
  callHierarchy: boolean;
  /** F2 inline rename in current file. Cross-file rename modal still works. */
  renameProvider: boolean;
  /** Lightbulb: import missing Resource/Variables for keyword/variable under cursor. */
  quickfixImports: boolean;
  /** Lightbulb: append missing `${args}` placeholders for too-few-args. Needs diagnostics. */
  quickfixArgs: boolean;
  /** Lightbulb: Title Case headers + snake_case variables. Needs lightbulb. */
  quickfixNaming: boolean;
  /** Lightbulb: insert missing END + modernize deprecated loop/tags syntax. Needs diagnostics. */
  quickfixStructure: boolean;
  /** Lightbulb: create `keyword` stub for Unknown keyword. Needs diagnostics. */
  quickfixCreateKeyword: boolean;
  /** Lightbulb: remove unused `Resource` import line. Needs diagnostics. */
  quickfixRemoveUnused: boolean;
  /** Lightbulb: Take Ours / Theirs / Both for `<<<<<<<` merge conflicts. Needs conflictMarkers. */
  quickfixMerge: boolean;
  /** Lightbulb: Fix spelling `word -> suggestion`. Needs spellcheck. */
  quickfixSpelling: boolean;
  /** Document formatting provider (Format Document). Safe trim/de-tab/section normalize. */
  formatDocument: boolean;
  /** Range formatting provider (Format Selection). Trims/de-tabs selected lines. */
  formatRange: boolean;
  /** Format while typing (Monaco formatOnType). */
  formatOnType: boolean;
  /** Format pasted text (Monaco formatOnPaste). */
  formatOnPaste: boolean;
  /** Auto-indent new lines (full RF-aware indent). */
  autoIndent: boolean;
  /** Auto-close `()[]{}` brackets. */
  autoClosingBrackets: boolean;
  /** Auto-close `""''` quotes. */
  autoClosingQuotes: boolean;
  /** Surround selection with brackets/quotes when typing opener. */
  autoSurround: boolean;
  /** Tab accepts the completion widget (otherwise Tab always indents/moves cell). */
  tabCompletion: boolean;
  /** Highlight + jump to matching bracket. */
  matchBrackets: boolean;
  /** Monaco word occurrences (single-file). Distinct from RF codeHighlights above. */
  occurrencesHighlight: boolean;
  /** Lightbulb widget (master UI for ALL quickfixes). Off hides 💡 even if fixes are on. */
  lightbulb: boolean;
  /** Grouped right-click menu (Navigate/Refactor/Data/Run/Cells/Surround/New/View). */
  contextMenu: boolean;
  /** Master switch for custom RF action commands (cell/block/refactor actions). */
  rfActions: boolean;
  /** Master switch for data-file actions (JSON/YAML/CSV/Markdown/Docker/...). */
  dataActions: boolean;
  /** Copy as rich text with syntax colors. Plain text when off. */
  copyWithSyntaxHighlighting: boolean;
  /** Column/box selection (Alt+drag + Shift+Alt+arrows). */
  columnSelection: boolean;
  /** Alt+Click multi-cursor. */
  multiCursor: boolean;
  /** Highlight the active line. */
  renderLineHighlight: boolean;
  /** Smooth caret animation. */
  cursorSmoothCaret: boolean;
  /** Show suggestion widget while typing. Master for all completions UI. */
  quickSuggestions: boolean;
  /** Trigger completions on `space $ { @ & % [ * . :`. Off = only Ctrl+Space. */
  suggestOnTrigger: boolean;
  /** Word-based suggestions for non-RF files (Python/YAML/...). RF stays off to avoid dupes. */
  wordBasedSuggestions: boolean;
  /** Completion details pane + inline details. */
  suggestPreview: boolean;
  /** CodeLens: `▶ Run` above each Test/Task. Needs codeLens. */
  codeLensTests: boolean;
  /** CodeLens: `N refs • ▶ Run` above each Keyword + tag/locator lenses below. Needs codeLens. */
  codeLensKeywords: boolean;
  /** Test gutter: ✓/✗ + elapsed in glyph margin + overview ruler. Needs glyphMargin. */
  testGutter: boolean;
  /** SCM gutter: green/blue/red added/modified/deleted vs HEAD. Needs git repo + glyphMargin. */
  scmGutter: boolean;
  /** Subtle background on the test/keyword block under the cursor. */
  currentBlockHighlight: boolean;
  /** Standout color for TODO/FIXME/XXX/HACK/NOTE/BUG in comments. */
  todoHighlight: boolean;
  /** Master RF diagnostics (unknown keyword, arg counts, unclosed blocks, bad settings). Off = no `rf` squiggles; ErrorLens/quickfixes that depend on them go quiet too. */
  diagnostics: boolean;
  /** Layer rules (`Generic->Pages->Modules`, `Calls->Actions`) as `layer` squiggles. */
  layerValidation: boolean;
  /** Unused `${var}` in *** Variables *** as hints. */
  unusedVariables: boolean;
  /** Breakpoint gutter (red dots) + Alt+Click to toggle + F9. Needs glyphMargin. */
  breakpointGutter: boolean;
  /** Bookmark gutter (◆) from Bookmarks panel. Needs glyphMargin. */
  bookmarkGutter: boolean;
  /** Merge-conflict markers + whole-line/gutter highlight for `<<<<<<<`. */
  conflictMarkers: boolean;
  /** Inlay: `${VAR} -> = value`. Needs inlayHints. */
  inlayVariables: boolean;
  /** Inlay: `keyword  arg -> expected arg name`. Needs inlayHints. */
  inlayArgs: boolean;
  /** Completions: workspace keywords + variables (your project index). Needs completion. */
  completionWorkspace: boolean;
  /** Completions: BuiltIn/Collections/String/DateTime/OS stdlib. Needs completion. */
  completionStdlib: boolean;
  /** Completions: Browser (Playwright) + API (Requests) keywords. Needs completion. */
  completionBrowserApi: boolean;
  /** Completions: sections, settings, tags, control (FOR/IF/TRY), BDD, END, Alias.Keyword, scope=, timeouts, robot: tags. Needs completion. */
  completionRobot: boolean;
  /** Completions: RF + JS snippets. Needs completion. */
  completionSnippets: boolean;
  /** Completions: JS keywords/globals/members inside Evaluate JavaScript + fallback. Needs completion. */
  completionJs: boolean;
  /** Completions: `Resource`/`Variables` file paths + `Library` names. Needs completion. */
  completionPaths: boolean;
  /** Auto re-measure editor when splits resize. Off may clip editor in splits. */
  automaticLayout: boolean;
  /** Skip expensive features on huge files to keep typing fast. */
  largeFileOptimizations: boolean;
  /** Allow scrolling one screen past the last line. */
  scrollBeyondLastLine: boolean;
  /** Only highlight active line when editor is focused. Off = highlight even when unfocused (needs renderLineHighlight). */
  renderLineHighlightOnlyWhenFocus: boolean;
  /** Hide cursor position dot in overview ruler. Off = show it. */
  hideCursorInOverviewRuler: boolean;
  /** Right-side overview ruler (errors, git, tests, breakpoints). Off hides all ruler annotations. */
  overviewRuler: boolean;
  /** Scrollbar shadows. Visual only. */
  scrollbarShadows: boolean;
  /** 8px top padding inside editor. Off = text starts at very top. */
  editorPadding: boolean;
  /** Keep suggest/hover widgets inside split panes. Off may clip popups in splits. */
  fixedOverflowWidgets: boolean;
  /** Screen-reader support (auto/off). Off is faster but breaks screen readers. */
  accessibilitySupport: boolean;
  /** Guess indent from file content. On overrides Tab size / Insert spaces. */
  detectIndentation: boolean;
  // ---- Power editing (Round 3): every feature below has its own on/off switch ----
  /** Sticky Section > Test/Keyword > FOR/IF breadcrumb bar above the editor. Click jumps. */
  breadcrumbBar: boolean;
  /** Duplicate/move/join/delete/sort line actions (palette + context menu). */
  lineOperations: boolean;
  /** Ctrl+/ toggles `#` line comments for RF/Python. */
  commentToggle: boolean;
  /** Auto-align RF cells of the current block after Tab/Enter (safe whitespace-only, ≤3 lines) + Align Now action. */
  alignLive: boolean;
  /** UPPER/lower/snake/kebab, wrap ${}/quotes, insert UUID/timestamp. */
  textTransforms: boolean;
  /** Ctrl+M jump between FOR/IF/TRY/GROUP and its END. */
  controlJump: boolean;
  /** Fold All Tests / Fold All Keywords / Unfold All actions. */
  foldingActions: boolean;
  /** F8 / Shift+F8 jumps to next/prev marker (rf/dry/layer/conflict/spell). */
  problemNavigation: boolean;
  /** Ctrl+D next, Ctrl+Shift+L all, Alt+Shift+Up/Down cursors. */
  multiCursorPower: boolean;
  /** Ctrl+= / Ctrl+- / Ctrl+0 editor font zoom. */
  zoomControls: boolean;
  /** Hide docks + center editor (distraction-free). Esc or toggle exits. */
  zenMode: boolean;
  /** Typing `${` auto-closes `}` and Tab jumps past it; wraps selection. */
  autoCloseVariable: boolean;
  /** Alt+N / Alt+P jumps between ◆ bookmarks (all projects, sorted). */
  bookmarkNavigation: boolean;
  /** Subtle highlight + hover on lines longer than your Rulers. */
  longLineHighlight: boolean;
  /** On explicit save: collapse 3+ blank lines to one, ensure single trailing newline. */
  saveCleanupPlus: boolean;
  /** Reorder *** sections *** to canonical order via palette/context. */
  sortSections: boolean;
  /** Keep cursor vertically centered while typing. */
  typewriterMode: boolean;
  /** Copy `File.Keyword` / test name for reports. */
  copyQualifiedName: boolean;
  /** Insert FOR/IF/TRY/WHILE/GROUP skeletons with Tab stops. */
  skeletonSnippets: boolean;
  /** Show `Keyword(arg1, arg2)` for call under cursor in the top bar. */
  signatureStatus: boolean;
  /** Select enclosing Test/Keyword block (Ctrl+Shift+A). */
  selectBlock: boolean;
  /** Auto-collapse *** Settings/Variables/Comments *** on file open. */
  autoFoldOnOpen: boolean;
  /** Brighter active indent + bracket-pair guides at cursor. */
  activeIndentHighlight: boolean;
  /** Keep N lines visible around cursor (0 = off, max 10). */
  cursorSurroundLines: number;
  /** Alt+Left/Right jumps through cursor history across files. */
  navigateHistory: boolean;
  /** Dedupe + drop unused imports on explicit save (default OFF). */
  organizeImportsOnSave: boolean;
  /** Seed find widget from selection. */
  findSeedWithSelection: boolean;
  /** Wrap-around find (loop). */
  findLoop: boolean;
  /** Extend color picker beyond #hex to rgb()/rgba()/hsl(). */
  colorPreviewExtended: boolean;
  /** Render control characters visibly (default OFF). */
  showControlChars: boolean;
  /** Alphabetize Resource/Library/Variables import lines. */
  sortImports: boolean;
  /** Minimap zoom level 1-3 (default 1). */
  minimapScale: number;
  /** Max pinned sticky headers 1-10 (default 5). */
  stickyMaxLines: number;
  /** Wrap at fixed column via bounded mode; 0 = viewport (current). */
  wordWrapColumn: number;
  /** Bracket-pair guides switch (default ON, needs Indent guides). */
  bracketPairGuides: boolean;
  /** Alt+PgUp/PgDn jumps between *** section *** headers. */
  sectionJump: boolean;
  /** Palette/menu action placing a cursor at each selected line end. */
  multiCursorLineEnds: boolean;
  /** Dim all lines outside the current Test/Keyword block (default OFF). */
  focusBlockDim: boolean;
  /** Save-time cleanup replacing NBSP/ZWSP/RTL marks (default OFF). */
  unicodeNormalizeOnSave: boolean;
  /** Convert leading tabs<->spaces at current tabSize. */
  convertIndentation: boolean;
  /** Backspace deletes the matching closer. */
  autoClosingDelete: "always" | "auto" | "never";
  /** Typing over a closer skips it. */
  autoClosingOvertype: "always" | "auto" | "never";
  /** Hover popup delay in ms (0-2000). */
  hoverDelay: number;
  /** Which suggestion is pre-selected. */
  suggestSelection: "first" | "recentlyUsed" | "recentlyUsedByPrefix";
  /** Auto-search inside a multi-line selection. */
  findAutoFindInSelection: "never" | "multiline" | "always";
  /** Folding chevrons always visible or on hover. */
  foldingShowControls: "always" | "mouseover";
  /** Max chars for inlay values (10-200). */
  inlayMaxLength: number;
  /** Remove duplicate lines action. */
  dedupeLines: boolean;
  /** +1/-1 number actions. */
  numberIncrement: boolean;
  /** F7/Shift+F7 test jump. */
  testJump: boolean;
  /** LF/CRLF convert actions. */
  lineEndingConvert: boolean;
  /** Minimap on the right or left. */
  minimapSide: "right" | "left";
  /** Longest line shown in the minimap (50-300). */
  minimapMaxColumn: number;
  /** Extra character tracking in px (0-10). */
  letterSpacing: number;
  /** Editor font weight. */
  fontWeight: "normal" | "bold";
  /** Shade all matches of the current selection. */
  selectionHighlight: boolean;
  /** Emphasize the hovered fold range. */
  foldingHighlight: boolean;
  /** Underline URLs/autolinks. */
  editorLinks: boolean;
  /** Scrollbar thickness in px (8-20). */
  scrollbarSize: number;
  /** Reverse selected lines action. */
  reverseLines: boolean;
  /** Collapse 3+ blank lines action. */
  collapseBlankLines: boolean;
  /** Pin current line in Bookmarks action. */
  bookmarkToggle: boolean;
  /** Count characters of selection/variable/typed string. */
  characterCounter: boolean;
  /** Minimap slider on hover or always. */
  minimapSlider: "mouseover" | "always";
  /** Render real tiny text in the minimap. */
  minimapRenderCharacters: boolean;
  /** Wrapped-line continuation indent. */
  wrappingIndent: "none" | "same" | "indent" | "deepIndent";
  /** Multi-cursor paste spreads lines or pastes full text. */
  multiCursorPaste: "spread" | "full";
  /** Copy with no selection copies the whole line. */
  emptySelectionClipboard: boolean;
  /** Delay before quick suggestions pop up (0-2000ms). */
  quickSuggestionsDelay: number;
  /** Show color boxes in the gutter. */
  colorDecorators: boolean;
  /** Swap the two characters around the cursor. */
  transposeCharacters: boolean;
  /** Save-time replace of Word-style smart quotes. */
  normalizeSmartQuotes: boolean;
  /** Save-time line-ending enforcement. */
  lineEndingNormalize: "off" | "LF" | "CRLF";
  /** Clear-all-breakpoints action for the open file. */
  clearBreakpoints: boolean;
  /** Enter accepts the open suggestion. */
  acceptSuggestionOnEnter: "on" | "smart" | "off";
  /** Typing a commit character accepts the open suggestion. */
  acceptSuggestionOnCommit: boolean;
  /** Snippet suggestion placement in the widget. */
  snippetSuggestions: "top" | "inline" | "bottom" | "none";
  /** When the color picker opens. */
  colorPickerActivation: "clickAndHover" | "click" | "hover";
  /** Overview ruler lane count (0-7). */
  overviewRulerLanes: number;
  /** Trim trailing whitespace now (selection or file). */
  trimTrailingWhitespaceNow: boolean;
  /** Delete all blank lines (selection or file). */
  stripBlankLines: boolean;
  /** Wrap selection with a prompted bracket/quote. */
  surroundWithChar: boolean;
  /** Copy current-line problems to clipboard. */
  copyDiagnostics: boolean;
  /** Characters exempt from confusable/invisible underlines. */
  unicodeAllowedChars: string;
  /** Minimap hides until mouse nears it, or on scroll only. */
  minimapAutohide: "none" | "mouseover" | "scroll";
  /** Minimap rendering mode. */
  minimapSize: "proportional" | "fill" | "fit";
  /** Allow dragging selected text to move it. */
  editorDragAndDrop: boolean;
  /** Scrollbar visibility. */
  scrollbarVisibility: "auto" | "visible" | "hidden";
  /** Word characters for double-click/Ctrl+D. */
  wordSeparators: string;
  /** Line cursor thickness in px (0 = auto). */
  cursorWidth: number;
  /** Align trailing # comments to one column. */
  alignTrailingComments: boolean;
  /** Transforms auto-pick the word under cursor. */
  autoSelectWordForTransform: boolean;
  /** Alt+F7 jump between same-word occurrences. */
  referenceJump: boolean;
  /** Ln/Col readout in the status bar. */
  showCursorPosition: boolean;
  /** Hover stays open so docs can be selected. */
  hoverSticky: boolean;
  /** Ctrl+Click opens definitions in a peek window. */
  definitionLinkOpensInPeek: boolean;
  /** Gutter decoration lane width in px (0-30). */
  lineDecorationsWidth: number;
  /** Ctrl+L selects the full lines. */
  selectLine: boolean;
  /** Copy the whole enclosing Test/Keyword block. */
  copyEnclosingBlock: boolean;
  /** Save-time leading-indent enforcement. */
  convertIndentationOnSave: "off" | "tabs" | "spaces";
  /** Numeric-aware line sorting (Test2 < Test10). */
  sortNatural: boolean;
  /** Go-to-line prompt accepts line:col. */
  gotoLineColumn: boolean;
  /** Unfold by clicking past the end of a folded line. */
  unfoldOnClickAfterEndOfLine: boolean;
  /** Folding source: language structure or pure indentation. */
  foldingStrategy: "auto" | "indentation";
  /** Horizontal guides connecting brackets on the same line. */
  bracketPairsHorizontal: boolean;
  /** CodeLens text size in px (0 = auto). */
  codeLensFontSize: number;
  /** Which model feeds sticky headers. */
  stickyScrollModel: "outlineModel" | "foldingProviderModel" | "indentationModel";
  /** Swap the two words around the cursor (Alt+T). */
  transposeWords: boolean;
  /** Invert UhThOrCaSe of selection or word. */
  swapCase: boolean;
  /** Jump back to the last edit in the file. */
  jumpToLastEdit: boolean;
  /** Live words/chars readout in the status bar. */
  showWordCount: boolean;
  /** Sort [Tags]/tag-setting rows alphabetically. */
  sortTagsInLine: boolean;
};

/** Version-control preferences (Settings → Git). Empty identity fields mean
 *  "use the repo's own git config" — nothing is forced into the repo. */
export type GitSettings = {
  /** Green/amber/gray dots in the file explorer. */
  showTreeBadges: boolean;
  /** Master switch for the file-history timeline (panel + modal + entry buttons). */
  fileHistory: boolean;
  /** Panel auto-follows the active file. Off = panel stays empty until a file is pinned. */
  fileHistoryFollow: boolean;
  /** Ask before restoring a version from the timeline. Off = restore runs immediately. */
  fileHistoryConfirmRestore: boolean;
  /** Commit author name. "" = git config default. */
  authorName: string;
  /** Commit author email. "" = git config default. */
  authorEmail: string;
  /** Branch name for `git init` in a non-repo folder. */
  defaultBranch: string;
  /** Ask before discard / delete-branch / drop-stash / uncommit / revert / amend. */
  confirmDestructive: boolean;
};

export const DEFAULT_GIT_SETTINGS: GitSettings = {
  showTreeBadges: true,
  fileHistory: true,
  fileHistoryFollow: true,
  fileHistoryConfirmRestore: true,
  authorName: "",
  authorEmail: "",
  defaultBranch: "main",
  confirmDestructive: true,
};

export function sanitizeGitSettings(raw: unknown): GitSettings {
  const r = (raw ?? {}) as Partial<GitSettings>;
  const text = (v: unknown, max: number) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";
  const branch = text((r as any).defaultBranch, 100).replace(/\s+/g, "-");
  return {
    showTreeBadges: typeof r.showTreeBadges === "boolean" ? r.showTreeBadges : DEFAULT_GIT_SETTINGS.showTreeBadges,
    fileHistory: typeof r.fileHistory === "boolean" ? r.fileHistory : DEFAULT_GIT_SETTINGS.fileHistory,
    fileHistoryFollow: typeof r.fileHistoryFollow === "boolean" ? r.fileHistoryFollow : DEFAULT_GIT_SETTINGS.fileHistoryFollow,
    fileHistoryConfirmRestore: typeof r.fileHistoryConfirmRestore === "boolean" ? r.fileHistoryConfirmRestore : DEFAULT_GIT_SETTINGS.fileHistoryConfirmRestore,
    authorName: text((r as any).authorName, 100),
    authorEmail: text((r as any).authorEmail, 254),
    defaultBranch: branch || DEFAULT_GIT_SETTINGS.defaultBranch,
    confirmDestructive: typeof r.confirmDestructive === "boolean" ? r.confirmDestructive : DEFAULT_GIT_SETTINGS.confirmDestructive,
  };
}

/** Clipboard history preferences (Settings → Clipboard). */
export type ClipboardSettings = {
  /** Master capture switch. Off = nothing is recorded (panel shows paused). */
  enabled: boolean;
  /** Max stored clippings (20–500). Oldest unpinned drop off first. */
  capacity: number;
  /** Max characters kept per clipping (1000–100000). Longer copies truncate. */
  maxChars: number;
  /** Age-based auto-clear: sweep unpinned clippings older than the interval. */
  autoClear: boolean;
  /** Auto-clear age in minutes (1–1440). */
  autoClearMinutes: number;
};

export type Settings = {
  editor: EditorSettings;
  autosave: { enabled: boolean; delayMs: number };
  /** Desktop app auto-update behavior (Tauri updater). */
  updates: { autoCheck: boolean };
  robot: { python: string; logLevel: string };
  ai: { provider: AiProvider; model: string; endpoint: string; temperature: number; maxTokens: number; stream: boolean; systemPrompt: string };
  git: GitSettings;
  kanban: { hidden: string[] };
  panels: { hidden: PanelId[] };
  widgets: { hidden: string[]; pinned: string[]; prayerCity: string; prayerCountry: string; prayerMethod: number };
  appearance: { theme: AppThemeId; editorTheme: EditorThemeId; accent: AccentId; customDark: CustomColors; customLight: CustomColors; iconPack: IconPackId; terminalTheme: string; terminalDesign: string; terminalFontSize: number };
  terminal: TerminalSettings;
  locale: { lang: Lang; numerals: Numerals; calendar: CalendarKind };
  statusbar: StatusBarSettings;
  notifications: NotificationSettings;
  performance: PerformanceSettings;
  folderView: FolderViewSettings;
  clipboard: ClipboardSettings;
/** Global UI behavior switches. */
  ui: { hoverPreviews: boolean; hoverPreviewDelayMs: number };
  layout: DockLayout;
  shortcuts: ShortcutMap;
  /** Settings schema revision (drives one-time migrations in loadSettings). */
  schemaRev: number;
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, fontFamily: "", lineHeight: 20, cursorStyle: "line", cursorBlinking: "smooth", wordWrap: true, minimap: false, spellcheck: true, completion: true, completionArgs: true, autoImport: true, inlayHints: false, customWords: [], formatOnSave: false, trimTrailingWhitespace: true, mouseWheelZoom: true, renderWhitespace: "selection", rulers: [], glyphMargin: true, codeLens: true, errorLens: true, fontLigatures: false, stickyScroll: false, bracketColorization: false, indentGuides: true, tabSize: 4, insertSpaces: true, trimAutoWhitespace: true, smoothScrolling: false, lineNumbers: "on", inlineCompletions: false, colorPreview: false, autoCloseEnd: true, smartEnter: true, alignOnSave: false, semanticHighlight: true, vimMode: false, trustedWorkspace: true, formatter: "builtin", perLangTabSize: true, useEditorconfig: true, unicodeHighlight: true, blameLens: false, coverageLens: false, flakyLens: false, dryRunLint: true, dropPaste: true, keywordTiming: false, docPreview: false, tagLens: false, locatorLens: false, cellNavOnTab: true, hover: true, signatureHelp: true, documentSymbols: true, workspaceSymbols: true, folding: true, selectionRanges: true, codeHighlights: true, definition: true, references: true, callHierarchy: true, renameProvider: true, quickfixImports: true, quickfixArgs: true, quickfixNaming: false, quickfixStructure: true, quickfixCreateKeyword: true, quickfixRemoveUnused: true, quickfixMerge: true, quickfixSpelling: true, formatDocument: true, formatRange: true, formatOnType: true, formatOnPaste: true, autoIndent: true, autoClosingBrackets: true, autoClosingQuotes: true, autoSurround: true, tabCompletion: true, matchBrackets: true, occurrencesHighlight: true, lightbulb: true, contextMenu: true, rfActions: true, dataActions: true, copyWithSyntaxHighlighting: false, columnSelection: false, multiCursor: true, renderLineHighlight: true, cursorSmoothCaret: false, quickSuggestions: true, suggestOnTrigger: true, wordBasedSuggestions: true, suggestPreview: true, codeLensTests: true, codeLensKeywords: true, testGutter: true, scmGutter: true, currentBlockHighlight: false, todoHighlight: false, diagnostics: true, layerValidation: false, unusedVariables: true, breakpointGutter: true, bookmarkGutter: true, conflictMarkers: true, inlayVariables: false, inlayArgs: false, completionWorkspace: true, completionStdlib: true, completionBrowserApi: false, completionRobot: true, completionSnippets: true, completionJs: false, completionPaths: true, automaticLayout: true, largeFileOptimizations: true, scrollBeyondLastLine: false, renderLineHighlightOnlyWhenFocus: false, hideCursorInOverviewRuler: false, overviewRuler: true, scrollbarShadows: false, editorPadding: true, fixedOverflowWidgets: true, accessibilitySupport: true, detectIndentation: false, breadcrumbBar: true, lineOperations: true, commentToggle: true, alignLive: false, textTransforms: true, controlJump: true, foldingActions: true, problemNavigation: true, multiCursorPower: true, zoomControls: true, zenMode: true, autoCloseVariable: true, bookmarkNavigation: true, longLineHighlight: false, saveCleanupPlus: true, sortSections: true, typewriterMode: false, copyQualifiedName: true, skeletonSnippets: true, signatureStatus: false, selectBlock: true, autoFoldOnOpen: false, activeIndentHighlight: false, cursorSurroundLines: 0, navigateHistory: true, organizeImportsOnSave: false, findSeedWithSelection: true, findLoop: true, colorPreviewExtended: false, showControlChars: false, sortImports: true, minimapScale: 1, stickyMaxLines: 5, wordWrapColumn: 0, bracketPairGuides: false, sectionJump: true, multiCursorLineEnds: true, focusBlockDim: false, unicodeNormalizeOnSave: false, convertIndentation: true, autoClosingDelete: "auto", autoClosingOvertype: "auto", hoverDelay: 300, suggestSelection: "first", findAutoFindInSelection: "never", foldingShowControls: "always", inlayMaxLength: 48, dedupeLines: true, numberIncrement: true, testJump: true, lineEndingConvert: true, minimapSide: "right", minimapMaxColumn: 100, letterSpacing: 0, fontWeight: "normal", selectionHighlight: false, foldingHighlight: false, editorLinks: false, scrollbarSize: 12, reverseLines: true, collapseBlankLines: true, bookmarkToggle: true, characterCounter: true, minimapSlider: "mouseover", minimapRenderCharacters: false, wrappingIndent: "same", multiCursorPaste: "spread", emptySelectionClipboard: true, quickSuggestionsDelay: 10, colorDecorators: false, transposeCharacters: true, normalizeSmartQuotes: false, lineEndingNormalize: "off", clearBreakpoints: true, acceptSuggestionOnEnter: "on", acceptSuggestionOnCommit: true, snippetSuggestions: "inline", colorPickerActivation: "clickAndHover", overviewRulerLanes: 3, trimTrailingWhitespaceNow: true, stripBlankLines: true, surroundWithChar: true, copyDiagnostics: true, unicodeAllowedChars: "", minimapAutohide: "none", minimapSize: "proportional", editorDragAndDrop: true, scrollbarVisibility: "auto", wordSeparators: "`~!@#$%^&*()-=+[{]}\\|;:'\",.<>/?", cursorWidth: 0, alignTrailingComments: true, autoSelectWordForTransform: false, referenceJump: true, showCursorPosition: true, hoverSticky: true, definitionLinkOpensInPeek: false, lineDecorationsWidth: 10, selectLine: true, copyEnclosingBlock: true, convertIndentationOnSave: "off", sortNatural: false, gotoLineColumn: true, unfoldOnClickAfterEndOfLine: false, foldingStrategy: "auto", bracketPairsHorizontal: false, codeLensFontSize: 0, stickyScrollModel: "outlineModel", transposeWords: true, swapCase: true, jumpToLastEdit: true, showWordCount: false, sortTagsInLine: true },
  autosave: { enabled: true, delayMs: 1500 },
  updates: { autoCheck: true },
  robot: { python: "", logLevel: "INFO" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434", temperature: 0.2, maxTokens: 1024, stream: true, systemPrompt: "" },
  git: { ...DEFAULT_GIT_SETTINGS },
  kanban: { hidden: [] as string[] },
  panels: { hidden: [] as PanelId[] },
  widgets: { hidden: [] as string[], pinned: [] as string[], prayerCity: "Makkah", prayerCountry: "Saudi Arabia", prayerMethod: 4 },
  appearance: { theme: "midnight", editorTheme: "auto", accent: "auto", customDark: {}, customLight: {}, iconPack: "lucide", terminalTheme: "auto", terminalDesign: "cozy", terminalFontSize: 12 },
  terminal: { ...DEFAULT_TERMINAL_SETTINGS },
  locale: { lang: "en", numerals: "latn", calendar: "gregory" },
  statusbar: {
    showDate: true,
    showTime: true,
    showWeekday: true,
    showSeconds: true,
    showTimer: true,
    showStopwatch: true,
    use24Hour: false,
  },
  notifications: { position: "bottom-right", durationMs: 4000, design: "glass", quiet: false, quietAllowErrors: true, historyLimit: 100 },
  performance: { enabled: true, autoRefresh: true, refreshMs: 2000, historyLen: 60, showInStatusbar: true, includeProjectSize: true, includeProcesses: true, lowOverhead: false },
  folderView: { enabled: true, showPaths: true, showCounts: true, showSubfolders: true, hoverPreview: true, multiSelect: true, allowGrid: true, sorting: true, quickCreate: true, showHidden: true, systemOpen: true, details: true, defaultView: "list", sortKey: "name", sortDesc: false },
  clipboard: { enabled: true, capacity: 100, maxChars: 20000, autoClear: false, autoClearMinutes: 30 },
  ui: { hoverPreviews: true, hoverPreviewDelayMs: 200 },
  layout: DEFAULT_DOCK_LAYOUT,
  shortcuts: DEFAULT_SHORTCUTS,
  schemaRev: 1,
};

// ---- Reset model: factory vs first-run vs per-section --------------------
// FACTORY = pristine first-run defaults (DEFAULT_SETTINGS above, now
// minimal-necessary editor). Used by:
//  - first run (no localStorage): loadSettings() returns DEFAULT_SETTINGS.
//  - Factory reset button: restores every Settings section, keeps nothing.
//    Explicitly NOT touched (different localStorage keys, project data):
//    easyrf.session.v1 (open panes/tabs/dirty buffers),
//    easyrf.recents.v1, files on disk, git repo config.
// CATEGORY reset = one SettingsModal tab back to its section defaults
// (panels tab resets panels.hidden + layout; terminal tab resets terminal +
// appearance.terminal*; editor/codeEditor split the shared `editor` object
// so basics never wipe feature switches and vice versa).
export type SettingsSection = Exclude<keyof Settings, "schemaRev">;
/** Pristine factory image. Prefer factorySettings() (cloned) over mutating this. */
export const FACTORY_SETTINGS: Settings = DEFAULT_SETTINGS;
/** Deep-cloned factory image for reset-all. */
export function factorySettings(): Settings {
  return structuredClone(DEFAULT_SETTINGS);
}
/** First-run image (currently identical to factory; kept separate so future
 *  onboarding can diverge, e.g. OS theme/locale detect, without changing
 *  what Factory reset restores). */
export function firstRunSettings(): Settings {
  return structuredClone(DEFAULT_SETTINGS);
}
/** Deep-cloned defaults for one section (for per-tab Reset buttons). */
export function sectionDefaults<K extends SettingsSection>(section: K): Settings[K] {
  return structuredClone(DEFAULT_SETTINGS[section]);
}
/** Editor basics edited in the “Editor” tab (the rest of `editor` belongs to
 *  the “Code editor” feature switches and is preserved by a basics reset). */
export const EDITOR_BASICS_KEYS = [
  "fontSize", "fontFamily", "lineHeight", "cursorStyle", "cursorBlinking",
  "wordWrap", "renderWhitespace", "lineNumbers", "rulers", "tabSize",
  "insertSpaces", "customWords", "formatter", "perLangTabSize",
] as const;

const TOAST_POSITIONS: ToastPosition[] = [
  "top-left", "top-right", "bottom-left", "bottom-right", "top-center", "bottom-center",
];
const TOAST_DESIGNS: ToastDesign[] = ["glass", "solid", "outline", "pill", "filled", "minimal", "neon", "soft", "rail", "banner", "center", "compact", "titled", "panel", "mono", "underline", "striped", "ghost"];

export function sanitizeNotifications(raw: unknown): NotificationSettings {
  const r = (raw ?? {}) as Partial<NotificationSettings>;
  const position = TOAST_POSITIONS.includes(r.position as ToastPosition)
    ? (r.position as ToastPosition)
    : DEFAULT_SETTINGS.notifications.position;
  const durationMs = typeof r.durationMs === "number" && Number.isFinite(r.durationMs)
    ? Math.min(10000, Math.max(1500, Math.round(r.durationMs)))
    : DEFAULT_SETTINGS.notifications.durationMs;
  const design = TOAST_DESIGNS.includes(r.design as ToastDesign)
    ? (r.design as ToastDesign)
    : DEFAULT_SETTINGS.notifications.design;
  const quiet = typeof r.quiet === "boolean" ? r.quiet : DEFAULT_SETTINGS.notifications.quiet;
  const quietAllowErrors = typeof r.quietAllowErrors === "boolean" ? r.quietAllowErrors : DEFAULT_SETTINGS.notifications.quietAllowErrors;
  const historyLimit = typeof r.historyLimit === "number" && Number.isFinite(r.historyLimit)
    ? Math.min(200, Math.max(20, Math.round(r.historyLimit)))
    : DEFAULT_SETTINGS.notifications.historyLimit;
  return { position, durationMs, design, quiet, quietAllowErrors, historyLimit };
}

export function sanitizePerformance(raw: unknown): PerformanceSettings {
  const r = (raw ?? {}) as Partial<PerformanceSettings>;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  const num = (v: unknown, fb: number, lo: number, hi: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fb;
  return {
    enabled: bool((r as any).enabled, DEFAULT_SETTINGS.performance.enabled),
    autoRefresh: bool((r as any).autoRefresh, DEFAULT_SETTINGS.performance.autoRefresh),
    refreshMs: num((r as any).refreshMs, DEFAULT_SETTINGS.performance.refreshMs, 1000, 10000),
    historyLen: num((r as any).historyLen, DEFAULT_SETTINGS.performance.historyLen, 10, 120),
    showInStatusbar: bool((r as any).showInStatusbar, DEFAULT_SETTINGS.performance.showInStatusbar),
    includeProjectSize: bool((r as any).includeProjectSize, DEFAULT_SETTINGS.performance.includeProjectSize),
    includeProcesses: bool((r as any).includeProcesses, DEFAULT_SETTINGS.performance.includeProcesses),
    lowOverhead: bool((r as any).lowOverhead, DEFAULT_SETTINGS.performance.lowOverhead),
  };
}

export function sanitizeClipboard(raw: unknown): ClipboardSettings {
  const r = (raw ?? {}) as Partial<ClipboardSettings>;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  const num = (v: unknown, fb: number, lo: number, hi: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fb;
  const d = DEFAULT_SETTINGS.clipboard;
  return {
    enabled: bool((r as any).enabled, d.enabled),
    capacity: num((r as any).capacity, d.capacity, 20, 500),
    maxChars: num((r as any).maxChars, d.maxChars, 1000, 100000),
    autoClear: bool((r as any).autoClear, d.autoClear),
    autoClearMinutes: num((r as any).autoClearMinutes, d.autoClearMinutes, 1, 1440),
  };
}

export function sanitizeFolderView(raw: unknown): FolderViewSettings {
  const r = (raw ?? {}) as Partial<FolderViewSettings>;
  const d = DEFAULT_SETTINGS.folderView;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  const rawView = (r as any).defaultView;
  const view: FolderViewSettings["defaultView"] = rawView === "grid" || rawView === "details" ? rawView : "list";
  const sortKey = (r as any).sortKey === "size" || (r as any).sortKey === "modified" ? (r as any).sortKey : "name";
  return {
    enabled: bool((r as any).enabled, d.enabled),
    showPaths: bool((r as any).showPaths, d.showPaths),
    showCounts: bool((r as any).showCounts, d.showCounts),
    showSubfolders: bool((r as any).showSubfolders, d.showSubfolders),
    hoverPreview: bool((r as any).hoverPreview, d.hoverPreview),
    multiSelect: bool((r as any).multiSelect, d.multiSelect),
    allowGrid: bool((r as any).allowGrid, d.allowGrid),
    sorting: bool((r as any).sorting, d.sorting),
    quickCreate: bool((r as any).quickCreate, d.quickCreate),
    showHidden: bool((r as any).showHidden, d.showHidden),
    systemOpen: bool((r as any).systemOpen, d.systemOpen),
    details: bool((r as any).details, d.details),
    defaultView: view,
    sortKey,
    sortDesc: bool((r as any).sortDesc, d.sortDesc),
  };
}

const KEY = "easyrf.settings.v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const p = JSON.parse(raw);
    // Schema revision for one-time migrations (absent = pre-rev, i.e. 0).
    const storedRev = typeof (p as any).schemaRev === "number" && (p as any).schemaRev >= 0
      ? Math.floor((p as any).schemaRev)
      : 0;
    const rawTheme: unknown =
      (p as any).appearance?.theme ?? (p as any).theme ?? DEFAULT_SETTINGS.appearance.theme;
    let theme: string;
    if (rawTheme === "dark") theme = "midnight";
    else if (rawTheme === "light") theme = "daybreak";
    else if (typeof rawTheme === "string" && rawTheme.trim()) theme = rawTheme.trim();
    else theme = DEFAULT_SETTINGS.appearance.theme;
    const rawEditor: unknown = (p as any).appearance?.editorTheme;
    const editorTheme =
      typeof rawEditor === "string" && rawEditor.trim() ? rawEditor.trim() : "auto";
    const rawAccent: unknown = (p as any).appearance?.accent;
    const accent =
      typeof rawAccent === "string" && /^#([0-9a-fA-F]{6})$/.test(rawAccent.trim())
        ? rawAccent.trim().toLowerCase()
        : "auto";
    const sanitizeColors = (v: unknown): Record<string, string> => {
      const out: Record<string, string> = {};
      if (!v || typeof v !== "object") return out;
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (typeof k === "string" && k.startsWith("--") && typeof val === "string" && /^#([0-9a-fA-F]{6})$/.test(val.trim())) {
          out[k] = val.trim().toLowerCase();
        }
      }
      return out;
    };
    const customDark = sanitizeColors((p as any).appearance?.customDark);
    const customLight = sanitizeColors((p as any).appearance?.customLight);
    const rawTermTheme: unknown = (p as any).appearance?.terminalTheme;
    const terminalTheme =
      rawTermTheme === "auto" || typeof rawTermTheme !== "string" ? "auto" : rawTermTheme.trim() || "auto";
    const rawTermDesign: unknown = (p as any).appearance?.terminalDesign;
    const terminalDesign =
      typeof rawTermDesign === "string" && rawTermDesign.trim() ? rawTermDesign.trim() : "cozy";
    const rawTermFont: unknown = (p as any).appearance?.terminalFontSize;
    const terminalFontSize =
      typeof rawTermFont === "number" && Number.isFinite(rawTermFont)
        ? Math.min(20, Math.max(10, Math.round(rawTermFont)))
        : 12;
    const rawPack: unknown = (p as any).appearance?.iconPack;
    const iconPack =
      typeof rawPack === "string" && rawPack.trim() ? rawPack.trim() : DEFAULT_SETTINGS.appearance.iconPack;
    const lang = p.locale?.lang === "ar" || p.lang === "ar" ? "ar" : "en";
    const numerals = (p.locale as any)?.numerals === "arab" ? "arab" : "latn";
    const calendar = (p.locale as any)?.calendar === "hijri" ? "hijri" : "gregory";
    const editorRaw = (p as any).editor ?? {};
    const customWords = Array.isArray(editorRaw.customWords)
      ? editorRaw.customWords.filter((x: unknown) => typeof x === "string").slice(0, 2000)
      : [];
    const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
    const num = (v: unknown, fb: number, lo: number, hi: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fb;
    const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
    void strList;
    const out: Settings = {
      editor: {
        ...DEFAULT_SETTINGS.editor,
        ...editorRaw,
        customWords,
        fontSize: num(editorRaw.fontSize, DEFAULT_SETTINGS.editor.fontSize, 10, 28),
        fontFamily: typeof editorRaw.fontFamily === "string" ? String(editorRaw.fontFamily).slice(0, 200) : DEFAULT_SETTINGS.editor.fontFamily,
        lineHeight: num(editorRaw.lineHeight, DEFAULT_SETTINGS.editor.lineHeight, 14, 40),
        cursorStyle: ["line", "block", "underline", "line-thin", "block-outline", "underline-thin"].includes(editorRaw.cursorStyle) ? editorRaw.cursorStyle : DEFAULT_SETTINGS.editor.cursorStyle,
        cursorBlinking: ["blink", "smooth", "phase", "expand", "solid"].includes(editorRaw.cursorBlinking) ? editorRaw.cursorBlinking : DEFAULT_SETTINGS.editor.cursorBlinking,
        renderWhitespace: ["none", "boundary", "selection", "trailing", "all"].includes(editorRaw.renderWhitespace) ? editorRaw.renderWhitespace : DEFAULT_SETTINGS.editor.renderWhitespace,
        rulers: Array.isArray(editorRaw.rulers) ? editorRaw.rulers.filter((x: unknown) => typeof x === "number" && x > 0 && x < 300).slice(0, 5) : DEFAULT_SETTINGS.editor.rulers,
        lineNumbers: ["on", "off", "relative", "interval"].includes(editorRaw.lineNumbers) ? editorRaw.lineNumbers : DEFAULT_SETTINGS.editor.lineNumbers,
        tabSize: num(editorRaw.tabSize, DEFAULT_SETTINGS.editor.tabSize, 2, 8),
        formatOnSave: bool(editorRaw.formatOnSave, DEFAULT_SETTINGS.editor.formatOnSave),
        trimTrailingWhitespace: bool(editorRaw.trimTrailingWhitespace, DEFAULT_SETTINGS.editor.trimTrailingWhitespace),
        spellcheck: bool(editorRaw.spellcheck, DEFAULT_SETTINGS.editor.spellcheck),
        completion: bool(editorRaw.completion, DEFAULT_SETTINGS.editor.completion),
        completionArgs: bool(editorRaw.completionArgs, DEFAULT_SETTINGS.editor.completionArgs),
        autoImport: bool(editorRaw.autoImport, DEFAULT_SETTINGS.editor.autoImport),
        inlayHints: bool(editorRaw.inlayHints, DEFAULT_SETTINGS.editor.inlayHints),
        mouseWheelZoom: bool(editorRaw.mouseWheelZoom, DEFAULT_SETTINGS.editor.mouseWheelZoom),
        glyphMargin: bool(editorRaw.glyphMargin, DEFAULT_SETTINGS.editor.glyphMargin),
        codeLens: bool(editorRaw.codeLens, DEFAULT_SETTINGS.editor.codeLens),
        errorLens: bool(editorRaw.errorLens, DEFAULT_SETTINGS.editor.errorLens),
        fontLigatures: bool(editorRaw.fontLigatures, DEFAULT_SETTINGS.editor.fontLigatures),
        stickyScroll: bool(editorRaw.stickyScroll, DEFAULT_SETTINGS.editor.stickyScroll),
        bracketColorization: bool(editorRaw.bracketColorization, DEFAULT_SETTINGS.editor.bracketColorization),
        indentGuides: bool(editorRaw.indentGuides, DEFAULT_SETTINGS.editor.indentGuides),
        insertSpaces: bool(editorRaw.insertSpaces, DEFAULT_SETTINGS.editor.insertSpaces),
        trimAutoWhitespace: bool(editorRaw.trimAutoWhitespace, DEFAULT_SETTINGS.editor.trimAutoWhitespace),
        smoothScrolling: bool(editorRaw.smoothScrolling, DEFAULT_SETTINGS.editor.smoothScrolling),
        inlineCompletions: bool(editorRaw.inlineCompletions, DEFAULT_SETTINGS.editor.inlineCompletions),
        colorPreview: bool(editorRaw.colorPreview, DEFAULT_SETTINGS.editor.colorPreview),
        autoCloseEnd: bool(editorRaw.autoCloseEnd, DEFAULT_SETTINGS.editor.autoCloseEnd),
        smartEnter: bool((editorRaw as any).smartEnter, DEFAULT_SETTINGS.editor.smartEnter),
        alignOnSave: bool(editorRaw.alignOnSave, DEFAULT_SETTINGS.editor.alignOnSave),
        cellNavOnTab: bool(editorRaw.cellNavOnTab, DEFAULT_SETTINGS.editor.cellNavOnTab),
        semanticHighlight: bool(editorRaw.semanticHighlight, DEFAULT_SETTINGS.editor.semanticHighlight),
        vimMode: bool(editorRaw.vimMode, DEFAULT_SETTINGS.editor.vimMode),
        trustedWorkspace: bool(editorRaw.trustedWorkspace, DEFAULT_SETTINGS.editor.trustedWorkspace),
        formatter: (["builtin", "robotidy", "robocop"] as string[]).includes(String(editorRaw.formatter)) ? editorRaw.formatter : DEFAULT_SETTINGS.editor.formatter,
        perLangTabSize: bool(editorRaw.perLangTabSize, DEFAULT_SETTINGS.editor.perLangTabSize),
        useEditorconfig: bool(editorRaw.useEditorconfig, DEFAULT_SETTINGS.editor.useEditorconfig),
        unicodeHighlight: bool(editorRaw.unicodeHighlight, DEFAULT_SETTINGS.editor.unicodeHighlight),
        blameLens: bool(editorRaw.blameLens, DEFAULT_SETTINGS.editor.blameLens),
        coverageLens: bool(editorRaw.coverageLens, DEFAULT_SETTINGS.editor.coverageLens),
        flakyLens: bool(editorRaw.flakyLens, DEFAULT_SETTINGS.editor.flakyLens),
        dryRunLint: bool(editorRaw.dryRunLint, DEFAULT_SETTINGS.editor.dryRunLint),
        dropPaste: bool(editorRaw.dropPaste, DEFAULT_SETTINGS.editor.dropPaste),
        keywordTiming: bool(editorRaw.keywordTiming, DEFAULT_SETTINGS.editor.keywordTiming),
        docPreview: bool(editorRaw.docPreview, DEFAULT_SETTINGS.editor.docPreview),
        tagLens: bool(editorRaw.tagLens, DEFAULT_SETTINGS.editor.tagLens),
        locatorLens: bool(editorRaw.locatorLens, DEFAULT_SETTINGS.editor.locatorLens),
        hover: bool((editorRaw as any).hover, DEFAULT_SETTINGS.editor.hover),
        signatureHelp: bool((editorRaw as any).signatureHelp, DEFAULT_SETTINGS.editor.signatureHelp),
        documentSymbols: bool((editorRaw as any).documentSymbols, DEFAULT_SETTINGS.editor.documentSymbols),
        workspaceSymbols: bool((editorRaw as any).workspaceSymbols, DEFAULT_SETTINGS.editor.workspaceSymbols),
        folding: bool((editorRaw as any).folding, DEFAULT_SETTINGS.editor.folding),
        selectionRanges: bool((editorRaw as any).selectionRanges, DEFAULT_SETTINGS.editor.selectionRanges),
        codeHighlights: bool((editorRaw as any).codeHighlights, DEFAULT_SETTINGS.editor.codeHighlights),
        definition: bool((editorRaw as any).definition, DEFAULT_SETTINGS.editor.definition),
        references: bool((editorRaw as any).references, DEFAULT_SETTINGS.editor.references),
        callHierarchy: bool((editorRaw as any).callHierarchy, DEFAULT_SETTINGS.editor.callHierarchy),
        renameProvider: bool((editorRaw as any).renameProvider, DEFAULT_SETTINGS.editor.renameProvider),
        quickfixImports: bool((editorRaw as any).quickfixImports, DEFAULT_SETTINGS.editor.quickfixImports),
        quickfixArgs: bool((editorRaw as any).quickfixArgs, DEFAULT_SETTINGS.editor.quickfixArgs),
        quickfixNaming: bool((editorRaw as any).quickfixNaming, DEFAULT_SETTINGS.editor.quickfixNaming),
        quickfixStructure: bool((editorRaw as any).quickfixStructure, DEFAULT_SETTINGS.editor.quickfixStructure),
        quickfixCreateKeyword: bool((editorRaw as any).quickfixCreateKeyword, DEFAULT_SETTINGS.editor.quickfixCreateKeyword),
        quickfixRemoveUnused: bool((editorRaw as any).quickfixRemoveUnused, DEFAULT_SETTINGS.editor.quickfixRemoveUnused),
        quickfixMerge: bool((editorRaw as any).quickfixMerge, DEFAULT_SETTINGS.editor.quickfixMerge),
        quickfixSpelling: bool((editorRaw as any).quickfixSpelling, DEFAULT_SETTINGS.editor.quickfixSpelling),
        formatDocument: bool((editorRaw as any).formatDocument, DEFAULT_SETTINGS.editor.formatDocument),
        formatRange: bool((editorRaw as any).formatRange, DEFAULT_SETTINGS.editor.formatRange),
        formatOnType: bool((editorRaw as any).formatOnType, DEFAULT_SETTINGS.editor.formatOnType),
        formatOnPaste: bool((editorRaw as any).formatOnPaste, DEFAULT_SETTINGS.editor.formatOnPaste),
        autoIndent: bool((editorRaw as any).autoIndent, DEFAULT_SETTINGS.editor.autoIndent),
        autoClosingBrackets: bool((editorRaw as any).autoClosingBrackets, DEFAULT_SETTINGS.editor.autoClosingBrackets),
        autoClosingQuotes: bool((editorRaw as any).autoClosingQuotes, DEFAULT_SETTINGS.editor.autoClosingQuotes),
        autoSurround: bool((editorRaw as any).autoSurround, DEFAULT_SETTINGS.editor.autoSurround),
        tabCompletion: bool((editorRaw as any).tabCompletion, DEFAULT_SETTINGS.editor.tabCompletion),
        matchBrackets: bool((editorRaw as any).matchBrackets, DEFAULT_SETTINGS.editor.matchBrackets),
        occurrencesHighlight: bool((editorRaw as any).occurrencesHighlight, DEFAULT_SETTINGS.editor.occurrencesHighlight),
        lightbulb: bool((editorRaw as any).lightbulb, DEFAULT_SETTINGS.editor.lightbulb),
        contextMenu: bool((editorRaw as any).contextMenu, DEFAULT_SETTINGS.editor.contextMenu),
        rfActions: bool((editorRaw as any).rfActions, DEFAULT_SETTINGS.editor.rfActions),
        dataActions: bool((editorRaw as any).dataActions, DEFAULT_SETTINGS.editor.dataActions),
        copyWithSyntaxHighlighting: bool((editorRaw as any).copyWithSyntaxHighlighting, DEFAULT_SETTINGS.editor.copyWithSyntaxHighlighting),
        columnSelection: bool((editorRaw as any).columnSelection, DEFAULT_SETTINGS.editor.columnSelection),
        multiCursor: bool((editorRaw as any).multiCursor, DEFAULT_SETTINGS.editor.multiCursor),
        renderLineHighlight: bool((editorRaw as any).renderLineHighlight, DEFAULT_SETTINGS.editor.renderLineHighlight),
        cursorSmoothCaret: bool((editorRaw as any).cursorSmoothCaret, DEFAULT_SETTINGS.editor.cursorSmoothCaret),
        quickSuggestions: bool((editorRaw as any).quickSuggestions, DEFAULT_SETTINGS.editor.quickSuggestions),
        suggestOnTrigger: bool((editorRaw as any).suggestOnTrigger, DEFAULT_SETTINGS.editor.suggestOnTrigger),
        wordBasedSuggestions: bool((editorRaw as any).wordBasedSuggestions, DEFAULT_SETTINGS.editor.wordBasedSuggestions),
        suggestPreview: bool((editorRaw as any).suggestPreview, DEFAULT_SETTINGS.editor.suggestPreview),
        codeLensTests: bool((editorRaw as any).codeLensTests, DEFAULT_SETTINGS.editor.codeLensTests),
        codeLensKeywords: bool((editorRaw as any).codeLensKeywords, DEFAULT_SETTINGS.editor.codeLensKeywords),
        testGutter: bool((editorRaw as any).testGutter, DEFAULT_SETTINGS.editor.testGutter),
        scmGutter: bool((editorRaw as any).scmGutter, DEFAULT_SETTINGS.editor.scmGutter),
        currentBlockHighlight: bool((editorRaw as any).currentBlockHighlight, DEFAULT_SETTINGS.editor.currentBlockHighlight),
        todoHighlight: bool((editorRaw as any).todoHighlight, DEFAULT_SETTINGS.editor.todoHighlight),
        diagnostics: bool((editorRaw as any).diagnostics, DEFAULT_SETTINGS.editor.diagnostics),
        layerValidation: bool((editorRaw as any).layerValidation, DEFAULT_SETTINGS.editor.layerValidation),
        unusedVariables: bool((editorRaw as any).unusedVariables, DEFAULT_SETTINGS.editor.unusedVariables),
        breakpointGutter: bool((editorRaw as any).breakpointGutter, DEFAULT_SETTINGS.editor.breakpointGutter),
        bookmarkGutter: bool((editorRaw as any).bookmarkGutter, DEFAULT_SETTINGS.editor.bookmarkGutter),
        conflictMarkers: bool((editorRaw as any).conflictMarkers, DEFAULT_SETTINGS.editor.conflictMarkers),
        inlayVariables: bool((editorRaw as any).inlayVariables, DEFAULT_SETTINGS.editor.inlayVariables),
        inlayArgs: bool((editorRaw as any).inlayArgs, DEFAULT_SETTINGS.editor.inlayArgs),
        completionWorkspace: bool((editorRaw as any).completionWorkspace, DEFAULT_SETTINGS.editor.completionWorkspace),
        completionStdlib: bool((editorRaw as any).completionStdlib, DEFAULT_SETTINGS.editor.completionStdlib),
        completionBrowserApi: bool((editorRaw as any).completionBrowserApi, DEFAULT_SETTINGS.editor.completionBrowserApi),
        completionRobot: bool((editorRaw as any).completionRobot, DEFAULT_SETTINGS.editor.completionRobot),
        completionSnippets: bool((editorRaw as any).completionSnippets, DEFAULT_SETTINGS.editor.completionSnippets),
        completionJs: bool((editorRaw as any).completionJs, DEFAULT_SETTINGS.editor.completionJs),
        completionPaths: bool((editorRaw as any).completionPaths, DEFAULT_SETTINGS.editor.completionPaths),
        automaticLayout: bool((editorRaw as any).automaticLayout, DEFAULT_SETTINGS.editor.automaticLayout),
        largeFileOptimizations: bool((editorRaw as any).largeFileOptimizations, DEFAULT_SETTINGS.editor.largeFileOptimizations),
        scrollBeyondLastLine: bool((editorRaw as any).scrollBeyondLastLine, DEFAULT_SETTINGS.editor.scrollBeyondLastLine),
        renderLineHighlightOnlyWhenFocus: bool((editorRaw as any).renderLineHighlightOnlyWhenFocus, DEFAULT_SETTINGS.editor.renderLineHighlightOnlyWhenFocus),
        hideCursorInOverviewRuler: bool((editorRaw as any).hideCursorInOverviewRuler, DEFAULT_SETTINGS.editor.hideCursorInOverviewRuler),
        overviewRuler: bool((editorRaw as any).overviewRuler, DEFAULT_SETTINGS.editor.overviewRuler),
        scrollbarShadows: bool((editorRaw as any).scrollbarShadows, DEFAULT_SETTINGS.editor.scrollbarShadows),
        editorPadding: bool((editorRaw as any).editorPadding, DEFAULT_SETTINGS.editor.editorPadding),
        fixedOverflowWidgets: bool((editorRaw as any).fixedOverflowWidgets, DEFAULT_SETTINGS.editor.fixedOverflowWidgets),
        accessibilitySupport: bool((editorRaw as any).accessibilitySupport, DEFAULT_SETTINGS.editor.accessibilitySupport),
        detectIndentation: bool((editorRaw as any).detectIndentation, DEFAULT_SETTINGS.editor.detectIndentation),
        breadcrumbBar: bool((editorRaw as any).breadcrumbBar, DEFAULT_SETTINGS.editor.breadcrumbBar),
        lineOperations: bool((editorRaw as any).lineOperations, DEFAULT_SETTINGS.editor.lineOperations),
        commentToggle: bool((editorRaw as any).commentToggle, DEFAULT_SETTINGS.editor.commentToggle),
        alignLive: bool((editorRaw as any).alignLive, DEFAULT_SETTINGS.editor.alignLive),
        textTransforms: bool((editorRaw as any).textTransforms, DEFAULT_SETTINGS.editor.textTransforms),
        controlJump: bool((editorRaw as any).controlJump, DEFAULT_SETTINGS.editor.controlJump),
        foldingActions: bool((editorRaw as any).foldingActions, DEFAULT_SETTINGS.editor.foldingActions),
        problemNavigation: bool((editorRaw as any).problemNavigation, DEFAULT_SETTINGS.editor.problemNavigation),
        multiCursorPower: bool((editorRaw as any).multiCursorPower, DEFAULT_SETTINGS.editor.multiCursorPower),
        zoomControls: bool((editorRaw as any).zoomControls, DEFAULT_SETTINGS.editor.zoomControls),
        zenMode: bool((editorRaw as any).zenMode, DEFAULT_SETTINGS.editor.zenMode),
        autoCloseVariable: bool((editorRaw as any).autoCloseVariable, DEFAULT_SETTINGS.editor.autoCloseVariable),
        bookmarkNavigation: bool((editorRaw as any).bookmarkNavigation, DEFAULT_SETTINGS.editor.bookmarkNavigation),
        longLineHighlight: bool((editorRaw as any).longLineHighlight, DEFAULT_SETTINGS.editor.longLineHighlight),
        saveCleanupPlus: bool((editorRaw as any).saveCleanupPlus, DEFAULT_SETTINGS.editor.saveCleanupPlus),
        sortSections: bool((editorRaw as any).sortSections, DEFAULT_SETTINGS.editor.sortSections),
        typewriterMode: bool((editorRaw as any).typewriterMode, DEFAULT_SETTINGS.editor.typewriterMode),
        copyQualifiedName: bool((editorRaw as any).copyQualifiedName, DEFAULT_SETTINGS.editor.copyQualifiedName),
        skeletonSnippets: bool((editorRaw as any).skeletonSnippets, DEFAULT_SETTINGS.editor.skeletonSnippets),
        signatureStatus: bool((editorRaw as any).signatureStatus, DEFAULT_SETTINGS.editor.signatureStatus),
        selectBlock: bool((editorRaw as any).selectBlock, DEFAULT_SETTINGS.editor.selectBlock),
        autoFoldOnOpen: bool((editorRaw as any).autoFoldOnOpen, DEFAULT_SETTINGS.editor.autoFoldOnOpen),
        activeIndentHighlight: bool((editorRaw as any).activeIndentHighlight, DEFAULT_SETTINGS.editor.activeIndentHighlight),
        cursorSurroundLines: num((editorRaw as any).cursorSurroundLines, DEFAULT_SETTINGS.editor.cursorSurroundLines, 0, 10),
        navigateHistory: bool((editorRaw as any).navigateHistory, DEFAULT_SETTINGS.editor.navigateHistory),
        organizeImportsOnSave: bool((editorRaw as any).organizeImportsOnSave, DEFAULT_SETTINGS.editor.organizeImportsOnSave),
        findSeedWithSelection: bool((editorRaw as any).findSeedWithSelection, DEFAULT_SETTINGS.editor.findSeedWithSelection),
        findLoop: bool((editorRaw as any).findLoop, DEFAULT_SETTINGS.editor.findLoop),
        colorPreviewExtended: bool((editorRaw as any).colorPreviewExtended, DEFAULT_SETTINGS.editor.colorPreviewExtended),
        showControlChars: bool((editorRaw as any).showControlChars, DEFAULT_SETTINGS.editor.showControlChars),
        sortImports: bool((editorRaw as any).sortImports, DEFAULT_SETTINGS.editor.sortImports),
        minimapScale: num((editorRaw as any).minimapScale, DEFAULT_SETTINGS.editor.minimapScale, 1, 3),
        stickyMaxLines: num((editorRaw as any).stickyMaxLines, DEFAULT_SETTINGS.editor.stickyMaxLines, 1, 10),
        wordWrapColumn: ((editorRaw as any).wordWrapColumn === 0 ? 0 : num((editorRaw as any).wordWrapColumn, DEFAULT_SETTINGS.editor.wordWrapColumn, 40, 300)),
        bracketPairGuides: bool((editorRaw as any).bracketPairGuides, DEFAULT_SETTINGS.editor.bracketPairGuides),
        sectionJump: bool((editorRaw as any).sectionJump, DEFAULT_SETTINGS.editor.sectionJump),
        multiCursorLineEnds: bool((editorRaw as any).multiCursorLineEnds, DEFAULT_SETTINGS.editor.multiCursorLineEnds),
        focusBlockDim: bool((editorRaw as any).focusBlockDim, DEFAULT_SETTINGS.editor.focusBlockDim),
        unicodeNormalizeOnSave: bool((editorRaw as any).unicodeNormalizeOnSave, DEFAULT_SETTINGS.editor.unicodeNormalizeOnSave),
        convertIndentation: bool((editorRaw as any).convertIndentation, DEFAULT_SETTINGS.editor.convertIndentation),
        autoClosingDelete: (["always", "auto", "never"] as string[]).includes(String((editorRaw as any).autoClosingDelete)) ? (editorRaw as any).autoClosingDelete : DEFAULT_SETTINGS.editor.autoClosingDelete,
        autoClosingOvertype: (["always", "auto", "never"] as string[]).includes(String((editorRaw as any).autoClosingOvertype)) ? (editorRaw as any).autoClosingOvertype : DEFAULT_SETTINGS.editor.autoClosingOvertype,
        hoverDelay: num((editorRaw as any).hoverDelay, DEFAULT_SETTINGS.editor.hoverDelay, 0, 2000),
        suggestSelection: (["first", "recentlyUsed", "recentlyUsedByPrefix"] as string[]).includes(String((editorRaw as any).suggestSelection)) ? (editorRaw as any).suggestSelection : DEFAULT_SETTINGS.editor.suggestSelection,
        findAutoFindInSelection: (["never", "multiline", "always"] as string[]).includes(String((editorRaw as any).findAutoFindInSelection)) ? (editorRaw as any).findAutoFindInSelection : DEFAULT_SETTINGS.editor.findAutoFindInSelection,
        foldingShowControls: (["always", "mouseover"] as string[]).includes(String((editorRaw as any).foldingShowControls)) ? (editorRaw as any).foldingShowControls : DEFAULT_SETTINGS.editor.foldingShowControls,
        inlayMaxLength: num((editorRaw as any).inlayMaxLength, DEFAULT_SETTINGS.editor.inlayMaxLength, 10, 200),
        dedupeLines: bool((editorRaw as any).dedupeLines, DEFAULT_SETTINGS.editor.dedupeLines),
        numberIncrement: bool((editorRaw as any).numberIncrement, DEFAULT_SETTINGS.editor.numberIncrement),
        testJump: bool((editorRaw as any).testJump, DEFAULT_SETTINGS.editor.testJump),
        lineEndingConvert: bool((editorRaw as any).lineEndingConvert, DEFAULT_SETTINGS.editor.lineEndingConvert),
        minimapSide: ((editorRaw as any).minimapSide === "left" ? "left" : "right") as "right" | "left",
        minimapMaxColumn: num((editorRaw as any).minimapMaxColumn, DEFAULT_SETTINGS.editor.minimapMaxColumn, 50, 300),
        letterSpacing: num((editorRaw as any).letterSpacing, DEFAULT_SETTINGS.editor.letterSpacing, 0, 10),
        fontWeight: ((editorRaw as any).fontWeight === "bold" ? "bold" : "normal") as "normal" | "bold",
        selectionHighlight: bool((editorRaw as any).selectionHighlight, DEFAULT_SETTINGS.editor.selectionHighlight),
        foldingHighlight: bool((editorRaw as any).foldingHighlight, DEFAULT_SETTINGS.editor.foldingHighlight),
        editorLinks: bool((editorRaw as any).editorLinks, DEFAULT_SETTINGS.editor.editorLinks),
        scrollbarSize: num((editorRaw as any).scrollbarSize, DEFAULT_SETTINGS.editor.scrollbarSize, 8, 20),
        reverseLines: bool((editorRaw as any).reverseLines, DEFAULT_SETTINGS.editor.reverseLines),
        collapseBlankLines: bool((editorRaw as any).collapseBlankLines, DEFAULT_SETTINGS.editor.collapseBlankLines),
        bookmarkToggle: bool((editorRaw as any).bookmarkToggle, DEFAULT_SETTINGS.editor.bookmarkToggle),
        characterCounter: bool((editorRaw as any).characterCounter, DEFAULT_SETTINGS.editor.characterCounter),
        minimapSlider: ((editorRaw as any).minimapSlider === "always" ? "always" : "mouseover") as "mouseover" | "always",
        minimapRenderCharacters: bool((editorRaw as any).minimapRenderCharacters, DEFAULT_SETTINGS.editor.minimapRenderCharacters),
        wrappingIndent: (["none", "same", "indent", "deepIndent"] as string[]).includes(String((editorRaw as any).wrappingIndent)) ? (editorRaw as any).wrappingIndent : DEFAULT_SETTINGS.editor.wrappingIndent,
        multiCursorPaste: ((editorRaw as any).multiCursorPaste === "full" ? "full" : "spread") as "spread" | "full",
        emptySelectionClipboard: bool((editorRaw as any).emptySelectionClipboard, DEFAULT_SETTINGS.editor.emptySelectionClipboard),
        quickSuggestionsDelay: num((editorRaw as any).quickSuggestionsDelay, DEFAULT_SETTINGS.editor.quickSuggestionsDelay, 0, 2000),
        colorDecorators: bool((editorRaw as any).colorDecorators, DEFAULT_SETTINGS.editor.colorDecorators),
        transposeCharacters: bool((editorRaw as any).transposeCharacters, DEFAULT_SETTINGS.editor.transposeCharacters),
        normalizeSmartQuotes: bool((editorRaw as any).normalizeSmartQuotes, DEFAULT_SETTINGS.editor.normalizeSmartQuotes),
        lineEndingNormalize: (["off", "LF", "CRLF"] as string[]).includes(String((editorRaw as any).lineEndingNormalize)) ? (editorRaw as any).lineEndingNormalize : DEFAULT_SETTINGS.editor.lineEndingNormalize,
        clearBreakpoints: bool((editorRaw as any).clearBreakpoints, DEFAULT_SETTINGS.editor.clearBreakpoints),
        acceptSuggestionOnEnter: (["on", "smart", "off"] as string[]).includes(String((editorRaw as any).acceptSuggestionOnEnter)) ? (editorRaw as any).acceptSuggestionOnEnter : DEFAULT_SETTINGS.editor.acceptSuggestionOnEnter,
        acceptSuggestionOnCommit: bool((editorRaw as any).acceptSuggestionOnCommit, DEFAULT_SETTINGS.editor.acceptSuggestionOnCommit),
        snippetSuggestions: (["top", "inline", "bottom", "none"] as string[]).includes(String((editorRaw as any).snippetSuggestions)) ? (editorRaw as any).snippetSuggestions : DEFAULT_SETTINGS.editor.snippetSuggestions,
        colorPickerActivation: (["clickAndHover", "click", "hover"] as string[]).includes(String((editorRaw as any).colorPickerActivation)) ? (editorRaw as any).colorPickerActivation : DEFAULT_SETTINGS.editor.colorPickerActivation,
        overviewRulerLanes: num((editorRaw as any).overviewRulerLanes, DEFAULT_SETTINGS.editor.overviewRulerLanes, 0, 7),
        trimTrailingWhitespaceNow: bool((editorRaw as any).trimTrailingWhitespaceNow, DEFAULT_SETTINGS.editor.trimTrailingWhitespaceNow),
        stripBlankLines: bool((editorRaw as any).stripBlankLines, DEFAULT_SETTINGS.editor.stripBlankLines),
        surroundWithChar: bool((editorRaw as any).surroundWithChar, DEFAULT_SETTINGS.editor.surroundWithChar),
        copyDiagnostics: bool((editorRaw as any).copyDiagnostics, DEFAULT_SETTINGS.editor.copyDiagnostics),
        unicodeAllowedChars: typeof (editorRaw as any).unicodeAllowedChars === "string" ? String((editorRaw as any).unicodeAllowedChars).slice(0, 200) : DEFAULT_SETTINGS.editor.unicodeAllowedChars,
        minimapAutohide: (["none", "mouseover", "scroll"] as string[]).includes(String((editorRaw as any).minimapAutohide)) ? (editorRaw as any).minimapAutohide : DEFAULT_SETTINGS.editor.minimapAutohide,
        minimapSize: (["proportional", "fill", "fit"] as string[]).includes(String((editorRaw as any).minimapSize)) ? (editorRaw as any).minimapSize : DEFAULT_SETTINGS.editor.minimapSize,
        editorDragAndDrop: bool((editorRaw as any).editorDragAndDrop, DEFAULT_SETTINGS.editor.editorDragAndDrop),
        scrollbarVisibility: (["auto", "visible", "hidden"] as string[]).includes(String((editorRaw as any).scrollbarVisibility)) ? (editorRaw as any).scrollbarVisibility : DEFAULT_SETTINGS.editor.scrollbarVisibility,
        wordSeparators: typeof (editorRaw as any).wordSeparators === "string" && (editorRaw as any).wordSeparators.length > 0 ? String((editorRaw as any).wordSeparators).slice(0, 200) : DEFAULT_SETTINGS.editor.wordSeparators,
        cursorWidth: num((editorRaw as any).cursorWidth, DEFAULT_SETTINGS.editor.cursorWidth, 0, 5),
        alignTrailingComments: bool((editorRaw as any).alignTrailingComments, DEFAULT_SETTINGS.editor.alignTrailingComments),
        autoSelectWordForTransform: bool((editorRaw as any).autoSelectWordForTransform, DEFAULT_SETTINGS.editor.autoSelectWordForTransform),
        referenceJump: bool((editorRaw as any).referenceJump, DEFAULT_SETTINGS.editor.referenceJump),
        showCursorPosition: bool((editorRaw as any).showCursorPosition, DEFAULT_SETTINGS.editor.showCursorPosition),
        hoverSticky: bool((editorRaw as any).hoverSticky, DEFAULT_SETTINGS.editor.hoverSticky),
        definitionLinkOpensInPeek: bool((editorRaw as any).definitionLinkOpensInPeek, DEFAULT_SETTINGS.editor.definitionLinkOpensInPeek),
        lineDecorationsWidth: num((editorRaw as any).lineDecorationsWidth, DEFAULT_SETTINGS.editor.lineDecorationsWidth, 0, 30),
        selectLine: bool((editorRaw as any).selectLine, DEFAULT_SETTINGS.editor.selectLine),
        copyEnclosingBlock: bool((editorRaw as any).copyEnclosingBlock, DEFAULT_SETTINGS.editor.copyEnclosingBlock),
        convertIndentationOnSave: (["off", "tabs", "spaces"] as string[]).includes(String((editorRaw as any).convertIndentationOnSave)) ? (editorRaw as any).convertIndentationOnSave : DEFAULT_SETTINGS.editor.convertIndentationOnSave,
        sortNatural: bool((editorRaw as any).sortNatural, DEFAULT_SETTINGS.editor.sortNatural),
        gotoLineColumn: bool((editorRaw as any).gotoLineColumn, DEFAULT_SETTINGS.editor.gotoLineColumn),
        unfoldOnClickAfterEndOfLine: bool((editorRaw as any).unfoldOnClickAfterEndOfLine, DEFAULT_SETTINGS.editor.unfoldOnClickAfterEndOfLine),
        foldingStrategy: ((editorRaw as any).foldingStrategy === "indentation" ? "indentation" : "auto") as "auto" | "indentation",
        bracketPairsHorizontal: bool((editorRaw as any).bracketPairsHorizontal, DEFAULT_SETTINGS.editor.bracketPairsHorizontal),
        codeLensFontSize: num((editorRaw as any).codeLensFontSize, DEFAULT_SETTINGS.editor.codeLensFontSize, 0, 24),
        stickyScrollModel: (["outlineModel", "foldingProviderModel", "indentationModel"] as string[]).includes(String((editorRaw as any).stickyScrollModel)) ? (editorRaw as any).stickyScrollModel : DEFAULT_SETTINGS.editor.stickyScrollModel,
        transposeWords: bool((editorRaw as any).transposeWords, DEFAULT_SETTINGS.editor.transposeWords),
        swapCase: bool((editorRaw as any).swapCase, DEFAULT_SETTINGS.editor.swapCase),
        jumpToLastEdit: bool((editorRaw as any).jumpToLastEdit, DEFAULT_SETTINGS.editor.jumpToLastEdit),
        showWordCount: bool((editorRaw as any).showWordCount, DEFAULT_SETTINGS.editor.showWordCount),
        sortTagsInLine: bool((editorRaw as any).sortTagsInLine, DEFAULT_SETTINGS.editor.sortTagsInLine),
      },
      autosave: { ...DEFAULT_SETTINGS.autosave, ...(p.autosave ?? {}) },
      updates: {
        autoCheck: bool((p as any).updates?.autoCheck, DEFAULT_SETTINGS.updates.autoCheck),
      },
      robot: { ...DEFAULT_SETTINGS.robot, ...(p.robot ?? {}) },
      ai: sanitizeAiSettings((p as any).ai),
      git: sanitizeGitSettings((p as any).git),
      kanban: { hidden: Array.isArray((p as any).kanban?.hidden) ? (p as any).kanban.hidden.filter((x: unknown) => typeof x === "string") : [] },
      panels: {
        hidden: Array.isArray((p as any).panels?.hidden)
          ? (p as any).panels.hidden.filter((x: unknown) => typeof x === "string" && (ALL_PANELS as string[]).includes(x as string))
          : [],
      },
      widgets: (() => {
        const w = ((p as any).widgets ?? {}) as Record<string, unknown>;
        const hidden = Array.isArray(w.hidden) ? w.hidden.filter((x: unknown) => typeof x === "string").slice(0, 20) : [];
        const pinned = Array.isArray(w.pinned) ? (w.pinned as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 20) : [];
        const city = typeof w.prayerCity === "string" && w.prayerCity.trim() ? w.prayerCity.trim().slice(0, 80) : DEFAULT_SETTINGS.widgets.prayerCity;
        const country = typeof w.prayerCountry === "string" && w.prayerCountry.trim() ? w.prayerCountry.trim().slice(0, 80) : DEFAULT_SETTINGS.widgets.prayerCountry;
        const method = Number.isInteger(w.prayerMethod) ? (w.prayerMethod as number) : DEFAULT_SETTINGS.widgets.prayerMethod;
        return { hidden, pinned, prayerCity: city, prayerCountry: country, prayerMethod: method };
      })(),
      appearance: { theme, editorTheme, accent, customDark, customLight, iconPack, terminalTheme, terminalDesign, terminalFontSize },
      terminal: sanitizeTerminalSettings((p as any).terminal),
      locale: { lang, numerals, calendar },
      statusbar: { ...DEFAULT_SETTINGS.statusbar, ...((p as any).statusbar ?? {}) },
      notifications: sanitizeNotifications((p as any).notifications),
      performance: sanitizePerformance((p as any).performance),
      folderView: sanitizeFolderView((p as any).folderView),
      clipboard: sanitizeClipboard((p as any).clipboard),
      ui: {
        hoverPreviews: bool((p as any).ui?.hoverPreviews, DEFAULT_SETTINGS.ui.hoverPreviews),
        hoverPreviewDelayMs: num((p as any).ui?.hoverPreviewDelayMs, DEFAULT_SETTINGS.ui.hoverPreviewDelayMs, 0, 2000),
      },
      layout: sanitizeDockLayout((p as any).layout),
      shortcuts: sanitizeShortcutMap((p as any).shortcuts),
      schemaRev: 1,
    };
    // Rev 1: `columnSelection` used to default to true, which makes EVERY
    // mouse drag a rectangular (box) selection in Monaco. Reset it once for
    // profiles saved under that bad default; anyone who explicitly wants
    // box-select drags can re-enable it in Settings (the toggle persists).
    if (storedRev < 1 && (editorRaw as any).columnSelection === true) {
      out.editor.columnSelection = false;
    }
    return out;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export type RecentProject = { path: string; name: string; openedAt: number };
const RECENTS_KEY = "easyrf.recents.v1";
const MAX_RECENTS = 12;

export function loadRecents(): RecentProject[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.path === "string") : [];
  } catch {
    return [];
  }
}

export function recordRecent(path: string): RecentProject[] {
  const name = path.replace(/[/\\]+$/, "").split(/[/\\]/).slice(-1)[0] || path;
  const rest = loadRecents().filter((r) => r.path !== path);
  const next = [{ path, name, openedAt: Date.now() }, ...rest].slice(0, MAX_RECENTS);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  return next;
}

export function removeRecent(path: string): RecentProject[] {
  const next = loadRecents().filter((r) => r.path !== path);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  return next;
}

export function clearRecents(): RecentProject[] {
  localStorage.removeItem(RECENTS_KEY);
  return [];
}

import type { SplitDir, SplitNode } from "./splitLayout";
import { sanitizeTree, treeFromFlat } from "./splitLayout";

// ---- Last open project / workspace session (survives reload) ----
export type PaneSnapshot = { id: string; tabs: string[]; file: string; parentId?: string };

/** Regenerable run artifacts: reopening them on every launch just
 *  resurrects junk tabs (they exist on disk because each run rewrites them).
 *  Users can still open them manually any time; session restore skips them. */
const SESSION_SKIP_BASENAMES = new Set(["output.xml", "log.html", "report.html", ".easyrf-runs.jsonl"]);

export function isSessionSkippedArtifact(path: string): boolean {
  try {
    const base = String(path ?? "").replace(/\\/g, "/").split("/").pop() ?? "";
    return SESSION_SKIP_BASENAMES.has(base.toLowerCase());
  } catch {
    return false;
  }
}

export type SessionState = {
  root: string;
  panes: PaneSnapshot[];
  pinned: string[];
  focusedId: string;
  splitDirection: null | "vertical" | "horizontal";
  /** Mixed-direction split tree (replaces splitDirection when present). */
  splitTree?: SplitNode | null;
  updatedAt: number;
  /** Unsaved editor buffers keyed by absolute path (restored as dirty). */
  dirtyBuffers?: Record<string, string>;
  /** HTML files opened as contentless rendered previews (too large to edit). */
  previewOnly?: string[];
};

const SESSION_KEY = "easyrf.session.v1";
const MAX_DIRTY_BYTES_PER_FILE = 100 * 1024;
const MAX_DIRTY_FILES = 10;

function isStrArr(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

export function loadSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p.root !== "string" || !p.root.trim()) return null;
    const strList = (v: unknown): string[] => (isStrArr(v) ? [...new Set(v.filter(Boolean))].slice(0, 100) : []);
    const cleanTabs = (v: unknown): string[] => strList(v);
    let panes: PaneSnapshot[] = [];
    if (Array.isArray((p as any).panes)) {
      for (const q of (p as any).panes as unknown[]) {
        if (!q || typeof q !== "object") continue;
        const id = typeof (q as any).id === "string" && (q as any).id ? String((q as any).id).slice(0, 40) : "";
        if (!id || panes.some((r) => r.id === id)) continue;
        panes.push({
          id,
          tabs: cleanTabs((q as any).tabs),
          file: typeof (q as any).file === "string" ? (q as any).file : "",
          ...(typeof (q as any).parentId === "string" && (q as any).parentId ? { parentId: String((q as any).parentId) } : {}),
        });
        if (panes.length >= 12) break;
      }
    }
    if (!panes.length) {
      // Legacy two-pane shape.
      const mainTabs = cleanTabs((p as any).mainTabs);
      const splitTabs = cleanTabs((p as any).splitTabs);
      const mainFile = typeof (p as any).mainFile === "string" ? (p as any).mainFile : "";
      const splitFile = typeof (p as any).splitFile === "string" ? (p as any).splitFile : "";
      if (mainTabs.length || mainFile) panes.push({ id: "main", tabs: mainTabs, file: mainFile });
      if (splitTabs.length || splitFile) panes.push({ id: "split", tabs: splitTabs, file: splitFile, parentId: "main" });
    }
    if (!panes.length) return null;
    const allFiles = new Set(panes.flatMap((q) => [q.file, ...q.tabs]).filter(Boolean));
    const pinned = strList((p as any).pinned).filter((x) => allFiles.has(x)).slice(0, 100);
    const focusedId = typeof (p as any).focusedId === "string" && panes.some((q) => q.id === (p as any).focusedId)
      ? (p as any).focusedId
      : (typeof (p as any).focusedPane === "string" && panes.some((q) => q.id === (p as any).focusedPane) ? (p as any).focusedPane : panes[0].id);
    const sd = (p as any).splitDirection;
    const legacyDir: SplitDir | null =
      (sd === "vertical" || sd === "horizontal") && panes.length > 1 ? sd : null;
    // Mixed-direction tree when present; otherwise rebuild the legacy flat
    // strip (keeping its orientation) so old sessions keep their layout.
    const splitTree = sanitizeTree((p as any).splitTree ?? null, panes.map((q) => q.id))
      ?? (panes.length > 1 ? treeFromFlat(panes.map((q) => q.id), legacyDir ?? "vertical") : null);
    const previewOnlyRaw = strList((p as any).previewOnly);
    const previewOnly = previewOnlyRaw.length ? previewOnlyRaw : undefined;
    let dirtyBuffers: Record<string, string> | undefined;
    const rawBuffers = (p as any).dirtyBuffers;
    if (rawBuffers && typeof rawBuffers === "object") {
      const entries = Object.entries(rawBuffers as Record<string, unknown>)
        .filter(([k, v]) => typeof k === "string" && k && typeof v === "string" && v.length > 0 && v.length <= MAX_DIRTY_BYTES_PER_FILE)
        .slice(0, MAX_DIRTY_FILES);
      if (entries.length) dirtyBuffers = Object.fromEntries(entries) as Record<string, string>;
    }
    return {
      root: (p as any).root,
      panes,
      pinned,
      focusedId,
      splitDirection: legacyDir,
      ...(splitTree ? { splitTree } : {}),
      updatedAt: typeof (p as any).updatedAt === "number" ? (p as any).updatedAt : 0,
      ...(dirtyBuffers ? { dirtyBuffers } : {}),
      ...(previewOnly?.length ? { previewOnly } : {}),
    };
  } catch {
    return null;
  }
}

export function saveSession(s: SessionState): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    // Quota exceeded (large unsaved buffers) — retry without buffers so the
    // project + tabs still survive the reload.
    try {
      const { dirtyBuffers: _drop, ...rest } = s;
      localStorage.setItem(SESSION_KEY, JSON.stringify(rest));
    } catch {
      /* storage unavailable — session simply won't survive reload */
    }
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
