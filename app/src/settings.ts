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
export type PanelId =
  | "explorer" | "keywords" | "ai"
  | "results" | "search" | "notes" | "kanban" | "terminal" | "git" | "stats" | "problems"
  | "tags" | "bookmarks" | "snippets" | "profiles" | "imports" | "vars" | "docs" | "dupes" | "health" | "libs" | "widgets" | "datagen";

export type DockLayout = {
  zones: Record<DockZone, PanelId[]>;
  active: Record<DockZone, PanelId>;
  sizes: { left: number; right: number; bottom: number };
  hidden: Record<DockZone, boolean>;
  /** Collapse the dock when interaction moves elsewhere (opt-in per dock). */
  autoHide: Record<DockZone, boolean>;
};

export const ALL_PANELS: PanelId[] = [
  "explorer", "keywords", "ai",
  "results", "search", "notes", "kanban", "terminal", "git", "stats", "problems",
  "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen",
];

export const DEFAULT_DOCK_LAYOUT: DockLayout = {
  zones: {
    left: ["explorer"],
    right: ["keywords", "ai"],
    bottom: ["results", "search", "notes", "kanban", "terminal", "git", "stats", "problems", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "libs", "widgets", "datagen"],
  },
  active: { left: "explorer", right: "keywords", bottom: "results" },
  sizes: { left: 284, right: 348, bottom: 238 },
  hidden: { left: false, right: false, bottom: false },
  autoHide: { left: false, right: false, bottom: false },
};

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
  return { zones, active, sizes, hidden, autoHide };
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
  appearance: { theme: AppThemeId; editorTheme: EditorThemeId; accent: AccentId; customDark: CustomColors; customLight: CustomColors; iconPack: IconPackId };
  locale: { lang: Lang; numerals: Numerals; calendar: CalendarKind };
  statusbar: StatusBarSettings;
  notifications: NotificationSettings;
  layout: DockLayout;
  shortcuts: ShortcutMap;
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, fontFamily: "", lineHeight: 20, cursorStyle: "line", cursorBlinking: "smooth", wordWrap: true, minimap: false, spellcheck: true, completion: true, completionArgs: true, autoImport: true, inlayHints: true, customWords: [], formatOnSave: false, trimTrailingWhitespace: true, mouseWheelZoom: true, renderWhitespace: "selection", rulers: [], glyphMargin: true, codeLens: true, errorLens: true, fontLigatures: true, stickyScroll: true, bracketColorization: true, indentGuides: true, tabSize: 4, insertSpaces: true, trimAutoWhitespace: true, smoothScrolling: true, lineNumbers: "on", inlineCompletions: true, colorPreview: true, autoCloseEnd: true, alignOnSave: false, semanticHighlight: true, vimMode: false, trustedWorkspace: true, formatter: "builtin", perLangTabSize: true, useEditorconfig: true, unicodeHighlight: true, blameLens: false, coverageLens: true, flakyLens: true, dryRunLint: true, dropPaste: true, keywordTiming: true, docPreview: true, tagLens: true, locatorLens: true, cellNavOnTab: true },
  autosave: { enabled: true, delayMs: 1500 },
  robot: { python: "", logLevel: "INFO" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434" },
  git: { showTreeBadges: true },
  kanban: { hidden: [] as string[] },
  panels: { hidden: [] as PanelId[] },
  widgets: { hidden: [] as string[], pinned: [] as string[], prayerCity: "Makkah", prayerCountry: "Saudi Arabia", prayerMethod: 4 },
  appearance: { theme: "midnight", editorTheme: "auto", accent: "auto", customDark: {}, customLight: {}, iconPack: "lucide" },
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
      appearance: { theme, editorTheme, accent, customDark, customLight, iconPack },
      locale: { lang, numerals, calendar },
      statusbar: { ...DEFAULT_SETTINGS.statusbar, ...((p as any).statusbar ?? {}) },
      notifications: sanitizeNotifications((p as any).notifications),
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
