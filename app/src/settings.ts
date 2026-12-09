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
  | "results" | "search" | "notes" | "kanban" | "terminal" | "git" | "stats" | "problems"
  | "tags" | "bookmarks" | "snippets" | "profiles" | "imports" | "vars" | "docs" | "dupes" | "health" | "libs" | "widgets" | "datagen" | "performance"
  | "outline" | "suites" | "debug" | "locators"
  | "history" | "coverage" | "graph" | "env" | "db" | "trace" | "evidence" | "todos";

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
  "results", "search", "notes", "kanban", "terminal", "git", "stats", "problems",
  "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "performance",
  "outline", "suites", "debug", "locators",
  "history", "coverage", "graph", "env", "db", "trace", "evidence", "todos",
];

export const DEFAULT_DOCK_LAYOUT: DockLayout = {
  zones: {
    left: ["explorer", "outline", "suites"],
    right: ["keywords", "ai", "debug", "locators", "graph"],
    bottom: ["results", "search", "notes", "kanban", "terminal", "git", "stats", "problems", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "performance", "history", "coverage", "env", "db", "trace", "evidence", "todos"],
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
      right: ["keywords", "locators", "vars", "snippets", "ai"],
      bottom: ["problems", "search", "docs", "imports", "graph", "results", "notes", "kanban", "terminal", "git", "stats", "tags", "bookmarks", "profiles", "dupes", "health", "libs", "widgets", "datagen", "performance", "suites", "debug", "history", "coverage", "env", "db", "trace", "evidence", "todos"],
    },
    active: { left: "explorer", right: "keywords", bottom: "problems" },
  },
  {
    id: "runner",
    zones: {
      left: ["explorer", "suites"],
      right: ["debug", "history", "env", "profiles", "ai"],
      bottom: ["results", "terminal", "evidence", "coverage", "performance", "problems", "search", "notes", "kanban", "git", "stats", "tags", "bookmarks", "snippets", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen", "outline", "keywords", "locators", "graph", "db", "trace", "todos"],
    },
    active: { left: "suites", right: "history", bottom: "results" },
  },
  {
    id: "reviewer",
    zones: {
      left: ["explorer", "trace"],
      right: ["graph", "coverage", "health", "todos", "git"],
      bottom: ["problems", "dupes", "docs", "stats", "history", "evidence", "results", "search", "notes", "kanban", "terminal", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "libs", "widgets", "datagen", "performance", "outline", "suites", "debug", "locators", "env", "db", "keywords", "ai"],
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
export type ToastDesign = "glass" | "solid" | "outline";
/** Toast notification preferences (this machine). */
export type NotificationSettings = {
  position: ToastPosition;
  /** Auto-dismiss delay in ms (1500–10000). Errors stay 1.5× longer. */
  durationMs: number;
  design: ToastDesign;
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

import type { ShortcutMap } from "./shortcuts";
import { DEFAULT_SHORTCUTS, sanitizeShortcutMap } from "./shortcuts";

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
  alignOnSave: boolean;
  cellNavOnTab: boolean;
  semanticHighlight: boolean;
  vimMode: boolean;
  trustedWorkspace: boolean;
  formatter: "builtin" | "robotidy" | "robocop";
  perLangTabSize: boolean;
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
  /** Ctrl+Click import paths without hover (DocumentLinkProvider). Needs definition paths. */
  documentLinks: boolean;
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
  /** Right-click context menu (Monaco + EasyRF-Pro actions). */
  contextMenu: boolean;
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
};

export type Settings = {
  editor: EditorSettings;
  autosave: { enabled: boolean; delayMs: number };
  robot: { python: string; logLevel: string };
  ai: { provider: AiProvider; model: string; endpoint: string };
  git: { showTreeBadges: boolean };
  kanban: { hidden: string[] };
  panels: { hidden: PanelId[] };
  widgets: { hidden: string[]; pinned: string[]; prayerCity: string; prayerCountry: string; prayerMethod: number };
  appearance: { theme: AppThemeId; editorTheme: EditorThemeId; accent: AccentId; customDark: CustomColors; customLight: CustomColors; iconPack: IconPackId; terminalTheme: string; terminalDesign: string; terminalFontSize: number };
  locale: { lang: Lang; numerals: Numerals; calendar: CalendarKind };
  statusbar: StatusBarSettings;
  notifications: NotificationSettings;
  performance: PerformanceSettings;
  layout: DockLayout;
  shortcuts: ShortcutMap;
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, fontFamily: "", lineHeight: 20, cursorStyle: "line", cursorBlinking: "smooth", wordWrap: true, minimap: false, spellcheck: true, completion: true, completionArgs: true, autoImport: true, inlayHints: true, customWords: [], formatOnSave: false, trimTrailingWhitespace: true, mouseWheelZoom: true, renderWhitespace: "selection", rulers: [], glyphMargin: true, codeLens: true, errorLens: true, fontLigatures: true, stickyScroll: true, bracketColorization: true, indentGuides: true, tabSize: 4, insertSpaces: true, trimAutoWhitespace: true, smoothScrolling: true, lineNumbers: "on", inlineCompletions: true, colorPreview: true, autoCloseEnd: true, alignOnSave: false, semanticHighlight: true, vimMode: false, trustedWorkspace: true, formatter: "builtin", perLangTabSize: true, useEditorconfig: true, unicodeHighlight: true, blameLens: false, coverageLens: true, flakyLens: true, dryRunLint: true, dropPaste: true, keywordTiming: true, docPreview: true, tagLens: true, locatorLens: true, cellNavOnTab: true, hover: true, signatureHelp: true, documentSymbols: true, workspaceSymbols: true, folding: true, selectionRanges: true, codeHighlights: true, definition: true, references: true, documentLinks: true, callHierarchy: true, renameProvider: true, quickfixImports: true, quickfixArgs: true, quickfixNaming: true, quickfixStructure: true, quickfixCreateKeyword: true, quickfixRemoveUnused: true, quickfixMerge: true, quickfixSpelling: true, formatDocument: true, formatRange: true, formatOnType: true, formatOnPaste: true, autoIndent: true, autoClosingBrackets: true, autoClosingQuotes: true, autoSurround: true, tabCompletion: true, matchBrackets: true, occurrencesHighlight: true, lightbulb: true, contextMenu: true, copyWithSyntaxHighlighting: true, columnSelection: true, multiCursor: true, renderLineHighlight: true, cursorSmoothCaret: true, quickSuggestions: true, suggestOnTrigger: true, wordBasedSuggestions: true, suggestPreview: true, codeLensTests: true, codeLensKeywords: true, testGutter: true, scmGutter: true, currentBlockHighlight: true, todoHighlight: true, diagnostics: true, layerValidation: true, unusedVariables: true, breakpointGutter: true, bookmarkGutter: true, conflictMarkers: true, inlayVariables: true, inlayArgs: true, completionWorkspace: true, completionStdlib: true, completionBrowserApi: true, completionRobot: true, completionSnippets: true, completionJs: true, completionPaths: true, automaticLayout: true, largeFileOptimizations: true, scrollBeyondLastLine: false, renderLineHighlightOnlyWhenFocus: false, hideCursorInOverviewRuler: false, overviewRuler: true, scrollbarShadows: false, editorPadding: true, fixedOverflowWidgets: true, accessibilitySupport: true, detectIndentation: false },
  autosave: { enabled: true, delayMs: 1500 },
  robot: { python: "", logLevel: "INFO" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434" },
  git: { showTreeBadges: true },
  kanban: { hidden: [] as string[] },
  panels: { hidden: [] as PanelId[] },
  widgets: { hidden: [] as string[], pinned: [] as string[], prayerCity: "Makkah", prayerCountry: "Saudi Arabia", prayerMethod: 4 },
  appearance: { theme: "midnight", editorTheme: "auto", accent: "auto", customDark: {}, customLight: {}, iconPack: "lucide", terminalTheme: "auto", terminalDesign: "cozy", terminalFontSize: 12 },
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
  notifications: { position: "bottom-right", durationMs: 4000, design: "glass" },
  performance: { enabled: true, autoRefresh: true, refreshMs: 2000, historyLen: 60, showInStatusbar: true, includeProjectSize: true, includeProcesses: true, lowOverhead: false },
  layout: DEFAULT_DOCK_LAYOUT,
  shortcuts: DEFAULT_SHORTCUTS,
};

const TOAST_POSITIONS: ToastPosition[] = [
  "top-left", "top-right", "bottom-left", "bottom-right", "top-center", "bottom-center",
];
const TOAST_DESIGNS: ToastDesign[] = ["glass", "solid", "outline"];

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
  return { position, durationMs, design };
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

const KEY = "easyrf.settings.v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const p = JSON.parse(raw);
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
    return {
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
        documentLinks: bool((editorRaw as any).documentLinks, DEFAULT_SETTINGS.editor.documentLinks),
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
      },
      autosave: { ...DEFAULT_SETTINGS.autosave, ...(p.autosave ?? {}) },
      robot: { ...DEFAULT_SETTINGS.robot, ...(p.robot ?? {}) },
      ai: { ...DEFAULT_SETTINGS.ai, ...(p.ai ?? {}) },
      git: { ...DEFAULT_SETTINGS.git, ...((p as any).git ?? {}) },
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
      locale: { lang, numerals, calendar },
      statusbar: { ...DEFAULT_SETTINGS.statusbar, ...((p as any).statusbar ?? {}) },
      notifications: sanitizeNotifications((p as any).notifications),
      performance: sanitizePerformance((p as any).performance),
      layout: sanitizeDockLayout((p as any).layout),
      shortcuts: sanitizeShortcutMap((p as any).shortcuts),
    };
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
