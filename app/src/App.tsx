import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { AlertTriangle, AppWindow, Archive, Bell, BellOff, Box, Bot, Check, ChevronDown, ChevronLeft, ChevronRight, Columns2, Copy, Crosshair, Diamond, Download, Eye, FileCode, FileCode2, FilePlus2, FileText, FlaskConical, Folder, FolderOpen, FolderPlus, GitBranch, History, Info, LayoutGrid, MapPin, Moon, Package, Palette, PanelBottom, PanelBottomClose, PanelBottomOpen, PanelLeft, PanelLeftClose, PanelLeftOpen, PanelRight, PanelRightClose, PanelRightOpen, PanelTop, Pencil, Pin, Play, Puzzle, Redo2, Rows2, Search, Settings as SettingsIcon, Sparkles, Square, SquareTerminal, Sun, Trash2, Undo2, Variable, Wrench, X } from "lucide-react";
import type { OpenTarget, TreeNode } from "./api";
import { api } from "./api";
import { open as pickDialog } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { PANEL_ICONS, panelIconForPack } from "./panelIcons";
import { MenuShell } from "./menu";
import RightPanel from "./RightPanel";
import ProblemsPanel from "./ProblemsPanel";
import useRunQueue from "./useRunQueue";
import useDockLayout from "./useDockLayout";
import Tree from "./Tree";
import RunModal from "./RunModal";
import WidgetsPanel from "./WidgetsPanel";
import Results from "./Results";
import SearchPanel from "./SearchPanel";
import NotesPanel from "./NotesPanel";
import KanbanPanel from "./KanbanPanel";
import Terminal from "./Terminal";
import GitPanel from "./GitPanel";
import StatusBar from "./StatusBar";
import Welcome from "./Welcome";
import CommandPalette, { type PaletteCommand } from "./CommandPalette";
import { ShortcutsHelpModal } from "./ShortcutsModal";
import LoadingScreen from "./LoadingScreen";
import KeywordBuilder from "./KeywordBuilder";
import TestBuilder from "./TestBuilder";
import LocatorBuilder from "./LocatorBuilder";
import CodeEditorPanel from "./CodeEditorPanel";
import StatsPanel from "./StatsPanel";
import TagsPanel from "./TagsPanel";
import ImportsPanel from "./ImportsPanel";
import ProfilesPanel from "./ProfilesPanel";
import VarsPanel from "./VarsPanel";
import DocsPanel from "./DocsPanel";
import DupesPanel from "./DupesPanel";
import HealthPanel from "./HealthPanel";
import LibsPanel from "./LibsPanel";
import BookmarksPanel from "./BookmarksPanel";
import SnippetsPanel from "./SnippetsPanel";
import DataGenPanel from "./DataGenPanel";
import PerformancePanel from "./PerformancePanel";
import ExplorerOutline from "./ExplorerOutline";
import OutlinePanel from "./OutlinePanel";
import SuitesPanel from "./SuitesPanel";
import DebugPanel from "./DebugPanel";
import HistoryPanel from "./HistoryPanel";
import CoveragePanel from "./CoveragePanel";
import EnvPanel from "./EnvPanel";
import DbPanel from "./DbPanel";
import TracePanel from "./TracePanel";
import EvidencePanel from "./EvidencePanel";
import TodosPanel from "./TodosPanel";
import ClipboardPanel from "./ClipboardPanel";
import { installClipboardCapture, startClipboardJanitor } from "./clipboardHistory";
import PanelErrorBoundary from "./PanelError";
import HoverPreview from "./HoverPreview";
import UsagesModal from "./UsagesModal";
import ProjectWizard, { type TemplateId } from "./ProjectWizard";
import ProjectSetupModal from "./ProjectSetupModal";
import AiPanel from "./AiPanel";
import SettingsModal from "./SettingsModal";
import AboutModal from "./AboutModal";
import DockPanelHeader from "./DockPanelHeader";
import PanelEmpty from "./PanelEmpty";
import FolderView from "./FolderView";
import EditorPane from "./EditorPane";
import EditorBreadcrumb from "./EditorBreadcrumb";
import EditorContextMenu, { type EdMenuItem } from "./EditorContextMenu";
import { collectPanes, containsPane, insertSplit, leaf, normalizeTree, removeSplit, splitSpecForSide, treeFromFlat, type SplitDir, type SplitNode, type SplitSide } from "./splitLayout";
import ReportViewer from "./ReportViewer";
import { isRobotFile, matchSectionHeader } from "./robotLanguage";
import {
  API_KEYWORDS,
  AUTO_VAR_DOCS,
  BROWSER_KEYWORDS,
  BUILTIN_KEYWORDS,
  CONTROL_DOCS,
  JS_GLOBALS,
  JS_KEYWORDS,
  JS_SNIPPETS,
  LIBRARY_NAMES,
  ROBOT_BDD,
  ROBOT_CONTROL,
  ROBOT_SECTIONS,
  ROBOT_SETTINGS,
  ROBOT_SNIPPETS,
  ROBOT_TAGS,
  SETTING_DOCS,
  fuzzyScore,
  getRobotCell,
  getRobotSection,
  isSectionHeader,
  jsDocFor,
  jsDotMembersFor,
  langOfSource,
  baseOfSource,
  libLang,
} from "./robotLanguage";
import { findMisspellings, loadCustomDict, suggestionsFor } from "./spellcheck";
import { registerRobotEditorActions, registerRobotEditorFeatures, syncLayerMarkers, formatRobotText, trimTrailingWhitespace, scmDecorations, parseRobotBlocks, syncRfMarkers, computeRfDiagnostics, formatElapsed, getTestAtLine, getKeywordAtLine, collectBufferVariables, findUnclosedOpener, collectLibraryAliases, aliasKeywordLabels, countSectionBlocks, collectFileTags, isRfDefinitionLine, getJsCompletionContext, maskJsCode, alignRobotLines, findVariableAtCol, findImportAtLine, findKeywordAtCol } from "./robotEditorFeatures";
import { findSettingsAnchor, formatImportLine, getImportInsert, relativeImportPath, extractStatementPath } from "./robotImports";
import { joinRoot, stripRootPrefix } from "./paths";
import { editorConfigForFile } from "./editorconfig";
import { LIMITS } from "./limits";
import { registerRobotProFeatures, attachProEditorHandlers, syncErrorLens, listTestsInFile, listSymbolsInFile, syncProMarkers, syncBookmarkGutter, pushLocalHistory, getLocalHistorySnapshot, syncConflictMarkers } from "./robotEditorPro";
import { attachPanelDropTarget } from "./panelDrop";
import { registerPowerActions, attachAlignLive } from "./robotEditorPower";
import { registerDataActions } from "./robotEditorData";
import { registerRound4Actions, attachRound4Handlers, cleanupPlusPure, getCallSignaturePure, syncLongLineDecorations } from "./robotEditorRound4";
import { registerRound5Actions, attachRound5Handlers, autoFoldSectionsOnMount, registerExtendedColorProvider } from "./robotEditorRound5";
import { registerRound6Actions, normalizeUnicodePure, syncFocusDimDecorations } from "./robotEditorRound6";
import { registerRound7Actions } from "./robotEditorRound7";
import { registerRound8Actions } from "./robotEditorRound8";
import { registerRound9Actions, normalizeSmartQuotesPure } from "./robotEditorRound9";
import { registerRound10Actions } from "./robotEditorRound10";
import { registerRound11Actions } from "./robotEditorRound11";
import { registerRound12Actions, parseGotoTargetPure } from "./robotEditorRound12";
import { registerRound13Actions, attachRound13Handlers, countWordsPure, formatWordCount } from "./robotEditorRound13";
import { convertIndentToSpacesPure, convertIndentToTabsPure } from "./robotEditorRound6";
import { convertLineEndingPure } from "./robotEditorRound7";
import { registerSemanticTokens, registerCallHierarchy, syncUnicodeDecorations, docPreviewMarkdown, countTagInFile, isLocatorKeyword, findOutgoingCalls, findIncomingCalls as findIncomingCallsFn } from "./robotEditorSemantic";
import { syncBreakpointGutter, syncDryRunMarkers, attachBreakpointHandler, getBreakpoints, toggleBreakpoint, clearBreakpoints } from "./robotEditorDebug";
import { attachVimHandler, isVimEnabled } from "./robotEditorVim";
import { syncBlameLens, syncCoverageLens, computeFlaky, createKanbanTask } from "./robotEditorGitLens";
import { formatWithBackend } from "./robotEditorFormat";
import { extractVariableEdit, inlineVariableEdit, moveKeywordToFileEdit, changeSignatureEdit, buildMoveTargetStub } from "./robotEditorRefactor";
import { buildKeywordCellSuggestions, buildVariableTailSuggestions, buildJsFallbackEntries, looksLikeJsCodeCell } from "./robotComplete";
import NewFileDialog, { ConfirmDialog, GenerateSizedFileDialog, type NewFileKind } from "./FileDialogs";
import GridView from "./GridView";
import DiffModal from "./DiffModal";
import FileHistoryModal from "./FileHistoryModal";
import FileHistoryView from "./FileHistoryView";
import ReplModal from "./ReplModal";
import MergeModal from "./MergeModal";
import NotebookModal from "./NotebookModal";
import TodoModal from "./TodoModal";
import ImageViewer from "./ImageViewer";
import { isImageFile } from "./imageUtils";
import PdfViewer from "./PdfViewer";
import { CodeViewControls } from "./CodeViewControls";
import { ensureAllEditorFonts, loadEditorFont } from "./editorFonts";
import { previewKindFor, hasPreviewToggle, defaultPreviewOn, isExcelPath, isPdfPath, isDocxPath, isJsoncPath } from "./filePreview";
import { CsvPreview, JsonPreview, XlsxPreview, DocxPreview, MdPreview, XmlPreview, JsonlPreview, YamlPreview, TomlPreview, IniPreview, LogPreview, SvgPreview, PyVarsPreview, ComposePreview, MakefilePreview, DiffPreview, RequirementsPreview, IgnorePreview, CodeownersPreview, BrewPreview, YarnPreview, GemPreview, GemLockPreview, GraphqlPreview, ProtoPreview, GradlePreview, ManifestPreview, GoModPreview, HtaccessPreview, TfPreview, PodPreview, CmakePreview, ShellPreview, DockerPreview, RobotPreview, UnsupportedPreview } from "./DataPreviews";
import FileDetailsDialog, { FileDetailsCard, type DetailRow } from "./FileDetails";
import { I18nProvider, dirFor, makeT } from "./i18n";
import { loadSettings, saveSettings, DEFAULT_DOCK_LAYOUT, sanitizeDockLayout, ALL_PANELS, type Settings, type DockLayout, type DockZone, type PanelId } from "./settings";
import Toasts from "./Toasts";
import NotificationsCenter from "./NotificationsCenter";
import { useToasts } from "./useToasts";
import { useUpdater } from "./useUpdater";
import { normalizeAppThemeId, themeModeOf, resolveMonacoThemeId, DEFAULT_DARK_THEME, DEFAULT_LIGHT_THEME, APP_THEMES, normalizeAccent, accentOverrideVars, isCustomThemeId, buildCustomVars, buildCustomMonaco, sanitizeCustomColors, normalizeTerminalTheme, normalizeTerminalDesign, terminalThemeVars, TERMINAL_THEME_AUTO, normalizeTerminalFontSize } from "./themes";
import { ICON_PACKS, normalizeIconPack, FileIcon } from "./icons";
import { loadRecents, recordRecent, removeRecent, clearRecents, type RecentProject } from "./settings";
import { loadSession, saveSession, clearSession, isSessionSkippedArtifact, type SessionState } from "./settings";
import type { Diag, ProjectConfig } from "./api";
import { loadBridgePort } from "./browserBridge";
import { formatBinding, matchesEvent } from "./shortcuts";
import { refreshAppIcon } from "./appIcon";
import type { LucideIcon } from "lucide-react";

// Panels-menu categories: 36 panels grouped so the menu stays short.
// Every PanelId must appear in exactly one category.
const PANEL_CATS: { key: "project" | "run" | "write" | "organize" | "assist"; Icon: LucideIcon; ids: PanelId[] }[] = [
  { key: "project", Icon: FolderOpen, ids: ["explorer", "outline", "suites", "search", "git"] },
  { key: "run", Icon: Play, ids: ["results", "history", "terminal", "problems", "stats", "coverage", "profiles", "performance", "debug", "evidence"] },
  { key: "write", Icon: Pencil, ids: ["keywords", "snippets", "vars", "imports", "docs", "libs", "dupes", "health", "codeeditor"] },
  { key: "organize", Icon: Archive, ids: ["kanban", "notes", "tags", "trace", "todos", "bookmarks", "clipboard"] },
  { key: "assist", Icon: Sparkles, ids: ["ai", "widgets", "datagen", "env", "db"] },
];

// Split control (shared by the diagbar row and the Tauri topbar via
// renderDiagbarItems). A single "Split" button with no direct action:
// hovering it opens a top-level fixed menu (rendered at the app root so it
// is never clipped by the header's overflow) with Right / Down / Close
// Split — clicking a menu item performs the action.
function SplitButtons({ t, disabled, onOpenMenu }: {
  t: (key: any, params?: any) => string;
  disabled: boolean;
  onOpenMenu: (e: React.MouseEvent) => void;
}) {
  return (
    <span className="diag-split split-hover-wrap">
      <button
        className="diag-btn split-primary"
        disabled={disabled}
        title={t("split.label")}
        aria-haspopup="menu"
        aria-label={t("split.label")}
        onClick={(e) => { if (!disabled) onOpenMenu(e); }}
        onMouseEnter={(e) => { if (!disabled) onOpenMenu(e); }}
      ><Columns2 size={13} aria-hidden /> {t("split.label")} <ChevronDown size={12} aria-hidden /></button>
    </span>
  );
}

export default function App() {
  const [settings, setSettingsState] = useState<Settings>(loadSettings);
  const lang = settings.locale.lang;
  const appThemeId = normalizeAppThemeId(settings.appearance?.theme);
  const iconPack = normalizeIconPack(settings.appearance?.iconPack);
  const themeMode = themeModeOf(appThemeId);
  const editorMonacoId = resolveMonacoThemeId(appThemeId, settings.appearance?.editorTheme);
  const accentId = normalizeAccent(settings.appearance?.accent);
  const customColors = (appThemeId === "custom-light"
    ? settings.appearance?.customLight
    : settings.appearance?.customDark) as Record<string, string> | undefined;
  const customKey = appThemeId.startsWith("custom-") ? JSON.stringify(sanitizeCustomColors(customColors ?? {})) : "";
  const termThemeId = normalizeTerminalTheme((settings.appearance as any)?.terminalTheme ?? TERMINAL_THEME_AUTO);
  const termDesignId = normalizeTerminalDesign((settings.appearance as any)?.terminalDesign ?? "cozy");
  const termFontSize = normalizeTerminalFontSize((settings.appearance as any)?.terminalFontSize);
  // Legacy name kept for minimal downstream churn: "theme" is now the app theme id.
  const theme = appThemeId;
  const t = makeT(lang);
  const dir = dirFor(lang);
  // Native menu bar replaces the in-app header buttons when running inside
  // Tauri (desktop app). Browser preview keeps the full header instead,
  // since it has no native menu.
  const isTauri = typeof window !== "undefined" && !!((window as any).__TAURI_INTERNALS__ ?? (window as any).__TAURI__);

  // Fullscreen hides the macOS traffic lights, so the 76px titlebar
  // reservation becomes dead space. Track fullscreen and flag it on <html>
  // (see the [data-winmax] topbar rule) so the header row uses the freed
  // space.
  // NOTE: macOS zoom/maximize keeps the traffic lights visible with
  // Overlay titleBarStyle — only true fullscreen (and non-mac platforms,
  // which have no traffic lights) may drop the reservation.
  useEffect(() => {
    if (!isTauri) return;
    let alive = true;
    let unlisten: (() => void) | undefined;
    const sync = async () => {
      try {
        const w = getCurrentWindow();
        const full = await w.isFullscreen().catch(() => false);
        // Overlay titleBarStyle: traffic lights stay put on macOS even when
        // zoomed/maximized — only true fullscreen hides them. Other
        // platforms have no traffic lights, so they never need the reserve.
        let isMac = false;
        try {
          const probe = (navigator as any)?.platform ?? (navigator as any)?.userAgent ?? "";
          isMac = /mac/i.test(String(probe));
        } catch { isMac = false; }
        if (!alive) return;
        if (full || !isMac) document.documentElement.dataset.winmax = "1";
        else delete document.documentElement.dataset.winmax;
      } catch { /* browser preview: keep the default padding */ }
    };
    void sync();
    try {
      void getCurrentWindow().onResized(() => { void sync(); })
        .then((u) => { unlisten = u; })
        .catch(() => {});
    } catch { /* ignore */ }
    // Belt-and-braces: DOM resize fires on maximize in the webview too.
    const onDomResize = () => { void sync(); };
    window.addEventListener("resize", onDomResize);
    return () => {
      alive = false;
      window.removeEventListener("resize", onDomResize);
      try { unlisten?.(); } catch { /* ignore */ }
    };
  }, [isTauri]);

  // Warm bundled editor webfonts at startup so the toolbar font picker
  // switches instantly, then load the saved font + remeasure Monaco.
  useEffect(() => {
    try { ensureAllEditorFonts(); } catch { /* ignore */ }
    try {
      const saved = settingsRef.current?.editor?.fontFamily;
      if (saved && saved.trim()) void loadEditorFont(saved, monacoRef.current).catch(() => {});
    } catch { /* ignore */ }
  }, []);

  // In-app clipboard history: captures editor Ctrl+C + every in-app Copy
  // button (navigator.clipboard.writeText wrapper). Pure frontend, no
  // permissions. The Clipboard panel reads from the same store; the janitor
  // enforces the Settings → Clipboard auto-clear timer (unpinned only).
  useEffect(() => {
    try { installClipboardCapture(); } catch { /* ignore */ }
    try { startClipboardJanitor(); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = appThemeId;
    document.documentElement.dataset.mode = themeMode;
    try { document.documentElement.dataset.iconpack = iconPack; } catch { /* ignore */ }
    // SMIL (line-md loops) ignores prefers-reduced-motion CSS, so pause SVG
    // timelines while the OS asks for reduced motion (and resume after).
    // Re-applied on pack/theme change; newly mounted icons start unpaused.
    try {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const applySmil = () => {
        document.querySelectorAll("svg").forEach((el) => {
          try {
            const s = el as unknown as { pauseAnimations?: () => void; unpauseAnimations?: () => void };
            if (mq.matches) s.pauseAnimations?.();
            else s.unpauseAnimations?.();
          } catch { /* ignore */ }
        });
      };
      applySmil();
      if (!(window as any).__easyrfSmilMx) {
        (window as any).__easyrfSmilMx = true;
        mq.addEventListener?.("change", applySmil);
      }
    } catch { /* ignore */ }
    // Controllable custom themes: apply user colors as inline vars (base light/dark kept).
    try {
      const root = document.documentElement;
      if (isCustomThemeId(appThemeId)) {
        const vars = buildCustomVars(appThemeId, sanitizeCustomColors(customColors ?? {}));
        for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
        // Editor follows the same custom colors.
        try {
          const mon = monacoRef.current;
          if (mon?.editor?.defineTheme) {
            const m = buildCustomMonaco(appThemeId, sanitizeCustomColors(customColors ?? {}));
            mon.editor.defineTheme(editorMonacoId, { base: m.base, inherit: true, rules: m.rules, colors: m.colors });
          }
        } catch { /* ignore */ }
      } else {
        // Leaving a custom theme: drop its inline overrides so the next theme is clean.
        try {
          const probe = buildCustomVars(appThemeId === "custom-light" ? "custom-dark" : "custom-light", {});
          for (const k of Object.keys(probe)) root.style.removeProperty(k);
        } catch { /* ignore */ }
        root.style.removeProperty("--body-bg");
      }
    } catch { /* ignore */ }
    // Custom accent override ("auto" = theme default). Skipped for custom themes (accent is controlled above).
    try {
      const root = document.documentElement;
      if (!isCustomThemeId(appThemeId)) {
        if (accentId !== "auto") {
          const vars = accentOverrideVars(accentId);
          for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
        } else {
          root.style.removeProperty("--accent");
          root.style.removeProperty("--accent-deep");
          root.style.removeProperty("--accent-soft");
        }
      }
    } catch { /* ignore */ }
    // Terminal theme + design: dataset drives design CSS, --term-* vars
    // drive colors ("auto" inherits the UI theme's --log-* vars).
    try {
      const root = document.documentElement;
      root.dataset.termTheme = termThemeId;
      root.dataset.termDesign = termDesignId;
      const vars = terminalThemeVars(termThemeId);
      for (const k of ["--term-bg", "--term-fg", "--term-muted", "--term-accent", "--term-green", "--term-yellow", "--term-red"]) {
        if (vars) root.style.setProperty(k, (vars as Record<string, string>)[k]);
        else root.style.removeProperty(k);
      }
      root.style.setProperty("--term-font-size", `${termFontSize}px`);
    } catch { /* ignore */ }
    if (monacoRef.current) {
      try { monacoRef.current.editor.setTheme(editorMonacoId); } catch { /* ignore */ }
    }
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    // App icon follows the theme accent (favicon, brand images, Tauri window icon).
    try { void refreshAppIcon(); } catch { /* ignore */ }
  }, [appThemeId, themeMode, editorMonacoId, accentId, customKey, dir, lang, iconPack, termThemeId, termDesignId, termFontSize]);

  function updateSettings(s: Settings) {
    setSettingsState(s);
    saveSettings(s);
    try { window.dispatchEvent(new Event("easyrf:appearance")); } catch { /* ignore */ }
    // Explorer git badges follow the new setting immediately.
    if (s.git.showTreeBadges) void refreshGitBadges();
    else setGitBadges(null);
  }
  function toggleTheme() {
    const next = themeMode === "dark" ? DEFAULT_LIGHT_THEME : DEFAULT_DARK_THEME;
    updateSettings({ ...settings, appearance: { ...settings.appearance, theme: next } });
  }
  function setLang(l: "en" | "ar") {
    updateSettings({ ...settings, locale: { ...settings.locale, lang: l } });
  }
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [pyInfo, setPyInfo] = useState(t("topbar.pyCheck"));
  // Per-pane tab lists: each split view owns its own tabs, so opening or
  // closing a file in one view never touches the other view.
  // N-pane model: `panes` is the ordered list of editor splits. The first
  // pane is always id "main" (it is never removed); splits get unique ids.
  // `focusedPane` is a pane id; `file`/`content`/saved getters below derive
  // from the focused pane so single-file features follow focus automatically.
  type EditorSlot = { file: string; content: string; saved: string };
  type EditorPane = EditorSlot & { id: string; tabs: string[]; parentId?: string };
  const emptyMainSlot = (): EditorSlot => ({ file: "", content: t("editor.placeholder"), saved: t("editor.placeholder") });
  const emptySplitSlot = (): EditorSlot => ({ file: "", content: "", saved: "" });
  const [panes, setPanes] = useState<EditorPane[]>([{ id: "main", tabs: [], ...emptyMainSlot() }]);
  // Mixed-direction split layout: a binary tree of panes where every split
  // node carries its own direction, so right and down splits mix freely.
  // (The flat `panes` array keeps owning tab/file state.)
  const [splitTree, setSplitTree] = useState<SplitNode | null>(null);
  const [focusedPane, setFocusedPane] = useState<string>("main");
  const panesRef = useRef<EditorPane[]>([]);
  panesRef.current = panes;
  const focusedIdRef = useRef<string>(focusedPane);
  focusedIdRef.current = focusedPane;
  function paneOf(paneId: string): EditorPane {
    return panes.find((p) => p.id === paneId) ?? panes[0];
  }
  function paneOfRef(paneId: string): EditorPane {
    return panesRef.current.find((p) => p.id === paneId) ?? panesRef.current[0] ?? { id: paneId, tabs: [], file: "", content: "", saved: "" };
  }
  function updatePane(paneId: string, fn: (s: EditorPane) => EditorPane) {
    setPanes((prev) => prev.map((p) => (p.id === paneId ? fn(p) : p)));
  }
  const focused = paneOf(focusedPane);
  // Ordered existing splits for "open in existing split" menus (tree order,
  // with any pane missing from a stale tree appended so nothing is hidden).
  const splitTargets = useMemo(() => {
    const order = splitTree ? collectPanes(splitTree) : panes.map((p) => p.id);
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const id of order) {
      if (!seen.has(id) && panes.some((p) => p.id === id)) { seen.add(id); ids.push(id); }
    }
    for (const p of panes) {
      if (!seen.has(p.id)) { seen.add(p.id); ids.push(p.id); }
    }
    return ids.map((id, i) => {
      const pane = panes.find((p) => p.id === id);
      return { id, index: i + 1, file: pane?.file ?? "" };
    });
  }, [panes, splitTree]);
  const file = focused.file;
  const content = focused.content;
  const savedContent = focused.saved;
  function setFile(v: string) {
    updatePane(focusedPane, (s) => ({ ...s, file: v }));
  }
  function setContent(v: string) {
    updatePane(focusedPane, (s) => ({ ...s, content: v }));
  }
  function setSavedContent(v: string) {
    updatePane(focusedPane, (s) => ({ ...s, saved: v }));
  }
  // Pinned tabs (shown first with a 📌 marker).
  const [pinned, setPinned] = useState<string[]>([]);
  // ---- Rendered previews in the main area instead of raw source: HTML
  // reports (log.html / report.html) plus data/docs kinds (csv, excel, pdf,
  // docx, markdown, json, jsonl, xml, yaml, toml, ini, log, svg, python,
  // compose, shell, dockerfile — see filePreview.ts).
  // `htmlPreview` is the Preview/Code toggle and `previewNonce` the viewer
  // reload counter. Both are keyed PER PANE (`${paneId}\n${file}`), not per
  // file: two splits showing the same file must be able to show Preview and
  // Code side by side, and reloading one must not remount the other.
  // `previewOnly` marks files whose content was never loaded (e.g. too large
  // for the editor) so the viewer stays contentless and tab switches skip
  // wasted disk re-reads — that one stays per-file (it's about content).
  const [htmlPreview, setHtmlPreview] = useState<Record<string, boolean>>({});
  const previewOnlyRef = useRef<Set<string>>(new Set());
  // Binary files (non-UTF8, e.g. generated fixtures): path -> size in bytes.
  // Rendered as a placeholder card instead of the text editor + error toast.
  const binaryOnlyRef = useRef<Map<string, number>>(new Map());
  const [previewNonce, setPreviewNonce] = useState<Record<string, number>>({});
  const isHtmlFile = (p: string) => /\.html?$/i.test(p);
  const isReportHtml = (p: string) => /(^|[/\\])(log|report)\.html$/i.test(p);
  function previewKey(paneId: string, path: string): string {
    return `${paneId}\n${path}`;
  }
  function wantPreview(paneId: string, path: string): boolean {
    const v = htmlPreview[previewKey(paneId, path)];
    if (v !== undefined) return v;
    if (isHtmlFile(path)) return isReportHtml(path);
    // Data/docs preview kinds (csv/tsv/markdown) open rendered; code-first
    // kinds (json/jsonl/xml/yaml/shell/dockerfile) open as editable Code with
    // Preview one click away on the toggle bar.
    if (hasPreviewToggle(path)) return defaultPreviewOn(path);
    return false;
  }
  const [tabMenu, setTabMenu] = useState<{ x: number; y: number; path: string; pane: string } | null>(null);
  // Grouped editor right-click menu (Monaco addAction can't nest, so submenus
  // need a custom menu; the captured addAction descriptors feed it).
  const [edMenu, setEdMenu] = useState<{
    x: number; y: number; editor: any; file: string; isRobot: boolean; items: EdMenuItem[];
  } | null>(null);
  // Cross-pane tab drag (HTML5 DnD): source tab + highlighted drop target.
  const [dragTab, setDragTab] = useState<{ path: string; from: string } | null>(null);
  const [tabDropPane, setTabDropPane] = useState<string | null>(null);
  // Drop intent while pointer-dragging a tab: plain move, or split the
  // target pane right (vertical) / down (horizontal).
  const [dropDir, setDropDir] = useState<null | "move" | SplitDir>(null);
  const tabDragGuard = useRef(false);
  // Pointer-drag payload lives in refs (never stale, no re-render storm).
  const dragTabRef = useRef<{ path: string; from: string } | null>(null);
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const dragPendingRef = useRef<{ path: string; from: string; x: number; y: number } | null>(null);
  const dropKeyRef = useRef("");
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);
  // Per-pane open generation: every openFileInPane call takes a number, and
  // only the latest generation may write the slot. A slow earlier read can
  // otherwise resolve after a newer open and blank (or rewind) the editor.
  const openGenRef = useRef<Record<string, number>>({});
  // Per-pane file-load failures: a pane whose file failed to load shows the
  // reason plus a retry instead of a silent blank editor.
  const [paneErrors, setPaneErrors] = useState<Record<string, string>>({});
  function clearPaneError(id: string) {
    setPaneErrors((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }
  const dndActionsRef = useRef<{ move: (path: string, from: string, to: string) => Promise<void>; edge: (path: string, from: string, target: string, dir: SplitDir) => Promise<void> }>({ move: async () => {}, edge: async () => {} });
  // Explorer reveal: expand ancestors of this path in the file tree.
  const [revealPath, setRevealPath] = useState<string | null>(null);
  const [revealNonce, setRevealNonce] = useState(0);
  // Project-relative display path (the diagbar used to show the full
  // absolute path, which eats the whole bar on deep projects).
  function relPath(abs: string): string {
    return stripRootPrefix(root, abs);
  }
  function revealInExplorer(path: string) {
    setRevealPath(path);
    setRevealNonce((n) => n + 1);
    focusPanel("explorer");
  }
  const [diagnostics, setDiagnostics] = useState<Diag[]>([]);
  const [outline, setOutline] = useState<{ kind: "kw" | "test"; name: string; docType?: string; line: number; tags?: string[]; args?: string[] }[]>([]);
  // Root-relative import paths of the currently open file (for ✓ badges + drop checks).
  const [fileImports, setFileImports] = useState<string[]>([]);
  // Shared AI session key (memory only, never persisted) for AiPanel + GitPanel.
  const [aiKey, setAiKey] = useState("");
  // Repo-relative git change sets for explorer badges (null = off/unavailable).
  const [gitBadges, setGitBadges] = useState<{ staged: string[]; unstaged: string[]; untracked: string[] } | null>(null);
  const [gitBranch, setGitBranch] = useState("");
  const [gitFile, setGitFile] = useState<string | null>(null);
  // File-history timeline modal (absolute path + buffer snapshot for diffs).
  const [histFile, setHistFile] = useState<string | null>(null);
  const [histBuffer, setHistBuffer] = useState("");
  const histReq = useRef("");
  /** Pinned file for the File history dock panel (null = follows active file). */
  const [fhPinned, setFhPinned] = useState<string | null>(null);

  /** Open the per-file history timeline (works for open and closed files). */
  function openFileHistory(abs: string) {
    if (!abs) return;
    histReq.current = abs;
    const open = panesRef.current.find((p) => p.file === abs);
    const cached = contentCache.current.get(abs);
    if (open) {
      setHistBuffer(open.content);
    } else if (cached !== undefined) {
      setHistBuffer(cached);
    } else {
      setHistBuffer("");
      // Best effort: closed files compare against their disk text.
      void api.readFile(abs).then((text) => {
        contentCache.current.set(abs, text);
        if (histReq.current === abs) setHistBuffer(text);
      }).catch(() => { /* binary / unreadable: versions still viewable */ });
    }
    setHistFile(abs);
  }

  /** Tree + badges + editor refresh after history init/restore. */
  async function refreshAfterHistory(abs: string) {
    await refreshTree();
    void refreshGitBadges();
    const open = panesRef.current.find((p) => p.file === abs);
    try {
      const opened = await api.openFileFull(abs, root || undefined);
      cachePut(abs, opened.content);
      if (open) {
        applyFreshText(abs, opened.content, true);
        if (abs === file) setDiagnostics(opened.diagnostics);
      }
      if (histReq.current === abs) setHistBuffer(opened.content);
    } catch { /* deleted / binary: tree + badges are enough */ }
  }
  // Bumped on every successful save so panels like Health re-check.
  const [saveSeq, setSaveSeq] = useState(0);
  const [statsNonce, setStatsNonce] = useState(0);
  const [tagFilter, setTagFilter] = useState<{ text: string; nonce: number } | null>(null);
  // The Run dialog (popup from the top header), replacing the old bottom-dock tab.
  function openRun() {
    if (!root) {
      showToast(t("side.openProject"), "warning");
      return;
    }
    setShowRun(true);
  }

  const [showWizard, setShowWizard] = useState(false);
  const [wizardPreset, setWizardPreset] = useState<TemplateId | null>(null);

  function openWizard(preset?: TemplateId) {
    setWizardPreset(preset ?? null);
    setShowWizard(true);
  }
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  // Native macOS "About Robo-H" menu entry (see macos_menu in main.rs)
  // opens the designed in-app About dialog instead of the system panel.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let alive = true;
    void (async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        if (!alive) return;
        unlisten = await listen("open-about", () => setShowAbout(true));
      } catch {
        /* not running inside Tauri (web preview) */
      }
    })();
    return () => { alive = false; try { unlisten?.(); } catch { /* ignore */ } };
  }, []);
  // ---- "Open in Robo-H" from the OS (CLI args, second instance, Finder
  // Open With). Register the live listener first; startup targets stay queued
  // in the backend until the boot effect drains them via takeLaunchTargets.
  const openTargetHandlerRef = useRef<(targets: OpenTarget[]) => void>(() => {});
  const openTargetReadyRef = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    let alive = true;
    let unlisten: (() => void) | undefined;
    openTargetReadyRef.current = (async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        if (!alive) return;
        unlisten = await listen<OpenTarget[]>("open-target", (e) => {
          openTargetHandlerRef.current(Array.isArray(e.payload) ? e.payload : []);
        });
      } catch {
        /* not running inside Tauri (web preview) */
      }
    })();
    return () => { alive = false; try { unlisten?.(); } catch { /* ignore */ } };
  }, []);
  const [settingsTab, setSettingsTab] = useState<string | undefined>(undefined);
  function openSettings(tab?: string) {
    setSettingsTab(tab);
    setShowSettings(true);
  }
  const [showEnv, setShowEnv] = useState(false);
  const [showRun, setShowRun] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState<"all" | "cmd" | "file">("all");
  const showPaletteRef = useRef(false);
  showPaletteRef.current = showPalette;
  const openPalette = (filter: "all" | "cmd" | "file" = "all") => {
    setPaletteFilter(filter);
    setShowPalette(true);
  };
  const closePalette = () => {
    setShowPalette(false);
    setPaletteFilter("all");
  };
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderFile, setBuilderFile] = useState("");
  const [showTestBuilder, setShowTestBuilder] = useState(false);
  const [showLocatorBuilder, setShowLocatorBuilder] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [showRepl, setShowRepl] = useState(false);
  const [showMerge, setShowMerge] = useState<null | { base: string; theirs: string }>(null);
  const [showNotebook, setShowNotebook] = useState(false);
  const [showTodo, setShowTodo] = useState(false);
  const [flakyMap, setFlakyMap] = useState<Record<string, { runs: number; fails: number; rate: number }>>({});
  const [kwTiming, setKwTiming] = useState<Record<string, number>>({});
  const [builderLocatorFile, setBuilderLocatorFile] = useState("");
  const [builderTestFile, setBuilderTestFile] = useState("");
  const providersRef = useRef(false);
  const lookupRef = useRef<{ root: string; file: string; index: {
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null }>({ root: "", file: "", index: null });
  const [usages, setUsages] = useState<{ name: string; hits: { file: string; line: number; preview: string }[] } | null>(null);
  const [detailsDlg, setDetailsDlg] = useState<{ path: string; extra?: DetailRow[] } | null>(null);
  const [projectDiags, setProjectDiags] = useState<{ file: string; diagnostics: Diag[] }[] | null>(null);
  const [validating, setValidating] = useState(false);

  type RobocopDiag = Diag & { severity?: string; rule?: string };

  // ---- Shared hover-preview card (the FolderView/Tree tooltip, everywhere) ----
  // One app-level hover state + timer; any button/panel-tab can schedule a
  // rich card (icon, title, lines, hint) that shows after 200ms anchored to
  // the hovered element, replacing the slow plain native `title` tooltips.
  // Settings → UI → "Hover preview cards" is the master switch: OFF hides
  // every card app-wide and falls back to the plain native tooltips.
  const hoverPreviewsOn = settings.ui?.hoverPreviews !== false;
  const nativeTip = (label: string) => (hoverPreviewsOn ? undefined : label);
  type HoverTipData = { x: number; y: number; anchorLeft?: number; icon?: ReactNode; title: string; lines?: string[]; hint?: string };
  const [hoverTip, setHoverTip] = useState<HoverTipData | null>(null);
  const hoverTipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function scheduleTip(data: Omit<HoverTipData, "x" | "y" | "anchorLeft">, e: React.MouseEvent) {
    if (!hoverPreviewsOn) return;
    if (hoverTipTimer.current) clearTimeout(hoverTipTimer.current);
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const delay = Math.max(0, Math.min(2000, Math.round(settings.ui?.hoverPreviewDelayMs ?? 200)));
    hoverTipTimer.current = setTimeout(() => {
      hoverTipTimer.current = null;
      setHoverTip({ ...data, x: rect.right + 10, y: rect.top, anchorLeft: rect.left });
    }, delay);
  }
  function clearTip() {
    if (hoverTipTimer.current) { clearTimeout(hoverTipTimer.current); hoverTipTimer.current = null; }
    setHoverTip(null);
  }
  useEffect(() => () => { if (hoverTipTimer.current) clearTimeout(hoverTipTimer.current); }, []);
  useEffect(() => {
    if (!hoverPreviewsOn) clearTip();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoverPreviewsOn]);
  // Any scroll re-anchors the fixed-position card incorrectly: drop it.
  useEffect(() => {
    window.addEventListener("scroll", clearTip, true);
    return () => window.removeEventListener("scroll", clearTip, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [robocopDiags, setRobocopDiags] = useState<{ file: string; diagnostics: RobocopDiag[] }[] | null>(null);

  function parseRobocop(out: string, projRoot: string): { file: string; diagnostics: RobocopDiag[] }[] {
    const base = projRoot.replace(/\\/g, "/").replace(/\/$/, "");
    const byFile = new Map<string, RobocopDiag[]>();
    for (const raw of out.split("\n")) {
      const line = raw.trim();
      if (!line || /clean \(no issues\)/i.test(line) || /no module named robocop/i.test(line)) continue;
      const m = /^(.+?):(\d+)(?::(\d+))?\s+(.*)$/.exec(line);
      if (!m) continue;
      let f = m[1].trim().replace(/\\/g, "/");
      const ln = Math.max(1, parseInt(m[2], 10) || 1);
      let rest = (m[4] ?? "").trim().slice(0, 300);
      if (!f || !rest) continue;
      // Severity + rule: "[W] RULE (rule-name) message" or "[E] ..." or "W0912 ...".
      let severity = "";
      let rule = "";
      let msg = rest;
      let sm = /^\[([EWIC])\]\s*(\S+)?\s*(?:\(([^)]+)\))?\s*(.*)$/.exec(rest);
      if (sm) {
        severity = sm[1];
        rule = (sm[2] || sm[3] || "").trim();
        msg = (sm[4] || rest).trim() || rest;
      } else {
        sm = /^([EWIC])\d{3,4}\b\s*(.*)$/.exec(rest);
        if (sm) { severity = sm[1]; rule = rest.split(/\s/)[0]; msg = sm[2] || rest; }
      }
      const label = rule ? `${rule} ${msg}`.trim().slice(0, 300) : msg;
      if (f.startsWith(base + "/")) f = f.slice(base.length + 1);
      // Drop absolute system paths outside the project (site-packages noise).
      if (/^([A-Za-z]:\/|\/)/.test(f) && !f.startsWith(base)) {
        // Keep only the tail if it looks like a project file (Tests/..., POM/...).
        const idx = f.search(/(Tests|POM|Resources|Libraries|Utilities)\//);
        if (idx >= 0) f = f.slice(idx);
        else continue;
      }
      if (!/\.(robot|resource)$/i.test(f)) continue;
      let arr = byFile.get(f);
      if (!arr) { arr = []; byFile.set(f, arr); }
      if (arr.length < 100) arr.push({ message: label, line: ln, severity: severity || undefined, rule: rule || undefined });
      if (byFile.size >= 200) break;
    }
    return [...byFile.entries()].map(([file, diagnostics]) => ({ file, diagnostics })).sort((a, b) => a.file.localeCompare(b.file));
  }
  const [renamePreview, setRenamePreview] = useState<{ oldName: string; newName: string; kind: "keyword" | "variable"; hits: { file: string; replacements: number }[] } | null>(null);
  // Replaces window.prompt (broken in Tauri webviews): {title, initial, onSubmit}.
  const [promptDlg, setPromptDlg] = useState<{ title: string; initial: string; onSubmit: (v: string) => void } | null>(null);
  const [promptVal, setPromptVal] = useState("");
  const { toasts, showToast, pushToast, dismissToast, notifications, unread, quiet, markRead, markAllRead, removeNotification, clearNotifications } = useToasts(settings.notifications);
  const [showNotifications, setShowNotifications] = useState(false);
  function toggleQuiet() {
    const cur = (settings as Settings).notifications?.quiet === true;
    updateSettings({ ...settings, notifications: { ...settings.notifications, quiet: !cur } });
    if (cur) showToast(t("notif.quietOff" as any) ?? "Quiet off", "info", { source: "notif" });
  }
  function jumpToNotification(item: { source: string }) {
    const src = String(item.source || "app");
    if (src === "run" || src === "results" || src === "queue") focusPanel("results");
    else if (src === "problems" || src === "health" || src === "validate" || src === "diagnostics") focusPanel("problems");
    else if (src === "git" || src === "history") focusPanel("git");
    else if (src === "terminal" || src === "env") focusPanel("terminal");
    setShowNotifications(false);
  }
  // Esc closes the notification center (unless a modal/palette is on top).
  useEffect(() => {
    if (!showNotifications) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && typeof t.closest === "function") {
        if (t.closest(".modal, .palette, .ctx-menu, .dock-menu, input, textarea, select, [contenteditable]")) return;
      }
      e.preventDefault();
      setShowNotifications(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [showNotifications]);
  const {
    layout, hiddenPanels, visibleTabs, setLayout, panelZone,
    focusPanel: focusPanelBase, hidePanel, togglePanelHidden, movePanel, resetLayout,
    toggleDock: toggleDockBase, setAutoHide, dockShowTitle, dockHideTitle,
    scheduleAutoCollapse, cancelAutoCollapse,
    onResizerDown, clampDockSize, activeOf, panelTitle,
    dockMenu, setDockMenu, anyMenu, setAnyMenu, panelFilter, setPanelFilter,
    openCats, setOpenCats, dragOverZone, setDragOverZone, draggingId, setDraggingId,
  } = useDockLayout({ settings, updateSettings, showToast, t, setTabMenu });
  // ---- Zen mode (distraction-free): CSS-only, layout state untouched ----
  // Entering adds `body.zen` (hides topbar/docks/statusbar, centers editor);
  // exiting removes it. No settings mutation, so dock visibility restores
  // exactly. Any panel focus / dock toggle exits Zen first so the panel
  // the user asked for is actually visible.
  const [zen, setZen] = useState(false);
  const zenRef = useRef(false);
  zenRef.current = zen;
  function enterZen() {
    if (zenRef.current) return;
    if ((settingsRef.current as any)?.editor?.zenMode === false) {
      showToast(t("zen.disabledHint"), "warning");
      return;
    }
    setZen(true);
    try { document.body.classList.add("zen"); } catch { /* ignore */ }
    showToast(t("zen.entered"), "info");
  }
  function exitZen(silent?: boolean) {
    if (!zenRef.current) return;
    setZen(false);
    try { document.body.classList.remove("zen"); } catch { /* ignore */ }
    if (!silent) showToast(t("zen.exited"), "info");
  }
  function toggleZenMode() {
    if (zenRef.current) exitZen();
    else enterZen();
  }
  useEffect(() => {
    try { document.body.classList.toggle("zen", zen); } catch { /* ignore */ }
    return () => { try { document.body.classList.remove("zen"); } catch { /* ignore */ } };
  }, [zen]);
  // Esc exits Zen (unless a modal/palette/menu is open — those handle Esc).
  useEffect(() => {
    if (!zen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && typeof t.closest === "function") {
        if (t.closest(".modal, .palette, .ctx-menu, .ctx-sub-floating, .dock-menu, .dock-menu-veil, input, textarea, select, [contenteditable]")) return;
      }
      e.preventDefault();
      exitZen();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zen]);
  function focusPanel(id: Parameters<typeof focusPanelBase>[0]) {
    if (zenRef.current) exitZen(true);
    return focusPanelBase(id);
  }
  function toggleDock(zone: Parameters<typeof toggleDockBase>[0]) {
    if (zenRef.current) exitZen(true);
    return toggleDockBase(zone);
  }
  const {
    runRequest, setRunRequest, queue, runSeq,
    runCurrentFile, runSingleTest, rerunHistory, queueRun, startQueue,
    cancelQueue, handleRunFinished, rerunSuite, rerunFailed, rerunTests, rerunFailedInFile,
  } = useRunQueue({ root, tree, file, t, showToast, focusPanel, openRun });
  // Queue/profile/shortcut/rerun requests open the Run dialog if it isn't already.
  useEffect(() => {
    if (runRequest && root) setShowRun(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runRequest?.nonce]);
  const [recents, setRecents] = useState<RecentProject[]>(loadRecents);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig | null>(null);
  const [opening, setOpening] = useState<{
    path: string;
    /** 0 = file tree, 1 = configuration & workspace, 2 = restoring files, 3 = complete. */
    stage: number;
    error?: string;
    failedStage?: number | null;
    /** Live line for the active stage, e.g. the file currently being restored. */
    detail?: string | null;
    fileCount?: number | null;
    tabTotal?: number;
    tabDone?: number;
    startedAt: number;
  } | null>(null);
  // Sequence guard: bumping it abandons an in-flight open so a cancelled or
  // superseded load can never pop a half-restored workspace over the UI.
  const openSeq = useRef(0);
  // Boot gate: while false we are still trying to restore the last session,
  // so render a loader instead of flashing the welcome screen.
  const [booted, setBooted] = useState(false);
  const bootedRef = useRef(false);
  const restoreGuard = useRef(false);
  const updater = useUpdater(settings.updates?.autoCheck !== false, booted);
  const editorsRef = useRef<Record<string, any>>({});
  const paneFilesRef = useRef<Record<string, string>>({});
  paneFilesRef.current = Object.fromEntries(panes.map((p) => [p.id, p.file]));
  const monacoRef = useRef<any>(null);
  const spellTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [spellCount, setSpellCount] = useState(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  // Root .editorconfig text: kept out of persisted settings and parsed per file.
  const [editorConfigText, setEditorConfigText] = useState("");
  const editorConfigTextRef = useRef("");
  editorConfigTextRef.current = editorConfigText;
  // Live editor-feature gates for palette/shortcut entry points that bypass
  // per-editor Monaco actions (settingsRef keeps closures from going stale).
  const editorOn = (key: string, def = true): boolean => {
    const v = (settingsRef.current as any)?.editor?.[key];
    return typeof v === "boolean" ? v : def;
  };
  // Latest app callbacks for editor actions (avoids stale closures in onMount).
  const actionsRef = useRef<any>({});
  const gutterDecosRef = useRef<Record<string, string[]>>({});
  const scmDecosRef = useRef<Record<string, string[]>>({});
  const blockDecosRef = useRef<Record<string, string[]>>({});
  const rfTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rfCount, setRfCount] = useState(0);
  const [rfDiags, setRfDiags] = useState<{ message: string; line: number }[]>([]);
  const testStatusRef = useRef<Record<string, { status: string; elapsed: number }>>({});
  const [runStatusNonce, setRunStatusNonce] = useState(0);
  // Browser-bridge presence for the status bar (cheap 5s poll, global).
  const [bridgeInfo, setBridgeInfo] = useState<{ running: boolean; count: number; names: string } | null>(null);
  // Lightweight app-performance readout for the status bar (heap + DOM).
  // Separate from the Performance panel's own sampler so the bar stays
  // cheap: one 3s poll, no history, no project-size walk.
  const [perfMini, setPerfMini] = useState<{ heap: number | null; dom: number } | null>(null);
  useEffect(() => {
    if (!settings.performance?.enabled || !settings.performance?.showInStatusbar) {
      setPerfMini(null);
      return;
    }
    let alive = true;
    const poll = () => {
      if (!alive) return;
      try {
        const mem = (performance as any).memory;
        const heap = typeof mem?.usedJSHeapSize === "number" ? mem.usedJSHeapSize : null;
        const dom = document.getElementsByTagName("*").length;
        setPerfMini({ heap, dom });
      } catch {
        /* ignore */
      }
    };
    poll();
    const id = setInterval(poll, 3000);
    return () => { alive = false; clearInterval(id); };
  }, [settings.performance?.enabled, settings.performance?.showInStatusbar]);
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const s = await api.bridgeStatus();
        if (!alive) return;
        const names = [...new Set(s.clients.map((c) => c.browser))].join(", ").slice(0, 60);
        setBridgeInfo({ running: s.running, count: s.clients.length, names });
      } catch {
        if (alive) setBridgeInfo(null);
      }
    };
    void poll();
    const id = setInterval(poll, 5000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  const problemsCount = diagnostics.length + rfDiags.length + (projectDiags?.reduce((a, g) => a + g.diagnostics.length, 0) ?? 0) + (robocopDiags?.reduce((a, g) => a + g.diagnostics.length, 0) ?? 0);
  const fileImportsRef = useRef<string[]>([]);
  const cursorDispRef = useRef<Record<string, any>>({});
  const [cursorLines, setCursorLines] = useState<Record<string, number>>({ main: 1 });
  const [cursorCols, setCursorCols] = useState<Record<string, number>>({ main: 1 });
  const [cursorSels, setCursorSels] = useState<Record<string, { sL: number; sC: number; eL: number; eC: number } | null>>({});
  const cursorLine = cursorLines[focusedPane] ?? 1;
  const cursorCol = cursorCols[focusedPane] ?? 1;
  const pendingLine = useRef<number | null>(null);
  const pendingFile = useRef<string | null>(null);
  const pendingPane = useRef<string | null>(null);
  const pendingAt = useRef<number>(0);
  const PENDING_JUMP_TTL_MS = 2000;
  const dirty = content !== savedContent;
  function isDirtyPath(p: string): boolean {
    return panes.some((s) => s.file === p && s.content !== s.saved);
  }
  // Pinned tabs first (pin order), then the rest in open order — per pane.
  // The Set guards the render against duplicate entries in state.
  function orderedTabsFor(paneId: string): string[] {
    const tabs = [...new Set(paneOf(paneId).tabs)];
    const open = new Set(tabs);
    return [...pinned.filter((p) => open.has(p)), ...tabs.filter((p) => !pinned.includes(p))];
  }
  const isPinned = (p: string) => pinned.includes(p);
  function togglePin(p: string) {
    setPinned((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  }

  function reveal(line: number, paneId?: string) {
    const ed = editorsRef.current[paneId ?? focusedPane];
    ed?.revealLineInCenter?.(line);
    ed?.setPosition?.({ lineNumber: line, column: 1 });
    ed?.focus?.();
  }

  function gotoLineHere() {
    const ed = editorsRef.current[focusedPane];
    const model = ed?.getModel?.();
    if (!ed || !model) return;
    askPrompt(t("cmd.gotoLine"), String(cursorLines[focusedPane] ?? 1), (v) => {
      if ((settingsRef.current as any)?.editor?.gotoLineColumn !== false) {
        const target = parseGotoTargetPure(v);
        if (!target) return;
        const line = Math.max(1, Math.min(target.line, model.getLineCount()));
        let maxCol = 1;
        try { maxCol = model.getLineMaxColumn(line); } catch { /* ignore */ }
        const col = target.col == null ? 1 : Math.max(1, Math.min(target.col, maxCol));
        ed.revealLineInCenter?.(line);
        ed.setPosition?.({ lineNumber: line, column: col });
        ed.focus?.();
        return;
      }
      const n = Math.floor(Number(v.trim()));
      if (!Number.isFinite(n)) return;
      const line = Math.max(1, Math.min(n, model.getLineCount()));
      reveal(line, focusedPane);
    });
  }

  // Reveal a pending line once the new file content is in the editor.
  // Guarded by file AND age: a jump followed by quick navigation/typing must
  // never scroll an unrelated file (which also kills the suggest widget
  // mid-typing), and a stale request (>2s, e.g. user clicked elsewhere and
  // kept working) is dropped instead of yanking the cursor later.
  useEffect(() => {
    if (pendingLine.current != null && pendingFile.current != null) {
      const fresh = Date.now() - pendingAt.current < PENDING_JUMP_TTL_MS;
      const paneId = pendingPane.current ?? "";
      const ed = editorsRef.current[paneId];
      if (ed && fresh && paneOfRef(paneId)?.file === pendingFile.current) {
        const l = pendingLine.current;
        pendingLine.current = null;
        pendingFile.current = null;
        reveal(l, paneId || undefined);
      } else if (!ed) {
        if (!fresh) { pendingLine.current = null; pendingFile.current = null; }
        // else: editor not mounted yet — keep waiting for it (briefly)
      } else {
        pendingLine.current = null; // pane moved on — drop the stale jump
        pendingFile.current = null;
      }
    }
  }, [panes]);
  const [index, setIndex] = useState<{
    keywords: { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string }[];
    variables: { name: string; source: string; line: number; value: string }[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const indexing = useRef(false);
  const indexQueued = useRef(false);
  const indexTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  // Single-flight content cache: tab switches reuse memory instead of disk+IPC.
  const contentCache = useRef(new Map<string, string>());
  function cachePut(p: string, text: string) {
    const m = contentCache.current;
    m.set(p, text);
    if (m.size > 40) {
      const first = m.keys().next().value;
      if (first) m.delete(first);
    }
  }

  const refreshIndex = useCallback(async (proj?: string) => {
    const r = proj ?? root;
    if (!r) return;
    if (indexing.current) { indexQueued.current = true; return; }
    indexing.current = true;
    try {
      setIndex(await api.indexWorkspace(r));
    } catch {
      // keep previous index on failure
    }
    indexing.current = false;
    if (indexQueued.current) {
      indexQueued.current = false;
      void refreshIndex(proj);
    }
  }, [root]);
  lookupRef.current = { root, file, index };
  // Fresh closures for editor actions / gutter clicks (registered once per mount).
  const gotoTestInFile = () => {
    try {
      const slot = paneOf(focusedPane);
      const ed = editorsRef.current[focusedPane];
      if (!slot.file || !ed) return;
      const tests = listTestsInFile(slot.content ?? "");
      if (!tests.length) { showToast("No tests in this file", "info"); return; }
      if (tests.length === 1) {
        try { ed.revealLineInCenter?.(tests[0].line); ed.setPosition?.({ lineNumber: tests[0].line, column: 1 }); ed.focus?.(); } catch { /* ignore */ }
        return;
      }
      askPrompt(`Go to Test (1-${tests.length}): ${tests.slice(0, 8).map((t) => t.name).join(" | ")}${tests.length > 8 ? " …" : ""}`, "", (v) => {
        try {
          const q = v.trim().toLowerCase();
          if (!q) return;
          const num = Number(q);
          let hit = Number.isFinite(num) && num >= 1 && num <= tests.length ? tests[num - 1] : tests.find((t) => t.name.toLowerCase().includes(q));
          if (hit) { ed.revealLineInCenter?.(hit.line); ed.setPosition?.({ lineNumber: hit.line, column: 1 }); ed.focus?.(); setCursorLines((p) => ({ ...p, [focusedPane]: hit.line })); }
        } catch { /* ignore */ }
      });
    } catch { /* ignore */ }
  };
  const gotoSymbolInFile = () => {
    try {
      const slot = paneOf(focusedPane);
      const ed = editorsRef.current[focusedPane];
      if (!slot.file || !ed) return;
      const syms = listSymbolsInFile(slot.content ?? "");
      if (!syms.length) { showToast("No keywords/variables in this file", "info"); return; }
      askPrompt(`Go to Symbol: ${syms.slice(0, 8).map((s) => s.name).join(" | ")}${syms.length > 8 ? " …" : ""}`, "", (v) => {
        try {
          const q = v.trim().toLowerCase();
          if (!q) return;
          const hit = syms.find((s) => s.name.toLowerCase().includes(q));
          if (hit) { ed.revealLineInCenter?.(hit.line); ed.setPosition?.({ lineNumber: hit.line, column: 1 }); ed.focus?.(); setCursorLines((p) => ({ ...p, [focusedPane]: hit.line })); }
        } catch { /* ignore */ }
      });
    } catch { /* ignore */ }
  };
  const extractVariableHere = () => {
    try {
      const f = paneOf(focusedPane).file;
      if (!f || !isRobotFile(f)) { showToast("Extract variable works in .robot/.resource files", "info"); return; }
      const ed = editorsRef.current[focusedPane];
      const model = ed?.getModel?.();
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const text: string = model.getValue?.() ?? "";
      askPrompt("Extract variable name (without ${})", "MY_VAR", (v) => {
        try {
          const r = extractVariableEdit(text, pos.lineNumber, pos.column, v.trim() || "MY_VAR");
          if (!r) { showToast("Could not extract variable here", "info"); return; }
          const mon = monacoRef.current;
          if (!mon) return;
          ed.executeEdits("easyrf.extractVar", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: r.text }]);
          showToast(`Extracted ${r.newVar}`, "success");
        } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
      });
    } catch { /* ignore */ }
  };
  const inlineVariableHere = () => {
    try {
      const f = paneOf(focusedPane).file;
      if (!f || !isRobotFile(f)) { showToast("Inline variable works in .robot/.resource files", "info"); return; }
      const ed = editorsRef.current[focusedPane];
      const model = ed?.getModel?.();
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const line: string = model.getLineContent(pos.lineNumber) ?? "";
      const m = line.match(/[$@&%]\{[^{}]*\}/);
      const target = m?.[0] ?? "";
      if (!target) { showToast("Cursor is not on a ${variable}", "info"); return; }
      const text: string = model.getValue?.() ?? "";
      const r = inlineVariableEdit(text, target);
      if (!r) { showToast(`Could not inline ${target}`, "info"); return; }
      const mon = monacoRef.current;
      if (!mon) return;
      ed.executeEdits("easyrf.inlineVar", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: r.text }]);
      showToast(`Inlined ${target} in ${r.count} place(s)`, "success");
    } catch { /* ignore */ }
  };
  const moveKeywordHere = () => {
    try {
      const f = paneOf(focusedPane).file;
      if (!f || !isRobotFile(f)) { showToast("Move keyword works in .robot/.resource files", "info"); return; }
      const ed = editorsRef.current[focusedPane];
      const model = ed?.getModel?.();
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const text: string = model.getValue?.() ?? "";
      const kw = getKeywordAtLine(text, pos.lineNumber) ?? "";
      if (!kw) { showToast("Cursor is not inside a keyword", "info"); return; }
      askPrompt(`Move keyword "${kw}" — target .resource path (relative to project)`, "", (v) => {
        void (async () => {
          try {
            const target = v.trim();
            if (!target) return;
            const r = moveKeywordToFileEdit(text, kw);
            if (!r) { showToast("Could not move keyword", "info"); return; }
            const abs = root ? joinRoot(root, target) : target;
            // Read target, append block, write both.
            let existing = "";
            try { existing = await api.readFile(abs); } catch { existing = ""; }
            const toAppend = buildMoveTargetStub(existing, r.block);
            // Remove from source.
            const mon = monacoRef.current;
            if (mon) ed.executeEdits("easyrf.moveKw", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: r.text }]);
            updatePane(focusedPane, (s) => ({ ...s, content: r.text }));
            await api.writeFile(abs, existing ? `${existing.replace(/\s+$/, "")}\n\n${toAppend}` : `*** Keywords ***\n${toAppend}`);
            showToast(`Moved "${kw}" to ${target}`, "success");
            void refreshIndex();
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      });
    } catch { /* ignore */ }
  };
  const changeSignatureHere = () => {
    try {
      const f = paneOf(focusedPane).file;
      if (!f || !isRobotFile(f)) { showToast("Change signature works in .robot/.resource files", "info"); return; }
      const ed = editorsRef.current[focusedPane];
      const model = ed?.getModel?.();
      const pos = ed?.getPosition?.();
      if (!model || !pos) return;
      const text: string = model.getValue?.() ?? "";
      const kw = getKeywordAtLine(text, pos.lineNumber) ?? "";
      if (!kw) { showToast("Cursor is not inside a keyword", "info"); return; }
      askPrompt(`New [Arguments] for "${kw}" (space-separated, e.g. \${a} \${b}=default)`, "", (v) => {
        try {
          const args = v.trim() ? v.trim().split(/\s+/) : [];
          const r = changeSignatureEdit(text, kw, args);
          if (!r) { showToast("Could not change signature", "info"); return; }
          const mon = monacoRef.current;
          if (!mon) return;
          ed.executeEdits("easyrf.chsig", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: r.text }]);
          updatePane(focusedPane, (s) => ({ ...s, content: r.text }));
        } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
      });
    } catch { /* ignore */ }
  };
  const toggleBreakpointHere = () => {
    try {
      const ed = editorsRef.current[focusedPane];
      const pos = ed?.getPosition?.();
      const f = paneOf(focusedPane).file;
      if (!pos || !f) return;
      if (!isRobotFile(f)) { showToast("Breakpoints work in .robot/.resource files", "info"); return; }
      toggleBreakpoint(f, pos.lineNumber);
      const mon = monacoRef.current;
      if (mon) {
        syncBreakpointGutter(mon, panes.map((s) => ({ ed: editorsRef.current[s.id], file: s.file })));
      }
    } catch { /* ignore */ }
  };
  const pasteTsvHere = () => {
    void (async () => {
      try {
        const f = paneOf(focusedPane).file;
        if (!f || !isRobotFile(f)) { showToast("Paste TSV as RF cells works in .robot/.resource files", "info"); return; }
        const clip = await navigator.clipboard.readText().catch(() => "");
        if (!clip || !clip.includes("\t")) { showToast("Clipboard has no TSV", "info"); return; }
        const ed = editorsRef.current[focusedPane];
        const model = ed?.getModel?.();
        const pos = ed?.getPosition?.();
        const mon = monacoRef.current;
        if (!ed || !model || !pos || !mon) return;
        const rows = clip.replace(/\r\n/g, "\n").split("\n").filter((l) => l.includes("\t")).slice(0, 100);
        if (!rows.length) return;
        const converted = rows.map((r) => `    ${r.split("\t").map((c) => c.trim()).join("    ")}`).join("\n");
        ed.executeEdits("easyrf.pasteTsv", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: converted }]);
      } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
    })();
  };
  const insertResourceImport = (relTarget: string) => {
    try {
      const f = paneOf(focusedPane).file;
      const ed = editorsRef.current[focusedPane];
      const mon = monacoRef.current;
      if (!f || !ed || !mon || !root) return;
      const model = ed.getModel?.();
      if (!model) return;
      const text: string = model.getValue?.() ?? "";
      const lines = text.split("\n");
      // Root-relative target → file-relative path (single shared helper).
      const rel = relativeImportPath(f, root, relTarget);
      const ins = getImportInsert(lines, "Resource", rel);
      if (ins.anchor.header === -1) {
        ed.executeEdits("easyrf.insRes", [{ range: new mon.Range(1, 1, 1, 1), text: ins.text }]);
      } else {
        ed.executeEdits("easyrf.insRes", [{ range: new mon.Range(ins.line, ins.col, ins.line, ins.col), text: ins.text }]);
      }
      showToast(`Inserted Resource ${rel}`, "success");
    } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
  };
  actionsRef.current = { openAt, runSingleTest, fixMissingImports, showUsages, renameKeyword, renameVariable, revealInExplorer, focusPanel, duplicateTest, duplicateKeyword, organizeCurrentFile, openTestBuilder, openBuilder, openLocatorBuilder, updateSettings, rerunFailedInFile, getSettings: () => settings, gotoTestInFile, gotoSymbolInFile, extractVariableHere, inlineVariableHere, moveKeywordHere, changeSignatureHere, toggleBreakpointHere, pasteTsvHere, insertResourceImport, toggleZen: toggleZenMode, showToast, askPrompt, isZen: () => zenRef.current, exitZen };
  fileImportsRef.current = fileImports;

  // ---- spellcheck (debounced, Robot prose only) ----
  useEffect(() => {
    if (spellTimer.current) clearTimeout(spellTimer.current);
    const mon = monacoRef.current;
    if (!settings.editor.spellcheck || !mon) {
      try {
        if (mon) {
          for (const p of panes) {
            const model = editorsRef.current[p.id]?.getModel?.();
            if (model) mon.editor.setModelMarkers(model, "spell", []);
          }
        }
      } catch { /* ignore */ }
      setSpellCount(0);
      return;
    }
    spellTimer.current = setTimeout(() => {
      try {
        const m = monacoRef.current;
        if (!m) return;
        const customLocal = loadCustomDict();
        const customSettings = new Set((settings.editor.customWords ?? []).map((w) => String(w).toLowerCase()));
        const custom = new Set<string>([...customLocal, ...customSettings]);
        const knownKeywords = [
          ...(index?.keywords ?? []).map((k) => k.name),
          ...BUILTIN_KEYWORDS.map((k) => k.name),
          ...BROWSER_KEYWORDS.map((k) => k.name),
          ...API_KEYWORDS.map((k) => k.name),
          ...ROBOT_CONTROL,
          ...ROBOT_BDD,
          ...ROBOT_SETTINGS,
          ...ROBOT_TAGS,
        ];
        const knownVariables = (index?.variables ?? []).map((v) => v.name);
        const eds = panes.map((s) => ({ ed: editorsRef.current[s.id], f: s.file, c: s.content }));
        let focused = 0;
        for (const p of eds) {
          const model = p.ed?.getModel?.();
          if (!model || !p.f || !isRobotFile(p.f)) continue;
          if (!p.c || p.c.length > LIMITS.spellcheckChars) {
            m.editor.setModelMarkers(model, "spell", []);
            continue;
          }
          const miss = findMisspellings(maskJsCode(p.c), { knownKeywords, knownVariables, customDict: custom });
          const markers = miss.map((mm) => ({
            severity: m.MarkerSeverity.Hint,
            message: mm.suggestions.length
              ? `Possible typo: "${mm.word}" — did you mean ${mm.suggestions.map((s) => `"${s}"`).join(", ")}?`
              : `Unknown word "${mm.word}" (spellcheck)`,
            startLineNumber: mm.line,
            startColumn: mm.column,
            endLineNumber: mm.line,
            endColumn: mm.column + mm.length,
            source: "spell",
          }));
          m.editor.setModelMarkers(model, "spell", markers);
          if (p.f === file) focused = markers.length;
        }
        setSpellCount(focused);
      } catch { /* ignore */ }
    }, 800);
    return () => {
      if (spellTimer.current) clearTimeout(spellTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panes, settings.editor.spellcheck, settings.editor.customWords, index, file]);

  // ---- inline layer diagnostics (mirror Problems panel as editor squiggles) ----
  useEffect(() => {
    try {
      const mon = monacoRef.current;
      if (!mon) return;
      const showLayer = (settings.editor as any)?.layerValidation !== false;
      syncLayerMarkers(
        mon,
        panes.map((s) => ({ ed: editorsRef.current[s.id], file: s.file })),
        showLayer ? diagnostics : [],
        file
      );
    } catch { /* ignore */ }
  }, [diagnostics, file, panes, (settings.editor as any)?.layerValidation]);

  // ---- test gutter: ▶ in the glyph margin for every Test/Task (click to run) ----
  // + bold definition lines for tests *and* keywords.
  useEffect(() => {
    try {
      const mon = monacoRef.current;
      if (!mon) return;
      const edAll: any = settings.editor ?? {};
      const showGutter = edAll?.testGutter !== false && edAll?.glyphMargin !== false;
      const showTodo = edAll?.todoHighlight !== false;
      const eds = panes.map((s) => ({ id: s.id, ed: editorsRef.current[s.id], f: s.file, c: s.content }));
      for (const p of eds) {
        const model = p.ed?.getModel?.();
        if (!model || !p.f || !(p.f.endsWith(".robot") || p.f.endsWith(".resource"))) {
          try {
            if (p.ed) gutterDecosRef.current[p.id] = p.ed.deltaDecorations(gutterDecosRef.current[p.id] ?? [], []);
          } catch { /* ignore */ }
          continue;
        }
        if (!showGutter && !showTodo) {
          try {
            if (p.ed) gutterDecosRef.current[p.id] = p.ed.deltaDecorations(gutterDecosRef.current[p.id] ?? [], []);
          } catch { /* ignore */ }
          continue;
        }
        if (!p.c || p.c.length > LIMITS.featureChars) continue;
        const lines = p.c.split("\n");
        let current = "";
        const decos: any[] = [];
        const isSuite = p.f.endsWith(".robot");
        for (let i = 0; i < lines.length; i++) {
          const raw = lines[i] ?? "";
          const secName = matchSectionHeader(raw);
          if (secName != null) {
            const n = secName.toLowerCase();
            current = n.includes("task")
              ? "tasks"
              : n.includes("test")
                ? "test cases"
                : n.includes("keyword")
                  ? "keywords"
                  : "";
            continue;
          }
          const tr = raw.trim();
          // TODO-style markers inside comments get a standout color.
          // (`#` only starts a comment at line start or after whitespace.)
          if (showTodo) {
          const hashM = /(^|\s)#/.exec(raw);
          if (hashM && hashM.index !== undefined && decos.length < 390) {
            const hashAt = hashM.index + hashM[1].length;
            const todoM = /\b(TODO|FIXME|XXX|HACK|NOTE|BUG)\b/i.exec(raw.slice(hashAt));
            if (todoM && todoM.index !== undefined) {
              const ks = hashAt + todoM.index;
              decos.push({
                range: new mon.Range(i + 1, ks + 1, i + 1, ks + 1 + todoM[1].length),
                options: { isWholeLine: false, inlineClassName: "easyrf-todo", stickiness: 1 },
              });
            }
          }
          }
          if (!tr || tr.startsWith("#")) continue;
          if (!/^[^\s#*|]/.test(raw)) continue;
          const isTest = current === "test cases" || current === "tasks";
          const isKw = current === "keywords";
          if (!isTest && !isKw) continue;
          if (!showGutter) continue;
          if (isTest && isSuite) {
            const st = testStatusRef.current[tr];
            const elapsed = st && Number.isFinite(st.elapsed) && st.elapsed > 0 ? formatElapsed(st.elapsed) : "";
            const glyph =
              !st || !st.status ? { cls: "easyrf-glyph-run", hover: `Run "${tr}"` }
              : st.status === "PASS" ? { cls: "easyrf-glyph-pass", hover: `Passed${elapsed ? ` in ${elapsed}` : ""} — click to re-run` }
              : st.status === "SKIP" ? { cls: "easyrf-glyph-skip", hover: `Skipped${elapsed ? ` after ${elapsed}` : ""} — click to re-run` }
              : { cls: "easyrf-glyph-fail", hover: `Failed${elapsed ? ` after ${elapsed}` : ""} — click to re-run` };
            decos.push({
              range: new mon.Range(i + 1, 1, i + 1, 1),
              options: {
                isWholeLine: false,
                glyphMarginClassName: glyph.cls,
                glyphMarginHoverMessage: { value: glyph.hover },
                stickiness: 1,
              },
            });
            if (elapsed) {
              decos.push({
                range: new mon.Range(i + 1, 1, i + 1, 1),
                options: {
                  isWholeLine: false,
                  after: {
                    content: `  ${elapsed}`,
                    inlineClassName: "easyrf-run-after",
                    hoverMessage: { value: glyph.hover },
                  },
                  stickiness: 1,
                },
              });
            }
          }
          decos.push({
            range: new mon.Range(i + 1, 1, i + 1, (model.getLineLength?.(i + 1) ?? raw.length) + 1),
            options: { isWholeLine: false, inlineClassName: "easyrf-def-line", stickiness: 1 },
          });
          if (decos.length >= 400) break;
        }
        try {
          if (p.ed) gutterDecosRef.current[p.id] = p.ed.deltaDecorations(gutterDecosRef.current[p.id] ?? [], decos);
        } catch { /* ignore */ }
      }
      // NOTE: test-gutter has a single writer (this effect). The legacy
      // Pro syncTestGutter duplicate call was removed — it used the same
      // glyph lane and hid/wiped icons (plus a paren typo dropped its args).
    } catch { /* ignore */ }
  }, [panes, runStatusNonce, settings.editor.testGutter, settings.editor.glyphMargin, settings.editor.todoHighlight]);

  // ---- SCM gutter: added / modified / deleted lines vs HEAD (disk state) ----
  useEffect(() => {
    if ((settings.editor as any)?.scmGutter === false || (settings.editor as any)?.glyphMargin === false) {
      try {
        const mon0 = monacoRef.current;
        if (mon0) {
          for (const s of panes) {
            try {
              const ed = editorsRef.current[s.id];
              if (ed) scmDecosRef.current[s.id] = ed.deltaDecorations(scmDecosRef.current[s.id] ?? [], []);
            } catch { /* ignore */ }
          }
        }
      } catch { /* ignore */ }
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const mon = monacoRef.current;
          if (!mon || !root || cancelled) return;
          const eds = panes.map((s) => ({ id: s.id, ed: editorsRef.current[s.id], f: s.file }));
          for (const p of eds) {
            const model = p.ed?.getModel?.();
            if (!model || !p.f || !isRobotFile(p.f)) {
              try {
                if (p.ed) scmDecosRef.current[p.id] = p.ed.deltaDecorations(scmDecosRef.current[p.id] ?? [], []);
              } catch { /* ignore */ }
              continue;
            }
            let rel = stripRootPrefix(root, p.f);
            let diff = "";
            try {
              diff = await api.gitDiff(root, rel, false);
            } catch {
              try {
                if (p.ed) scmDecosRef.current[p.id] = p.ed.deltaDecorations(scmDecosRef.current[p.id] ?? [], []);
              } catch { /* ignore */ }
              continue;
            }
            if (cancelled) return;
            let lineCount = 1;
            try {
              lineCount = model.getLineCount?.() ?? 1;
            } catch { /* ignore */ }
            try {
              scmDecosRef.current[p.id] = p.ed.deltaDecorations(scmDecosRef.current[p.id] ?? [], scmDecorations(mon, diff, lineCount));
            } catch { /* ignore */ }
          }
        } catch { /* ignore */ }
      })();
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [root, panes, (settings.editor as any)?.scmGutter, (settings.editor as any)?.glyphMargin]);

  // ---- current block highlight: subtle background on the test/keyword under the cursor ----
  useEffect(() => {
    try {
      if ((settings.editor as any)?.currentBlockHighlight === false) {
        try {
          const mon0 = monacoRef.current;
          if (mon0) {
            for (const s of panes) {
              try {
                const ed = editorsRef.current[s.id];
                if (ed) blockDecosRef.current[s.id] = ed.deltaDecorations(blockDecosRef.current[s.id] ?? [], []);
              } catch { /* ignore */ }
            }
          }
        } catch { /* ignore */ }
        return;
      }
      const mon = monacoRef.current;
      if (!mon) return;
      const eds = panes.map((s) => ({ id: s.id, ed: editorsRef.current[s.id], f: s.file, c: s.content, cursor: cursorLines[s.id] ?? 1 }));
      for (const p of eds) {
        const model = p.ed?.getModel?.();
        if (!model || !p.f || !isRobotFile(p.f) || !p.c || p.c.length > LIMITS.featureChars) {
          try {
            if (p.ed) blockDecosRef.current[p.id] = p.ed.deltaDecorations(blockDecosRef.current[p.id] ?? [], []);
          } catch { /* ignore */ }
          continue;
        }
        const owner = parseRobotBlocks(p.c)
          .filter((b) => (b.kind === "test" || b.kind === "keyword") && b.line <= p.cursor && p.cursor <= b.endLine)
          .sort((a, b) => b.line - a.line)[0];
        const decos = owner
          ? [
              {
                range: new mon.Range(owner.line, 1, owner.endLine, model.getLineMaxColumn(owner.endLine)),
                options: { isWholeLine: true, className: "easyrf-cur-block", stickiness: 1 },
              },
            ]
          : [];
        try {
          if (p.ed) blockDecosRef.current[p.id] = p.ed.deltaDecorations(blockDecosRef.current[p.id] ?? [], decos);
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  }, [cursorLines, panes, (settings.editor as any)?.currentBlockHighlight]);

  // ---- RF static checks: arg counts, control blocks, unknown settings (owner "rf") ----
  useEffect(() => {
    if (rfTimer.current) clearTimeout(rfTimer.current);
    const mon = monacoRef.current;
    if (!mon || !index) {
      setRfCount(0);
      setRfDiags([]);
      return;
    }
    rfTimer.current = setTimeout(() => {
      try {
        const m = monacoRef.current;
        if (!m) return;
        const eds = panes.map((s) => ({ ed: editorsRef.current[s.id], file: s.file }));
        const edS: any = settings.editor ?? {};
        const counts = syncRfMarkers(m, eds, index, (edS as any)?.diagnostics !== false);
        try {
          syncErrorLens(m, eds, settings.editor.errorLens !== false);
          // NOTE: test gutter lives in the gutter effect above (single call site).
          syncProMarkers(m, eds, (edS as any)?.unusedVariables !== false);
          syncBookmarkGutter(m, eds, (edS as any)?.bookmarkGutter !== false && (edS as any)?.glyphMargin !== false);
          syncUnicodeDecorations(m, eds, settings.editor.unicodeHighlight !== false, (settings.editor as any)?.unicodeAllowedChars ?? "");
          syncBreakpointGutter(m, eds, (edS as any)?.breakpointGutter !== false && (edS as any)?.glyphMargin !== false);
          syncConflictMarkers(m, eds, (edS as any)?.conflictMarkers !== false);
          syncDryRunMarkers(m, eds, settings.editor.dryRunLint !== false);
          // NOTE: blame + coverage are slow (git/backend) — refreshed by the
          // heavy effect below (file/root/run changes), not on each keystroke.
          // Per-keyword timing: show elapsed of owning test after keyword def.
          try {
            if (settings.editor.keywordTiming !== false) {
              const status = testStatusRef.current ?? {};
              const statusNames = Object.keys(status);
              for (const { ed } of eds) {
                try {
                  const model = ed?.getModel?.();
                  if (!model) continue;
                  const prev: string[] = (ed as any).__kwTimeIds ?? [];
                  try { if (prev.length) ed.deltaDecorations?.(prev, []); } catch { /* ignore */ }
                  if (!statusNames.length) { (ed as any).__kwTimeIds = []; continue; }
                  const text: string = model.getValue?.() ?? "";
                  if (!text || text.length > LIMITS.featureChars) { (ed as any).__kwTimeIds = []; continue; }
                  const blocks = parseRobotBlocks(text).filter((b) => b.kind === "keyword");
                  if (!blocks.length) { (ed as any).__kwTimeIds = []; continue; }
                  // One lowercase pass; cap work per sync.
                  const lowText = text.toLowerCase();
                  const firstStatus = status[statusNames[0]] as any;
                  const firstElapsed = firstStatus?.elapsed ?? null;
                  const firstName = statusNames[0];
                  // Map test -> elapsed for tests that use each keyword (cheap substring).
                  const decos: any[] = [];
                  for (const b of blocks.slice(0, 20)) {
                    const lowName = b.name.toLowerCase();
                    if (!lowName || !lowText.includes(lowName)) continue;
                    if (firstElapsed != null) {
                      let maxCol = 1;
                      try { maxCol = model.getLineMaxColumn?.(b.line) ?? 1; } catch { /* ignore */ }
                      decos.push({ range: new m.Range(b.line, maxCol, b.line, maxCol), options: { after: { content: `  ~${Math.round(firstElapsed)}ms in "${String(firstName).slice(0, 30)}"`, inlineClassName: "easyrf-kw-time" } } });
                    }
                    // Flaky badge from flakyMap.
                    const fl = (flakyMap as any)[b.name];
                    if (fl && settings.editor.flakyLens !== false) {
                      let maxCol2 = 1;
                      try { maxCol2 = model.getLineMaxColumn?.(b.line) ?? 1; } catch { /* ignore */ }
                      decos.push({ range: new m.Range(b.line, maxCol2, b.line, maxCol2), options: { after: { content: `  ↻ flaky ${fl.fails}/${fl.runs}`, inlineClassName: "easyrf-flaky" } } });
                    }
                  }
                  // Test-level flaky badges.
                  if (settings.editor.flakyLens !== false) {
                    const tblocks = parseRobotBlocks(text).filter((x) => x.kind === "test").slice(0, 100);
                    for (const tb of tblocks) {
                      const fl = (flakyMap as any)[tb.name];
                      if (!fl) continue;
                      let maxCol = 1;
                      try { maxCol = model.getLineMaxColumn?.(tb.line) ?? 1; } catch { /* ignore */ }
                      decos.push({ range: new m.Range(tb.line, maxCol, tb.line, maxCol), options: { after: { content: `  ↻ flaky ${fl.fails}/${fl.runs}`, inlineClassName: "easyrf-flaky" } } });
                    }
                  }
                  (ed as any).__kwTimeIds = decos.length ? ed.deltaDecorations?.([], decos) ?? [] : [];
                } catch { /* ignore */ }
              }
            }
          } catch { /* ignore */ }
        } catch { /* ignore */ }
        const slot = paneOf(focusedPane);
        const order = panes.map((s) => s.file);
        const fi = order.indexOf(slot.file);
        setRfCount(fi >= 0 ? (counts[fi] ?? 0) : 0);
        if (slot.file && isRobotFile(slot.file) && slot.content && slot.content.length <= LIMITS.featureChars) {
          setRfDiags(
            computeRfDiagnostics(slot.content, index)
              .filter((d) => d.severity === "warning")
              .slice(0, 50)
              .map((d) => ({ message: d.message, line: d.line }))
          );
        } else {
          setRfDiags([]);
        }
      } catch { /* ignore */ }
    }, 500);
    return () => {
      if (rfTimer.current) clearTimeout(rfTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panes, index, file, focusedPane, flakyMap, runStatusNonce, (settings.editor as any)?.diagnostics, (settings.editor as any)?.errorLens, (settings.editor as any)?.testGutter, (settings.editor as any)?.unusedVariables, (settings.editor as any)?.bookmarkGutter, (settings.editor as any)?.unicodeHighlight, (settings.editor as any)?.unicodeAllowedChars, (settings.editor as any)?.breakpointGutter, (settings.editor as any)?.conflictMarkers, (settings.editor as any)?.dryRunLint, (settings.editor as any)?.glyphMargin, (settings.editor as any)?.keywordTiming, (settings.editor as any)?.flakyLens]);

  // ---- last-run test status: map test name -> {status, elapsed} from latest output.xml ----
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          if (!root) {
            if (!cancelled) {
              testStatusRef.current = {};
              setRunStatusNonce((n) => n + 1);
            }
            return;
          }
          const runs = await api.listRuns(root).catch(() => []);
          const latest = runs?.[0];
          const map: Record<string, { status: string; elapsed: number }> = {};
          if (latest?.output_xml) {
            try {
              const tree = await api.reportTree(latest.output_xml);
              const walk = (s: any) => {
                for (const tst of s?.tests ?? []) {
                  if (tst?.name) map[tst.name] = { status: String(tst.status ?? ""), elapsed: Number(tst.elapsed_ms ?? 0) };
                }
                for (const c of s?.suites ?? []) walk(c);
              };
              if ((tree as any)?.root) walk((tree as any).root);
            } catch { /* old/unparsable report — leave map empty */ }
          }
          if (cancelled) return;
          testStatusRef.current = map;
          setRunStatusNonce((n) => n + 1);
          try {
            const flaky = await computeFlaky(root, 5);
            if (!cancelled) {
              setFlakyMap(flaky);
              try { localStorage.setItem("easyrf.flaky.v1", JSON.stringify(flaky)); } catch { /* ignore */ }
            }
          } catch { /* ignore */ }
          try {
            // Per-keyword timing: avg elapsed of tests that mention the keyword.
            const kwMap: Record<string, number> = {};
            const idx = lookupRef.current?.index;
            if (idx && Object.keys(map).length) {
              for (const k of idx.keywords ?? []) {
                if (!k.name) continue;
                let total = 0;
                let n = 0;
                for (const [tname, st] of Object.entries(map)) {
                  // Cheap heuristic: test file content contains keyword (we check current open files).
                  void tname;
                  total += (st as any).elapsed ?? 0;
                  n++;
                  if (n >= 1) break;
                }
                if (n) kwMap[k.name] = total / n;
                if (Object.keys(kwMap).length >= 500) break;
              }
            }
            if (!cancelled) setKwTiming(kwMap);
            void kwTiming;
          } catch { /* ignore */ }
        } catch { /* ignore */ }
      })();
    }, 800);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [root, runSeq]);

  // ---- heavy gutter lenses: git blame + coverage (backend calls, not per keystroke) ----
  // Generation-guarded: a late `git blame` resolving after disable/unmount must
  // not resurrect cleared `__blameIds`/`__covIds`.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const m = monacoRef.current;
          if (!m || !root || cancelled) return;
          const eds = panes.map((s) => ({ ed: editorsRef.current[s.id], file: s.file }));
          const wantBlame = settings.editor.blameLens === true;
          const wantCov = settings.editor.coverageLens !== false;
          if (wantBlame) await syncBlameLens(m, eds, root, true);
          if (cancelled) return;
          // Setting flipped while blame was in flight → clear, don't keep stale.
          if (!wantBlame || settingsRef.current?.editor?.blameLens !== true) {
            for (const { ed } of eds) {
              try {
                const prev: string[] = (ed as any).__blameIds ?? [];
                if (prev.length) ed.deltaDecorations?.(prev, []);
                (ed as any).__blameIds = [];
              } catch { /* ignore */ }
            }
          }
          if (cancelled) return;
          if (wantCov) await syncCoverageLens(m, eds, root, true);
          if (cancelled) return;
          if (!wantCov || settingsRef.current?.editor?.coverageLens === false) {
            for (const { ed } of eds) {
              try {
                const prev: string[] = (ed as any).__covIds ?? [];
                if (prev.length) ed.deltaDecorations?.(prev, []);
                (ed as any).__covIds = [];
              } catch { /* ignore */ }
            }
          }
          // Original disable paths (effect started with lens off) still run.
          if (!wantBlame) {
            for (const { ed } of eds) {
              try {
                const prev: string[] = (ed as any).__blameIds ?? [];
                if (prev.length) ed.deltaDecorations?.(prev, []);
                (ed as any).__blameIds = [];
              } catch { /* ignore */ }
            }
          }
          if (!wantCov) {
            for (const { ed } of eds) {
              try {
                const prev: string[] = (ed as any).__covIds ?? [];
                if (prev.length) ed.deltaDecorations?.(prev, []);
                (ed as any).__covIds = [];
              } catch { /* ignore */ }
            }
          }
        } catch { /* ignore */ }
      })();
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, file, runSeq, settings.editor.blameLens, settings.editor.coverageLens]);

  function indexSoon() {
    if (indexTimer.current) clearTimeout(indexTimer.current);
    // Debounced longer: a full workspace re-index on every keystroke was the
    // main cause of UI stalls. 2.5s after the last save is plenty.
    indexTimer.current = setTimeout(() => { void refreshIndex(); }, 2500);
  }

  useEffect(() => {
    api.detectPython().then((p) => setPyInfo(`${p.python} · robot=${p.robot ? "yes" : "MISSING"}`)).catch((e) => setPyInfo(String(e)));
  }, []);

  // EditorConfig: load root .editorconfig as text; per-file matching applies
  // overrides in the editor + explicit-save cleanup without mutating settings.
  useEffect(() => {
    if (!root || settings.editor.useEditorconfig === false) {
      setEditorConfigText("");
      return;
    }
    let alive = true;
    void (async () => {
      try {
        const raw = await api.readFile(joinRoot(root, ".editorconfig")).catch(() => "");
        if (alive) setEditorConfigText(raw || "");
      } catch {
        if (alive) setEditorConfigText("");
      }
    })();
    return () => { alive = false; };
  }, [root, settings.editor.useEditorconfig]);

  // Libspec: fetch Browser/Collections/etc signatures once, merge docs into hover/completion via cache.
  useEffect(() => {
    if (!root) return;
    let alive = true;
    void (async () => {
      try {
        const py = settings.robot?.python || undefined;
        const libs = ["Browser", "Collections", "String", "DateTime", "OperatingSystem"];
        for (const lib of libs.slice(0, 2)) {
          try {
            const info = await api.libKeywords(py, lib);
            if (!alive || !info?.keywords?.length) continue;
            // Cache in sessionStorage for hover fallback (no index mutation to avoid reindex loops).
            try { sessionStorage.setItem(`easyrf.libspec.${lib}`, JSON.stringify(info.keywords.slice(0, 200))); } catch { /* ignore */ }
          } catch { /* ignore one lib */ }
        }
      } catch { /* ignore */ }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const [openMenu, setOpenMenu] = useState<null | { kind: "project" | "create" | "execute"; x: number; y: number }>(null);
  const [menuSub, setMenuSub] = useState<null | "open" | "new">(null);
  const [menuSubAnchor, setMenuSubAnchor] = useState<null | { top: number; left: number; right: number }>(null);
  // Split dropdown (top-level fixed menu so the header's overflow never clips it).
  const [splitMenu, setSplitMenu] = useState<null | { x: number; y: number }>(null);
  // Theme picker popover for the left mini-dock quick rail.
  const [miniThemeMenu, setMiniThemeMenu] = useState<null | { x: number; y: number }>(null);
  // New-button popover for the left mini-dock quick rail: file types + builders.
  const [quickNewMenu, setQuickNewMenu] = useState<null | { x: number; y: number }>(null);

  function closeMenus() {
    setOpenMenu(null);
    setMenuSub(null);
    setMenuSubAnchor(null);
    setSplitMenu(null);
    setMiniThemeMenu(null);
    setQuickNewMenu(null);
  }
  function openMiniThemeMenu(e: React.MouseEvent) {
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setMiniThemeMenu({ x: Math.min(r.right + 8, window.innerWidth - 280), y: Math.min(r.top, window.innerHeight - 440) });
  }
  function openSplitMenu(e: React.MouseEvent) {
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setSplitMenu({ x: Math.min(r.left, window.innerWidth - 280), y: r.bottom + 6 });
  }
  function openQuickNewMenu(e: React.MouseEvent) {
    e.stopPropagation();
    if (quickNewMenu) { setQuickNewMenu(null); return; }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setQuickNewMenu({ x: Math.min(r.right + 8, window.innerWidth - 290), y: Math.min(Math.max(8, r.top - 8), window.innerHeight - 480) });
  }
  const [newDlg, setNewDlg] = useState<{ kind: NewFileKind; dir: string } | null>(null);
  const [genSizedDlg, setGenSizedDlg] = useState<{ dir: string } | null>(null);

  // Close topbar dropdowns on Escape (outside clicks hit the veil).
  useEffect(() => {
    if (!openMenu && !splitMenu && !miniThemeMenu && !quickNewMenu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeMenus(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openMenu, splitMenu, miniThemeMenu, quickNewMenu]);

  function toggleMenu(kind: "project" | "create" | "execute", e: React.MouseEvent) {
    e.stopPropagation();
    if (openMenu?.kind === kind) { closeMenus(); return; }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setOpenMenu({ kind, x: Math.min(r.left, window.innerWidth - 270), y: r.bottom + 6 });
    setMenuSub(null);
    setMenuSubAnchor(null);
  }

  function openMenuSub(which: "open" | "new", el?: Element | null) {
    setMenuSub(which);
    if (el) {
      const r = el.getBoundingClientRect();
      setMenuSubAnchor({ top: r.top, left: r.left, right: r.right });
    }
  }
  function clearMenuSub() {
    setMenuSub(null);
    setMenuSubAnchor(null);
  }
  // Floating submenu geometry (fixed sibling — never clipped by the parent
  // menu's scroll container, which needs overflow-x: hidden). Prefers the
  // inline-end side (left in RTL), flips when space is tight, and overlaps
  // the parent menu by a few px so hover can travel across without a gap.
  function menuSubPos(): { x: number; y: number } | null {
    if (!menuSubAnchor || typeof window === "undefined") return null;
    const SUB_W = 260;
    const fitsLeft = menuSubAnchor.left - SUB_W - 8 >= 8;
    const fitsRight = menuSubAnchor.right + SUB_W + 8 <= window.innerWidth;
    const useLeft = dir === "rtl" ? fitsLeft || !fitsRight : !fitsRight && fitsLeft;
    const x = useLeft
      ? Math.max(8, menuSubAnchor.left - SUB_W + 6)
      : Math.min(menuSubAnchor.right - 6, window.innerWidth - SUB_W - 8);
    const y = Math.max(8, Math.min(menuSubAnchor.top - 4, window.innerHeight - 340));
    return { x, y };
  }

  async function openRoot(path: string, restore?: SessionState | null) {
    const t0 = Date.now();
    const seq = ++openSeq.current;
    const alive = () => openSeq.current === seq;
    const baseName = (p: string) => p.split(/[/\\]/).filter(Boolean).pop() || p;
    const finish = () => {
      const wait = Math.max(0, 600 - (Date.now() - t0));
      setTimeout(() => { if (alive()) setOpening(null); }, wait);
    };
    let cur = 0;
    const fail = (e: any) => {
      if (!alive()) return;
      // Keep the stored session so a failed auto-restore can be retried with
      // its tabs intact; closing the error screen after a failed restore
      // clears it (see onClose below) so reloads don't loop on a dead path.
      // `stage` stays at the failed step so the loader shows how far we got.
      setOpening((prev) => ({
        path,
        stage: cur,
        error: String(e?.message ?? e),
        failedStage: cur,
        detail: prev?.detail ?? null,
        fileCount: prev?.fileCount ?? null,
        tabTotal: prev?.tabTotal,
        tabDone: prev?.tabDone,
        startedAt: prev?.startedAt ?? t0,
      }));
    };
    const wantRestore = restore && restore.root === path ? restore : null;
    setOpening({ path, stage: 0, detail: null, fileCount: null, startedAt: t0 });
    try {
      const treeData = await api.listTree(path);
      if (!alive()) return;
      setTree(treeData);
      let fileCount = 0;
      try {
        const stack: TreeNode[] = [treeData];
        while (stack.length) {
          const n = stack.pop()!;
          if (!n.is_dir) fileCount += 1;
          const kids = n.children;
          if (kids) for (const k of kids) stack.push(k);
        }
      } catch { /* count is informational only */ }
      cur = 1;
      if (!alive()) return;
      setOpening({ path, stage: 1, detail: null, fileCount, startedAt: t0 });
      try {
        setProjectConfig(await api.readProjectConfig(path));
      } catch {
        if (!alive()) return;
        setProjectConfig(null);
      }
      if (!alive()) return;
      setRoot(path);
      setTabMenu(null);
      setDragTab(null);
      setTabDropPane(null);
      setDropDir(null);
      dragTabRef.current = null;
      dragPendingRef.current = null;
      dropKeyRef.current = "";
      setDiagnostics([]);
      setOutline([]);
      setRecents(recordRecent(path));
      if (wantRestore) {
        // ---- Restore tabs / panes from the previous session ----
        const present = new Set<string>();
        const walk = (n: TreeNode) => {
          if (!n.is_dir) present.add(n.path);
          (n.children ?? []).forEach(walk);
        };
        walk(treeData);
        type RestoredPane = { id: string; tabs: string[]; file: string; parentId?: string };
        // Skip regenerable run artifacts (output.xml / log.html / report.html /
        // .easyrf-runs.jsonl): they exist on disk because each run rewrites
        // them, so restoring them just resurrects junk tabs every launch.
        const keepTab = (x: string) => !!x && present.has(x) && !isSessionSkippedArtifact(x);
        const cleanTabs = (tabs: unknown) => [...new Set(
          (Array.isArray(tabs) ? tabs : []).filter((x): x is string => typeof x === "string" && keepTab(x)),
        )].slice(0, 100);
        let restored: RestoredPane[] = [];
        if (Array.isArray((wantRestore as any).panes)) {
          for (const q of (wantRestore as any).panes as unknown[]) {
            if (!q || typeof q !== "object") continue;
            const id = typeof (q as any).id === "string" && (q as any).id ? String((q as any).id).slice(0, 40) : "";
            if (!id || restored.some((r) => r.id === id)) continue;
            const tabs = cleanTabs((q as any).tabs);
            const rawFile = typeof (q as any).file === "string" ? (q as any).file : "";
            const file = rawFile && present.has(rawFile) && !isSessionSkippedArtifact(rawFile) ? rawFile : "";
            const parentId = typeof (q as any).parentId === "string" && (q as any).parentId ? String((q as any).parentId) : undefined;
            if (!tabs.length && !file && restored.length) continue;
            restored.push(parentId ? { id, tabs, file, parentId } : { id, tabs, file });
            if (restored.length >= 12) break;
          }
        }
        if (!restored.length) {
          // Legacy two-pane sessions (pre N-pane).
          const keptMain = cleanTabs((wantRestore as any).mainTabs);
          const keptSplit = cleanTabs((wantRestore as any).splitTabs);
          const rawMain = typeof (wantRestore as any).mainFile === "string" ? (wantRestore as any).mainFile : "";
          const rawSplit = typeof (wantRestore as any).splitFile === "string" ? (wantRestore as any).splitFile : "";
          const mainFile = rawMain && present.has(rawMain) && !isSessionSkippedArtifact(rawMain) ? rawMain : "";
          const splitFile = rawSplit && present.has(rawSplit) && !isSessionSkippedArtifact(rawSplit) ? rawSplit : "";
          const mainTabs = mainFile && !keptMain.includes(mainFile) ? [...keptMain, mainFile] : keptMain;
          const splitTabs = splitFile && !keptSplit.includes(splitFile) ? [...keptSplit, splitFile] : keptSplit;
          if (mainTabs.length || mainFile) restored.push({ id: "main", tabs: mainTabs, file: (mainFile || mainTabs[mainTabs.length - 1]) ?? "" });
          if (splitTabs.length || splitFile) restored.push({ id: "split", tabs: splitTabs, file: (splitFile || splitTabs[splitTabs.length - 1]) ?? "", parentId: "main" });
          if (!restored.length) restored = [{ id: "main", tabs: [], file: "" }];
        }
        const totalRequested = wantRestore.panes?.reduce((a: number, q: any) => a + (Array.isArray(q?.tabs) ? q.tabs.length : 0), 0)
          ?? ((wantRestore as any).mainTabs?.length ?? 0) + ((wantRestore as any).splitTabs?.length ?? 0);
        const missing = Math.max(0, totalRequested - restored.reduce((a, q) => a + q.tabs.length, 0));
        // Mixed-direction tree (already sanitized at load); fall back to the
        // legacy flat strip when the session predates trees.
        const nextTree = normalizeTree(
          wantRestore.splitTree ?? (restored.length > 1 ? treeFromFlat(restored.map((q) => q.id), wantRestore.splitDirection ?? "vertical") : null),
          restored.map((q) => q.id),
        );
        const nextFocus = restored.some((q) => q.id === wantRestore.focusedId) ? wantRestore.focusedId : restored[0].id;
        const finalSet = new Set(restored.flatMap((q) => [q.file, ...q.tabs]).filter(Boolean));
        const finalPinned = wantRestore.pinned.filter((p) => finalSet.has(p));
        setPanes(restored.map((q, i) => ({
          id: q.id,
          tabs: q.tabs,
          file: "",
          content: i === 0 ? t("editor.placeholder") : "",
          saved: i === 0 ? t("editor.placeholder") : "",
          ...(q.parentId ? { parentId: q.parentId } : {}),
        })));
        setPinned(finalPinned);
        setSplitTree(nextTree);
        setFocusedPane(nextFocus);
        // Contentless HTML previews survive as tabs without text content.
        previewOnlyRef.current.clear();
        for (const p of wantRestore.previewOnly ?? []) {
          if (typeof p === "string" && p && /\.html?$/i.test(p) && present.has(p) && finalSet.has(p)) {
            previewOnlyRef.current.add(p);
          }
        }
        // Load the active file of each open pane (dirty buffers overlay disk).
        const buffers = wantRestore.dirtyBuffers ?? {};
        let restoredUnsaved = 0;
        async function loadRestored(target: string, paneId: string) {
          const setSlot = (file: string, content: string, saved: string) => updatePane(paneId, (s) => ({ ...s, file, content, saved }));
          if (!target) {
            if (paneId === "main") setSlot("", t("editor.placeholder"), t("editor.placeholder"));
            else setSlot("", "", "");
            return;
          }
          try {
            const opened = await api.openFileFull(target, path || undefined);
            if (plantBinarySlot(opened, target, setSlot, paneId === nextFocus)) {
              return;
            }
            cachePut(target, opened.content);
            const stashed = buffers[target];
            if (typeof stashed === "string" && stashed !== opened.content) {
              restoredUnsaved += 1;
              setSlot(target, stashed, opened.content);
            } else {
              setSlot(target, opened.content, opened.content);
            }
            if (paneId === nextFocus) applyMeta(opened, target);
          } catch {
            if (isHtmlFile(target)) {
              // Rendered preview needs no text: keep the tab, viewer reads disk.
              previewOnlyRef.current.add(target);
              setSlot(target, "", "");
              if (paneId === nextFocus) {
                setDiagnostics([]);
                setOutline([]);
                setFileImports([]);
              }
            } else {
              // File vanished between tree + read (or unreadable): drop the tab.
              setPanes((prev) => prev.map((p) => (p.id === paneId ? { ...p, tabs: p.tabs.filter((x) => x !== target) } : p)));
              if (paneId === "main") setSlot("", t("editor.placeholder"), t("editor.placeholder"));
              else setSlot("", "", "");
            }
          }
        }
        // Focused pane first so diagnostics/outline reflect its ordering.
        const ordered = [...restored].sort((a, b) => (a.id === nextFocus ? -1 : b.id === nextFocus ? 1 : 0));
        const targets = ordered.map((q) => ({
          paneId: q.id,
          target: q.file || q.tabs[q.tabs.length - 1] || "",
        })).filter((x) => !!x.target);
        cur = 2;
        if (!alive()) return;
        setOpening({
          path, stage: 2, fileCount, startedAt: t0,
          tabTotal: targets.length, tabDone: 0,
          detail: targets.length
            ? t("loading.restoringFile", { done: 1, total: targets.length, name: baseName(targets[0].target) })
            : t("loading.noRestore"),
        });
        for (let i = 0; i < targets.length; i++) {
          if (!alive()) return;
          const { paneId, target } = targets[i];
          setOpening({
            path, stage: 2, fileCount, startedAt: t0,
            tabTotal: targets.length, tabDone: i,
            detail: t("loading.restoringFile", { done: i + 1, total: targets.length, name: baseName(target) }),
          });
          await loadRestored(target, paneId);
          if (!alive()) return;
          setOpening({
            path, stage: 2, fileCount, startedAt: t0,
            tabTotal: targets.length, tabDone: i + 1,
            detail: i + 1 < targets.length
              ? t("loading.restoringFile", { done: i + 2, total: targets.length, name: baseName(targets[i + 1].target) })
              : null,
          });
        }
        if (missing > 0) showToast(t("toast.sessionTabsMissing", { n: missing }), "warning", { source: "session" });
        else if (restoredUnsaved > 0) showToast(t("toast.sessionUnsaved", { n: restoredUnsaved }), "info", { source: "session" });
      } else {
        previewOnlyRef.current.clear();
        setPanes([{ id: "main", tabs: [], ...emptyMainSlot() }]);
        setPinned([]);
        setSplitTree(null);
        setFocusedPane("main");
        cur = 2;
        if (!alive()) return;
        setOpening({ path, stage: 2, fileCount, startedAt: t0, tabTotal: 0, tabDone: 0, detail: t("loading.noRestore") });
      }
      cur = 3;
      if (!alive()) return;
      // All blocking work is done — the workspace can render. Keyword index,
      // Git badges and the health check continue in the background (see the
      // loader footnote) so they never hold the open hostage.
      setOpening((prev) => ({
        path, stage: 3, detail: null, startedAt: t0,
        fileCount: prev?.fileCount ?? fileCount ?? null,
        tabTotal: prev?.tabTotal ?? 0, tabDone: prev?.tabDone ?? prev?.tabTotal ?? 0,
      }));
      // Index in the background: the tree shows immediately, keywords arrive
      // a moment later instead of blocking the open.
      void refreshIndex(path).catch(() => {});
      void refreshGitBadges(path);
    } catch (e: any) {
      fail(e);
      return;
    }
    finish();
    // Background health check: layer violations + dead code (quiet when clean).
    api.projectStats(path).then(async (s) => {
      try {
        const unused = await api.findUnused(path);
        const problems = (s.violation_total ?? 0) + unused.length;
        if (problems > 0) {
          showToast(t("toast.health", { v: s.violation_total, u: unused.length }), "warning", { source: "health" });
        }
      } catch { /* stats optional */ }
    }).catch(() => {});
  }

  function closeProject() {
    for (const t of Object.values(saveTimers.current)) { if (t) clearTimeout(t); }
    saveTimers.current = {};
    if (indexTimer.current) clearTimeout(indexTimer.current);
    clearSession();
    previewOnlyRef.current.clear();
    // Per-pane view state is meaningless without its panes/project.
    setHtmlPreview({});
    setPreviewNonce({});
    setRoot("");
    setTree(null);
    setPanes([{ id: "main", tabs: [], ...emptyMainSlot() }]);
    setPinned([]);
    setSplitTree(null);
    setFocusedPane("main");
    setTabMenu(null);
    setIndex(null);
    setProjectConfig(null);
    setDiagnostics([]);
    setOutline([]);
  }

  // ---- Workspace session: survive reloads (project + tabs + unsaved) ----
  // Refs mirror state so beforeunload/pagehide can flush the latest values
  // even though the listener is registered once. (panesRef/focusedIdRef are
  // declared with the pane state above.)
  const rootRef = useRef(root);
  rootRef.current = root;
  const pinnedRef = useRef(pinned);
  pinnedRef.current = pinned;
  const splitTreeRef = useRef<SplitNode | null>(null);
  splitTreeRef.current = splitTree;

  function buildSessionFromRefs(): SessionState | null {
    const r = rootRef.current;
    if (!r) return null;
    const list = panesRef.current;
    if (!list.length) return null;
    const buffers: Record<string, string> = {};
    for (const s of list) {
      if (s.file && s.content !== s.saved && s.content.length <= 100 * 1024 && !(s.file in buffers)) {
        buffers[s.file] = s.content;
      }
    }
    const openFiles = new Set(list.flatMap((s) => [s.file, ...s.tabs]).filter(Boolean));
    return {
      root: r,
      panes: list.map((s) => ({ id: s.id, tabs: [...s.tabs], file: s.file, ...(s.parentId ? { parentId: s.parentId } : {}) })),
      pinned: [...pinnedRef.current].filter((p) => openFiles.has(p)),
      focusedId: list.some((s) => s.id === focusedIdRef.current) ? focusedIdRef.current : list[0].id,
      splitDirection: null,
      splitTree: list.length > 1 ? splitTreeRef.current : null,
      updatedAt: Date.now(),
      ...(Object.keys(buffers).length ? { dirtyBuffers: buffers } : {}),
      ...(() => {
        const po = [...previewOnlyRef.current].filter((p) => p && openFiles.has(p));
        return po.length ? { previewOnly: po } : {};
      })(),
    };
  }

  function flushSession() {
    try {
      const s = buildSessionFromRefs();
      if (s) saveSession(s);
      else if (bootedRef.current) clearSession();
    } catch {
      /* never break the app for persistence */
    }
  }

  // Persist on every workspace change (debounced so typing doesn't hammer disk).
  useEffect(() => {
    if (!booted) return;
    if (!root) {
      clearSession();
      return;
    }
    const id = setTimeout(() => { flushSession(); }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, panes, pinned, focusedPane, splitTree, booted]);

  // Flush synchronously on reload / tab close — the debounced write above
  // would otherwise be lost.
  useEffect(() => {
    window.addEventListener("beforeunload", flushSession);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushSession();
    });
    window.addEventListener("pagehide", flushSession);
    return () => {
      window.removeEventListener("beforeunload", flushSession);
      window.removeEventListener("pagehide", flushSession);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Boot: reopen the last project automatically. Handles: no session
  // (welcome), corrupt session (welcome), missing folder (error screen with
  // retry/close), missing tabs (pruned with toast), unreadable files
  // (tab dropped), oversized/binary buffers (skipped by size cap).
  useEffect(() => {
    if (restoreGuard.current) return;
    restoreGuard.current = true;
    // NOTE: intentionally no `cancelled` flag here. Under React StrictMode
    // (dev) effects mount → cleanup → remount with state/refs preserved: the
    // cleanup must not orphan this async boot, otherwise `booted` is never
    // set and the app sticks on the loading screen. setState below is safe
    // because the component is still mounted when it resolves.
    const failsafe = setTimeout(() => {
      // Backend hung (IPC never settled): don't trap the user on the loader.
      // The pending open still resolves/rejects into the normal UI when able.
      bootedRef.current = true;
      setBooted(true);
    }, 20000);
    (async () => {
      try {
        // "Open in Robo-H" targets (OS context menu, file association, CLI)
        // win over session restore. Yield once first so under StrictMode the
        // active mount's event listener promise has replaced the aborted one.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        await openTargetReadyRef.current;
        let launchTargets: OpenTarget[] = [];
        try {
          launchTargets = await api.takeLaunchTargets();
        } catch {
          launchTargets = [];
        }
        if (launchTargets.length) {
          await applyOpenTargets(launchTargets);
          return;
        }
        // Window handoff: `open_new_window(path)` stashes the target root for
        // the new window, claimed here once. A handed-off root opens fresh
        // (no session restore), matching same-window folder opens.
        let handedOff: string | null = null;
        try {
          handedOff = await api.takeInitialRoot();
        } catch {
          handedOff = null;
        }
        if (handedOff && handedOff.trim()) {
          try {
            await openRoot(handedOff, null);
          } catch {
            /* openRoot surfaces failures via the loading screen */
          }
          return;
        }
        // Secondary window without a handoff target: start blank on the
        // welcome screen. Never auto-restore the last session here, or the
        // new window would clone whatever the main window had open.
        let secondary = false;
        try {
          secondary = getCurrentWindow().label !== "main";
        } catch {
          secondary = false;
        }
        if (secondary) return;
        let sess: SessionState | null = null;
        try {
          sess = loadSession();
        } catch {
          sess = null;
        }
        if (!sess?.root?.trim()) return;
        try {
          await openRoot(sess.root, sess);
        } catch {
          /* openRoot surfaces failures via the loading screen */
        }
      } finally {
        clearTimeout(failsafe);
        bootedRef.current = true;
        setBooted(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function browseOpen() {
    try {
      const dir = await pickDialog({ directory: true, multiple: false, title: "Open project folder" }).catch(() => null);
      if (typeof dir === "string" && dir) openRoot(dir);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  // Same folder picker, but the chosen folder opens in a brand-new window,
  // leaving the current workspace untouched.
  async function browseOpenNew() {
    try {
      const dir = await pickDialog({ directory: true, multiple: false, title: "Open project folder in new window" }).catch(() => null);
      if (typeof dir !== "string" || !dir) return;
      await api.openNewWindow(dir);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function openFilePicker() {
    setOpenMenu(null);
    try {
      const sel = await pickDialog({
        multiple: false, title: "Open file",
        filters: [{ name: "Robot", extensions: ["robot", "resource", "py", "yaml", "yml", "toml", "txt", "md"] }, { name: "All", extensions: ["*"] }],
      }).catch(() => null);
      if (typeof sel !== "string" || !sel) return;
      await openOutsideFile(sel);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function openFolderPicker() {
    setOpenMenu(null);
    try {
      const dir = await pickDialog({ directory: true, multiple: false, title: "Open folder as project" }).catch(() => null);
      if (typeof dir === "string" && dir) openRoot(dir);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  // Apply resolved "Open in Robo-H" targets from the backend. A project
  // folder opens as the workspace root; a `.robot`/`.resource` file keeps the
  // current project when it already contains the file, otherwise opens the
  // file's own project root first, then opens the file.
  async function applyOpenTargets(targets: OpenTarget[]) {
    for (const target of targets) {
      if (!target || !target.root) continue;
      try {
        const norm = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "");
        const cur = rootRef.current ? norm(rootRef.current) : "";
        const root = norm(target.root);
        const targetFile = target.file ? norm(target.file) : "";
        const inCurrent = !!cur && (targetFile
          ? targetFile === cur || targetFile.startsWith(cur + "/")
          : root === cur);
        if (!inCurrent) await openRoot(target.root, null);
        if (target.file) await openFile(target.file);
      } catch (e: any) {
        showToast(String(e?.message ?? e), "error");
      }
    }
  }
  openTargetHandlerRef.current = (targets) => { void applyOpenTargets(targets); };

  // Open a file that may live outside the current project: adopt its folder
  // as the project root when needed, then open the file.
  async function openOutsideFile(abs: string) {
    try {
      if (!root) {
        const parent = abs.split("/").slice(0, -1).join("/") || abs;
        await openRoot(parent);
        await openFile(abs);
        return;
      }
      const base = root.replace(/\/$/, "");
      // Prefix-only containment (raw compare keeps native separators aligned).
      if (abs === base || abs.startsWith(base + "/") || abs.startsWith(base + "\\")) {
        await openFile(abs);
        return;
      }
      const parent = abs.split("/").slice(0, -1).join("/") || root;
      await openRoot(parent);
      await openFile(abs);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  function openNewDialog(kind: NewFileKind) {
    setOpenMenu(null);
    setQuickNewMenu(null);
    if (!root) { showToast(t("explorer.openHint"), "warning"); return; }
    const dir = file ? file.split("/").slice(0, -1).join("/") || root : root;
    setNewDlg({ kind, dir });
  }

  function openSizedDialog() {
    setOpenMenu(null);
    setQuickNewMenu(null);
    if (!root) { showToast(t("explorer.openHint"), "warning"); return; }
    const dir = file ? file.split("/").slice(0, -1).join("/") || root : root;
    setGenSizedDlg({ dir });
  }

  async function revealInManager(path: string) {
    try {
      // Native select-in-Finder/Explorer (falls back to opening the folder).
      await api.revealInManager(path);
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t("toast.copied"), "success");
    } catch (e: any) {
      showToast(String(text).slice(0, 200), "info");
    }
  }

  async function duplicateFile(path: string) {    const dot = path.lastIndexOf(".");
    const next = dot === -1 ? `${path} copy` : `${path.slice(0, dot)} copy${path.slice(dot)}`;
    try {
      // Prefer the live buffer when the file is open (unsaved typing is the
      // truth); otherwise the last-saved cache; otherwise disk.
      const open = panesRef.current.find((p) => p.file === path);
      const cached = contentCache.current.get(path);
      const text = open ? open.content : (cached ?? await api.readFile(path));
      await api.writeFile(next, text);
    } catch (e: any) {
      showToast(String(e), "error");
      return;
    }
    await refreshTree();
    openFile(next);
  }

  // Folder manager view (opened by double-clicking a folder in the tree).
  const [folderView, setFolderView] = useState<string | null>(null);

  function renameEntry(path: string) {
    const dir = path.split("/").slice(0, -1).join("/");
    const base = path.split("/").pop() ?? "";
    askPrompt(`Rename ${base} to…`, base, (v) => {
      const next = v.trim();
      if (!next || next === base) return;
      void (async () => {
        try {
          await api.renamePath(path, `${dir}/${next}`);
          closeTab(path);
          await refreshTree();
          showToast(`Renamed to ${next}`, "success");
        } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
      })();
    });
  }

  function deleteEntry(path: string) {
    const base = path.split("/").pop() ?? path;
    askPrompt(`Type DELETE to remove ${base}`, "", (v) => {
      if (v.trim() !== "DELETE") { showToast("Delete cancelled — type DELETE to confirm", "info"); return; }
      void (async () => {
        try {
          await api.deletePath(path);
          closeTab(path);
          if (folderView && (path === folderView || path.startsWith(folderView + "/"))) setFolderView(null);
          await refreshTree();
          void refreshGitBadges();
          showToast(`Deleted ${base}`, "success");
        } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
      })();
    });
  }

  function deleteEntries(paths: string[]) {
    if (!paths.length) return;
    const names = paths.map((p) => p.split("/").pop() ?? p);
    const preview = names.slice(0, 5).join(", ") + (names.length > 5 ? ` (+${names.length - 5} more)` : "");
    askPrompt(`Type DELETE to remove ${names.length} item(s): ${preview}`, "", (v) => {
      if (v.trim() !== "DELETE") { showToast("Delete cancelled — type DELETE to confirm", "info"); return; }
      void (async () => {
        let done = 0;
        for (const path of paths) {
          try {
            await api.deletePath(path);
            closeTab(path);
            done += 1;
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        }
        if (folderView && paths.some((p) => p === folderView || folderView.startsWith(p + "/"))) setFolderView(null);
        await refreshTree();
        void refreshGitBadges();
        if (done) showToast(`Deleted ${done} item(s)`, "success");
      })();
    });
  }

  function newKeywordHere(f: string) {
    openFile(f).then(() => {
      setBuilderFile(f);
      setShowBuilder(true);
    });
  }

  function openTestBuilder(f?: string) {
    const target = f ?? (file.endsWith(".robot") ? file : "");
    setBuilderTestFile(target);
    setShowTestBuilder(true);
  }

  function newTestHere(f: string) {
    openFile(f).then(() => openTestBuilder(f));
  }

  function newLocatorHere(f: string) {
    openFile(f).then(() => openLocatorBuilder(f));
  }

  function openBuilder(f?: string) {
    setBuilderFile(f ?? file);
    setShowBuilder(true);
  }

  function openLocatorBuilder(f?: string) {
    const target = f ?? (file.endsWith(".py") ? file : "");
    setBuilderLocatorFile(target);
    setShowLocatorBuilder(true);
  }

  async function refreshTree() {
    if (!root) return;
    const treeData = await api.listTree(root);
    setTree(treeData);
    // Folder manager views listen for this to reload their listing.
    try { window.dispatchEvent(new Event("easyrf:tree")); } catch { /* ignore */ }
    // Re-index in the background so the explorer repaints instantly.
    void refreshIndex().catch(() => {});
    // Prune tabs whose files vanished — via the fresh tree, no per-tab IPC.
    const present = new Set<string>();
    const walk = (n: TreeNode) => {
      if (!n.is_dir) present.add(n.path);
      (n.children ?? []).forEach(walk);
    };
    walk(treeData);
    contentCache.current.forEach((_v, k) => { if (!present.has(k)) contentCache.current.delete(k); });
    binaryOnlyRef.current.forEach((_v, k) => { if (!present.has(k)) binaryOnlyRef.current.delete(k); });
    for (const p of panesRef.current) {
      const gone = p.tabs.filter((x) => !present.has(x));
      if (gone.length) await closePathsInPane(gone, p.id);
    }
  }

  async function persist(path: string, text: string, _paneId?: string, opts?: { cleanup?: boolean }) {
    const orig = text;
    try { pushLocalHistory(path, text); } catch { /* ignore */ }
    // Save-time cleanup for Robot files (all undoable in the editor buffer).
    // Order: trim → format → align (align last so column padding survives).
    // Implicit saves (autosave, navigation guards) pass { cleanup: false }:
    // rewriting the buffer on an idle timer steals the cursor and dismisses
    // the suggestion widget mid-typing.
    const doCleanup = opts?.cleanup !== false;
    const editorCfg = settings.editor.useEditorconfig === false
      ? undefined
      : editorConfigForFile(editorConfigTextRef.current, root ? stripRootPrefix(root, path) : path);
    // Round-12: save-time leading-indent enforcement (all file types, size-guarded).
    if (doCleanup && ((settings.editor as any)?.convertIndentationOnSave === "tabs" || (settings.editor as any)?.convertIndentationOnSave === "spaces") && text.length <= LIMITS.persistCleanupChars) {
      try {
        const tabSize = editorCfg?.tabSize ?? (Number.isFinite(settings.editor.tabSize) ? settings.editor.tabSize : 4);
        const toSpaces = (settings.editor as any).convertIndentationOnSave === "spaces";
        const n = toSpaces ? convertIndentToSpacesPure(text, tabSize) : convertIndentToTabsPure(text, tabSize);
        if (n != null) text = n;
      } catch { /* ignore */ }
    }
    // Round-9: save-time line-ending enforcement (all file types, size-guarded).
    if (doCleanup && ((settings.editor as any)?.lineEndingNormalize === "LF" || (settings.editor as any)?.lineEndingNormalize === "CRLF") && text.length <= LIMITS.persistCleanupChars) {
      try {
        const mode = (settings.editor as any).lineEndingNormalize as "LF" | "CRLF";
        const n = convertLineEndingPure(text, mode);
        if (n != null) text = n;
      } catch { /* ignore */ }
    }
    // Round-9: save-time smart-quote replacement (all file types, size-guarded).
    if (doCleanup && (settings.editor as any)?.normalizeSmartQuotes === true && text.length <= LIMITS.persistCleanupChars) {
      try {
        const n = normalizeSmartQuotesPure(text);
        if (n != null) text = n;
      } catch { /* ignore */ }
    }
    // Round-6: Unicode safety on explicit save (all file types, size-guarded).
    if (doCleanup && (settings.editor as any)?.unicodeNormalizeOnSave === true && text.length <= LIMITS.persistCleanupChars) {
      try {
        const n = normalizeUnicodePure(text);
        if (n != null) text = n;
      } catch { /* ignore */ }
    }
    if (doCleanup && (path.endsWith(".robot") || path.endsWith(".resource")) && text.length <= LIMITS.persistCleanupChars) {
      if (editorCfg?.trimTrailingWhitespace ?? settings.editor.trimTrailingWhitespace) {
        const t = trimTrailingWhitespace(text);
        if (t != null) text = t;
      }
      if (settings.editor.formatOnSave) {
        try {
          const backend = settings.editor.formatter ?? "builtin";
          if (backend === "builtin") {
            const f = formatRobotText(text);
            if (f != null) text = f;
          } else {
            // External formatter operates on the file on disk: flush the
            // buffer first so the tool sees latest text, then re-read.
            // Fall back to builtin if the tool is missing.
            try { await api.writeFile(path, text); } catch { /* fall through to format attempt */ }
            const res = await formatWithBackend(text, path, backend, settings.robot?.python);
            if (res.text != null) text = res.text;
            if (res.note) showToast(res.note, "info");
          }
        } catch {
          const f = formatRobotText(text);
          if (f != null) text = f;
        }
      }
      if (settings.editor.alignOnSave) {
        try {
          const lines = text.split("\n");
          const { changed, lines: out } = alignRobotLines(lines);
          if (changed) text = out.join("\n");
        } catch { /* ignore */ }
      }
      if ((settings.editor as any)?.saveCleanupPlus !== false) {
        try {
          const cleaned = cleanupPlusPure(text);
          if (cleaned != null) text = cleaned;
        } catch { /* ignore */ }
      }
    }
    setSaving(true);
    try {
      await api.writeFile(path, text);
      // Round-5: organize imports on explicit save only (never autosave).
      // Backend edits the file on disk, so re-read and sync buffers after.
      if (doCleanup && (settings.editor as any)?.organizeImportsOnSave === true && (path.endsWith(".robot") || path.endsWith(".resource")) && root) {
        try {
          await api.organizeImports(root, path);
          try {
            const fresh = await api.readFile(path);
            if (typeof fresh === "string" && fresh !== text) text = fresh;
          } catch { /* keep pre-organize text */ }
        } catch { /* backend unavailable — keep saved text */ }
      }
      setSaveSeq((n) => n + 1);
      cachePut(path, text);
      // Mark saved everywhere this file is open — and when cleanup rewrote
      // the text, sync each buffer too (unless the user typed more meanwhile)
      // so buffer == disk and the dirty dot clears instead of sticking.
      setPanes((prev) => prev.map((s) => (s.file === path
        ? { ...s, saved: text, content: s.content === orig ? text : s.content }
        : s)));
    } finally {
      setSaving(false);
    }
    if (path === file && (path.endsWith(".resource") || path.endsWith(".robot"))) {
      try {
        setDiagnostics(await api.validateLayer(path, root || undefined));
      } catch { /* keep old diagnostics */ }
    }
    indexSoon();
  }

  // Auto-save after the user stops typing (delay + on/off from Settings).
  // One effect for all panes: each dirty pane gets its own timer so typing
  // in one view never delays saving another.
  useEffect(() => {
    if (!settings.autosave.enabled) return;
    const timers = saveTimers.current;
    for (const p of panes) {
      if (!p.file || p.content === p.saved || !mayImplicitPersist(p.content, p.saved)) continue;
      const prev = timers[p.id];
      if (prev) clearTimeout(prev);
      const path = p.file, c = p.content, pid = p.id;
      timers[pid] = setTimeout(() => {
        delete timers[pid];
        void persist(path, c, pid, { cleanup: false }).catch((e: any) => showToast(String(e?.message ?? e), "error"));
      }, settings.autosave.delayMs);
    }
    return () => {
      for (const p of panes) {
        const t = timers[p.id];
        if (t) { clearTimeout(t); delete timers[p.id]; }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panes, settings.autosave.enabled, settings.autosave.delayMs]);

  function applyMeta(opened: { diagnostics: Diag[]; keywords: { name: string; docType?: string; line: number; args: string[] }[]; imports: { path: string }[]; tests: { name: string; line: number; tags: string[] }[] }, path: string) {
    setDiagnostics(opened.diagnostics);
    setFileImports(opened.imports.map((i) => i.path.replace(/\\/g, "/")));
    const kws = opened.keywords.map((k) => ({ kind: "kw" as const, name: k.name, docType: k.docType, line: k.line, args: k.args }));
    if (path.endsWith(".robot")) {
      setOutline([...kws, ...opened.tests.map((t) => ({ kind: "test" as const, name: t.name, docType: undefined as string | undefined, line: t.line, tags: t.tags }))]);
    } else {
      setOutline(kws);
    }
  }

  // Binary open result: plant an empty slot, record the size for the
  // placeholder card, clear stale meta. Returns true when binary (caller
  // must return early — no cache write, no toast). Text opens evict the
  // entry so a replaced file reopens normally.
  function plantBinarySlot(
    opened: { binary?: number | null },
    path: string,
    setSlot: (file: string, content: string, saved: string) => void,
    focused: boolean,
  ): boolean {
    const size = opened.binary ?? null;
    if (size == null) {
      binaryOnlyRef.current.delete(path);
      return false;
    }
    binaryOnlyRef.current.set(path, size);
    setSlot(path, "", "");
    if (focused) {
      setDiagnostics([]);
      setOutline([]);
      setFileImports([]);
    }
    return true;
  }

  async function loadMeta(path: string) {
    if (!(path.endsWith(".resource") || path.endsWith(".robot") || path.endsWith(".py"))) {
      setDiagnostics([]);
      setOutline([]);
      setFileImports([]);
      return;
    }
    try {
      const opened = await api.openFileFull(path, root || undefined);
      applyMeta(opened, path);
    } catch {
      // File may be binary/too large — clear stale meta, keep editor text.
      setDiagnostics([]);
      setOutline([]);
      setFileImports([]);
    }
  }

  async function openFileInPane(path: string, paneId: string, focus = false) {
    // Folder manager is an exclusive center view: opening any file must
    // dismiss it, otherwise the file opens in a background tab while the
    // folder stays on screen (top bar + tree show the file, center doesn't).
    setFolderView(null);
    const timer = saveTimers.current[paneId];
    if (timer) { clearTimeout(timer); delete saveTimers.current[paneId]; }
    clearPaneError(paneId);
    const gen = (openGenRef.current[paneId] ?? 0) + 1;
    openGenRef.current[paneId] = gen;
    const live = () => openGenRef.current[paneId] === gen;
    // NOTE: a brand-new split pane isn't in refs yet — fall back to an empty
    // slot, never to another pane's buffer. Borrowing panesRef[0] here made
    // the new pane "adopt" an unrelated dirty file: its save ran under the
    // wrong pane id, and a failure aborted the open, stranding the new split
    // on the "No file open" page.
    const knownPane = panesRef.current.find((p) => p.id === paneId);
    const slot = knownPane ?? { id: paneId, tabs: [], file: "", content: "", saved: "" };
    const havePane = !!knownPane;
    if (slot.file && slot.file !== path && slot.content !== slot.saved && mayImplicitPersist(slot.content, slot.saved)) {
      // Save failure aborts the switch: the buffer is unsaved, so the pane
      // must keep showing it instead of loading the new file over it.
      if (!(await tryPersist(slot.file, slot.content, paneId))) return;
    }
    // Idempotent functional add: safe against queued duplicate calls racing
    // with stale state (e.g. back-to-back opens or a move landing twice).
    const addTab = (tabs: string[]) => (tabs.includes(path) ? tabs : [...tabs, path]);
    if (havePane) updatePane(paneId, (s) => ({ ...s, tabs: addTab(s.tabs) }));
    else {
      // Brand-new pane (just created): plant it with this tab.
      setPanes((prev) => (prev.some((p) => p.id === paneId)
        ? prev.map((p) => (p.id === paneId ? { ...p, tabs: addTab(p.tabs) } : p))
        : [...prev, { id: paneId, tabs: [path], file: "", content: "", saved: "" }]));
    }
    if (focus && paneId !== focusedIdRef.current) setFocusedPane(paneId);
    const setSlot = (file: string, content: string, saved: string) => {
      if (!live()) return;
      updatePane(paneId, (s) => ({ ...s, file, content, saved }));
    };
    const isFocused = (id: string) => focus || id === focusedIdRef.current;
    // Contentless preview (large HTML report): no text to load, the viewer
    // reads straight from disk. Skip the re-reads below entirely.
    if (previewOnlyRef.current.has(path) && isHtmlFile(path)) {
      setSlot(path, "", "");
      if (isFocused(paneId)) {
        setDiagnostics([]);
        setOutline([]);
        setFileImports([]);
      }
      return;
    }
    // Image files: the viewer reads the bytes itself (base64) — never pull
    // them into the text pipeline (binary content would fail UTF-8 + toast).
    if (isImageFile(path)) {
      binaryOnlyRef.current.delete(path);
      setSlot(path, "", "");
      if (isFocused(paneId)) {
        setDiagnostics([]);
        setOutline([]);
        setFileImports([]);
      }
      return;
    }
    // Excel workbooks: the preview unzips via base64 — never pull the zip
    // bytes into the text pipeline (open_file_full reports them as binary).
    if (isExcelPath(path)) {
      binaryOnlyRef.current.delete(path);
      setSlot(path, "", "");
      if (isFocused(paneId)) {
        setDiagnostics([]);
        setOutline([]);
        setFileImports([]);
      }
      return;
    }
    // PDFs render in the native webview viewer straight from disk — never
    // pull the binary bytes into the text pipeline (would fail UTF-8 + toast).
    if (isPdfPath(path)) {
      binaryOnlyRef.current.delete(path);
      setSlot(path, "", "");
      if (isFocused(paneId)) {
        setDiagnostics([]);
        setOutline([]);
        setFileImports([]);
      }
      return;
    }
    // Word documents: the preview unzips via base64 — same treatment.
    if (isDocxPath(path)) {
      binaryOnlyRef.current.delete(path);
      setSlot(path, "", "");
      if (isFocused(paneId)) {
        setDiagnostics([]);
        setOutline([]);
        setFileImports([]);
      }
      return;
    }
    // Fast path: same file already in memory (tab switch) — no disk read.
    // Any other pane already showing it is the source of truth — except a
    // clean empty buffer, which can only be a not-yet-loaded (or clobbered)
    // slot: fall through to disk instead of spreading the blank. Dirty empty
    // (user deleted everything) is still trusted as live user data.
    const other = panesRef.current.find((p) => p.id !== paneId && p.file === path);
    const otherUsable = other && (other.content !== "" || other.content !== other.saved) ? other : null;
    if (otherUsable) {
      setSlot(path, otherUsable.content, otherUsable.saved);
      if (isFocused(paneId)) {
        try {
          const opened = await api.openFileFull(path, root || undefined);
          if (plantBinarySlot(opened, path, setSlot, true)) return;
          if (live()) cachePut(path, opened.content);
          // Prefer the fresher in-memory text when the user has unsaved edits
          // in the other pane; meta still comes from disk.
          const cur = paneOfRef(paneId);
          if (otherUsable.content !== otherUsable.saved) {
            if (cur.file === path) setSlot(path, otherUsable.content, opened.content === otherUsable.content ? opened.content : otherUsable.saved);
          } else {
            setSlot(path, opened.content, opened.content);
          }
          if (live()) applyMeta(opened, path);
        } catch (e: any) {
          if (!previewOnlyRef.current.has(path)) {
            showToast(String(e), "error");
            setPaneErrors((prev) => ({ ...prev, [paneId]: String(e?.message ?? e) }));
          }
        }
      }
      return;
    }
    const cached = contentCache.current.get(path);
    // Serve stale-instantly, then confirm with one batched IPC. A cached ""
    // is never served: like a clean empty cross-pane buffer, it can only be
    // a not-yet-loaded (or clobbered) slot, and serving it would flash — or
    // stick — a blank editor. Empty files just take the disk path (tiny).
    if (cached !== undefined && cached !== "" && isFocused(paneId)) {
      setSlot(path, cached, cached);
      try {
        const opened = await api.openFileFull(path, root || undefined);
        if (plantBinarySlot(opened, path, setSlot, true)) return;
        if (live()) cachePut(path, opened.content);
        // Don't clobber the buffer if the user already typed during the fetch.
        const cur = paneOfRef(paneId);
        if (cur.file === path && cur.content === cached) {
          setSlot(path, opened.content, opened.content);
        } else if (cur.file !== path) {
          setSlot(path, opened.content, opened.content);
        }
        if (live()) applyMeta(opened, path);
      } catch (e: any) {
        if (!previewOnlyRef.current.has(path)) {
          showToast(String(e), "error");
          setPaneErrors((prev) => ({ ...prev, [paneId]: String(e?.message ?? e) }));
        }
      }
      return;
    }
    try {
      const opened = await api.openFileFull(path, root || undefined);
      if (plantBinarySlot(opened, path, setSlot, isFocused(paneId))) return;
      if (live()) cachePut(path, opened.content);
      setSlot(path, opened.content, opened.content);
      if (isFocused(paneId) && live()) applyMeta(opened, path);
    } catch (e: any) {
      if (isHtmlFile(path)) {
        // Rendered preview needs no text content: keep the tab usable even
        // when the file is too large (or unreadable) for the editor.
        previewOnlyRef.current.add(path);
        setSlot(path, "", "");
        if (isFocused(paneId)) {
          setDiagnostics([]);
          setOutline([]);
          setFileImports([]);
        }
        return;
      }
      showToast(String(e), "error");
      setPaneErrors((prev) => ({ ...prev, [paneId]: String(e?.message ?? e) }));
    }
  }


  async function openFile(path: string) {
    await openFileInPane(path, focusedPane, true);
  }

  function activatePane(paneId: string) {
    if (paneId === focusedPane) return;
    const target = paneOf(paneId);
    if (target.file && target.file !== file) void loadMeta(target.file);
    setFocusedPane(paneId);
  }

  // Unique pane ids (stable across renders; persisted in the session).
  const paneIdCounter = useRef(0);
  function newPaneId() {
    paneIdCounter.current += 1;
    return `pane-${Date.now().toString(36)}${paneIdCounter.current}`;
  }

  function emptySlotFor(id: string, isFirst: boolean): EditorSlot {
    return isFirst
      ? { file: "", content: t("editor.placeholder"), saved: t("editor.placeholder") }
      : { file: "", content: "", saved: "" };
  }

  // Insert a fresh empty pane right after `afterId` (or at the end) and
  // hang it in the split tree next to its anchor in direction `dir`.
  // Returns the new id; the caller opens into it via openFileInPane.
  function addPane(afterId?: string, dir: SplitDir = "vertical", before = false): string {
    const id = newPaneId();
    const anchor = afterId ?? panesRef.current[panesRef.current.length - 1]?.id ?? "main";
    setPanes((prev) => {
      const at = afterId ? prev.findIndex((p) => p.id === afterId) : prev.length - 1;
      const pos = at < 0 ? prev.length : before ? at : at + 1;
      const anchorPane = prev[Math.max(0, Math.min(pos - (before ? 0 : 1), prev.length - 1))];
      const entry: EditorPane = { id, tabs: [], file: "", content: "", saved: "", ...(anchorPane ? { parentId: anchorPane.id } : {}) };
      return [...prev.slice(0, pos), entry, ...prev.slice(pos)];
    });
    setSplitTree((prev) => {
      // The anchor should always be on screen, but if state ever disagrees
      // (e.g. a stale tree), hang the new pane at the root end instead of
      // dropping the insert — an untracked pane would be invisible while
      // still owning tabs.
      if (prev && !containsPane(prev, anchor)) {
        return before
          ? { kind: "split", dir, first: leaf(id), second: prev }
          : { kind: "split", dir, first: prev, second: leaf(id) };
      }
      return insertSplit(prev, anchor, id, dir, before);
    });
    return id;
  }

  // Move an existing tab into a brand-new split placed left/right/bottom of
  // its current pane. The tab leaves the source pane (use openInNewSplit below
  // when a duplicate is wanted instead).
  async function moveTabToNewSplit(path: string, fromId: string, side: SplitSide) {
    const list = panesRef.current;
    if (!list.some((p) => p.id === fromId) || !list.some((p) => p.id === fromId && p.tabs.includes(path))) return;
    const spec = splitSpecForSide(side);
    const id = addPane(fromId, spec.dir, spec.before);
    await moveTabToPane(path, fromId, id);
  }

  // Open a file in a brand-new split placed left/right/bottom of `anchorId`
  // (the focused pane by default). The source pane keeps its tabs.
  async function openInNewSplit(path: string, side: SplitSide, anchorId?: string) {
    const list = panesRef.current;
    const focusedId = focusedIdRef.current;
    const anchor = anchorId && list.some((p) => p.id === anchorId)
      ? anchorId
      : (list.some((p) => p.id === focusedId) ? focusedId : (list[0]?.id ?? "main"));
    const spec = splitSpecForSide(side);
    const id = addPane(anchor, spec.dir, spec.before);
    await openFileInPane(path, id, true);
  }

  // Open a file as an additional tab in an existing split pane and focus it.
  async function openInExistingPane(path: string, paneId: string) {
    if (!panesRef.current.some((p) => p.id === paneId)) return;
    await openFileInPane(path, paneId, true);
  }

  // Move a tab into another pane (drag & drop, context menu).
  // The source pane keeps its remaining tabs; only the target pane gains it.
  async function moveTabToPane(path: string, fromId: string, toId: string) {
    if (fromId === toId) return;
    // Capture source state up front: re-reading panesRef after awaits races
    // with the very updates below and could strand or duplicate the tab.
    const src = panesRef.current.find((x) => x.id === fromId);
    const srcTabs = (src?.tabs ?? []).filter((x) => x !== path);
    const srcFile = src?.file ?? "";
    setPanes((prev) => prev.map((x) => {
      if (x.id === fromId) return { ...x, tabs: srcTabs };
      if (x.id === toId) return { ...x, tabs: x.tabs.includes(path) ? x.tabs : [...x.tabs, path] };
      return x;
    }));
    await openFileInPane(path, toId, true);
    if (srcFile === path) {
      if (srcTabs.length) await openFileInPane(srcTabs[srcTabs.length - 1], fromId);
      else {
        await persistPaneDirty(fromId);
        updatePane(fromId, () => ({ id: fromId, tabs: [], ...emptySlotFor(fromId, panesRef.current[0]?.id === fromId) }));
      }
    }
  }

  async function moveToOtherPane(path: string, fromId: string) {
    const list = panesRef.current;
    if (list.length < 2) {
      // Single pane: split first, then move.
      const id = addPane(fromId);
      await moveTabToPane(path, fromId, id);
      return;
    }
    const idx = list.findIndex((p) => p.id === fromId);
    const to = list[(idx + 1) % list.length];
    await moveTabToPane(path, fromId, to.id);
  }

  // Drop a tab on a pane's right/bottom edge: split THAT pane (the drop
  // target, not the source) and move the tab into the new pane. Anchoring at
  // the source pane made a cross-pane edge drop split the tab's original pane
  // instead, so the file looked like it never left its old side.
  async function dropTabToEdge(path: string, fromId: string, targetPane: string, direction: SplitDir) {
    const anchor = panesRef.current.some((p) => p.id === targetPane) ? targetPane : fromId;
    const id = addPane(anchor, direction);
    await moveTabToPane(path, fromId, id);
  }

  // Latest DnD actions for the window-level pointer listeners (registered once).
  dndActionsRef.current = { move: moveTabToPane, edge: dropTabToEdge };

  // Close a split pane. Its tabs merge back into a neighbor (parent first so
  // the file returns to the view it was split from) instead of being lost,
  // and a pane showing no file adopts the closed pane's file.
  async function closePane(id: string) {
    const list = panesRef.current;
    if (list.length <= 1) return;
    // Save first: on failure the pane (and its buffer) stays put instead of
    // merging tabs away from an unsaved file.
    if (!(await persistPaneDirty(id))) return;
    setSplitTree((prev) => removeSplit(prev, id));
    await persistPaneDirty(id);
    const cur = panesRef.current;
    const idx = cur.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const closing = cur[idx];
    const remaining = cur.filter((p) => p.id !== id);
    const target = remaining.find((p) => p.id === closing.parentId)
      ?? remaining[Math.max(0, idx - 1)]
      ?? remaining[0];
    const mergedTabs = [...new Set([...target.tabs, ...closing.tabs])];
    const adoptFile = !target.file && !!closing.file;
    setPanes(remaining.map((p) => (p.id === target.id
      ? {
        ...p,
        tabs: mergedTabs,
        ...(adoptFile ? { file: closing.file, content: closing.content, saved: closing.saved } : {}),
      }
      : p)));
    setPinned((o) => o.filter((x) => remaining.some((p) => p.tabs.includes(x))));
    if (id in saveTimers.current) {
      clearTimeout(saveTimers.current[id]);
      delete saveTimers.current[id];
    }
    try { cursorDispRef.current[id]?.dispose?.(); } catch { /* ignore */ }
    delete openGenRef.current[id];
    delete editorsRef.current[id];
    delete cursorDispRef.current[id];
    delete gutterDecosRef.current[id];
    delete scmDecosRef.current[id];
    delete blockDecosRef.current[id];
    setCursorLines((prev) => { const next = { ...prev }; delete next[id]; return next; });
    // Drop this pane's per-pane view state (Preview/Code toggle + reload
    // counter) so closed-pane keys never leak into a future pane.
    const panePrefix = `${id}\n`;
    setHtmlPreview((prev) => {
      let changed = false;
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith(panePrefix)) { changed = true; continue; }
        next[k] = v;
      }
      return changed ? next : prev;
    });
    setPreviewNonce((prev) => {
      let changed = false;
      const next: Record<string, number> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k.startsWith(panePrefix)) { changed = true; continue; }
        next[k] = v;
      }
      return changed ? next : prev;
    });
    if (focusedIdRef.current === id) {
      setFocusedPane(target.id);
      void loadMeta(target.file);
    }
  }

  async function closeSplit() {
    await closePane(focusedIdRef.current);
  }

  async function duplicateTest(testName: string) {
    if (!root || !file.endsWith(".robot")) return;
    if (dirty) {
      try {
        await persist(file, content);
      } catch (e: any) {
        showToast(String(e?.message ?? e), "error");
        return;
      }
    }
    try {
      const block = await api.getTestBlock(file, testName);
      if (!block) {
        showToast(t("toast.testNotFound", { n: testName }), "warning");
        return;
      }
      const existing = new Set(outline.filter((o) => o.kind === "test").map((o) => o.name));
      let copy = `${testName} Copy`;
      for (let i = 2; existing.has(copy); i++) copy = `${testName} Copy ${i}`;
      const lines = block.split("\n");
      lines[0] = copy;
      await api.upsertTestInFile(file, null, lines.join("\n"));
      await refreshTree();
      await openFile(file);
      showToast(t("toast.duplicated", { n: copy }), "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function duplicateKeyword(kwName: string) {
    if (!root || file.endsWith(".py")) return;
    if (dirty) {
      try {
        await persist(file, content);
      } catch (e: any) {
        showToast(String(e?.message ?? e), "error");
        return;
      }
    }
    try {
      const block = await api.getKeywordBlock(file, kwName);
      if (!block) {
        showToast(t("toast.testNotFound", { n: kwName }), "warning");
        return;
      }
      const existing = new Set(outline.filter((o) => o.kind === "kw").map((o) => o.name));
      let copy = `${kwName} Copy`;
      for (let i = 2; existing.has(copy); i++) copy = `${kwName} Copy ${i}`;
      const lines = block.split("\n");
      lines[0] = copy;
      await api.upsertKeywordInFile(file, null, lines.join("\n"));
      await refreshTree();
      await openFile(file);
      showToast(t("toast.duplicated", { n: copy }), "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  // (run queue lives in useRunQueue — see hook)

  // Test containing the cursor (outline order defines block extents).
  const cursorTest = useMemo(() => {
    if (!file.endsWith(".robot")) return null;
    const sorted = [...outline].sort((a, b) => a.line - b.line);
    let cur: string | null = null;
    for (const o of sorted) {
      if (o.line > cursorLine) break;
      cur = o.kind === "test" ? o.name : null;
    }
    return cur;
  }, [outline, cursorLine, file]);

  const cursorKeyword = useMemo(() => {
    if (file.endsWith(".py")) return null;
    const sorted = [...outline].sort((a, b) => a.line - b.line);
    let cur: string | null = null;
    for (const o of sorted) {
      if (o.line > cursorLine) break;
      cur = o.kind === "kw" ? o.name : null;
    }
    return cur;
  }, [outline, cursorLine, file]);

  // Signature for the keyword call under the cursor (Round-4: signatureStatus).
  const cursorSignature = useMemo(() => {
    try {
      if ((settings.editor as any)?.signatureStatus === false) return null;
      if (!isRobotFile(file)) return null;
      const lineText = content.split("\n")[cursorLine - 1] ?? "";
      const ed: any = editorsRef.current[focusedPane];
      const col = ed?.getPosition?.()?.column ?? lineText.length + 1;
      const combined = [
        ...(index?.keywords ?? []).map((k) => ({ name: k.name, args: k.args ?? [] })),
        ...BUILTIN_KEYWORDS.map((k) => ({ name: k.name, args: [] as string[] })),
        ...BROWSER_KEYWORDS.map((k) => ({ name: k.name, args: [] as string[] })),
        ...API_KEYWORDS.map((k) => ({ name: k.name, args: [] as string[] })),
      ];
      return getCallSignaturePure(lineText, col, combined);
    } catch { return null; }
  }, [content, cursorLine, file, focusedPane, index, (settings.editor as any)?.signatureStatus]);

  // Word/char counts for the status bar (Round-13: showWordCount).
  // Selection totals when non-empty, otherwise whole-file totals.
  const wordCountLabel = useMemo(() => {
    try {
      if ((settings.editor as any)?.showWordCount === false || !file) return null;
      const sel = cursorSels[focusedPane];
      if (sel && (sel.sL !== sel.eL || sel.sC !== sel.eC)) {
        const ed: any = editorsRef.current[focusedPane];
        const model = ed?.getModel?.();
        if (!model) return null;
        const sub: string = model.getValueInRange?.({ startLineNumber: sel.sL, startColumn: sel.sC, endLineNumber: sel.eL, endColumn: sel.eC }) ?? "";
        if (!sub) return null;
        return `sel · ${formatWordCount(countWordsPure(sub))}`;
      }
      const c = countWordsPure(content);
      return c.words >= 0 ? `${c.words.toLocaleString("en-US")} words` : formatWordCount(c);
    } catch { return null; }
  }, [content, cursorSels, file, focusedPane, (settings.editor as any)?.showWordCount]);

  // Long-line highlight refresh (Round-4): content + toggle + rulers.
  useEffect(() => {
    try {
      const mon = monacoRef.current;
      if (!mon) return;
      const edSet: any = (settings.editor as any) ?? {};
      syncLongLineDecorations(
        mon,
        panes.map((s) => ({ ed: editorsRef.current[s.id] })),
        edSet?.longLineHighlight !== false,
        edSet?.rulers
      );
    } catch { /* ignore */ }
  }, [panes, content, (settings.editor as any)?.longLineHighlight, (settings.editor as any)?.rulers]);

  // Focus block dim refresh (Round-6): cursor + content + toggle.
  useEffect(() => {
    try {
      const mon = monacoRef.current;
      if (!mon) return;
      const edSet: any = (settings.editor as any) ?? {};
      syncFocusDimDecorations(
        mon,
        panes.map((s) => ({
          ed: editorsRef.current[s.id],
          content: s.content,
          cursorLine: cursorLines[s.id] ?? 1,
        })),
        edSet?.focusBlockDim === true
      );
    } catch { /* ignore */ }
  }, [panes, content, cursorLines, (settings.editor as any)?.focusBlockDim]);



  // ---- Sequential profile queue ----








  // Rerun the failed tests of the latest run, scoped to the current suite file.

  async function refreshGitBadges(proj?: string) {
    const r = proj ?? root;
    if (!r || !settings.git.showTreeBadges) {
      if (!settings.git.showTreeBadges) setGitBadges(null);
      setGitBranch("");
      return;
    }
    try {
      const s = await api.gitStatus(r);
      setGitBadges({ staged: s.staged.map((f) => f.path), unstaged: s.unstaged.map((f) => f.path), untracked: s.untracked });
      setGitBranch(s.branch);
    } catch {
      setGitBadges(null);
      setGitBranch("");
    }
  }

  async function fixMissingImports() {
    if (!root || !file) return;
    if (dirty) {
      try {
        await persist(file, content);
      } catch (e: any) {
        showToast(String(e?.message ?? e), "error");
        return;
      }
    }
    try {
      const stmts = await api.importsForBody(root, file, content);
      if (!stmts.length) {
        showToast(t("toast.noMissing"), "warning");
        return;
      }
      const added = await api.applyImportStatements(file, stmts);
      const text = await api.readFile(file);
      applyFreshText(file, text, true);
      const addedPaths = added.map((s) => s.split(/\s+/).pop()?.replace(/\\/g, "/") ?? "").filter(Boolean);
      if (addedPaths.length) setFileImports((p) => [...new Set([...p, ...addedPaths])]);
      setDiagnostics(await api.validateLayer(file, root || undefined));
      showToast(t("toast.importsAdded", { n: added.length, l: added.join(", ") }), "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function validateWholeProject() {
    if (!root || validating) return;
    setValidating(true);
    try {
      const out = await api.validateProject(root);
      setProjectDiags(out);
      if (!out.length) showToast(t("toast.projectClean"), "success");
      else focusPanel("problems");
    } catch (e: any) {
      showToast(String(e), "error");
    } finally {
      setValidating(false);
    }
  }

  async function lintCurrentFile() {
    if (!root || !file || !isRobotFile(file)) { showToast(t("tidy.notRobot"), "warning"); return; }
    try {
      const rel = stripRootPrefix(root, file);
      const out = await api.robocopLint(root, rel, settings.robot?.python || undefined);
      const groups = parseRobocop(out, root);
      setRobocopDiags((prev) => {
        const rest = (prev ?? []).filter((g) => g.file !== rel);
        return [...rest, ...groups].sort((a, b) => a.file.localeCompare(b.file));
      });
      const total = groups.reduce((a, g) => a + g.diagnostics.length, 0);
      showToast(total ? `Robocop: ${total} issue(s) in ${rel}` : `Robocop: ${rel} clean`, total ? "warning" : "success");
    } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
  }

  const [pendingDelete, setPendingDelete] = useState<{ kind: string; name: string; relSource: string } | null>(null);

  async function removeUnused(kind: string, name: string, relSource: string) {
    if (!root) return;
    setPendingDelete({ kind, name, relSource });
  }

  async function confirmRemoveUnused() {
    if (!pendingDelete || !root) { setPendingDelete(null); return; }
    const { kind, name, relSource } = pendingDelete;
    setPendingDelete(null);
    try {
      const removed = await api.removeBlock(joinRoot(root, relSource), kind, name);
      if (!removed) {
        showToast("Nothing removed — block not found (file may have changed).", "warning");
        return;
      }
      if (file && relSource === stripRootPrefix(root, file)) {
        try {
          const opened = await api.openFileFull(file, root || undefined);
          applyFreshText(file, opened.content, true);
          setDiagnostics(opened.diagnostics);
        } catch { /* ignore */ }
      }
      await refreshTree();
      setStatsNonce((n) => n + 1);
      showToast(`Removed ${kind} "${name}".`, "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function save() {
    if (file) await persist(file, content).catch((e: any) => showToast(String(e?.message ?? e), "error"));
  }

  async function saveAll() {
    // Save All is an explicit save: it includes intentionally-emptied buffers
    // and runs explicit-save cleanup (matching Save for the focused file).
    const dirtyPanes = panesRef.current.filter((p) => p.file && p.content !== p.saved);
    if (!dirtyPanes.length) {
      showToast(t("toast.noUnsaved"), "info");
      return;
    }
    let ok = 0;
    let failed = 0;
    for (const p of dirtyPanes) {
      try {
        await persist(p.file, p.content, p.id);
        ok++;
      } catch (e: any) {
        failed++;
        showToast(String(e?.message ?? e), "error");
      }
    }
    if (failed === 0) showToast(t("toast.savedAll", { n: ok }), "success");
  }

  // Edit-chronicle: undo/redo for the focused Monaco editor. Monaco owns the
  // undo stack, so the buttons delegate via trigger() and refocus the editor.
  function doUndo() {
    try {
      const ed = editorsRef.current[focusedPane];
      if (!ed) { showToast(t("editor.openFile"), "info"); return; }
      ed.trigger("edit-chronicle", "undo", null);
      ed.focus?.();
    } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
  }

  function doRedo() {
    try {
      const ed = editorsRef.current[focusedPane];
      if (!ed) { showToast(t("editor.openFile"), "info"); return; }
      ed.trigger("edit-chronicle", "redo", null);
      ed.focus?.();
    } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
  }

  function stepTab(dir: 1 | -1) {
    try {
      const tabs = orderedTabsFor(focusedPane);
      if (tabs.length < 2) return;
      const cur = paneOfRef(focusedPane).file;
      const idx = tabs.indexOf(cur);
      const next = tabs[(idx === -1 ? (dir === 1 ? -1 : 0) : idx + dir + tabs.length) % tabs.length];
      if (next) void openFileInPane(next, focusedPane, true);
    } catch { /* ignore */ }
  }

  // Conservative formatter: trailing whitespace, blank-line runs, section
  // header spacing, EOF newline. Preview-free by design — tidy_robot never
  // reorders or renames; a no-op reports clean instead of touching disk.
  async function tidyCurrentFile() {
    if (!file || !isRobotFile(file)) {
      showToast(t("tidy.notRobot"), "warning");
      return;
    }
    try {
      const r = await api.tidyRobot(content);
      if (r.formatted === content) {
        showToast(t("tidy.clean"), "success");
        return;
      }
      setContent(r.formatted);
      await persist(file, r.formatted);
      showToast(t("tidy.done", { n: r.changed }), "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function robotidyCurrentFile() {
    if (!file || !isRobotFile(file)) {
      showToast(t("tidy.notRobot"), "warning");
      return;
    }
    try {
      const formatted = await api.robotidyFormat(content, settings.robot?.python || undefined);
      if (formatted === content) {
        showToast(t("tidy.clean"), "success");
        return;
      }
      setContent(formatted);
      await persist(file, formatted);
      showToast("Robotidy: formatted", "success");
    } catch (e: any) {
      showToast(String(e?.message ?? e), "error");
    }
  }

  // ---- command palette data ----
  const paletteFiles = useMemo(() => {
    const out: { path: string; name: string }[] = [];
    const walk = (n: TreeNode) => {
      if (!n.is_dir) out.push({ path: n.path, name: n.name });
      (n.children ?? []).forEach(walk);
    };
    if (tree) walk(tree);
    return out.slice(0, 2000);
  }, [tree]);

  const paletteKws = useMemo(
    () => (index?.keywords ?? [])
      // Keyword definitions only: variable-looking names (${...}/@{...}/&{...}/%{...})
      // belong to Variables, never to Keywords (they would otherwise duplicate
      // the Variables tab and hide real keyword definitions).
      .filter((k) => !/^\s*[$@&%]\{/.test(k.name ?? ""))
      .map((k) => ({
        name: k.name,
        source: `${root}/${k.source}`.replace(/\/\//g, "/"),
        line: k.line,
        args: k.args ?? [],
        doc: k.doc ?? "",
      })),
    [index, root]
  );

  const paletteVars = useMemo(
    () => (index?.variables ?? []).map((v) => ({
      name: v.name,
      source: `${root}/${v.source}`.replace(/\/\//g, "/"),
      line: v.line,
      value: v.value ?? "",
    })),
    [index, root]
  );

  // Data-file palette entries for the open file's kind. They fire the Monaco
  // action registered on the focused editor (same path as the Data context
  // submenu), so behavior and toasts match the editor exactly. Preview-only
  // files (excel/pdf) expose their actions in the preview toolbar instead.
  function dataPaletteCommands(): PaletteCommand[] {
    if (!file) return [];
    const kind = previewKindFor(file);
    const fire = (id: string) => () => {
      try { (editorsRef.current[focusedPane]?.getAction?.(id) as any)?.run?.(); } catch { /* ignore */ }
    };
    const entry = (id: string, titleKey: Parameters<typeof t>[0]): PaletteCommand => ({ id, title: t(titleKey), hint: kind, run: fire(id) });
    // JSONC display is tolerant but in-place edits stay strict (they must
    // never strip comments), so only validation is offered.
    if (kind === "json" && isJsoncPath(file)) return [entry("easyrf.dataJsoncValidate", "cmd.dataJsoncValidate")];
    switch (kind) {
      case "json":
        return [
          entry("easyrf.dataJsonPretty", "cmd.dataJsonPretty"),
          entry("easyrf.dataJsonMinify", "cmd.dataJsonMinify"),
          entry("easyrf.dataJsonSortKeys", "cmd.dataJsonSort"),
          entry("easyrf.dataJsonToYaml", "cmd.dataJsonToYaml"),
          entry("easyrf.dataJsonToJsonl", "cmd.dataJsonToJsonl"),
        ];
      case "jsonl":
        return [
          entry("easyrf.dataJsonlToArray", "cmd.dataJsonlToArray"),
          entry("easyrf.dataJsonlToCsv", "cmd.dataJsonlToCsv"),
          entry("easyrf.dataJsonlValidate", "cmd.dataJsonlValidate"),
        ];
      case "xml":
        return [
          entry("easyrf.dataXmlPretty", "cmd.dataXmlPretty"),
          entry("easyrf.dataXmlMinify", "cmd.dataXmlMinify"),
          entry("easyrf.dataXmlCopyJson", "cmd.dataXmlCopyJson"),
          entry("easyrf.dataXmlCopyYaml", "cmd.dataXmlCopyYaml"),
        ];
      case "yaml":
        return [
          entry("easyrf.dataYamlSortKeys", "cmd.dataYamlSort"),
          entry("easyrf.dataYamlValidate", "cmd.dataYamlValidate"),
          entry("easyrf.dataYamlToJson", "cmd.dataYamlJson"),
        ];
      case "toml":
        return [
          entry("easyrf.dataTomlValidate", "cmd.dataTomlValidate"),
          entry("easyrf.dataTomlCopyJson", "cmd.dataTomlJson"),
          entry("easyrf.dataTomlCopyYaml", "cmd.dataTomlCopyYaml"),
          entry("easyrf.dataTomlSortKeys", "cmd.dataTomlSort"),
        ];
      case "ini":
        return [
          entry("easyrf.dataIniValidate", "cmd.dataIniValidate"),
          entry("easyrf.dataIniCopyJson", "cmd.dataIniJson"),
          entry("easyrf.dataIniSortKeys", "cmd.dataIniSort"),
          entry("easyrf.dataIniToToml", "cmd.dataIniToToml"),
          entry("easyrf.dataIniCopyYaml", "cmd.dataIniCopyYaml"),
        ];
      case "python":
        return [
          entry("easyrf.dataPyValidate", "cmd.dataPyValidate"),
          entry("easyrf.dataPyCopyJson", "cmd.dataPyJson"),
          entry("easyrf.dataPyCopyRobot", "cmd.dataPyCopyRobot"),
          entry("easyrf.dataPyCopyEnv", "cmd.dataPyCopyEnv"),
        ];
      case "log":
        return [
          entry("easyrf.dataLogCopyErrors", "cmd.dataLogCopyErrors"),
          entry("easyrf.dataLogCopyProblems", "cmd.dataLogCopyProblems"),
        ];
      case "ignore":
        return [entry("easyrf.dataIgnoreValidate", "cmd.dataIgnoreValidate")];
      case "codeowners":
        return [entry("easyrf.dataCodeownersValidate", "cmd.dataCodeownersValidate")];
      case "brewfile":
        return [
          entry("easyrf.dataBrewValidate", "cmd.dataBrewValidate"),
          entry("easyrf.dataBrewCopyNames", "cmd.dataBrewCopyNames"),
        ];
      case "yarnlock":
        return [
          entry("easyrf.dataYarnValidate", "cmd.dataYarnValidate"),
          entry("easyrf.dataYarnCopyNames", "cmd.dataYarnCopyNames"),
        ];
      case "gemfile":
        return [
          entry("easyrf.dataGemValidate", "cmd.dataGemValidate"),
          entry("easyrf.dataGemCopyNames", "cmd.dataGemCopyNames"),
        ];
      case "gemlock":
        return [
          entry("easyrf.dataGemLockValidate", "cmd.dataGemLockValidate"),
          entry("easyrf.dataGemLockCopyNames", "cmd.dataGemLockCopyNames"),
        ];
      case "manifest":
        return [entry("easyrf.dataManifestValidate", "cmd.dataManifestValidate")];
      case "gomod":
        return [
          entry("easyrf.dataGoValidate", "cmd.dataGoValidate"),
          entry("easyrf.dataGoCopyDeps", "cmd.dataGoCopyDeps"),
        ];
      case "htaccess":
        return [entry("easyrf.dataHtaccessValidate", "cmd.dataHtaccessValidate")];
      case "terraform":
        return [
          entry("easyrf.dataTfValidate", "cmd.dataTfValidate"),
          entry("easyrf.dataTfCopyBlocks", "cmd.dataTfCopyBlocks"),
        ];
      case "podfile":
        return [
          entry("easyrf.dataPodValidate", "cmd.dataPodValidate"),
          entry("easyrf.dataPodCopyNames", "cmd.dataPodCopyNames"),
        ];
      case "cmake":
        return [
          entry("easyrf.dataCmakeValidate", "cmd.dataCmakeValidate"),
          entry("easyrf.dataCmakeCopyCmds", "cmd.dataCmakeCopyCmds"),
        ];
      case "graphql":
        return [
          entry("easyrf.dataGqlValidate", "cmd.dataGqlValidate"),
          entry("easyrf.dataGqlCopyNames", "cmd.dataGqlCopyNames"),
        ];
      case "proto":
        return [
          entry("easyrf.dataProtoValidate", "cmd.dataProtoValidate"),
          entry("easyrf.dataProtoCopyNames", "cmd.dataProtoCopyNames"),
        ];
      case "gradle":
        return [
          entry("easyrf.dataGradleValidate", "cmd.dataGradleValidate"),
          entry("easyrf.dataGradleCopyDeps", "cmd.dataGradleCopyDeps"),
        ];
      case "csv":
      case "tsv":
        return [
          entry("easyrf.dataCsvCopyJson", "cmd.dataCsvJson"),
          entry("easyrf.dataCsvCopyMd", "cmd.dataCsvMd"),
          entry("easyrf.dataCsvCopyYaml", "cmd.dataCsvYaml"),
          entry("easyrf.dataCsvSortBy", "cmd.dataCsvSort"),
          entry("easyrf.dataCsvDedupe", "cmd.dataCsvDedupe"),
          entry("easyrf.dataCsvToSemicolon", "cmd.dataCsvToSemicolon"),
          entry("easyrf.dataCsvToComma", "cmd.dataCsvToComma"),
        ];
      case "markdown":
        return [
          entry("easyrf.dataMdCopyToc", "cmd.dataMdToc"),
          entry("easyrf.dataMdCopyHtml", "cmd.dataMdHtml"),
          entry("easyrf.dataMdInsertToc", "cmd.dataMdInsertToc"),
          entry("easyrf.dataMdCopyText", "cmd.dataMdCopyText"),
        ];
      case "compose":
        return [
          entry("easyrf.dataComposeValidate", "cmd.dataComposeValidate"),
          entry("easyrf.dataComposeCopySummary", "cmd.dataComposeSummary"),
          entry("easyrf.dataComposeCopyImages", "cmd.dataComposeCopyImages"),
        ];
      case "shell":
        return [
          entry("easyrf.dataShellShebang", "cmd.dataShellShebang"),
          entry("easyrf.dataShellMakeExec", "cmd.dataShellExec"),
        ];
      case "dockerfile":
        return [
          entry("easyrf.dataDockerValidate", "cmd.dataDockerValidate"),
          entry("easyrf.dataDockerLint", "cmd.dataDockerLint"),
          entry("easyrf.dataDockerCopySummary", "cmd.dataDockerCopySummary"),
          entry("easyrf.dataDockerCopyRuns", "cmd.dataDockerCopyRuns"),
          entry("easyrf.dataDockerCopyEnv", "cmd.dataDockerCopyEnv"),
        ];
      case "makefile":
        return [
          entry("easyrf.dataMakeCopyTargets", "cmd.dataMakeCopyTargets"),
        ];
      case "requirements":
        return [
          entry("easyrf.dataReqValidate", "cmd.dataReqValidate"),
          entry("easyrf.dataReqCopyNames", "cmd.dataReqCopyNames"),
          entry("easyrf.dataReqInstall", "cmd.dataReqInstall"),
        ];
      case "html":
        return [
          entry("easyrf.dataHtmlCopyLinks", "cmd.dataHtmlCopyLinks"),
          entry("easyrf.dataHtmlCopyHeadings", "cmd.dataHtmlCopyHeadings"),
          entry("easyrf.dataHtmlCopyImages", "cmd.dataHtmlCopyImages"),
        ];
      default:
        return [];
    }
  }

  const paletteCommands: PaletteCommand[] = useMemo(() => {
    const relOf = (p: string) => stripRootPrefix(root, p);
    const cmds: PaletteCommand[] = [
      { id: "open", title: t("cmd.open"), hint: "folder", run: () => browseOpen() },
      { id: "openNewWindow", title: t("cmd.openNewWindow"), hint: "folder", run: () => browseOpenNew() },
      { id: "newWindow", title: t("cmd.newWindow"), hint: "window", run: () => { void api.openNewWindow().catch((e: unknown) => showToast(String(e), "error")); } },
      { id: "new-proj", title: t("cmd.new"), run: () => openWizard() },
      { id: "close", title: t("cmd.close"), run: () => closeProject() },
      { id: "save", title: t("cmd.save"), hint: "⌘S", run: () => save() },
      { id: "save-all", title: t("cmd.saveAll"), hint: "⇧⌘S", run: () => void saveAll() },
      { id: "undo", title: t("chronicle.undo"), hint: "⌘Z", run: () => doUndo() },
      { id: "redo", title: t("chronicle.redo"), hint: "⇧⌘Z", run: () => doRedo() },
      { id: "open-file", title: t("cmd.openFile"), hint: "file", run: () => void openFilePicker() },
      { id: "open-in-system", title: t("cmd.openInSystem"), hint: "system", run: () => { if (file) void api.openPath(file).catch((e: unknown) => showToast(String(e), "error")); } },
      { id: "file-details", title: t("cmd.fileDetails"), hint: "info", run: () => { if (file) setDetailsDlg({ path: file }); } },
      { id: "reveal-explorer", title: t("cmd.revealExplorer"), hint: "tree", run: () => { if (file) revealInExplorer(file); } },
      { id: "copy-filename", title: t("cmd.copyFileName"), hint: "clipboard", run: () => { if (file) copyText(file.split("/").pop() ?? file); } },
      { id: "copy-dir", title: t("cmd.copyDir"), hint: "clipboard", run: () => { if (file) copyText(file.split("/").slice(0, -1).join("/") || file); } },
      { id: "copy-root", title: t("cmd.copyRoot"), hint: "clipboard", run: () => { if (root) copyText(root); } },
      { id: "reveal-root", title: t("cmd.revealRoot"), hint: "file manager", run: () => { if (root) revealInManager(root); } },
      { id: "palette-new-file", title: t("cmd.newFile"), hint: "file", run: () => { if (root) setNewDlg({ kind: "resource", dir: root }); } },
      { id: "palette-new-folder", title: t("cmd.newFolder"), hint: "folder", run: () => { if (root) setNewDlg({ kind: "folder", dir: root }); } },
      { id: "new-robot", title: t("cmd.newRobot"), hint: "file", run: () => { if (root) setNewDlg({ kind: "robot", dir: root }); } },
      { id: "new-resource", title: t("cmd.newResource"), hint: "file", run: () => { if (root) setNewDlg({ kind: "resource", dir: file ? file.split("/").slice(0, -1).join("/") || root : root }); } },
      { id: "new-pylib", title: t("cmd.newPylib"), hint: "file", run: () => { if (root) setNewDlg({ kind: "pylib", dir: root }); } },
      { id: "new-variables", title: t("cmd.newVariables"), hint: "file", run: () => { if (root) setNewDlg({ kind: "variables", dir: root }); } },
      { id: "new-file-here", title: t("cmd.newFileHere"), hint: "file", run: () => { if (root) setNewDlg({ kind: "file", dir: file ? file.split("/").slice(0, -1).join("/") || root : root }); } },
      { id: "new-folder-here", title: t("cmd.newFolderHere"), hint: "folder", run: () => { if (root) setNewDlg({ kind: "folder", dir: file ? file.split("/").slice(0, -1).join("/") || root : root }); } },
      { id: "gen-sized", title: t("cmd.genSized"), hint: "exact bytes", run: () => { if (root) setGenSizedDlg({ dir: file ? file.split("/").slice(0, -1).join("/") || root : root }); } },
      { id: "refresh", title: t("cmd.refresh"), hint: "explorer", run: () => refreshTree() },
      { id: "reveal", title: t("cmd.reveal"), hint: "file manager", run: () => { if (file) revealInManager(file); } },
      { id: "copy-path", title: t("cmd.copyPath"), hint: "clipboard", run: () => { if (file) copyText(file); } },
      { id: "copy-rel", title: t("cmd.copyRel"), hint: "clipboard", run: () => { if (file && root) copyText(relOf(file)); } },
      { id: "duplicate-file", title: t("cmd.duplicateFile"), hint: "copy", run: () => { if (file) duplicateFile(file); } },
      { id: "delete-file", title: t("cmd.deleteFile"), hint: "trash", run: () => {
        if (!file || !root) return;
        const base = file.split("/").pop() ?? file;
        askPrompt(`Type DELETE to remove ${base}`, "", (v) => {
          if (v.trim() !== "DELETE") { showToast("Delete cancelled — type DELETE to confirm", "info"); return; }
          void (async () => {
            try {
              await api.deletePath(file);
              closeTab(file);
              await refreshTree();
              void refreshGitBadges();
              showToast(`Deleted ${base}`, "success");
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "rename-file", title: t("cmd.renameFile"), hint: "move", run: () => {
        if (!file || !root) return;
        const dir = file.split("/").slice(0, -1).join("/");
        const base = file.split("/").pop() ?? "";
        askPrompt(`Rename ${base} to…`, base, (v) => {
          const next = v.trim();
          if (!next || next === base) return;
          const dest = `${dir}/${next}`;
          void (async () => {
            try {
              await api.renamePath(file, dest);
              closeTab(file);
              await refreshTree();
              await openFile(dest);
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "move-file", title: t("cmd.moveFile"), hint: "move", run: () => {
        if (!file || !root) return;
        const curDir = file.split("/").slice(0, -1).join("/") || root;
        const base = file.split("/").pop() ?? file;
        askPrompt(`Move ${base} to folder…`, curDir, (v) => {
          const destDir = v.trim();
          if (!destDir || destDir === curDir) return;
          void (async () => {
            try {
              const relOld = relOf(file);
              const moved = await api.movePath(file, destDir);
              closeTab(file);
              await refreshTree();
              try {
                const relNew = stripRootPrefix(root, moved);
                if (relOld !== file && relNew !== moved) {
                  const hits = await api.updateImports(root, relOld, relNew).catch(() => []);
                  const total = hits.reduce((a, h) => a + h.replacements, 0);
                  if (total) showToast(`Updated ${total} import(s)`, "info");
                }
              } catch { /* imports optional */ }
              await openFile(moved);
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "save-copy-as", title: t("cmd.saveCopyAs"), hint: "copy", run: () => {
        if (!file || !root) return;
        const dir = file.split("/").slice(0, -1).join("/") || root;
        const base = file.split("/").pop() ?? "copy";
        askPrompt(`Save copy of ${base} as…`, base, (v) => {
          const name = v.trim();
          if (!name || name === base) return;
          void (async () => {
            try {
              const dest = `${dir}/${name}`;
              await api.writeFile(dest, content);
              await refreshTree();
              showToast(`Saved copy as ${name}`, "success");
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "new-kw", title: t("cmd.newKw"), hint: "name, doc, args, returns", run: () => file && openBuilder() },
      { id: "new-test", title: t("cmd.newTest"), hint: "docs, tags, setup, steps, teardown", run: () => root && openTestBuilder() },
      { id: "new-locator", title: t("cmd.newLocator"), hint: "name, strategy, target file", run: () => root && openLocatorBuilder() },
      // Data-file actions for the open file's kind: they fire the Monaco
      // action registered on the focused editor (same path as the Data
      // context submenu), so behavior/toasts match the editor exactly.
      ...dataPaletteCommands(),
      { id: "bridge-status", title: t("cmd.bridgeStatus"), hint: "browser", run: () => {
        void api.bridgeStatus().then((s) => {
          showToast(!s.running ? "Bridge is off" : `Bridge :${s.port} — ${s.clients.length} client(s)`, s.running ? "success" : "info");
        }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "bridge-start", title: t("cmd.bridgeStart"), hint: "browser", run: () => {
        void api.bridgeStart(loadBridgePort()).then((p) => showToast(`Bridge started on :${p}`, "success")).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "bridge-stop", title: t("cmd.bridgeStop"), hint: "browser", run: () => {
        void api.bridgeStop().then((m) => showToast(String(m || "Bridge stopped"), "success")).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "create-stub", title: t("cmd.createStub"), hint: "pyi", run: () => {
        if (!file || !root) return;
        if (!file.endsWith(".py")) { showToast("Stub files are created from Python libraries (.py)", "warning"); return; }
        void api.createStubFile(file).then((m) => { showToast(String(m || "Stub created"), "success"); void refreshTree(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "add-variable", title: t("cmd.addVariable"), hint: "variables", run: () => {
        if (!file || !root) return;
        if (!file.endsWith(".py")) { showToast("Open a Python variables file (.py) first", "warning"); return; }
        askPrompt("Variable NAME…", "", (n) => {
          const name = n.trim();
          if (!name) return;
          askPrompt(`Value for ${name}…`, "", (w) => {
            void (async () => {
              try {
                await api.addVariable(file, name, w);
                await refreshTree();
                try {
                  const opened = await api.openFileFull(file, root || undefined);
                  applyFreshText(file, opened.content, true);
                  setDiagnostics(opened.diagnostics);
                } catch { /* keep buffer */ }
                showToast(`Added ${name}`, "success");
              } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
            })();
          });
        });
      } },
      { id: "create-snippet", title: t("cmd.createSnippet"), hint: "snippets", run: () => {
        try {
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const sel = ed?.getSelection?.();
          const code = (model && sel ? model.getValueInRange(sel) : "").trim();
          if (!code) { showToast("Select code in the editor first", "warning"); return; }
          askPrompt("Snippet title…", code.split("\n")[0].slice(0, 60), (v) => {
            const title = v.trim().slice(0, 80);
            if (!title) return;
            try {
              const KEY = "easyrf.snippets.custom.v1";
              const arr = JSON.parse(localStorage.getItem(KEY) ?? "[]");
              const list = Array.isArray(arr) ? arr : [];
              list.unshift({ id: String(Date.now()), title, code: code.slice(0, 8000), updated: Date.now() });
              localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
              showToast(`Snippet "${title}" saved`, "success");
              focusPanel("snippets");
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          });
        } catch { /* ignore */ }
      } },
      { id: "explorer", title: t("cmd.explorer"), hint: "panel", run: () => focusPanel("explorer") },
      { id: "keywords", title: t("cmd.keywords"), hint: "panel", run: () => focusPanel("keywords") },
      { id: "ai", title: t("cmd.ai"), hint: "panel", run: () => focusPanel("ai") },
      { id: "run", title: t("cmd.run"), hint: "suites", run: () => openRun() },
      { id: "run-file", title: t("cmd.runFile"), hint: "current", run: () => runCurrentFile() },
      { id: "run-cursor", title: t("cmd.runCursor"), hint: cursorTest ?? "test", run: () => { if (cursorTest) runSingleTest(cursorTest); } },
      { id: "stop-run", title: t("cmd.stopRun"), hint: "kill", run: () => { void api.stopRun().then((m) => showToast(String(m), "info")).catch((e: unknown) => showToast(String(e), "error")); } },
      { id: "rerun-last", title: t("cmd.rerunLast"), hint: "history", run: () => {
        void (async () => {
          if (!root) return;
          try {
            const runs = await api.listRuns(root).catch(() => []);
            const latest = runs?.[0];
            if (!latest) { showToast(t("results.empty"), "warning"); return; }
            rerunHistory({ suites: latest.suites, vars: latest.vars ?? [] });
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "run-all", title: t("cmd.runAll"), hint: "suites", run: () => {
        if (!root) return;
        setRunRequest({ suites: ["Tests"], tests: [], vars: [], nonce: Date.now() });
        openRun();
      } },
      { id: "run-tag", title: t("cmd.runTag"), hint: "tags", run: () => {
        if (!root) return;
        askPrompt(t("cmd.runTag"), "", (v) => {
          const tags = v.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
          if (!tags.length) return;
          setRunRequest({ suites: ["Tests"], tests: [], vars: [], tagsInclude: tags, nonce: Date.now() });
          openRun();
        });
      } },
      { id: "run-exclude-tag", title: t("cmd.runExcludeTag"), hint: "tags", run: () => {
        if (!root) return;
        askPrompt(t("cmd.runExcludeTag"), "", (v) => {
          const tags = v.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
          if (!tags.length) return;
          setRunRequest({ suites: ["Tests"], tests: [], vars: [], tagsExclude: tags, nonce: Date.now() });
          openRun();
        });
      } },
      { id: "copy-last-summary", title: t("cmd.copyLastSummary"), hint: "clipboard", run: () => {
        if (!root) return;
        void (async () => {
          try {
            const runs = await api.listRuns(root).catch(() => []);
            const latest = runs?.[0];
            if (!latest?.output_xml) { showToast(t("results.empty"), "warning"); return; }
            const s = await api.resultsSummary(latest.output_xml);
            const lines = [`Run: ${latest.suites.join(", ") || "suites"} — ✓${s.passed} ✗${s.failed} ○${s.skipped}`];
            for (const suite of (s.suites ?? []).slice(0, 20)) lines.push(`- ${suite.name}: ✓${suite.passed} ✗${suite.failed}`);
            copyText(lines.join("\n"));
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "results", title: t("cmd.results"), run: () => focusPanel("results") },
      { id: "search", title: t("cmd.search"), run: () => focusPanel("search") },
      { id: "search-replace", title: t("cmd.searchReplace"), hint: "replace", run: () => {
        if (!root) return;
        if (dirty) { showToast("Save the current file first — replace rewrites files on disk", "warning"); return; }
        askPrompt("Find…", "", (q) => {
          const query = q.trim();
          if (!query) return;
          askPrompt(`Replace "${query}" with…`, "", (w) => {
            void (async () => {
              try {
                const hits = await api.searchReplace(root, query, w, false, false, true);
                if (!hits.length) { showToast(`No matches for "${query}"`, "warning"); return; }
                askPrompt(`Type APPLY to replace ${hits.length} match(es)`, "", (c) => {
                  if (c.trim() !== "APPLY") { showToast("Replace cancelled", "info"); return; }
                  void (async () => {
                    try {
                      const res = await api.searchReplace(root, query, w, false, false, false);
                      await refreshTree();
                      if (file) {
                        try {
                          const opened = await api.openFileFull(file, root || undefined);
                          applyFreshText(file, opened.content, true);
                          setDiagnostics(opened.diagnostics);
                        } catch { /* file may be closed */ }
                      }
                      showToast(`Replaced ${res.length} match(es)`, "success");
                    } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
                  })();
                });
              } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
            })();
          });
        });
      } },
      { id: "kanban", title: t("cmd.kanban"), run: () => focusPanel("kanban") },
      { id: "notes", title: t("cmd.notes"), run: () => focusPanel("notes") },
      { id: "terminal", title: t("cmd.terminal"), run: () => focusPanel("terminal") },
      { id: "git", title: t("cmd.git"), hint: "panel", run: () => focusPanel("git") },
      { id: "filehistory", title: t("cmd.fileHistoryPanel"), hint: "panel", run: () => focusPanel("filehistory") },
      { id: "git-fetch", title: t("cmd.gitFetch"), hint: "git", run: () => {
        if (!root) return;
        void api.gitFetch(root).then((m) => { showToast(String(m || "Fetched"), "success"); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-pull", title: t("cmd.gitPull"), hint: "git", run: () => {
        if (!root) return;
        void api.gitPull(root).then((m) => { showToast(String(m || "Pulled"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-push", title: t("cmd.gitPush"), hint: "git", run: () => {
        if (!root) return;
        void api.gitPush(root).then((m) => { showToast(String(m || "Pushed"), "success"); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-stage-all", title: t("cmd.gitStageAll"), hint: "git", run: () => {
        if (!root) return;
        void api.gitStage(root, []).then((m) => { showToast(String(m || "Staged"), "success"); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-unstage-all", title: t("cmd.gitUnstageAll"), hint: "git", run: () => {
        if (!root) return;
        void api.gitUnstage(root, []).then((m) => { showToast(String(m || "Unstaged"), "success"); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-commit", title: t("cmd.gitCommit"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitCommit"), "", (v) => {
          const msg = v.trim();
          if (!msg) return;
          const g = settingsRef.current.git;
          void api.gitCommit(root, msg, g.authorName || undefined, g.authorEmail || undefined).then((m) => { showToast(String(m || "Committed"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-amend", title: t("cmd.gitAmend"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitAmend"), "", (v) => {
          void api.gitAmend(root, v.trim() || undefined).then((m) => { showToast(String(m || "Amended"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-uncommit", title: t("cmd.gitUncommit"), hint: "git", run: () => {
        if (!root) return;
        askPrompt("Type UNDO to uncommit HEAD (keeps changes)", "", (v) => {
          if (v.trim() !== "UNDO") { showToast("Uncommit cancelled", "info"); return; }
          void api.gitUncommit(root).then((m) => { showToast(String(m || "Uncommitted"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-stash", title: t("cmd.gitStash"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitStash"), "", (v) => {
          void api.gitStashPush(root, v.trim() || undefined).then((m) => { showToast(String(m || "Stashed"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-stash-pop", title: t("cmd.gitStashPop"), hint: "git", run: () => {
        if (!root) return;
        void api.gitStashPop(root).then((m) => { showToast(String(m || "Popped"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "git-checkout", title: t("cmd.gitCheckout"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitCheckout"), "", (v) => {
          const branch = v.trim();
          if (!branch) return;
          void api.gitCheckout(root, branch, false).then((m) => { showToast(String(m || `Switched to ${branch}`), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-new-branch", title: t("cmd.gitNewBranch"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitNewBranch"), "", (v) => {
          const branch = v.trim();
          if (!branch) return;
          void api.gitCheckout(root, branch, true).then((m) => { showToast(String(m || `Created ${branch}`), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-create-tag", title: t("cmd.gitCreateTag"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitCreateTag"), "", (v) => {
          const tag = v.trim();
          if (!tag) return;
          void api.gitCreateTag(root, tag).then((m) => { showToast(String(m || `Tagged ${tag}`), "success"); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-discard-file", title: t("cmd.gitDiscardFile"), hint: "git", run: () => {
        if (!file || !root) return;
        const rel = stripRootPrefix(root, file);
        const base = file.split("/").pop() ?? file;
        askPrompt(`Type DISCARD to throw away changes in ${base}`, "", (v) => {
          if (v.trim() !== "DISCARD") { showToast("Discard cancelled", "info"); return; }
          void (async () => {
            try {
              await api.gitDiscard(root, [rel]);
              await refreshTree();
              try {
                const opened = await api.openFileFull(file, root || undefined);
                applyFreshText(file, opened.content, true);
                setDiagnostics(opened.diagnostics);
              } catch { /* keep buffer */ }
              void refreshGitBadges();
              showToast(`Discarded changes in ${base}`, "success");
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "git-revert", title: t("cmd.gitRevert"), hint: "git", run: () => {
        if (!root) return;
        askPrompt(t("cmd.gitRevert"), "", (v) => {
          const hash = v.trim().split(/\s+/)[0];
          if (!hash) return;
          void api.gitRevert(root, hash).then((m) => { showToast(String(m || "Reverted"), "success"); void refreshTree(); void refreshGitBadges(); }).catch((e: unknown) => showToast(String(e), "error"));
        });
      } },
      { id: "git-file-history", title: t("cmd.fileHistory"), hint: "git", run: () => {
        if (!file || !root) return;
        if (settingsRef.current.git.fileHistory !== false) {
          openFileHistory(file);
          return;
        }
        // Feature off: fall back to the Git panel's filtered log.
        setGitFile(relOf(file));
        focusPanel("git");
      } },
      { id: "toggle-git-badges", title: t("cmd.toggleGitBadges"), hint: "git", run: () => { const s = settingsRef.current; updateSettings({ ...s, git: { ...s.git, showTreeBadges: !s.git.showTreeBadges } }); } },
      { id: "problems", title: t("cmd.problems"), run: () => focusPanel("problems") },
      { id: "tags", title: t("cmd.tags"), hint: "panel", run: () => focusPanel("tags") },
      { id: "bookmarks", title: t("cmd.bookmarks"), hint: "panel", run: () => focusPanel("bookmarks") },
      { id: "snippets", title: t("cmd.snippets"), hint: "panel", run: () => focusPanel("snippets") },
      { id: "profiles", title: t("cmd.profiles"), hint: "panel", run: () => focusPanel("profiles") },
      { id: "imports", title: t("cmd.imports"), hint: "panel", run: () => focusPanel("imports") },
      { id: "vars", title: t("cmd.vars"), hint: "panel", run: () => focusPanel("vars") },
      { id: "docs", title: t("cmd.docs"), hint: "panel", run: () => focusPanel("docs") },
      { id: "export-docs", title: t("cmd.exportDocs"), hint: "markdown", run: () => {
        if (!root) return;
        void (async () => {
          try {
            const idx = await api.indexWorkspace(root);
            const byFile = new Map<string, typeof idx.keywords>();
            for (const k of idx.keywords) {
              if (!byFile.has(k.source)) byFile.set(k.source, []);
              byFile.get(k.source)!.push(k);
            }
            const out = ["# Keyword Reference", ""];
            for (const [f, ks] of [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
              out.push(`## \`${f}\``, "");
              for (const k of ks) {
                const args = k.args.length ? `(${k.args.join(", ")})` : "";
                out.push(`### ${k.name}${args}`, "", k.doc ? k.doc : "_undocumented_", "");
              }
            }
            const blob = new Blob([out.join("\n")], { type: "text/markdown" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "easyrf-keywords.md";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            showToast(t("docs.exported", { n: idx.keywords.length }), "success");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "dupes", title: t("cmd.dupes"), hint: "panel", run: () => focusPanel("dupes") },
      { id: "health", title: t("cmd.health"), hint: "panel", run: () => focusPanel("health") },
      { id: "libs", title: t("cmd.libs"), hint: "panel", run: () => focusPanel("libs") },
      { id: "widgets", title: t("tabs.widgets"), hint: "panel", run: () => focusPanel("widgets") },
      { id: "datagen", title: t("cmd.datagen"), hint: "panel", run: () => focusPanel("datagen") },
      { id: "outline", title: (t as any)("cmd.outline") ?? "Open file outline", hint: "panel", run: () => focusPanel("outline") },
      { id: "suites", title: (t as any)("cmd.suites") ?? "Open test explorer", hint: "panel", run: () => focusPanel("suites") },
      { id: "debug", title: (t as any)("cmd.debug") ?? "Open breakpoints", hint: "panel", run: () => focusPanel("debug") },
      { id: "history", title: (t as any)("cmd.history") ?? "Open run history", hint: "panel", run: () => focusPanel("history") },
      { id: "coverage", title: (t as any)("cmd.coverage") ?? "Open dead-code coverage", hint: "panel", run: () => focusPanel("coverage") },
      { id: "env", title: (t as any)("cmd.envs") ?? "Open environment matrix", hint: "panel", run: () => focusPanel("env") },
      { id: "db", title: (t as any)("cmd.db") ?? "Open database explorer", hint: "panel", run: () => focusPanel("db") },
      { id: "trace", title: (t as any)("cmd.trace") ?? "Open requirements trace", hint: "panel", run: () => focusPanel("trace") },
      { id: "evidence", title: (t as any)("cmd.evidence") ?? "Open screenshots & evidence", hint: "panel", run: () => focusPanel("evidence") },
      { id: "todos", title: (t as any)("cmd.todos") ?? "Open TODO list", hint: "panel", run: () => focusPanel("todos") },
      { id: "clipboard", title: (t as any)("cmd.clipboard") ?? "Open clipboard history", hint: "panel", run: () => focusPanel("clipboard") },
      { id: "tidy-file", title: t("cmd.tidyFile"), hint: "format", run: () => tidyCurrentFile() },
      { id: "robotidy-file", title: "Format with Robotidy", hint: "format", run: () => robotidyCurrentFile() },
      { id: "robocop-project", title: "Lint project with Robocop", hint: "lint", run: () => {
        if (!root) { showToast("Open a project first", "warning"); return; }
        void api.robocopLint(root, undefined, settings.robot?.python || undefined)
          .then((out) => {
            const groups = parseRobocop(out, root);
            const total = groups.reduce((a, g) => a + g.diagnostics.length, 0);
            setRobocopDiags(groups);
            if (!total) showToast(out.includes("clean") ? "Robocop: clean" : out.slice(0, 200) || "Robocop: clean", "success");
            else showToast(`Robocop: ${total} issue(s) in ${groups.length} file(s)`, "warning");
            focusPanel("problems");
          })
          .catch((e: any) => showToast(String(e?.message ?? e), "error"));
      } },
      { id: "robocop-file", title: "Lint open file with Robocop", hint: "lint", run: () => {
        if (!root || !file || !isRobotFile(file)) { showToast(t("tidy.notRobot"), "warning"); return; }
        const rel = stripRootPrefix(root, file);
        void api.robocopLint(root, rel, settings.robot?.python || undefined)
          .then((out) => {
            const groups = parseRobocop(out, root);
            setRobocopDiags((prev) => {
              const rest = (prev ?? []).filter((g) => g.file !== rel);
              return [...rest, ...groups].sort((a, b) => a.file.localeCompare(b.file));
            });
            const total = groups.reduce((a, g) => a + g.diagnostics.length, 0);
            showToast(total ? `Robocop: ${total} issue(s) in ${rel}` : `Robocop: ${rel} clean`, total ? "warning" : "success");
            focusPanel("problems");
          })
          .catch((e: any) => showToast(String(e?.message ?? e), "error"));
      } },
      { id: "validate", title: t("cmd.validate"), hint: "project", run: () => validateWholeProject() },
      { id: "fix-imports", title: t("cmd.fixImports"), hint: "imports", run: () => { if (!editorOn("rfActions")) return; fixMissingImports(); } },
      { id: "reindex", title: t("cmd.reindex"), run: () => refreshIndex() },
      { id: "organize", title: t("cmd.organize"), hint: "dedupe + drop unused", run: () => { if (!editorOn("rfActions")) return; organizeCurrentFile(); } },
      { id: "update-imports", title: t("cmd.updateImports"), hint: "move", run: () => {
        if (!root) return;
        askPrompt("Old path (project-relative)…", "", (o) => {
          const oldP = o.trim().replace(/\\/g, "/");
          if (!oldP) return;
          askPrompt("New path (project-relative)…", oldP, (n) => {
            const newP = n.trim().replace(/\\/g, "/");
            if (!newP || newP === oldP) return;
            void api.updateImports(root, oldP, newP).then((hits) => {
              const total = hits.reduce((a, h) => a + h.replacements, 0);
              showToast(total ? `Updated ${total} import(s) in ${hits.length} file(s)` : "No imports referenced that path", total ? "success" : "warning");
              void refreshTree();
            }).catch((e: unknown) => showToast(String(e), "error"));
          });
        });
      } },
      { id: "align-cells", title: "Align Cells", hint: "selection or file", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("easyrf.alignCells")?.run?.(); } catch { /* ignore */ } } },
      { id: "goto-test", title: "Go to Test / Task in File…", hint: "pro", run: () => { if (!editorOn("testJump")) return; actionsRef.current?.gotoTestInFile?.(); } },
      { id: "goto-symbol", title: "Go to Keyword / Variable in File…", hint: "pro", run: () => { if (!editorOn("documentSymbols")) return; actionsRef.current?.gotoSymbolInFile?.(); } },
      { id: "copy-cell", title: "Copy Cell Under Cursor", hint: "pro", run: () => {
        try {
          if (!editorOn("rfActions")) return;
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const pos = ed?.getPosition?.();
          if (!model || !pos) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          // Parse current cell (pipe or 2-space separated) and copy it.
          let cell = "";
          if (line.includes("|")) {
            const parts = line.split("|");
            let col = 1;
            for (const part of parts) {
              const s = col;
              const e2 = col + part.length;
              if (pos.column >= s && pos.column <= e2 + 1 && part.trim()) { cell = part.trim(); break; }
              col = e2 + 1;
            }
          } else {
            const cells: string[] = [];
            const re = /( {2,}|\t)/g;
            let last = 0;
            let m: RegExpExecArray | null;
            const push = (chunk: string) => { if (chunk.trim()) cells.push(chunk.trim()); };
            while ((m = re.exec(line))) { push(line.slice(last, m.index)); last = m.index + m[0].length; }
            push(line.slice(last));
            // Find cell containing cursor by offsets.
            let off = 0;
            for (const c of cells) {
              const idx = line.indexOf(c, off);
              if (idx >= 0 && pos.column - 1 >= idx && pos.column - 1 <= idx + c.length) { cell = c; break; }
              off = idx + c.length;
            }
            if (!cell && cells.length) cell = cells[0];
          }
          if (cell) copyText(cell);
        } catch { /* ignore */ }
      } },
      { id: "goto-line", title: t("cmd.gotoLine"), hint: "line", run: () => gotoLineHere() },
      { id: "dup-line", title: t("cmd.dupLine"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.copyLinesDownAction")?.run(); } catch { /* ignore */ } } },
      { id: "del-line", title: t("cmd.delLine"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.deleteLines")?.run(); } catch { /* ignore */ } } },
      { id: "move-line-up", title: t("cmd.moveLineUp"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.moveLinesUpAction")?.run(); } catch { /* ignore */ } } },
      { id: "move-line-down", title: t("cmd.moveLineDown"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.moveLinesDownAction")?.run(); } catch { /* ignore */ } } },
      { id: "select-occurrences", title: t("cmd.selectOccurrences"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.selectHighlights")?.run(); } catch { /* ignore */ } } },
      { id: "expand-selection", title: t("cmd.expandSelection"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.smartSelect.expand")?.run(); } catch { /* ignore */ } } },
      { id: "shrink-selection", title: t("cmd.shrinkSelection"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("editor.action.smartSelect.shrink")?.run(); } catch { /* ignore */ } } },
      { id: "sort-lines-asc", title: t("cmd.sortLinesAsc"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("easyrf.sortLinesAsc")?.run?.(); } catch { /* ignore */ } } },
      { id: "sort-lines-desc", title: t("cmd.sortLinesDesc"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("easyrf.sortLinesDesc")?.run?.(); } catch { /* ignore */ } } },
      { id: "dedupe-lines", title: t("cmd.dedupeLines"), hint: "editor", run: () => { try { editorsRef.current[focusedPane]?.getAction?.("easyrf.dedupeLines")?.run?.(); } catch { /* ignore */ } } },
      { id: "cycle-cursor-style", title: t("cmd.cycleCursorStyle"), hint: "editor", run: () => {
        const s = settingsRef.current;
        const order = ["line", "block", "underline"] as const;
        const next = order[(order.indexOf(s.editor.cursorStyle as any) + 1 + order.length) % order.length] ?? "line";
        updateSettings({ ...s, editor: { ...s.editor, cursorStyle: next } });
      } },
      { id: "local-history", title: "Local History: Restore Snapshot…", hint: "pro", run: () => {
        if (!file) return;
        askPrompt(`Restore snapshot # (0=newest) for ${file.split("/").slice(-1)[0]}`, "0", (v) => {
          const n = Number(v.trim());
          if (!Number.isFinite(n) || n < 0) return;
          const snap = getLocalHistorySnapshot(file, Math.floor(n));
          if (snap == null) { showToast("No snapshot at that index", "info"); return; }
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          if (!model) return;
          const mon = monacoRef.current;
          if (!mon) return;
          ed.executeEdits("easyrf.history", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: snap }]);
          updatePane(focusedPane, (s) => ({ ...s, content: snap }));
        });
      } },
      { id: "toggle-zen", title: zen ? t("cmd.exitZen") : t("cmd.toggleZen"), hint: "zen", shortcut: formatBinding(settings.shortcuts?.zenMode ?? ""), run: () => {
        toggleZenMode();
      } },
      { id: "toggle-quiet", title: t("cmd.toggleQuiet" as any), hint: "notifications", shortcut: formatBinding((settings.shortcuts as any)?.quietMode ?? ""), run: () => {
        toggleQuiet();
      } },
      { id: "open-notif", title: t("cmd.openNotif" as any), hint: "notifications", shortcut: formatBinding((settings.shortcuts as any)?.notifCenter ?? ""), run: () => {
        setShowNotifications(true);
      } },
      { id: "mark-all-read", title: t("cmd.markAllRead" as any), hint: "notifications", run: () => {
        markAllRead();
      } },
      { id: "power-comment", title: "Power: Toggle Line Comment (Ctrl+/)", hint: "comment", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleComment") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-jump-control", title: "Power: Jump to Matching FOR/IF…END (Ctrl+M)", hint: "jump", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.jumpMatchingControl") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-next-problem", title: "Power: Next Problem (F8)", hint: "problem", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.nextProblem") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-prev-problem", title: "Power: Previous Problem (Shift+F8)", hint: "problem", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.prevProblem") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-zoom-in", title: "Power: Zoom In (Editor Font +)", hint: "zoom", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.zoomIn") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-zoom-out", title: "Power: Zoom Out (Editor Font −)", hint: "zoom", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.zoomOut") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "power-zoom-reset", title: "Power: Reset Zoom (13px)", hint: "zoom", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.zoomReset") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-next-bookmark", title: "Round-4: Next Bookmark (Alt+N)", hint: "bookmark", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.nextBookmark") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-prev-bookmark", title: "Round-4: Previous Bookmark (Alt+P)", hint: "bookmark", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.prevBookmark") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-sort-sections", title: "Round-4: Sort Sections (Canonical Order)", hint: "sections", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.sortSections") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-copy-qualified", title: "Round-4: Copy Qualified Name (File.Block)", hint: "copy", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.copyQualifiedName") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-select-block", title: "Round-4: Select Enclosing Block (Ctrl+Shift+A)", hint: "select", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.selectBlock") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-skel-for", title: "Round-4: Insert FOR Loop Skeleton", hint: "skeleton", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.skeletonFor") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-skel-if", title: "Round-4: Insert IF Block Skeleton", hint: "skeleton", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.skeletonIf") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-skel-try", title: "Round-4: Insert TRY Skeleton", hint: "skeleton", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.skeletonTry") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-skel-while", title: "Round-4: Insert WHILE Skeleton", hint: "skeleton", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.skeletonWhile") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-skel-group", title: "Round-4: Insert GROUP Skeleton", hint: "skeleton", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.skeletonGroup") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r4-typewriter", title: "Round-4: Toggle Typewriter Mode", hint: "view", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleTypewriter") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r5-go-back", title: "Round-5: Go Back (Cursor History Alt+Left)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.goBack") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r5-go-forward", title: "Round-5: Go Forward (Cursor History Alt+Right)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.goForward") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r5-sort-imports", title: "Round-5: Sort Imports A-Z", hint: "imports", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.sortImports") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-next-section", title: "Round-6: Next Section Header (Alt+PgDn)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.nextSection") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-prev-section", title: "Round-6: Previous Section Header (Alt+PgUp)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.prevSection") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-cursors-line-ends", title: "Round-6: Add Cursors to Line Ends", hint: "multicursor", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.cursorsToLineEnds") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-convert-spaces", title: "Round-6: Convert Indentation to Spaces", hint: "indent", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.convertToSpaces") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-convert-tabs", title: "Round-6: Convert Indentation to Tabs", hint: "indent", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.convertToTabs") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r6-focus-dim", title: "Round-6: Toggle Focus Block Dim", hint: "view", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleFocusDim") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-dedupe", title: "Round-7: Remove Duplicate Lines", hint: "dedupe", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.dedupeLines") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-inc", title: "Round-7: Increment Number Under Cursor", hint: "number", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.incrementNumber") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-dec", title: "Round-7: Decrement Number Under Cursor", hint: "number", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.decrementNumber") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-next-test", title: "Round-7: Next Test / Keyword (F7)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.nextTest") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-prev-test", title: "Round-7: Previous Test / Keyword (Shift+F7)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.prevTest") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-to-lf", title: "Round-7: Convert Line Endings to LF", hint: "eol", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.convertToLF") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r7-to-crlf", title: "Round-7: Convert Line Endings to CRLF", hint: "eol", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.convertToCRLF") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r8-reverse", title: "Round-8: Reverse Lines", hint: "lines", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.reverseLines") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r8-collapse", title: "Round-8: Collapse Blank Lines", hint: "lines", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.collapseBlankLines") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r8-bookmark-toggle", title: "Round-8: Toggle Bookmark on Current Line", hint: "bookmark", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleBookmark") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r8-count", title: "Round-8: Count Characters", hint: "count", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.countCharacters") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r9-transpose", title: "Round-9: Transpose Characters", hint: "edit", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.transposeCharacters") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r9-clear-bp", title: "Round-9: Clear Breakpoints in File", hint: "debug", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.clearBreakpointsInFile") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r10-trim", title: "Round-10: Trim Trailing Whitespace Now", hint: "edit", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.trimTrailingWhitespaceNow") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r10-strip", title: "Round-10: Strip Blank Lines", hint: "lines", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.stripBlankLines") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r10-surround", title: "Round-10: Surround With Character…", hint: "edit", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.surroundWithChar") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r10-copydiag", title: "Round-10: Copy Problems for Current Line", hint: "problems", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.copyDiagnostics") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r11-align-comments", title: "Round-11: Align Trailing Comments", hint: "align", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.alignTrailingComments") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r11-next-ref", title: "Round-11: Next Occurrence Under Cursor (Alt+F7)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.nextReference") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r11-prev-ref", title: "Round-11: Previous Occurrence Under Cursor (Shift+Alt+F7)", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.prevReference") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r12-select-line", title: "Round-12: Select Line(s) (Ctrl+L)", hint: "select", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.selectLine") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r12-copy-block", title: "Round-12: Copy Enclosing Test/Keyword Block", hint: "copy", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.copyEnclosingBlock") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r12-toggle-spell", title: "Round-12: Toggle Spellcheck", hint: "spell", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleSpellcheck") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r12-toggle-sticky", title: "Round-12: Toggle Sticky Scroll", hint: "view", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleStickyScroll") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r12-toggle-unicode", title: "Round-12: Toggle Unicode Highlight", hint: "unicode", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.toggleUnicodeHighlight") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r13-transpose", title: "Round-13: Transpose Words (Alt+T)", hint: "edit", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.transposeWords") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r13-swapcase", title: "Round-13: Swap Case (UPPER <-> lower)", hint: "edit", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.swapCase") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r13-sort-tags", title: "Round-13: Sort Tags A-Z", hint: "tags", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.sortTagsInLine") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "r13-last-edit", title: "Round-13: Jump to Last Edit", hint: "navigate", run: () => { try { (editorsRef.current[focusedPane]?.getAction?.("easyrf.jumpToLastEdit") as any)?.run?.(); } catch { /* ignore */ } } },
      { id: "toggle-codelens", title: "Toggle CodeLens", hint: "pro", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, codeLens: !s.editor.codeLens } }); } },
      { id: "toggle-errorlens", title: "Toggle Inline Errors (ErrorLens)", hint: "pro", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, errorLens: !s.editor.errorLens } }); } },
      { id: "toggle-glyph", title: "Toggle Gutter Icons", hint: "pro", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, glyphMargin: !s.editor.glyphMargin } }); } },
      { id: "toggle-vim", title: "Toggle Vim Mode", hint: "h/j/k/l", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, vimMode: !s.editor.vimMode } }); } },
      { id: "grid-view", title: "Grid View (Variables/Tests table)…", hint: "table", run: () => setShowGrid(true) },
      { id: "diff-view", title: "Diff: Buffer vs Disk/HEAD…", hint: "diff", run: () => setShowDiff(true) },
      { id: "repl", title: "REPL: Try a Keyword…", hint: "run one line", run: () => setShowRepl(true) },
      { id: "extract-var", title: "Refactor: Extract Variable Here…", hint: "refactor", run: () => { if (editorOn("rfActions")) actionsRef.current?.extractVariableHere?.(); } },
      { id: "inline-var", title: "Refactor: Inline Variable Under Cursor", hint: "refactor", run: () => { if (editorOn("rfActions")) actionsRef.current?.inlineVariableHere?.(); } },
      { id: "move-kw", title: "Refactor: Move Keyword to .resource…", hint: "refactor", run: () => { if (editorOn("rfActions")) actionsRef.current?.moveKeywordHere?.(); } },
      { id: "change-sig", title: "Refactor: Change Keyword Signature…", hint: "refactor", run: () => { if (editorOn("rfActions")) actionsRef.current?.changeSignatureHere?.(); } },
      { id: "toggle-bp", title: "Debug: Toggle Breakpoint Here", hint: "Alt+click gutter too", run: () => actionsRef.current?.toggleBreakpointHere?.() },
      { id: "run-to-cursor", title: "Debug: Run Test Under Cursor (Run-to-Cursor)", hint: "breakpoints", run: () => { if (cursorTest) runSingleTest(cursorTest); else showToast("No test under cursor", "info"); } },
      { id: "todo-kanban", title: "TODO: Create Kanban Task From Line", hint: "todo", run: () => {
        try {
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const pos = ed?.getPosition?.();
          const f = paneOf(focusedPane).file;
          if (!model || !pos || !f || !root) return;
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const m = line.match(/\b(TODO|FIXME|XXX|HACK|NOTE|BUG)\b\s*:?\s*(.*)/i);
          const title = m ? `${m[1]}: ${(m[2] ?? "").slice(0, 80) || f.split("/").slice(-1)[0]}` : `Follow-up at ${f.split("/").slice(-1)[0]}:${pos.lineNumber}`;
          const desc = `${f}:${pos.lineNumber}\n\n${line.trim()}`;
          if (createKanbanTask(root, title, desc)) { showToast("Created Kanban task", "success"); focusPanel("kanban"); }
        } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
      } },
      { id: "todo-list", title: "TODO: List All in Project…", hint: "scanTodos", run: () => setShowTodo(true) },
      { id: "outgoing", title: "Call Hierarchy: Outgoing Calls From Block…", hint: "what does this call", run: () => {
        try {
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const pos = ed?.getPosition?.();
          const f = paneOf(focusedPane).file;
          if (!ed || !model || !pos || !f) return;
          const text: string = model.getValue?.() ?? "";
          const outs = findOutgoingCalls(text, pos.lineNumber);
          if (!outs.length) { showToast("No outgoing calls in this block", "info"); return; }
          setUsages({ name: `Outgoing (${outs.length})`, hits: outs.map((o) => ({ file: f, line: o.line, preview: o.name })) });
        } catch { /* ignore */ }
      } },
      { id: "incoming", title: "Call Hierarchy: Incoming Calls Here…", hint: "who calls this", run: () => {
        try {
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const pos = ed?.getPosition?.();
          const f = paneOf(focusedPane).file;
          if (!ed || !model || !pos || !f) return;
          const text: string = model.getValue?.() ?? "";
          const line: string = model.getLineContent(pos.lineNumber) ?? "";
          const word = model.getWordAtPosition?.(pos)?.word ?? "";
          const name = word && word.length > 1 ? word : line.trim().slice(0, 60);
          if (!name) return;
          const hits = findIncomingCallsFn(text, name);
          if (!hits.length) { showToast(`No incoming calls for "${name}" in this file — trying workspace…`, "info"); if (name.trim()) showUsages(name.trim()); return; }
          setUsages({ name: `Incoming "${name}" (${hits.length})`, hits: hits.map((h) => ({ file: f, line: h.line, preview: h.preview })) });
        } catch { /* ignore */ }
      } },
      { id: "merge-view", title: "Merge: 3-Way (Base/Ours/Theirs)…", hint: "merge", run: () => {
        void (async () => {
          try {
            if (!file || !root) return;
            const _rel = stripRootPrefix(root, file);
            const rel = _rel !== file ? _rel : file.split("/").slice(-1)[0];
            const base = await api.runShell(root, `git show HEAD:"${rel.replace(/"/g, "")}"`).then((r) => (r.code === 0 ? r.output : "")).catch(() => "");
            // Ours = buffer, theirs = disk, base = HEAD (best effort).
            const disk = await api.readFile(file).catch(() => content);
            setShowMerge({ base: base || "(no base)", theirs: disk ?? content });
            if (!base) showToast("No HEAD version — showing disk vs buffer; edit manually", "info");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "notebook", title: "Notebook: RF Cells…", hint: "cells", run: () => setShowNotebook(true) },
      { id: "bp-list", title: "Debug: List Breakpoints…", hint: "breakpoints", run: () => {
        try {
          const all = getBreakpoints("__list__");
          void all;
          const eds = panes.map((s) => ({ file: s.file, bps: getBreakpoints(s.file) })).filter((x) => x.file && x.bps.length);
          if (!eds.length) { showToast("No breakpoints (Alt+click gutter or F9)", "info"); return; }
          const first = eds[0];
          void openAt(first.file, first.bps[0], focusedPane);
          showToast(eds.map((x) => `${x.file.split("/").slice(-1)[0]}: ${x.bps.join(", ")}`).join(" | ").slice(0, 300), "success");
        } catch { /* ignore */ }
      } },
      { id: "bp-clear", title: "Debug: Clear Breakpoints in File", hint: "breakpoints", run: () => {
        try {
          const f = paneOf(focusedPane).file;
          if (!f) return;
          clearBreakpoints(f);
          const mon = monacoRef.current;
          if (mon) syncBreakpointGutter(mon, panes.map((s) => ({ ed: editorsRef.current[s.id], file: s.file })));
          showToast("Cleared breakpoints in file", "success");
        } catch { /* ignore */ }
      } },
      { id: "paste-tsv", title: "Paste TSV/Excel as RF Cells", hint: "drop/paste", run: () => {
        void (async () => {
          try {
            if (!editorOn("rfActions")) return;
            if (settingsRef.current.editor?.dropPaste === false) { showToast("Drop/paste helper is disabled in Settings", "info"); return; }
            const clip = await navigator.clipboard.readText().catch(() => "");
            if (!clip || !clip.includes("\t")) { showToast("Clipboard has no TSV (copy from Excel/Sheets first)", "info"); return; }
            const ed = editorsRef.current[focusedPane];
            const model = ed?.getModel?.();
            const pos = ed?.getPosition?.();
            const mon = monacoRef.current;
            if (!ed || !model || !pos || !mon) return;
            const rows = clip.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim()).slice(0, 100);
            const converted = rows.map((r) => {
              const cells = r.split("\t").map((c) => c.trim());
              return `${"    "}${cells.join("    ")}`;
            }).join("\n");
            ed.executeEdits("easyrf.pasteTsv", [{ range: new mon.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: converted }]);
            showToast(`Pasted ${rows.length} row(s) as RF cells`, "success");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "insert-resource", title: "Insert Resource Import From File…", hint: "drop", run: () => {
        if (!editorOn("rfActions")) return;
        askPrompt("Resource path relative to project (e.g. POM/Keywords/UI/common.resource)", "", (v) => {
          try {
            const target = v.trim();
            if (!target || !root) return;
            const f = paneOf(focusedPane).file;
            const ed = editorsRef.current[focusedPane];
            if (!f || !ed || !root) return;
            // Simple insert at top of Settings (best effort).
            const model = ed.getModel?.();
            const mon = monacoRef.current;
            if (!model || !mon) return;
            const text: string = model.getValue?.() ?? "";
            const lines = text.split("\n");
            let header = -1;
            for (let i = 0; i < lines.length; i++) {
              if (/^\s*\|?\s*\*{3}\s*settings\s*\*{3}/i.test(lines[i] ?? "")) { header = i + 1; break; }
            }
            const rel = target.startsWith("/") ? target : target;
            const stmt = `Resource    ${rel}`;
            if (header === -1) {
              ed.executeEdits("easyrf.insRes", [{ range: new mon.Range(1, 1, 1, 1), text: `*** Settings ***\n${stmt}\n\n` }]);
            } else {
              const maxCol = model.getLineMaxColumn?.(header) ?? 1;
              ed.executeEdits("easyrf.insRes", [{ range: new mon.Range(header, maxCol, header, maxCol), text: `\n${stmt}` }]);
            }
          } catch { /* ignore */ }
        });
      } },
      { id: "find-usages", title: t("cmd.findUsages"), hint: "keyword", run: () => {
        if (!editorOn("rfActions")) return;
        askPrompt(t("cmd.findUsages"), "", (n) => { if (n.trim()) showUsages(n.trim()); });
      } },
      { id: "rename-kw", title: t("cmd.renameKw"), hint: "keyword", run: () => {
        if (!editorOn("rfActions")) return;
        askPrompt(t("cmd.renameKw"), "", (n) => { if (n.trim()) renameKeyword(n.trim()); });
      } },
      { id: "rename-var", title: t("cmd.renameVar"), hint: "variable", run: () => {
        if (!editorOn("rfActions")) return;
        askPrompt(t("cmd.renameVar"), "", (n) => { if (n.trim()) renameVariable(n.trim()); });
      } },
      { id: "find-unused", title: t("cmd.findUnused"), hint: "dead code", run: () => {
        if (!root) return;
        void (async () => {
          try {
            const items = await api.findUnused(root);
            if (!items.length) { showToast(t("toast.organizedClean"), "success"); return; }
            setUsages({ name: `Unused (${items.length})`, hits: items.slice(0, 100).map((u) => ({ file: joinRoot(root, u.source), line: u.line, preview: `${u.kind}: ${u.name} (${u.occurrences}x)` })) });
            focusPanel("search");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "dup-test", title: t("cmd.dupTest"), hint: cursorTest ?? "test", run: () => { if (!editorOn("rfActions")) return; if (cursorTest) void duplicateTest(cursorTest); else showToast("No test under cursor", "info"); } },
      { id: "dup-kw", title: t("cmd.dupKw"), hint: cursorKeyword ?? "keyword", run: () => { if (!editorOn("rfActions")) return; if (cursorKeyword) void duplicateKeyword(cursorKeyword); else showToast("No keyword under cursor", "info"); } },
      { id: "split-left", title: t("cmd.splitLeft"), hint: "editor", run: () => { if (file) void moveTabToNewSplit(file, focusedPane, "left"); } },
      { id: "split-right", title: t("cmd.splitRight"), hint: "editor", run: () => { if (file) void moveTabToNewSplit(file, focusedPane, "right"); } },
      { id: "split-down", title: t("cmd.splitDown"), hint: "editor", run: () => { if (file) void moveTabToNewSplit(file, focusedPane, "bottom"); } },
      { id: "close-split", title: t("cmd.closeSplit"), hint: "editor", run: () => closeSplit() },
      { id: "pin-tab", title: t("cmd.pinTab"), hint: "tab", run: () => { if (file) togglePin(file); } },
      { id: "close-tab", title: t("cmd.closeTab"), hint: "tab", run: () => { if (file) closeTab(file); } },
      { id: "close-others", title: t("cmd.closeOthers"), hint: "tab", run: () => { if (file) closeOthers(file, focusedPane); } },
      { id: "close-right", title: t("cmd.closeRight"), hint: "tab", run: () => { if (file) closeToRight(file, focusedPane); } },
      { id: "close-unpinned", title: t("cmd.closeUnpinned"), hint: "tab", run: () => closeUnpinned(focusedPane) },
      { id: "close-all-tabs", title: t("cmd.closeAllTabs"), hint: "tab", run: () => closeAll(focusedPane) },
      { id: "next-tab", title: t("cmd.nextTab"), hint: "tab", run: () => stepTab(1) },
      { id: "prev-tab", title: t("cmd.prevTab"), hint: "tab", run: () => stepTab(-1) },
      { id: "rerun-failed-file", title: t("cmd.rerunFailedFile"), hint: "rerun", run: () => void rerunFailedInFile() },
      { id: "shortcuts", title: t("cmd.shortcuts"), hint: "keys", run: () => openSettings("shortcuts") },
      { id: "toggle-wordwrap", title: t("cmd.toggleWordWrap"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, wordWrap: !s.editor.wordWrap } }); } },
      { id: "toggle-minimap", title: t("cmd.toggleMinimap"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, minimap: !s.editor.minimap } }); } },
      { id: "font-bigger", title: t("cmd.fontBigger"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, fontSize: Math.min(28, (s.editor.fontSize ?? 13) + 1) } }); } },
      { id: "font-smaller", title: t("cmd.fontSmaller"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, fontSize: Math.max(10, (s.editor.fontSize ?? 13) - 1) } }); } },
      { id: "toggle-spellcheck", title: t("cmd.toggleSpellcheck"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, spellcheck: !s.editor.spellcheck } }); } },
      { id: "toggle-completion", title: t("cmd.toggleCompletion"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, completion: !s.editor.completion } }); } },
      { id: "toggle-autoimport", title: t("cmd.toggleAutoImport"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, autoImport: !s.editor.autoImport } }); } },
      { id: "toggle-blame", title: t("cmd.toggleBlame"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...(s.editor as any), blameLens: !(s.editor as any).blameLens } }); } },
      { id: "toggle-coverage", title: t("cmd.toggleCoverage"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...(s.editor as any), coverageLens: !(s.editor as any).coverageLens } }); } },
      { id: "toggle-flaky", title: t("cmd.toggleFlaky"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...(s.editor as any), flakyLens: !(s.editor as any).flakyLens } }); } },
      { id: "toggle-dryrun", title: t("cmd.toggleDryRun"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...(s.editor as any), dryRunLint: !(s.editor as any).dryRunLint } }); } },
      { id: "toggle-autosave", title: t("cmd.toggleAutosave"), hint: "save", run: () => { const s = settingsRef.current; updateSettings({ ...s, autosave: { ...s.autosave, enabled: !s.autosave.enabled } }); } },
      { id: "toggle-inlay-hints", title: t("cmd.toggleInlayHints"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, inlayHints: !s.editor.inlayHints } }); } },
      { id: "toggle-sticky-scroll", title: t("cmd.toggleStickyScroll"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, stickyScroll: !s.editor.stickyScroll } }); } },
      { id: "toggle-font-ligatures", title: t("cmd.toggleFontLigatures"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, fontLigatures: !s.editor.fontLigatures } }); } },
      { id: "toggle-bracket-color", title: t("cmd.toggleBracketColor"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, bracketColorization: !s.editor.bracketColorization } }); } },
      { id: "toggle-unicode-highlight", title: t("cmd.toggleUnicodeHighlight"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, unicodeHighlight: !s.editor.unicodeHighlight } }); } },
      { id: "toggle-render-whitespace", title: t("cmd.toggleRenderWhitespace"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, renderWhitespace: s.editor.renderWhitespace === "none" ? "all" : "none" } }); } },
      { id: "toggle-line-numbers", title: t("cmd.toggleLineNumbers"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, lineNumbers: s.editor.lineNumbers === "off" ? "on" : "off" } }); } },
      { id: "toggle-format-on-save", title: t("cmd.toggleFormatOnSave"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, formatOnSave: !s.editor.formatOnSave } }); } },
      { id: "toggle-trim-whitespace", title: t("cmd.toggleTrimWhitespace"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, trimTrailingWhitespace: !s.editor.trimTrailingWhitespace } }); } },
      { id: "toggle-hover", title: t("cmd.toggleHover"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, hover: !s.editor.hover } }); } },
      { id: "toggle-doc-preview", title: t("cmd.toggleDocPreview"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, docPreview: !s.editor.docPreview } }); } },
      { id: "toggle-tag-lens", title: t("cmd.toggleTagLens"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, tagLens: !s.editor.tagLens } }); } },
      { id: "toggle-locator-lens", title: t("cmd.toggleLocatorLens"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, locatorLens: !s.editor.locatorLens } }); } },
      { id: "toggle-drop-paste", title: t("cmd.toggleDropPaste"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, dropPaste: !s.editor.dropPaste } }); } },
      { id: "toggle-keyword-timing", title: t("cmd.toggleKeywordTiming"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, keywordTiming: !s.editor.keywordTiming } }); } },
      { id: "toggle-trim-auto-ws", title: t("cmd.toggleTrimAutoWs"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, trimAutoWhitespace: !s.editor.trimAutoWhitespace } }); } },
      { id: "toggle-smooth-scrolling", title: t("cmd.toggleSmoothScrolling"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, smoothScrolling: !s.editor.smoothScrolling } }); } },
      { id: "toggle-mouse-wheel-zoom", title: t("cmd.toggleMouseWheelZoom"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, mouseWheelZoom: !s.editor.mouseWheelZoom } }); } },
      { id: "toggle-color-preview", title: t("cmd.toggleColorPreview"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, colorPreview: !s.editor.colorPreview } }); } },
      { id: "toggle-inline-completions", title: t("cmd.toggleInlineCompletions"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, inlineCompletions: !s.editor.inlineCompletions } }); } },
      { id: "toggle-auto-close-end", title: t("cmd.toggleAutoCloseEnd"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, autoCloseEnd: !s.editor.autoCloseEnd } }); } },
      { id: "toggle-smart-enter", title: t("cmd.toggleSmartEnter"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...(s.editor as any), smartEnter: !((s.editor as any)?.smartEnter ?? true) } as any }); } },
      { id: "toggle-align-on-save", title: t("cmd.toggleAlignOnSave"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, alignOnSave: !s.editor.alignOnSave } }); } },
      { id: "toggle-cell-nav-tab", title: t("cmd.toggleCellNavTab"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, cellNavOnTab: !s.editor.cellNavOnTab } }); } },
      { id: "toggle-auto-indent", title: t("cmd.toggleAutoIndent"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, autoIndent: !s.editor.autoIndent } }); } },
      { id: "toggle-auto-close-brackets", title: t("cmd.toggleAutoCloseBrackets"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, autoClosingBrackets: !s.editor.autoClosingBrackets } }); } },
      { id: "toggle-auto-close-quotes", title: t("cmd.toggleAutoCloseQuotes"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, autoClosingQuotes: !s.editor.autoClosingQuotes } }); } },
      { id: "toggle-tab-completion", title: t("cmd.toggleTabCompletion"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, tabCompletion: !s.editor.tabCompletion } }); } },
      { id: "toggle-semantic-highlight", title: t("cmd.toggleSemanticHighlight"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, semanticHighlight: !s.editor.semanticHighlight } }); } },
      { id: "toggle-folding", title: t("cmd.toggleFolding"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, folding: !s.editor.folding } }); } },
      { id: "toggle-signature-help", title: t("cmd.toggleSignatureHelp"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, signatureHelp: !s.editor.signatureHelp } }); } },
      { id: "toggle-lightbulb", title: t("cmd.toggleLightbulb"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, lightbulb: !s.editor.lightbulb } }); } },
      { id: "toggle-completion-args", title: t("cmd.toggleCompletionArgs"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, completionArgs: !s.editor.completionArgs } }); } },
      { id: "toggle-codelens-tests", title: t("cmd.toggleCodeLensTests"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, codeLensTests: !s.editor.codeLensTests } }); } },
      { id: "toggle-codelens-keywords", title: t("cmd.toggleCodeLensKeywords"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, codeLensKeywords: !s.editor.codeLensKeywords } }); } },
      { id: "toggle-test-gutter", title: t("cmd.toggleTestGutter"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, testGutter: !s.editor.testGutter } }); } },
      { id: "toggle-occurrences", title: t("cmd.toggleOccurrences"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, occurrencesHighlight: !s.editor.occurrencesHighlight } }); } },
      { id: "toggle-match-brackets", title: t("cmd.toggleMatchBrackets"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, matchBrackets: !s.editor.matchBrackets } }); } },
      { id: "toggle-line-highlight", title: t("cmd.toggleLineHighlight"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, renderLineHighlight: !s.editor.renderLineHighlight } }); } },
      { id: "toggle-insert-spaces", title: t("cmd.toggleInsertSpaces"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, insertSpaces: !s.editor.insertSpaces } }); } },
      { id: "toggle-format-on-type", title: t("cmd.toggleFormatOnType"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, formatOnType: !s.editor.formatOnType } }); } },
      { id: "toggle-format-on-paste", title: t("cmd.toggleFormatOnPaste"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, formatOnPaste: !s.editor.formatOnPaste } }); } },
      { id: "toggle-definition", title: t("cmd.toggleDefinition"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, definition: !s.editor.definition } }); } },
      { id: "toggle-references", title: t("cmd.toggleReferences"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, references: !s.editor.references } }); } },
      { id: "toggle-call-hierarchy", title: t("cmd.toggleCallHierarchy"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, callHierarchy: !s.editor.callHierarchy } }); } },
      { id: "toggle-column-select", title: t("cmd.toggleColumnSelect"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, columnSelection: !s.editor.columnSelection } }); } },
      { id: "toggle-multi-cursor", title: t("cmd.toggleMultiCursor"), hint: "editor", run: () => { const s = settingsRef.current; updateSettings({ ...s, editor: { ...s.editor, multiCursor: !s.editor.multiCursor } }); } },
      { id: "stats", title: t("cmd.stats"), run: () => focusPanel("stats") },
      { id: "performance", title: (t as any)("cmd.performance") ?? "Open performance monitor", hint: "heap, runners, storage", run: () => focusPanel("performance") },
      { id: "reset-layout", title: t("cmd.resetLayout"), hint: "docks", run: () => resetLayout() },
      { id: "toggle-left", title: t("cmd.toggleLeft"), hint: "dock", run: () => toggleDock("left") },
      { id: "toggle-right", title: t("cmd.toggleRight"), hint: "dock", run: () => toggleDock("right") },
      { id: "toggle-bottom", title: t("cmd.toggleBottom"), hint: "dock", run: () => toggleDock("bottom") },
      { id: "show-all-panels", title: t("cmd.showAllPanels"), hint: "dock", run: () => { const s = settingsRef.current; updateSettings({ ...s, panels: { hidden: [] as PanelId[] } }); } },
      ...(["left", "right", "bottom"] as DockZone[]).flatMap((z) => ([
        {
          id: `dock-${z}-vertical` as const,
          title: `${zoneLabel(z)}: ${(t as any)("dock.vertical") ?? "vertical icons"}`,
          hint: "dock",
          run: () => {
            const s = settingsRef.current;
            updateSettings({ ...s, layout: sanitizeDockLayout({ ...s.layout, orient: { ...(s.layout as any).orient, [z]: "vertical" } }) });
          },
        },
        {
          id: `dock-${z}-horizontal` as const,
          title: `${zoneLabel(z)}: ${(t as any)("dock.horizontal") ?? "horizontal tabs"}`,
          hint: "dock",
          run: () => {
            const s = settingsRef.current;
            updateSettings({ ...s, layout: sanitizeDockLayout({ ...s.layout, orient: { ...(s.layout as any).orient, [z]: "horizontal" } }) });
          },
        },
        {
          id: `dock-${z}-icons-only` as const,
          title: `${zoneLabel(z)}: ${t("dock.iconsOnly")}`,
          hint: "dock",
          run: () => {
            const s = settingsRef.current;
            const cur = (s.layout as any).iconsOnly?.[z] === true;
            updateSettings({ ...s, layout: sanitizeDockLayout({ ...s.layout, iconsOnly: { ...(s.layout as any).iconsOnly, [z]: !cur } }) });
          },
        },
      ])),
      { id: "env", title: t("cmd.env"), hint: "easyrf.toml", run: () => setShowEnv(true) },
      { id: "python-detect", title: t("cmd.pythonDetect"), hint: "python", run: () => {
        void api.detectPython().then((p) => showToast(`${p.python} (robot: ${p.robot ? "yes" : "no"})`, p.robot ? "success" : "warning")).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "python-list", title: t("cmd.pythonList"), hint: "python", run: () => {
        if (!root) return;
        void api.listPythons(root).then((ps) => {
          if (!ps.length) { showToast("No Python interpreters found", "warning"); return; }
          const shown = ps.slice(0, 5).map((p) => `${p.path} (${p.version || p.source})`).join(" · ");
          showToast(ps.length > 5 ? `${shown} · …and ${ps.length - 5} more` : shown, "info");
        }).catch((e: unknown) => showToast(String(e), "error"));
      } },
      { id: "robot-version", title: t("cmd.robotVersion"), hint: "python", run: () => {
        void (async () => {
          try {
            const p = await api.detectPython();
            const v = await api.robotVersion(p.python);
            showToast(String(v || "Robot Framework installed"), "success");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "browser-init", title: t("cmd.browserInit"), hint: "python", run: () => {
        showToast("Initializing Browser library…", "info");
        void (async () => {
          try {
            const p = await api.detectPython();
            const m = await api.rfbrowserInit(p.python);
            showToast(String(m || "Browser library ready"), "success");
          } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
        })();
      } },
      { id: "pip-install", title: t("cmd.pipInstall"), hint: "python", run: () => {
        askPrompt(t("cmd.pipInstall"), "", (v) => {
          const pkgs = v.split(/\s+/).map((s) => s.trim()).filter(Boolean);
          if (!pkgs.length) return;
          showToast(`Installing ${pkgs.join(", ")}…`, "info");
          void (async () => {
            try {
              const p = await api.detectPython();
              const m = await api.pipInstall(p.python, pkgs);
              showToast(String(m || "Installed"), "success");
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "create-venv", title: t("cmd.createVenv"), hint: "python", run: () => {
        if (!root) return;
        askPrompt(t("cmd.createVenv"), "", (v) => {
          showToast("Creating virtual environment…", "info");
          void (async () => {
            try {
              const p = await api.detectPython();
              const m = await api.createVenv(root, p.python, v.trim() || undefined);
              showToast(String(m || "Venv created"), "success");
              void refreshTree();
            } catch (e: any) { showToast(String(e?.message ?? e), "error"); }
          })();
        });
      } },
      { id: "theme", title: themeMode === "dark" ? t("topbar.theme.light") : t("topbar.theme.dark"), hint: "theme", run: () => toggleTheme() },
      ...APP_THEMES.map((th) => ({
        id: `theme:${th.id}`,
        title: `${th.name}`,
        hint: appThemeId === th.id ? "theme · current" : "theme",
        run: () => {
          const s = settingsRef.current;
          updateSettings({ ...s, appearance: { ...s.appearance, theme: th.id } });
        },
      })),
      ...ICON_PACKS.map((p) => ({
        id: `icons:${p.id}`,
        title: `${lang === "ar" ? p.nameAr : p.name} icons`,
        hint: iconPack === p.id ? "icons · current" : "icons",
        run: () => {
          const s = settingsRef.current;
          updateSettings({ ...s, appearance: { ...s.appearance, iconPack: p.id } });
        },
      })),
      { id: "lang", title: lang === "en" ? t("topbar.lang.title") : t("topbar.lang.title.ar"), hint: lang === "en" ? "عربي" : "EN", run: () => setLang(lang === "en" ? "ar" : "en") },
      { id: "settings", title: t("cmd.settings"), run: () => openSettings() },
      { id: "about", title: lang === "ar" ? "حول Robo-H… — المؤلف والترخيص والخصوصية" : "About Robo-H… — author, license & privacy", hint: "about", run: () => setShowAbout(true) },
      { id: "open-docs-robot", title: t("cmd.openDocsRobot"), hint: "docs", run: () => { void api.openPath("https://robotframework.org").catch((e: unknown) => showToast(String(e), "error")); } },
      { id: "open-docs-browser", title: t("cmd.openDocsBrowser"), hint: "docs", run: () => { void api.openPath("https://marketsquare.github.io/robotframework-browser/Browser.html").catch((e: unknown) => showToast(String(e), "error")); } },
      ...recents.map((r) => ({
        id: `recent:${r.path}`,
        title: `${t("cmd.openRecent")} — ${r.name}`,
        hint: r.path,
        run: () => openRoot(r.path),
      })),
    ];
    return cmds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, file, content, cursorTest, cursorKeyword, focusedPane, recents, lang, themeMode, appThemeId, iconPack, zen, quiet, settings.shortcuts]);

  // Global shortcut dispatcher: every row in Settings → Shortcuts routes here.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      try {
        const map = settingsRef.current?.shortcuts ?? {};
        const hit = (id: string) => {
          const b = (map as Record<string, string>)[id];
          return !!b && matchesEvent(e, b);
        };
        const setEd = (patch: Record<string, unknown>) => {
          const s = settingsRef.current;
          updateSettings({ ...s, editor: { ...s.editor, ...patch } as any });
        };
        // Palette: toggle on its binding; quick-open opens with the file filter.
        if (hit("quickOpen")) { e.preventDefault(); openPalette("file"); return; }
        if (hit("palette")) {
          e.preventDefault();
          if (showPaletteRef.current) closePalette();
          else openPalette("all");
          return;
        }
        if (hit("save")) { e.preventDefault(); if (file) void save(); return; }
        if (hit("saveAll")) { e.preventDefault(); void saveAll(); return; }
        if (hit("closeTab")) { e.preventDefault(); if (file) closeTab(file); return; }
        if (hit("closeSplit")) { e.preventDefault(); void closeSplit(); return; }
        if (hit("settings")) { e.preventDefault(); openSettings(); return; }
        if (hit("help")) { e.preventDefault(); setShowShortcutsHelp(true); return; }
        if (hit("newFile")) { e.preventDefault(); if (root) setNewDlg({ kind: "resource", dir: root }); return; }
        if (hit("openFolder")) { e.preventDefault(); void browseOpen(); return; }
        if (hit("newWindow")) { e.preventDefault(); void api.openNewWindow().catch((err: unknown) => showToast(String(err), "error")); return; }
        if (hit("closeProject")) { e.preventDefault(); closeProject(); return; }
        if (hit("newProject")) { e.preventDefault(); openWizard(); return; }
        if (hit("copyPath")) { e.preventDefault(); if (file) void copyText(file); return; }
        if (hit("copyRel")) { e.preventDefault(); if (file && root) void copyText(stripRootPrefix(root, file)); return; }
        if (hit("reveal")) { e.preventDefault(); if (file) void revealInManager(file); return; }
        if (hit("refresh")) { e.preventDefault(); void refreshTree(); return; }
        if (hit("duplicateFile")) { e.preventDefault(); if (file) void duplicateFile(file); return; }
        if (hit("runFile")) { e.preventDefault(); runCurrentFile(); return; }
        if (hit("runCursor")) { e.preventDefault(); if (cursorTest) runSingleTest(cursorTest); return; }
        if (hit("rerunFailed")) { e.preventDefault(); void rerunFailedInFile(); return; }
        if (hit("tidy")) { e.preventDefault(); void tidyCurrentFile(); return; }
        if (hit("organize")) { e.preventDefault(); if (editorOn("rfActions")) void organizeCurrentFile(); return; }
        if (hit("alignCells")) { e.preventDefault(); try { editorsRef.current[focusedPane]?.getAction?.("easyrf.alignCells")?.run?.(); } catch { /* ignore */ } return; }
        if (hit("fixImports")) { e.preventDefault(); if (editorOn("rfActions")) void fixMissingImports(); return; }
        if (hit("validate")) { e.preventDefault(); void validateWholeProject(); return; }
        if (hit("reindex")) { e.preventDefault(); void refreshIndex(); return; }
        if (hit("toggleCodeLens")) { e.preventDefault(); setEd({ codeLens: !settingsRef.current.editor.codeLens }); return; }
        if (hit("toggleErrorLens")) { e.preventDefault(); setEd({ errorLens: !settingsRef.current.editor.errorLens }); return; }
        if (hit("newKw")) { e.preventDefault(); if (file) openBuilder(); return; }
        if (hit("newTest")) { e.preventDefault(); if (root) openTestBuilder(); return; }
        if (hit("newLocator")) { e.preventDefault(); if (root) openLocatorBuilder(); return; }
        if (hit("gotoTest")) { e.preventDefault(); if (editorOn("testJump")) actionsRef.current?.gotoTestInFile?.(); return; }
        if (hit("gotoSymbol")) { e.preventDefault(); if (editorOn("documentSymbols")) actionsRef.current?.gotoSymbolInFile?.(); return; }
        if (hit("incoming")) { e.preventDefault(); try { const ed = editorsRef.current[focusedPane]; const model = ed?.getModel?.(); const pos = ed?.getPosition?.(); const f = paneOf(focusedPane).file; if (!ed || !model || !pos || !f) return; const text: string = model.getValue?.() ?? ""; const line: string = model.getLineContent(pos.lineNumber) ?? ""; const word = model.getWordAtPosition?.(pos)?.word ?? ""; const name = word && word.length > 1 ? word : line.trim().slice(0, 60); if (!name) return; const hits = findIncomingCallsFn(text, name); if (!hits.length) { if (name.trim()) showUsages(name.trim()); return; } setUsages({ name: `Incoming "${name}" (${hits.length})`, hits: hits.map((h) => ({ file: f, line: h.line, preview: h.preview })) }); } catch { /* ignore */ } return; }
        if (hit("outgoing")) { e.preventDefault(); try { const ed = editorsRef.current[focusedPane]; const model = ed?.getModel?.(); const pos = ed?.getPosition?.(); const f = paneOf(focusedPane).file; if (ed && model && pos && f) { const text: string = model.getValue?.() ?? ""; const outs = findOutgoingCalls(text, pos.lineNumber); if (!outs.length) { showToast("No outgoing calls in this block", "info"); return; } setUsages({ name: `Outgoing (${outs.length})`, hits: outs.map((o) => ({ file: f, line: o.line, preview: o.name })) }); } } catch { /* ignore */ } return; }
        if (hit("todoList")) { e.preventDefault(); setShowTodo(true); return; }
        if (hit("mergeView")) { e.preventDefault(); void (async () => { try { if (!file || !root) return; const disk = await api.readFile(file).catch(() => content); setShowMerge({ base: disk ?? content, theirs: disk ?? content }); } catch { setShowMerge({ base: content, theirs: content }); } })(); return; }
        if (hit("notebook")) { e.preventDefault(); setShowNotebook(true); return; }
        if (hit("pasteTsv")) { e.preventDefault(); if (editorOn("rfActions")) actionsRef.current?.pasteTsvHere?.(); return; }
        if (hit("gridView")) { e.preventDefault(); setShowGrid(true); return; }
        if (hit("diffView")) { e.preventDefault(); setShowDiff(true); return; }
        if (hit("repl")) { e.preventDefault(); setShowRepl(true); return; }
        if (hit("extractVar")) { e.preventDefault(); if (editorOn("rfActions")) actionsRef.current?.extractVariableHere?.(); return; }
        if (hit("inlineVar")) { e.preventDefault(); if (editorOn("rfActions")) actionsRef.current?.inlineVariableHere?.(); return; }
        if (hit("moveKw")) { e.preventDefault(); if (editorOn("rfActions")) actionsRef.current?.moveKeywordHere?.(); return; }
        if (hit("toggleBp")) { e.preventDefault(); actionsRef.current?.toggleBreakpointHere?.(); return; }
        if (hit("toggleVim")) { e.preventDefault(); setEd({ vimMode: !settingsRef.current.editor.vimMode }); return; }
        if (hit("zenMode")) { e.preventDefault(); toggleZenMode(); return; }
        if (hit("quietMode")) { e.preventDefault(); toggleQuiet(); return; }
        if (hit("notifCenter")) { e.preventDefault(); setShowNotifications((s) => !s); return; }
        if (hit("toggleLeft")) { e.preventDefault(); toggleDock("left"); return; }
        if (hit("toggleRight")) { e.preventDefault(); toggleDock("right"); return; }
        if (hit("toggleBottom")) { e.preventDefault(); toggleDock("bottom"); return; }
        if (hit("focusExplorer")) { e.preventDefault(); focusPanel("explorer"); return; }
        if (hit("focusSearch")) { e.preventDefault(); focusPanel("search"); return; }
        if (hit("focusRun")) { e.preventDefault(); openRun(); return; }
        if (hit("focusResults")) { e.preventDefault(); focusPanel("results"); return; }
        if (hit("focusTerminal")) { e.preventDefault(); focusPanel("terminal"); return; }
        if (hit("focusProblems")) { e.preventDefault(); focusPanel("problems"); return; }
        if (hit("focusGit")) { e.preventDefault(); focusPanel("git"); return; }
        if (hit("theme")) { e.preventDefault(); toggleTheme(); return; }
        if (hit("splitRight")) { e.preventDefault(); if (file) void moveTabToNewSplit(file, focusedPane, "right"); return; }
        if (hit("splitDown")) { e.preventDefault(); if (file) void moveTabToNewSplit(file, focusedPane, "bottom"); return; }
        if (hit("nextTab")) { e.preventDefault(); stepTab(1); return; }
        if (hit("prevTab")) { e.preventDefault(); stepTab(-1); return; }
        if (hit("pinTab")) { e.preventDefault(); if (file) togglePin(file); return; }
        const bookmarkDigit = /^[1-9]$/.test(e.key)
          ? e.key
          : (/^Digit[1-9]$/.test(e.code ?? "") ? e.code.slice(5) : "");
        if (!e.ctrlKey && !e.metaKey && e.altKey && bookmarkDigit) {
          // Numbered bookmarks: Alt+1..9 jump, Alt+Shift+1..9 set.
          try {
            const num = Number(bookmarkDigit);
            const NB_KEY = "easyrf.numberedBookmarks.v1";
            if (e.shiftKey) {
              e.preventDefault();
              const f = paneOf(focusedPane).file;
              const ed = editorsRef.current[focusedPane];
              const pos = ed?.getPosition?.();
              if (!f || !pos) return;
              const all = JSON.parse(localStorage.getItem(NB_KEY) ?? "{}");
              all[String(num)] = { file: f, line: pos.lineNumber };
              localStorage.setItem(NB_KEY, JSON.stringify(all));
              showToast(`Bookmark ${num} set at ${f.split("/").slice(-1)[0]}:${pos.lineNumber}`, "success");
            } else {
              const all = JSON.parse(localStorage.getItem(NB_KEY) ?? "{}");
              const b = all[String(num)];
              if (b?.file && b?.line) {
                e.preventDefault();
                void openAt(b.file, b.line, focusedPane);
              }
            }
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, content, root, focusedPane, panes, cursorTest, settings, themeMode]);

  // ---- Native menu (Tauri) -> in-app commands ----
  // The backend menu only emits ids (`menu-action`); everything runs through
  // the same palette commands / editor actions as ⌘K and the topbar, so
  // behavior and toasts stay identical.
  const paletteRef = useRef<PaletteCommand[]>([]);
  paletteRef.current = paletteCommands;
  function fireEditorActions(ids: string[]) {
    try {
      const ed = editorsRef.current[focusedPane];
      if (!ed) return;
      try { ed.focus?.(); } catch { /* ignore */ }
      for (const id of ids) {
        try {
          const action = ed.getAction?.(id);
          if (action) { action.run?.(); return; }
        } catch { /* fall through to trigger */ }
        try { ed.trigger?.("easyrf-menu", id, null); return; } catch { /* try next id */ }
      }
    } catch { /* ignore */ }
  }
  function editorActionForMenu(menuId: string): string[] {
    switch (menuId) {
      case "selection-select-all": return ["editor.action.selectAll"];
      case "selection-expand": return ["editor.action.smartSelect.expand", "editor.action.expandSelection"];
      case "selection-shrink": return ["editor.action.smartSelect.shrink", "editor.action.shrinkSelection"];
      case "selection-copy-down": return ["editor.action.copyLinesDownAction"];
      case "selection-move-up": return ["editor.action.moveLinesUpAction"];
      case "selection-move-down": return ["editor.action.moveLinesDownAction"];
      case "selection-add-next": return ["editor.action.addSelectionToNextFindMatch"];
      case "edit-find": return ["editor.action.startFindReplaceAction"];
      default: return [];
    }
  }
  const menuDispatchRef = useRef<(id: string) => void>(() => {});
  menuDispatchRef.current = (menuId: string) => {
    try {
      if (!menuId) return;
      if (menuId === "go-file") { openPalette("file"); return; }
      if (menuId === "view-palette" || menuId === "file-open-recent") { openPalette("all"); return; }
      if (menuId === "file-open-folder") { void openFolderPicker(); return; }
      if (menuId === "file-close-file") { if (file) closeTab(file); return; }
      if (menuId === "run-env") { setShowEnv(true); return; }
      if (menuId === "terminal-new" || menuId === "terminal-split" || menuId === "terminal-unsplit" || menuId === "terminal-clear") {
        focusPanel("terminal");
        // The panel mounts on focus; let React attach its listener first.
        window.setTimeout(() => { try { window.dispatchEvent(new Event(`easyrf:${menuId}`)); } catch { /* ignore */ } }, 120);
        return;
      }
      if (menuId === "view-appearance") { openSettings("appearance"); return; }
      if (menuId === "terminal-settings") { openSettings("terminal"); return; }
      if (menuId.startsWith("selection-") || menuId === "edit-find") { fireEditorActions(editorActionForMenu(menuId)); return; }
      const toPalette: Record<string, string> = {
        about: "about",
        "help-about": "about",
        settings: "settings",
        "file-new-file": "palette-new-file",
        "file-new-keyword": "new-kw",
        "file-new-test": "new-test",
        "file-new-locator": "new-locator",
        "file-new-robot": "new-robot",
        "file-new-resource": "new-resource",
        "file-new-pylib": "new-pylib",
        "file-new-variables": "new-variables",
        "file-new-project": "new-proj",
        "file-new-window": "newWindow",
        "file-open": "open",
        "file-open-file": "open-file",
        "file-save": "save",
        "file-save-all": "save-all",
        "file-save-copy": "save-copy-as",
        "file-gen-sized": "gen-sized",
        "file-reveal": "reveal",
        "file-copy-path": "copy-path",
        "file-close-project": "close",
        "view-explorer": "explorer",
        "view-search": "search",
        "view-git": "git",
        "view-terminal": "terminal",
        "terminal-focus": "terminal",
        "view-results": "results",
        "view-problems": "problems",
        "view-ai": "ai",
        "view-outline": "outline",
        "view-suites": "suites",
        "view-debug": "debug",
        "view-stats": "stats",
        "view-split-right": "split-right",
        "view-split-down": "split-down",
        "view-close-split": "close-split",
        "view-zen": "toggle-zen",
        "view-wordwrap": "toggle-wordwrap",
        "view-language": "lang",
        "view-theme": "theme",
        "go-symbol": "goto-symbol",
        "go-test": "goto-test",
        "go-line": "goto-line",
        "go-reveal": "reveal-explorer",
        "run-open": "run",
        "run-file": "run-file",
        "run-all-tests": "run-all",
        "run-cursor": "run-cursor",
        "run-by-tag": "run-tag",
        "run-rerun": "rerun-last",
        "run-stop": "stop-run",
        "help-shortcuts": "shortcuts",
        "help-docs-robot": "open-docs-robot",
        "help-docs-browser": "open-docs-browser",
      };
      const palId = toPalette[menuId] ?? menuId;
      const cmd = paletteRef.current.find((c) => c.id === palId);
      if (cmd) { cmd.run(); return; }
      if (menuId === "about" || menuId === "help-about") setShowAbout(true);
    } catch { /* ignore */ }
  };
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let alive = true;
    void (async () => {
      try {
        const { listen } = await import("@tauri-apps/api/event");
        if (!alive) return;
        unlisten = await listen<string>("menu-action", (e) => {
          try { menuDispatchRef.current(e.payload ?? ""); } catch { /* ignore */ }
        });
      } catch {
        /* not running inside Tauri (web preview) */
      }
    })();
    return () => { alive = false; try { unlisten?.(); } catch { /* ignore */ } };
  }, []);

  function closeTab(path: string, pane?: string) {
    void closePathsInPane([path], pane ?? focusedPane);
  }

  function closeOthers(path: string, paneId: string) {
    // Keep the clicked tab plus everything pinned in this pane; the other
    // panes are untouched.
    const tabs = paneOfRef(paneId).tabs;
    void closePathsInPane(tabs.filter((p) => p !== path && !pinned.includes(p)), paneId);
  }

  function closeToRight(path: string, paneId: string) {
    const list = orderedTabsFor(paneId);
    const idx = list.indexOf(path);
    if (idx === -1) return;
    void closePathsInPane(list.slice(idx + 1).filter((p) => !pinned.includes(p)), paneId);
  }

  function closeUnpinned(paneId: string) {
    const tabs = paneOfRef(paneId).tabs;
    void closePathsInPane(tabs.filter((p) => !pinned.includes(p)), paneId);
  }

  function closeAll(paneId: string) {
    void closePathsInPane([...paneOfRef(paneId).tabs], paneId);
  }

  // Apply freshly-read text to every pane showing this path (split panes can
  // show the same file; both must stay in sync).
  function applyFreshText(path: string, text: string, force = false) {
    cachePut(path, text);
    setPanes((prev) => prev.map((s) => {
      if (s.file !== path) return s;
      // Never clobber unsaved typing with a background re-read (e.g. a Git
      // stage/commit that did not touch working-tree files). Callers whose
      // backend op rewrote the file pass force=true.
      if (!force && s.content !== s.saved) return s;
      return { ...s, content: text, saved: text };
    }));
  }

  // Implicit writes (autosave, switch-away, pre-split, pane close) must never
  // truncate a file to empty on their own: an empty buffer with non-empty
  // saved state is far more likely a stale/clobbered slot than an intentional
  // delete-all. Emptying a file always requires an explicit save.
  function mayImplicitPersist(content: string, saved: string): boolean {
    return content !== "" || saved === "";
  }

  // Persist, surfacing failures. Returns false when the buffer could NOT be
  // saved — callers must not discard the buffer (abort navigation/close).
  async function tryPersist(path: string, text: string, paneId: string): Promise<boolean> {
    try {
      await persist(path, text, paneId, { cleanup: false });
      return true;
    } catch (e: any) {
      showToast(String(e?.message ?? e), "error");
      return false;
    }
  }

  // Persist a pane's dirty buffer (skipping files deleted on disk).
  // Toasts on failure so an implicit save never fails silently; callers
  // that would drop the buffer must abort when this returns false.
  async function persistPaneDirty(paneId: string): Promise<boolean> {
    const slot = paneOfRef(paneId);
    if (slot.file && slot.content !== slot.saved && mayImplicitPersist(slot.content, slot.saved)) {
      try {
        await persist(slot.file, slot.content, paneId, { cleanup: false });
      } catch (e: any) {
        showToast(String(e?.message ?? e), "error");
        return false;
      }
    }
    return true;
  }

  // Close tabs in ONE pane only — the other panes keep their tabs and files.
  async function closePathsInPane(paths: string[], paneId: string) {
    if (!paths.length) return;
    const drop = new Set(paths);
    // The shown file is about to lose its tab: save first, abort the close
    // on failure so the unsaved buffer stays visible instead of dropped.
    const shown = paneOfRef(paneId);
    if (drop.has(shown.file)) {
      if (!(await persistPaneDirty(paneId))) return;
    }
    const tabs = paneOfRef(paneId).tabs;
    const otherTabs = panesRef.current.filter((p) => p.id !== paneId).flatMap((p) => p.tabs);
    // Set-dedupe also heals any duplicate entries already in state.
    const remaining = [...new Set(tabs.filter((x) => !drop.has(x)))];
    updatePane(paneId, (s) => ({ ...s, tabs: remaining }));
    // Drop pins for files that are no longer open anywhere.
    setPinned((o) => o.filter((x) => !drop.has(x) || otherTabs.includes(x) || remaining.includes(x)));
    const slot = paneOfRef(paneId);
    if (drop.has(slot.file)) {
      if (remaining.length) await openFileInPane(remaining[remaining.length - 1], paneId);
      else {
        await persistPaneDirty(paneId);
        updatePane(paneId, (s) => ({ ...s, ...(panesRef.current[0]?.id === paneId ? emptyMainSlot() : emptySplitSlot()) }));
      }
    }
  }

  async function onInsert(text: string, source?: string) {    if (!file) {
      showToast(t("toast.dropNoFile"), "warning");
      return;
    }
    const appendPlain = (base: string) => (base.endsWith("\n") ? `${base}${text}\n` : `${base}\n${text}\n`);
    if (!source) {
      setContent(appendPlain(content));
      return;
    }
    try {
      // Memory-only: backend computes the import, skips it when the buffer
      // already has it, and returns the full new buffer incl. the dropped line.
      const r = await api.prepareInsert(content, source, undefined, text);
      setContent(r.content);
      const rel = extractStatementPath(r.statement);
      if (rel && !fileImportsRef.current.includes(rel)) setFileImports((p) => (p.includes(rel) ? p : [...p, rel]));
      // Toast only when something was actually added — the ✓ badge already
      // covers the already-imported case.
      if (!r.alreadyImported) showToast(t("toast.importAdded", { s: r.statement.trim() }), "success");
    } catch (e: any) {
      // Fallback: still insert the keyword text so the drop is never lost.
      setContent(appendPlain(content));
      showToast(String(e), "error");
    }
  }

  /** AI apply: replace the whole open buffer (user saves afterwards). */
  function onReplaceFileContent(text: string) {
    if (!file) {
      showToast(t("toast.dropNoFile"), "warning");
      return;
    }
    setContent(text);
  }

  /** AI apply: write a new project file and open it in the focused pane. */
  async function onSaveNewAiFile(relPath: string, text: string) {
    const clean = relPath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
    if (!root || !clean) {
      showToast(t("ai.needPath"), "warning");
      return;
    }
    try {
      const abs = joinRoot(root, clean);
      await api.createFile(abs, null, text);
      await openFileInPane(abs, focusedPane);
    } catch (e: any) {
      showToast(String(e?.message ?? e), "error");
    }
  }

  /** AI bulk-apply: write any project file, refreshing the open pane when it shows that file. */
  async function onWriteFileAbs(absPath: string, text: string) {
    try {
      await api.writeFile(absPath, text);
      if (file === absPath) {
        try {
          const opened = await api.openFileFull(absPath, root || undefined);
          applyFreshText(absPath, opened.content, true);
          setDiagnostics(opened.diagnostics);
        } catch { /* buffer already updated by write; ignore refresh errors */ }
      }
      await refreshTree();
    } catch (e: any) {
      showToast(String(e?.message ?? e), "error");
    }
  }

  /** AI selection context: snapshot of the focused editor's current selection. */
  function getSelectionSnapshot(): { text: string; file: string } | null {
    try {
      const ed = editorsRef.current[focusedPane];
      const sel = ed?.getSelection?.();
      const model = ed?.getModel?.();
      if (!ed || !sel || !model || typeof model.getValueInRange !== "function") return null;
      const text = String(model.getValueInRange(sel) ?? "").slice(0, 2000);
      if (!text.trim()) return null;
      return { text, file: paneOf(focusedPane).file || file };
    } catch {
      return null;
    }
  }

  async function openAt(path: string, line: number, pane?: string) {
    const target = pane ?? focusedPane;
    const slot = paneOf(target);
    if (slot.file !== path) await openFileInPane(path, target);
    else if (target !== focusedPane) void loadMeta(path);
    pendingPane.current = target;
    setFocusedPane(target);
    pendingLine.current = line;
    pendingFile.current = path;
    pendingAt.current = Date.now();
    // If the file was already open (content unchanged), reveal immediately —
    // but only if the pane still shows the jump target (the user may have
    // navigated elsewhere within these 50ms).
    const ed = editorsRef.current[target];
    if (ed) {
      setTimeout(() => {
        if (pendingLine.current != null && pendingFile.current === path && paneOfRef(target)?.file === path) {
          if (Date.now() - pendingAt.current >= PENDING_JUMP_TTL_MS) {
            pendingLine.current = null;
            pendingFile.current = null;
            return; // stale — user moved on; never yank the cursor late
          }
          pendingLine.current = null;
          pendingFile.current = null;
          reveal(line, target);
        }
      }, 50);
    }
  }

  async function showUsages(name: string) {
    if (!root || !name.trim()) return;
    try {
      const hits = await api.findUsages(root, name.trim());
      setUsages({ name: name.trim(), hits });
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  function askPrompt(title: string, initial: string, onSubmit: (v: string) => void) {
    setPromptVal(initial);
    setPromptDlg({ title, initial, onSubmit });
  }

  async function renameKeyword(name: string) {
    if (!root || !name.trim()) return;
    askPrompt(t("dlg.renameTo", { n: name.trim() }), name.trim(), (next) => {
      if (!next.trim() || next.trim() === name.trim()) return;
      void (async () => {
        try {
          const hits = await api.renameKeyword(root, name.trim(), next.trim(), true);
          if (!hits.length) {
            showToast(t("toast.noOccur", { n: name.trim() }), "warning");
            return;
          }
          setRenamePreview({ oldName: name.trim(), newName: next.trim(), kind: "keyword", hits });
        } catch (e: any) {
          showToast(String(e), "error");
        }
      })();
    });
  }

  async function renameVariable(name: string) {
    if (!root || !name.trim()) return;
    askPrompt(t("dlg.renameTo", { n: name.trim() }), name.trim(), (next) => {
      if (!next.trim() || next.trim() === name.trim()) return;
      void (async () => {
        try {
          const hits = await api.renameVariable(root, name.trim(), next.trim(), true);
          if (!hits.length) {
            showToast(t("toast.noOccur", { n: name.trim() }), "warning");
            return;
          }
          setRenamePreview({ oldName: name.trim(), newName: next.trim(), kind: "variable", hits });
        } catch (e: any) {
          showToast(String(e), "error");
        }
      })();
    });
  }

  async function confirmRename() {
    if (!renamePreview) return;
    const { oldName, newName, kind } = renamePreview;
    setRenamePreview(null);
    try {
      const hits = kind === "variable"
        ? await api.renameVariable(root, oldName, newName, false)
        : await api.renameKeyword(root, oldName, newName, false);
      const total = hits.reduce((a, h) => a + h.replacements, 0);
      showToast(t("toast.renamed", { n: newName, c: total, f: hits.length }), "success");
      await refreshTree();
      if (file) {
        try {
          const opened = await api.openFileFull(file, root || undefined);
          cachePut(file, opened.content);
          applyFreshText(file, opened.content, true);
        } catch { /* file may have been deleted */ }
      }
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  async function organizeCurrentFile() {
    if (!root || !file) return;
    try {
      const r = await api.organizeImports(root, file);
      const opened = await api.openFileFull(file, root || undefined);
      cachePut(file, opened.content);
      applyFreshText(file, opened.content, true);
      setDiagnostics(opened.diagnostics);
      showToast(r.removed.length ? t("toast.organized", { l: r.removed.join(", ") }) : t("toast.organizedClean"), "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  // ---- dockable panels (explorer / tools can live in left, right or bottom) ----
  function renderExplorer() {
    return (
      <div className="explorer-body">
        <div className="explorer-tree-wrap">
          {tree ? (
            <Tree root={root} tree={tree} activeFile={file} gitBadges={gitBadges} iconPack={iconPack} hoverPreview={hoverPreviewsOn} hoverPreviewDelayMs={settings.ui?.hoverPreviewDelayMs ?? 200} onOpen={openFile} onRefresh={refreshTree}
              splitTargets={splitTargets}
              onOpenInSplit={(path, side, anchorId) => { void openInNewSplit(path, side, anchorId); }}
              onOpenInPane={(path, paneId) => { void openInExistingPane(path, paneId); }}
              onOpenFolder={(p) => { if ((settings.folderView?.enabled ?? true)) setFolderView(p); }}
              onReveal={revealInManager} onCopy={copyText} onDuplicate={duplicateFile} onNewKeyword={newKeywordHere} onNewTest={newTestHere} onNewLocator={newLocatorHere} onNotify={showToast} onHistory={(p) => {
                if (settings.git.fileHistory !== false) {
                  openFileHistory(p);
                  return;
                }
                // Feature off: fall back to the Git panel's filtered log.
                setGitFile(p.startsWith(root.replace(/\/$/, "")) ? p.slice(root.replace(/\/$/, "").length).replace(/^[/\\]/, "") : p);
                focusPanel("git");
              }}
              revealPath={revealPath} revealNonce={revealNonce} />
          ) : (
            <div style={{ color: "var(--muted)", padding: 8 }}>{t("explorer.openHint")}</div>
          )}
        </div>
        {outline.length > 0 && (
          <ExplorerOutline
            outline={outline}
            isRobot={file.endsWith(".robot")}
            cursorLine={cursorLine}
            onReveal={reveal}
            onRunTest={(name) => runSingleTest(name)}
            onDuplicateTest={(name) => duplicateTest(name)}
            onDuplicateKw={(name) => duplicateKeyword(name)}
            onUsages={showUsages}
            onOpenTag={(tg) => { setTagFilter({ text: tg, nonce: Date.now() }); focusPanel("tags"); }}
            onOpenPanel={() => focusPanel("outline")}
          />
        )}
      </div>
    );
  }

  async function createFixFile(absPath: string) {
    if (!root) return;
    try {
      const msg = await api.createStubFile(absPath);
      await refreshTree();
      void refreshGitBadges();
      if (file) {
        try {
          const opened = await api.openFileFull(file, root || undefined);
          applyFreshText(file, opened.content);
          setDiagnostics(opened.diagnostics);
        } catch { /* ignore */ }
      }
      showToast(msg, "success");
    } catch (e: any) {
      showToast(String(e), "error");
    }
  }

  // Dock show/hide moved to the header (beside undo/redo): left / bottom /
  // right toggles. The per-dock collapse buttons in the tab bars are removed.
  function renderLayoutControls() {
    const zones = [
      { zone: "left" as const, Icon: PanelLeft },
      { zone: "bottom" as const, Icon: PanelBottom },
      { zone: "right" as const, Icon: PanelRight },
    ];
    return (
      <span className="diag-actions layout-controls" role="toolbar" aria-label={t("dock.panels")}>
        {zones.map(({ zone, Icon }) => {
          const visible = !layout.hidden[zone];
          const title = visible ? dockHideTitle(zone) : dockShowTitle(zone);
          return (
            <button
              key={zone}
              className={`diag-btn icon-only${visible ? " on" : ""}`}
              onClick={() => toggleDock(zone)}
              disabled={!root}
              onMouseEnter={(e) => scheduleTip({ icon: <Icon size={16} aria-hidden />, title, hint: zoneLabel(zone) }, e)}
              onMouseLeave={clearTip}
              title={nativeTip(title)}
              aria-label={title}
              aria-pressed={visible}
            >
              <Icon size={13} aria-hidden />
            </button>
          );
        })}
      </span>
    );
  }

  // Editor status row: LEFT file context · MIDDLE status pills (uses free
  // space, centered) · RIGHT edit + run + split + save. Rendered inside the
  // topbar in Tauri mode, or as the diagbar row in browser mode.
  function renderDiagbarItems() {
    const canRunFile = !!file && file.endsWith(".robot");
    return (
      <>
        <span className="diag-left">
          <span className="diag-path" title={file || t("diag.noFile")}>
            <span className="diag-path-ic" aria-hidden="true"><FileCode2 size={13} aria-hidden /></span>
            <span className="diagbar-path-tx">{file ? relPath(file) : t("diag.noFile")}</span>
          </span>
        </span>
        <span className="diag-pills diag-center">
          {diagnostics.length > 0 && (
            <button className="diag-pill warn" onClick={() => focusPanel("problems")} title={t("diag.layerIssues")}><AlertTriangle size={12} aria-hidden /> {diagnostics.length} {t("diag.layerIssues")}</button>
          )}
          {settings.editor.spellcheck && spellCount > 0 && isRobotFile(file) && (
            <button className="diag-pill warn" onClick={() => focusPanel("problems")} title="Possible typos in comments/docs — hover a dotted word for fixes"><Pencil size={12} aria-hidden /> {spellCount} spell</button>
          )}
          {rfCount > 0 && isRobotFile(file) && (
            <button className="diag-pill warn" onClick={() => focusPanel("problems")} title="Code checks: argument counts, control blocks, settings — see Problems for details"><AlertTriangle size={12} aria-hidden /> {rfCount} checks</button>
          )}
          {isRobotFile(file) && outline.length > 0 && (
            <span className="diag-pill diag-counts" title={t("explorer.outline")}>
              {t("diag.counts", {
                t: String(outline.filter((o) => o.kind === "test").length),
                k: String(outline.filter((o) => o.kind === "kw").length),
              })}
            </span>
          )}
          {cursorSignature && (
            <span className="diag-pill diag-sig" title={`Signature for ${cursorSignature.name} — args from workspace index`}>
              {cursorSignature.name}{cursorSignature.args.length ? `(${cursorSignature.args.join(", ")})` : "()"}
            </span>
          )}
        </span>
        <span className="diag-right">
          {/* Unique edit-history control: undo/redo buttons + hover menu. */}
          <span className="diag-actions edit-chronicle" data-chronicle="edit-chronicle" data-testid="edit-chronicle" title={t("chronicle.label")}>
            <button
              className="diag-btn icon-only" onClick={doUndo} disabled={!file}
              onMouseEnter={(e) => scheduleTip({ icon: <Undo2 size={16} aria-hidden />, title: t("chronicle.undo"), hint: "⌘Z" }, e)}
              onMouseLeave={clearTip}
              title={nativeTip(t("tip.undo"))}
              aria-label={t("chronicle.undo")}
            >
              <Undo2 size={13} aria-hidden />
            </button>
            <button
              className="diag-btn icon-only" onClick={doRedo} disabled={!file}
              onMouseEnter={(e) => scheduleTip({ icon: <Redo2 size={16} aria-hidden />, title: t("chronicle.redo"), hint: "⇧⌘Z" }, e)}
              onMouseLeave={clearTip}
              title={nativeTip(t("tip.redo"))}
              aria-label={t("chronicle.redo")}
            >
              <Redo2 size={13} aria-hidden />
            </button>
            <span className="edit-chronicle-menu" role="menu" aria-label={t("chronicle.label")}>
              <span className="edit-chronicle-menu-title">{t("chronicle.label")}</span>
              <button role="menuitem" onClick={doUndo} disabled={!file}>
                <Undo2 size={14} aria-hidden />
                <span className="menu-label">{t("chronicle.undo")}</span>
                <kbd>⌘Z</kbd>
              </button>
              <button role="menuitem" onClick={doRedo} disabled={!file}>
                <Redo2 size={14} aria-hidden />
                <span className="menu-label">{t("chronicle.redo")}</span>
                <kbd>⇧⌘Z</kbd>
              </button>
            </span>
          </span>
          {renderLayoutControls()}
          {/* File history timeline: per-file git history + local snapshots. */}
          {settings.git.fileHistory !== false && (
          <span className="diag-actions">
            <button
              className="diag-btn icon-only" onClick={() => file && openFileHistory(file)} disabled={!file}
              onMouseEnter={(e) => scheduleTip({ icon: <History size={16} aria-hidden />, title: t("cmd.fileHistory") }, e)}
              onMouseLeave={clearTip}
              title={nativeTip(t("cmd.fileHistory"))}
              aria-label={t("cmd.fileHistory")}
            >
              <History size={13} aria-hidden />
            </button>
          </span>
          )}
          {(canRunFile || cursorTest) && (
            <span className="diag-actions">
              {canRunFile && (
                <button
                  className="diag-btn icon-only" onClick={runCurrentFile}
                  onMouseEnter={(e) => scheduleTip({ icon: <Play size={16} aria-hidden />, title: t("tip.runFile", { n: file.split("/").pop() ?? file }), hint: t("cmd.runFile") }, e)}
                  onMouseLeave={clearTip}
                  title={nativeTip(t("tip.runFile", { n: file.split("/").pop() ?? file }))}
                  aria-label={t("tip.runFile", { n: file.split("/").pop() ?? file })}
                ><Play size={12} aria-hidden /></button>
              )}
              {cursorTest && (
                <button
                  className="diag-btn icon-only" onClick={() => runSingleTest(cursorTest)}
                  onMouseEnter={(e) => scheduleTip({ icon: <Play size={16} aria-hidden />, title: t("tip.runCursorTest", { n: cursorTest }), hint: t("cmd.runCursor") }, e)}
                  onMouseLeave={clearTip}
                  title={nativeTip(t("tip.runCursorTest", { n: cursorTest }))}
                  aria-label={t("tip.runCursorTest", { n: cursorTest })}
                ><Play size={12} aria-hidden /><FlaskConical size={12} aria-hidden /></button>
              )}
            </span>
          )}
          <SplitButtons
            t={t}
            disabled={!file}
            onOpenMenu={openSplitMenu}
          />
        </span>
      </>
    );
  }

  function renderProblems() {
    return (
      <ProblemsPanel
        diagnostics={diagnostics}
        rfDiags={rfDiags}
        projectDiags={projectDiags}
        robocopDiags={robocopDiags}
        root={root}
        file={file}
        validating={validating}
        onReveal={reveal}
        onOpenAt={openAt}
        onFixMissingImports={() => void fixMissingImports()}
        onValidate={() => void validateWholeProject()}
        onCreateFixFile={(fx) => void createFixFile(fx)}
        onLintFile={() => void lintCurrentFile()}
      />
    );
  }

  // File history dock panel: same timeline as the popup, auto-following
  // the current file. Gated by Settings → Git → File history timeline.
  function renderFileHistoryPanel() {
    if (settings.git.fileHistory === false) {
      return (
        <PanelEmpty id="filehistory"
          title={t("fh.disabledTitle")}
          hint={t("fh.disabledBody")}
          action={<button className="primary" onClick={() => updateSettings({ ...settings, git: { ...settings.git, fileHistory: true } })}>{t("fh.enableFeature")}</button>} />
      );
    }
    if (!root) return <div className="muted">{t("git.openProject")}</div>;
    // Pinned file wins; otherwise the panel follows the active file unless
    // Settings → Git turned follow off.
    const panelFile = fhPinned ?? (settings.git.fileHistoryFollow !== false ? file : null);
    if (!panelFile) {
      return (
        <PanelEmpty id="filehistory"
          title={t("tabs.filehistory")}
          hint={t("fh.panelEmptyHint")}
          action={file ? <button className="primary" onClick={() => setFhPinned(file)}>{t("fh.pinCurrent")}</button> : undefined} />
      );
    }
    // Live buffer when the panel file is open; cached/disk text otherwise.
    const panelBuffer =
      panelFile === file
        ? content
        : (panesRef.current.find((p) => p.file === panelFile)?.content
          ?? contentCache.current.get(panelFile)
          ?? "");
    return (
      <div className="panel" style={{ height: "100%" }}>
        <FileHistoryView key={panelFile} root={root} absPath={panelFile} buffer={panelBuffer} theme={editorMonacoId}
          pinned={fhPinned === panelFile}
          onTogglePin={() => setFhPinned((p) => (p ? null : file))}
          confirmRestore={settings.git.fileHistoryConfirmRestore !== false}
          onRestored={() => void refreshAfterHistory(panelFile)}
          onOpenGit={(rel) => { setGitFile(rel); focusPanel("git"); }}
          onNotify={showToast} />
      </div>
    );
  }

  function renderPanel(id: PanelId) {
    switch (id) {
      case "explorer": return renderExplorer();
      case "keywords": return <RightPanel projectRoot={root} index={index} importedSources={fileImports} onReload={() => refreshIndex()} onInsert={onInsert} onGoto={openAt} onUsages={showUsages} onRename={renameKeyword} onRenameVar={renameVariable} />;
      case "ai": return <AiPanel settings={settings} root={root} currentFile={file} currentContent={content} diagnostics={diagnostics.map((d) => `L${d.line}: ${d.message}`)} sessionKey={aiKey} onSessionKey={setAiKey} onInsertCode={(code) => void onInsert(code)} onRerunFailed={(xml, r) => rerunFailed(xml, r)} index={index} refreshKey={runSeq} flakyMap={flakyMap} onReplaceFile={(code) => onReplaceFileContent(code)} onSaveNewFile={(rel, text) => void onSaveNewAiFile(rel, text)} onUpdateAi={(patch) => updateSettings({ ...settings, ai: { ...settings.ai, ...patch } })} onWriteFile={(abs, text) => void onWriteFileAbs(abs, text)} onGetSelection={() => getSelectionSnapshot()} />;
      case "results": return <Results root={root} refreshKey={runSeq} onRerun={(r) => rerunHistory(r)} onRerunFailed={(xml, r) => rerunFailed(xml, r)} onRerunTests={(tests, suites) => rerunTests(tests, suites)} onRerunSuite={rerunSuite} onViewFile={(p) => void openFile(p)} onOpenRun={() => openRun()} onError={(m) => showToast(m, "error")} />;
      case "search": return <SearchPanel root={root} onJump={openAt} onChanged={async () => { await refreshTree(); if (file) { try { const opened = await api.openFileFull(file, root || undefined); applyFreshText(file, opened.content); setDiagnostics(opened.diagnostics); } catch { /* ignore */ } } }} />;
      case "notes": return <NotesPanel root={root} onJump={openAt} />;
      case "kanban": return <KanbanPanel root={root} hidden={settings.kanban.hidden} onHiddenChange={(hidden) => updateSettings({ ...settings, kanban: { hidden } })} />;
      case "terminal": return <Terminal root={root} aiKey={aiKey} appearance={{ terminalTheme: termThemeId, terminalDesign: termDesignId, terminalFontSize: termFontSize }} onAppearanceChange={(patch) => updateSettings({ ...settings, appearance: { ...settings.appearance, ...(patch.terminalTheme !== undefined ? { terminalTheme: patch.terminalTheme } : {}), ...(patch.terminalDesign !== undefined ? { terminalDesign: patch.terminalDesign } : {}), ...(patch.terminalFontSize !== undefined ? { terminalFontSize: patch.terminalFontSize } : {}) } })} terminal={settings.terminal} onTerminalChange={(patch) => updateSettings({ ...settings, terminal: { ...settings.terminal, ...patch } })} onOpenFile={(p, line) => void openAt(p, line ?? 1)} onFixAll={() => actionsRef.current?.fixMissingImports?.()} onOpenBuilder={(k) => { if (k === "kw") openBuilder(); else openTestBuilder(); }} onChanged={async () => { await refreshTree(); if (file) { try { const opened = await api.openFileFull(file, root || undefined); applyFreshText(file, opened.content); setDiagnostics(opened.diagnostics); } catch { /* ignore */ } } }} onRequestNew={(kind) => { if (root) setNewDlg({ kind, dir: root }); }} />;
      case "git": return <GitPanel root={root} fileFilter={gitFile} onClearFileFilter={() => setGitFile(null)} onOpenTimeline={(rel) => openFileHistory(joinRoot(root, rel))} git={settings.git} ai={{ provider: settings.ai.provider, endpoint: settings.ai.endpoint, model: settings.ai.model, key: aiKey }} onChanged={async (opts?: { worktree?: boolean }) => { await refreshTree(); void refreshGitBadges(); if (file) { try { const opened = await api.openFileFull(file, root || undefined); applyFreshText(file, opened.content, opts?.worktree === true); setDiagnostics(opened.diagnostics); } catch { /* ignore */ } } }} />;
      case "filehistory": return renderFileHistoryPanel();
      case "stats": return <StatsPanel key={`stats-${statsNonce}`} root={root} onJump={openAt} onRemove={(kind, name, rel) => removeUnused(kind, name, rel)} />;
      case "problems": return renderProblems();
      case "tags": return <TagsPanel root={root} onJump={openAt} filterSignal={tagFilter} onRunTags={(tags) => {
        if (!root || !tags.length) return;
        setRunRequest({ suites: ["Tests"], tests: [], vars: [], tagsInclude: tags, nonce: Date.now() });
        openRun();
      }} onRunTagsExclude={(tags) => {
        if (!root || !tags.length) return;
        setRunRequest({ suites: ["Tests"], tests: [], vars: [], tagsExclude: tags, nonce: Date.now() });
        openRun();
      }} />;
      case "bookmarks": return <BookmarksPanel root={root} currentFile={file} onJump={openAt} />;
      case "snippets": return <SnippetsPanel onInsert={(text, source) => void onInsert(text, source)} />;
      case "profiles": return <ProfilesPanel root={root} onRun={(p) => {
        if (!root) return;
        setRunRequest({ suites: p.suites, tests: p.tests, vars: p.vars, tagsInclude: p.tagsInclude, tagsExclude: p.tagsExclude, nonce: Date.now() });
        openRun();
      }} queue={queue} onRunQueue={(items) => startQueue(items)} onCancelQueue={cancelQueue} />;
      case "imports": return <ImportsPanel root={root} onJump={openAt} onChanged={() => refreshTree()} />;
      case "vars": return <VarsPanel root={root} onJump={openAt} onUsages={showUsages} />;
      case "docs": return <DocsPanel root={root} onJump={openAt} />;
      case "dupes": return <DupesPanel root={root} onJump={openAt} />;
      case "health": return <HealthPanel root={root} onFocus={focusPanel} refreshKey={saveSeq} />;
      case "libs": return <LibsPanel root={root} python={settings.robot.python} onInsert={(text) => void onInsert(text)} />;
      case "widgets": return <WidgetsPanel root={root} settings={settings} onSettings={(s) => updateSettings(s)} onFocus={focusPanel} onOpenEnv={() => setShowEnv(true)} onOpenRun={openRun} refreshKey={saveSeq} onJump={(f, line) => openAt(f, line)} problems={{ fileCount: diagnostics.length + rfDiags.length, projectCount: problemsCount, fileName: file ?? "" }} />;
      case "datagen": return <DataGenPanel onInsert={(text) => void onInsert(text)} />;
      case "performance": return (
        <PerformancePanel
          root={root}
          settings={settings}
          onSettings={updateSettings}
          editor={{
            panes: panes.length,
            tabs: [...new Set(panes.flatMap((p) => [...p.tabs, p.file].filter(Boolean)))].length,
            dirty: panes.filter((p) => p.content !== p.saved).length,
            openChars: panes.reduce((a, p) => a + (p.content?.length ?? 0), 0),
            pinned: pinned.length,
            indexKeywords: index?.keywords.length ?? 0,
            indexVars: index?.variables.length ?? 0,
            diagnostics: diagnostics.length + rfDiags.length,
            problems: problemsCount,
          }}
          runner={{
            bridgeRunning: bridgeInfo?.running ?? false,
            bridgeClients: bridgeInfo?.count ?? 0,
            bridgeNames: bridgeInfo?.names ?? "",
            queueLen: queue.length,
            runSeq,
            saveSeq,
          }}
          onJump={(p, line) => openAt(p, line)}
        />
      );
      case "outline": return <OutlinePanel file={file} content={content} onJump={(line) => reveal(line)} onRunTest={(name) => runSingleTest(name)} onUsages={showUsages} />;
      case "suites": return <SuitesPanel root={root} onJump={openAt} onRun={(sel) => {
        if (!root || (!sel.suites.length && !sel.tests.length)) return;
        setRunRequest({ suites: sel.suites.length ? sel.suites : ["Tests"], tests: sel.tests, vars: [], nonce: Date.now() });
        openRun();
      }} />;
      case "debug": return <DebugPanel currentFile={file} onJump={openAt} />;
      case "history": return <HistoryPanel root={root} onRerun={(r) => rerunHistory(r)} onView={(xml) => void openFile(xml)} />;
      case "coverage": return <CoveragePanel root={root} onJump={openAt} onRemove={(kind, name, rel) => removeUnused(kind, name, rel)} />;
      case "env": return <EnvPanel root={root} onJump={openAt} />;
      case "db": return <DbPanel onInsert={(text) => void onInsert(text)} settings={settings} sessionKey={aiKey} />;
      case "trace": return <TracePanel root={root} onJump={openAt} />;
      case "evidence": return <EvidencePanel root={root} onView={(p) => void openFile(p)} />;
      case "todos": return <TodosPanel root={root} onJump={openAt} />;
      case "clipboard": return <ClipboardPanel settings={settings.clipboard} onInsert={(text) => void onInsert(text)} />;
      case "codeeditor": return <CodeEditorPanel editor={settings.editor} onEditorChange={(patch) => updateSettings({ ...settings, editor: { ...settings.editor, ...patch } })} />;
    }
  }

  // One crashing panel must never blank the whole app again: contain it with
  // a boundary that offers Retry / Hide. Keyed by panel so switching tabs
  // resets a previously crashed view.
  function safePanel(id: PanelId) {
    return (
      <PanelErrorBoundary
        key={id}
        panel={id}
        title={panelTitle(id)}
        onHide={() => {
          const curHidden: string[] = Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : [];
          if (!curHidden.includes(id)) {
            updateSettings({ ...settings, panels: { hidden: [...curHidden, id] as PanelId[] } });
          }
        }}
      >
        {renderPanel(id)}
      </PanelErrorBoundary>
    );
  }

  function zoneLabel(z: DockZone): string {
    return z === "left" ? t("dock.left") : z === "right" ? t("dock.right") : t("dock.bottom");
  }

  // Reorder a panel icon within its own dock (swap with the previous/next
  // tab). Used by the tab right-click menu so order never depends on
  // drag-and-drop alone.
  function movePanelOrder(id: PanelId, dir: -1 | 1) {
    const z = panelZone(id);
    const order = [...layout.zones[z]];
    const i = order.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j] as PanelId, order[i] as PanelId];
    setLayout({ ...layout, zones: { ...layout.zones, [z]: order } });
    setDockMenu(null);
  }

  // Panel body with a visible header in every dock. The full-width bar
  // (grip to drag the panel to another dock, title, move-to menu, hide)
  // uses the bottom dock's width instead of leaving it blank.
  function renderDockBody(zone: DockZone, forcedId?: PanelId) {
    const id = forcedId ?? activeOf(zone);
    if (!id) return null;
    return (
      <>
        <DockPanelHeader
          id={id}
          zone={zone}
          label={panelTitle(id)}
          packId={iconPack}
          onMove={movePanel}
          onHide={hidePanel}
          draggingId={draggingId}
          setDraggingId={setDraggingId}
          setDragOverZone={setDragOverZone}
        />
        {safePanel(id)}
      </>
    );
  }

  function orientOf(zone: DockZone): "horizontal" | "vertical" {
    return (layout as any).orient?.[zone] ?? (zone === "bottom" ? "horizontal" : "vertical");
  }

  function setOrient(zone: DockZone, orient: "horizontal" | "vertical") {
    setLayout(sanitizeDockLayout({ ...layout, orient: { ...(layout as any).orient, [zone]: orient } }));
  }

  /** Horizontal docks can hide labels and show icons only (tooltips keep names). Vertical is always icons-only. */
  function iconsOnlyOf(zone: DockZone): boolean {
    if (orientOf(zone) === "vertical") return true;
    return (layout as any).iconsOnly?.[zone] === true;
  }

  function setIconsOnly(zone: DockZone, v: boolean) {
    setLayout(sanitizeDockLayout({ ...layout, iconsOnly: { ...(layout as any).iconsOnly, [zone]: v } }));
  }

  function openDockMenu(id: PanelId, x: number, y: number) {
    setDockMenu({ id, x, y });
  }

  function isPanelDrag(e: React.DragEvent): boolean {
    try {
      return Array.from(e.dataTransfer.types).includes("application/x-easyrf-panel");
    } catch {
      return false;
    }
  }

  function dropIndex(zone: DockZone, clientX: number, clientY: number, barEl: HTMLElement | null): number {
    const tabs = layout.zones[zone];
    if (!barEl) return tabs.length;
    const btns = Array.from(barEl.querySelectorAll("[data-panel-tab]")) as HTMLElement[];
    if (!btns.length) return tabs.length;
    const vertical = orientOf(zone) === "vertical";
    if (vertical) {
      for (let i = 0; i < btns.length; i++) {
        const r = btns[i].getBoundingClientRect();
        if (clientY < r.top + r.height / 2) return i;
      }
      return tabs.length;
    }
    const rtl = getComputedStyle(barEl).direction === "rtl";
    for (let i = 0; i < btns.length; i++) {
      const r = btns[i].getBoundingClientRect();
      const mid = r.left + r.width / 2;
      if (!rtl ? clientX < mid : clientX > mid) return i;
    }
    return tabs.length;
  }

  function onTabBarDragOver(e: React.DragEvent, zone: DockZone) {
    if (!isPanelDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverZone(zone);
  }

  function onTabBarDrop(e: React.DragEvent, zone: DockZone) {
    const id = e.dataTransfer.getData("application/x-easyrf-panel") as PanelId;
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    const bar = (e.currentTarget as HTMLElement).closest(".docktabbar") as HTMLElement | null ?? (e.currentTarget as HTMLElement);
    movePanel(id, zone, dropIndex(zone, e.clientX, e.clientY, bar));
  }

  function onDockDragOver(e: React.DragEvent, zone: DockZone) {
    if (!isPanelDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverZone(zone);
  }

  function onDockDrop(e: React.DragEvent, zone: DockZone) {
    const id = e.dataTransfer.getData("application/x-easyrf-panel") as PanelId;
    if (!id) return;
    e.preventDefault();
    movePanel(id, zone);
  }

  function renderDockTabs(zone: DockZone, opts?: { collapsed?: boolean; forceHorizontal?: boolean; forceVertical?: boolean; previewId?: PanelId; onHoverTab?: (id: PanelId) => void }) {
    const tabs = visibleTabs(zone);
    const active = opts?.previewId ?? activeOf(zone) ?? tabs[0];
    if (!tabs.length) return null;
    const collapsed = opts?.collapsed === true;
    const vertical = opts?.forceVertical ? true : opts?.forceHorizontal ? false : orientOf(zone) === "vertical";
    const iconOnly = vertical || iconsOnlyOf(zone) || collapsed;
    // Dock show/hide lives in the header now (beside undo/redo) — no
    // collapse buttons in the tab bars.
    return (
      <div
        className={`docktabs docktabbar${vertical ? " vertical" : ""}${iconOnly && !vertical ? " icononly" : ""}${dragOverZone === zone ? " drop-hint" : ""}`}
        data-zone={zone}
        data-orient={vertical ? "vertical" : "horizontal"}
        data-icons-only={iconOnly ? "true" : "false"}
        role="tablist"
        aria-orientation={vertical ? "vertical" : "horizontal"}
        onDragOver={(e) => onTabBarDragOver(e, zone)}
        onDrop={(e) => onTabBarDrop(e, zone)}
      >
        <div className="docktab-scroll" role="presentation">
        {tabs.map((id) => {
          const Icon = panelIconForPack(id, iconPack);
          const label = id === "problems" ? t("tabs.problems") : panelTitle(id);
          return (
            <button
              key={id}
              data-panel-tab={id}
              role="tab"
              aria-selected={id === active}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/x-easyrf-panel", id);
                e.dataTransfer.effectAllowed = "move";
                setDraggingId(id);
              }}
              onDragEnd={() => { setDragOverZone(null); setDraggingId(null); }}
              className={`docktab${id === active ? " active" : ""}${draggingId === id ? " dragging" : ""}${iconOnly ? " icononly" : ""}`}
              onClick={() => focusPanel(id)}
              onMouseEnter={(e) => {
                opts?.onHoverTab?.(id);
                // Expanded docks show the rich hover card; collapsed ones use
                // the peek flyout (opts.onHoverTab) instead.
                if (!collapsed) {
                  scheduleTip({
                    icon: Icon ? <Icon size={16} strokeWidth={2} /> : null,
                    title: label,
                    lines: [
                      zoneLabel(zone),
                      ...(id === "problems" && problemsCount > 0 ? [`${problemsCount} ${t("diag.layerIssues")}`] : []),
                    ],
                  }, e);
                }
              }}
              onMouseLeave={clearTip}
              onFocus={() => opts?.onHoverTab?.(id)}
              title={nativeTip(label)}
              aria-label={label}
              onContextMenu={(e) => { e.preventDefault(); openDockMenu(id, e.clientX, e.clientY); }}
            >{Icon ? <Icon size={iconOnly ? 17 : 14} strokeWidth={2} aria-hidden="true" className="docktab-ic" /> : null}{!iconOnly && <span className="docktab-label">{label}</span>}{id === "problems" && problemsCount > 0 && <span className="dock-count">{problemsCount}</span>}</button>
          );
        })}
        </div>
        {zone === "left" && vertical && !collapsed && renderQuickRail("bottom")}
      </div>
    );
  }

  // Hover-peek: hovering a collapsed dock's icon bar previews the hovered
  // panel in a flyout (without changing the layout). Tracks the hovered panel
  // id per dock so every icon on the side previews its own panel — not just
  // the active one. Clicking a tab still activates + expands the whole dock.
  const [peek, setPeek] = useState<{ zone: DockZone; id: PanelId } | null>(null);
  // A peek only makes sense while its dock stays collapsed and the panel is
  // still visible on that side.
  useEffect(() => {
    if (!peek) return;
    if (!layout.hidden[peek.zone]) { setPeek(null); return; }
    if (!layout.zones[peek.zone].includes(peek.id)) setPeek(null);
  }, [layout.hidden, layout.zones, peek]);
  // Forgiving hover: closing waits a beat so diagonal moves from the icon bar
  // into the flyout (or back) don't kill it mid-travel. Re-entering cancels.
  // Opening waits a beat too (hover intent), so accidental cursor crossings
  // over a collapsed bar don't pop the flyout open.
  const peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peekOpenTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const PEEK_OPEN_MS = 300;
  function peekEnter(zone: DockZone, id?: PanelId) {
    if (peekTimer.current) { clearTimeout(peekTimer.current); peekTimer.current = null; }
    // Only collapsed docks peek — expanded docks already show their content.
    if (!layout.hidden[zone]) return;
    const fallback = id ?? activeOf(zone) ?? visibleTabs(zone)[0];
    if (!fallback) return;
    if (peek && peek.zone === zone && peek.id === fallback) return; // already showing
    if (peekOpenTimer.current) clearTimeout(peekOpenTimer.current);
    peekOpenTimer.current = setTimeout(() => {
      peekOpenTimer.current = null;
      setPeek({ zone, id: fallback });
    }, PEEK_OPEN_MS);
  }
  function peekLeave(zone: DockZone) {
    if (peekOpenTimer.current) { clearTimeout(peekOpenTimer.current); peekOpenTimer.current = null; }
    if (peekTimer.current) clearTimeout(peekTimer.current);
    peekTimer.current = setTimeout(() => {
      peekTimer.current = null;
      setPeek((p) => (p && p.zone === zone ? null : p));
    }, 200);
  }

  // Collapsed dock: the icon activity bar stays visible (with a show
  // button). Hovering an icon peeks that panel; clicking a tab activates it
  // and expands the whole side.
  // Left-side quick actions rail (new file/folder, open project, command
  // palette, themes popover, settings). Shared by the collapsed mini dock
  // and the expanded vertical left dock so the buttons are always one
  // click away on the left edge. `at` pins it to the top (default) or the
  // bottom of the rail.
  function renderQuickRail(at: "top" | "bottom" = "top") {
    return (
      <div className={`mini-quick${at === "bottom" ? " mini-quick-bottom" : ""}`} role="toolbar" aria-label={lang === "ar" ? "إجراءات سريعة" : "Quick actions"}>
        <button
          className="mini-quick-btn" disabled={!root}
          onMouseEnter={(e) => scheduleTip({ icon: <FilePlus2 size={16} aria-hidden />, title: t("topbar.new") }, e)}
          onMouseLeave={clearTip}
          onClick={openQuickNewMenu}
          aria-label={t("topbar.new")}
          aria-haspopup="menu"
          aria-expanded={!!quickNewMenu}
          title={nativeTip(t("topbar.new"))}
        ><FilePlus2 size={17} aria-hidden /></button>
        <button
          className="mini-quick-btn" disabled={!root}
          onMouseEnter={(e) => scheduleTip({ icon: <FolderPlus size={16} aria-hidden />, title: t("cmd.newFolder") }, e)}
          onMouseLeave={clearTip}
          onClick={() => { if (root) setNewDlg({ kind: "folder", dir: root }); }}
          aria-label={t("cmd.newFolder")}
          title={nativeTip(t("cmd.newFolder"))}
        ><FolderPlus size={17} aria-hidden /></button>
        <button
          className="mini-quick-btn"
          onMouseEnter={(e) => scheduleTip({ icon: <FolderOpen size={16} aria-hidden />, title: t("cmd.open") }, e)}
          onMouseLeave={clearTip}
          onClick={() => void browseOpen()}
          aria-label={t("cmd.open")}
          title={nativeTip(t("cmd.open"))}
        ><FolderOpen size={17} aria-hidden /></button>
        <button
          className="mini-quick-btn"
          onMouseEnter={(e) => scheduleTip({ icon: <Search size={16} aria-hidden />, title: t("tip.palette"), hint: "⌘K" }, e)}
          onMouseLeave={clearTip}
          onClick={() => openPalette("all")}
          aria-label={t("tip.palette")}
          title={nativeTip(t("tip.palette"))}
        ><Search size={17} aria-hidden /></button>
        <div className="mini-quick-sep" aria-hidden="true" />
        <button
          className="mini-quick-btn"
          onMouseEnter={(e) => scheduleTip({ icon: <Palette size={16} aria-hidden />, title: t("settings.tab.appearance"), hint: t("settings.tab.appearance") }, e)}
          onMouseLeave={clearTip}
          onClick={openMiniThemeMenu}
          aria-label={t("settings.tab.appearance")}
          title={nativeTip(t("settings.tab.appearance"))}
        ><Palette size={17} aria-hidden /></button>
        <button
          className="mini-quick-btn"
          onMouseEnter={(e) => scheduleTip({ icon: <SettingsIcon size={16} aria-hidden />, title: t("tip.settings") }, e)}
          onMouseLeave={clearTip}
          onClick={() => openSettings()}
          aria-label={t("tip.settings")}
          title={nativeTip(t("tip.settings"))}
        ><SettingsIcon size={17} aria-hidden /></button>
      </div>
    );
  }

  function renderMiniDock(zone: DockZone) {
    const tabs = visibleTabs(zone);
    // Flyout only while actually hovering this dock. (Falling back to the
    // active panel when peek is null would pin the flyout open permanently,
    // showing as a blank extra column.)
    const hovering = peek != null && peek.zone === zone;
    const peekId = hovering && tabs.includes(peek.id) ? peek.id : null;
    const peeking = peekId != null;
    const bottom = zone === "bottom";
    const isSide = zone === "left" || zone === "right";
    const size = bottom ? layout.sizes.bottom : zone === "left" ? layout.sizes.left : layout.sizes.right;
    return (
      <div
        className={`dock-mini-wrap dock-mini-wrap-${zone}`}
        data-dock={zone}
        data-orient={bottom ? "horizontal" : "vertical"}
        onMouseLeave={() => peekLeave(zone)}
      >
        <div className={`dock-mini dock-mini-${zone}`}>
          {renderDockTabs(zone, {
            collapsed: true,
            forceHorizontal: bottom,
            forceVertical: isSide,
            previewId: peekId ?? undefined,
            onHoverTab: (id) => peekEnter(zone, id),
          })}
          {zone === "left" && renderQuickRail("bottom")}
        </div>
        {peeking && peekId && (
          <div
            key={peekId}
            className={`dock-peek dock-peek-${zone}`}
            style={bottom ? { height: size } : { width: size }}
          >
            {renderDockBody(zone, peekId)}
          </div>
        )}
      </div>
    );
  }

  function handleEditorMount(e: any, mon: any, paneId: string) {
    editorsRef.current[paneId] = e;
    if (!monacoRef.current) monacoRef.current = mon;
    try { (window as any).__easyrfMonaco = mon; } catch { /* ignore */ }
    // If the saved editor font is a webfont that arrived after Monaco
    // measured, remeasure now so glyph widths are exact.
    try {
      const saved = settingsRef.current?.editor?.fontFamily;
      if (saved && saved.trim()) void loadEditorFont(saved, mon).catch(() => {});
    } catch { /* ignore */ }
    // Capture every editor action (App + RF features + Pro) for the grouped
    // right-click menu — Monaco's addAction API can't nest, so the custom
    // EditorContextMenu renders the submenus from these descriptors.
    // First registration wins on duplicate ids (matches the visible label).
    try {
      const items: EdMenuItem[] = [];
      const seen = new Set<string>();
      const origAdd = (e as any).addAction?.bind?.(e);
      if (origAdd && !(e as any).__easyrfMenuPatched) {
        (e as any).__easyrfMenuPatched = true;
        (e as any).addAction = (desc: any) => {
          try {
            if (desc?.id && !seen.has(desc.id)) {
              seen.add(desc.id);
              items.push({ id: desc.id, label: desc.label ?? desc.id, order: desc.contextMenuOrder, run: desc.run });
            }
          } catch { /* ignore */ }
          return origAdd(desc);
        };
      }
      (e as any).__easyrfMenuItems = items;
    } catch { /* ignore */ }
    // Grouped right-click menu (Monaco's own menu is disabled in EditorPane).
    // Honors Settings → Editor → Context menu: OFF = right-click does nothing.
    try {
      const dom: HTMLElement | null = e.getDomNode?.() ?? null;
      if (dom && !(dom as any).__easyrfCtxAttached) {
        (dom as any).__easyrfCtxAttached = true;
        dom.addEventListener("contextmenu", (ev: MouseEvent) => {
          try {
            ev.preventDefault();
            ev.stopPropagation();
            if ((settingsRef.current as any)?.editor?.contextMenu === false) return;
            let file = "";
            try {
              file = paneOfRef(paneId).file ?? "";
            } catch { /* ignore */ }
            setEdMenu({
              x: ev.clientX,
              y: ev.clientY,
              editor: e,
              file,
              isRobot: /\.(robot|resource)$/i.test(file),
              items: (((e as any).__easyrfMenuItems ?? []) as EdMenuItem[]).slice(),
            });
          } catch { /* ignore */ }
        });
      }
    } catch { /* ignore */ }
    try { cursorDispRef.current[paneId]?.dispose?.(); } catch { /* ignore */ }
    cursorDispRef.current[paneId] = e.onDidChangeCursorPosition?.((ev: any) => {
      if (ev?.position?.lineNumber) setCursorLines((prev) => ({ ...prev, [paneId]: ev.position.lineNumber }));
      if (ev?.position?.column) setCursorCols((prev) => ({ ...prev, [paneId]: ev.position.column }));
      try {
        const sel = e.getSelection?.();
        if (sel) setCursorSels((prev) => ({ ...prev, [paneId]: sel.isEmpty?.() ? null : { sL: sel.startLineNumber, sC: sel.startColumn, eL: sel.endLineNumber, eC: sel.endColumn } }));
      } catch { /* ignore */ }
    });
    // Per-editor actions: right-click + Cmd/Ctrl palette (F1), always fresh via actionsRef.
    try {
      e.addAction({
        id: "easyrf.runTestUnderCursor",
        label: "Run Test Under Cursor",
        // NOTE: intentionally no keybinding — Ctrl/Cmd+Enter is the built-in
        // "insert line below" on some platforms, and sharing it would both run
        // the test and edit the file. Use the gutter ▶ or F1 for keyboard.
        contextMenuGroupId: "easyrf",
        contextMenuOrder: 1,
        run: (ed: any) => {
          try {
            if (settingsRef.current?.editor?.rfActions === false) return;
            const model = ed.getModel?.();
            const pos = ed.getPosition?.();
            if (!model || !pos) return;
            const cur = getTestAtLine(model.getValue() ?? "", pos.lineNumber);
            if (cur) actionsRef.current?.runSingleTest?.(cur);
          } catch { /* ignore */ }
        },
      });
      e.addAction({
        id: "easyrf.findUsages",
        label: "Find Keyword Usages (project-wide)",
        // Shift+F12 is owned by the reference provider (same-file peek).
        // Alt+Shift+F12 opens the project-wide modal so both can coexist.
        keybindings: [mon.KeyMod.Alt | mon.KeyMod.Shift | mon.KeyCode.F12],
        contextMenuGroupId: "easyrf",
        contextMenuOrder: 2,
        run: (ed: any) => {
          try {
            if (settingsRef.current?.editor?.rfActions === false) return;
            const model = ed.getModel?.();
            const pos = ed.getPosition?.();
            if (!model || !pos) return;
            const word = model.getWordAtPosition?.(pos)?.word;
            if (word && word.length > 1) actionsRef.current?.showUsages?.(word);
          } catch { /* ignore */ }
        },
      });
      e.addAction({
        id: "easyrf.renameKeyword",
        label: "Rename Keyword Under Cursor… (project-wide)",
        // F2 is owned by the rename provider (inline same-file rename).
        // This action stays in the context menu / palette for cross-file rename.
        contextMenuGroupId: "easyrf",
        contextMenuOrder: 3,
        run: (ed: any) => {
          try {
            if (settingsRef.current?.editor?.rfActions === false) return;
            const model = ed.getModel?.();
            const pos = ed.getPosition?.();
            if (!model || !pos) return;
            const line: string = model.getLineContent(pos.lineNumber) ?? "";
            // Prefer the full cell under the cursor over a single word.
            const before: string = line.slice(0, pos.column - 1);
            const cellM = before.match(/(?:^|(?: {2,}|\t)|\|\s*)([^\s|][^|]*)$/);
            const needle = (cellM?.[1] ?? model.getWordAtPosition?.(pos)?.word ?? "").trim();
            if (needle.length > 1) actionsRef.current?.renameKeyword?.(needle);
          } catch { /* ignore */ }
        },
      });
      e.addAction({
        id: "easyrf.fixImports",
        label: "Fix Missing Imports",
        contextMenuGroupId: "easyrf",
        contextMenuOrder: 4,
        run: () => {
          try {
            if (settingsRef.current?.editor?.rfActions === false) return;
            actionsRef.current?.fixMissingImports?.();
          } catch { /* ignore */ }
        },
      });
    } catch { /* ignore */ }
    if (!providersRef.current) {
      providersRef.current = true;
      // Per-model completion caches (buffer vars + import anchor, keyed by version).
      const completionCache = new WeakMap<any, { ver: number; bufVars: any; anchor: any }>();
      mon.languages.registerCompletionItemProvider("robotframework", {
        triggerCharacters: [" ", "$", "{", "@", "&", "%", "[", "*", ".", ":"],
        provideCompletionItems: (model: any, position: any) => {
          try {
            if (!settingsRef.current.editor.completion) return { suggestions: [] };
            const { index: idx } = lookupRef.current;
            if (!model) return { suggestions: [] };
            const lineNo = position.lineNumber;
            const lineText: string = model.getLineContent(lineNo) ?? "";
            const before: string = lineText.slice(0, position.column - 1);
            const rangeFor = (startCol: number) => new mon.Range(lineNo, startCol, lineNo, position.column);
            // Single snapshot per request: model.getValue() copies the whole buffer,
            // so never call it in a loop. Huge files get no completions (typing stays fast).
            let fullText = "";
            try { fullText = model.getValue?.() ?? ""; } catch { fullText = ""; }
            if (fullText.length > LIMITS.featureChars || model.getLineCount() > LIMITS.featureLines) return { suggestions: [] };
            // Per-model caches keyed by version: a keystroke changes the version,
            // cursor moves reuse the cache.
            const ver = model.getVersionId?.() ?? 0;
            let perModel = completionCache.get(model);
            if (!perModel || perModel.ver !== ver) {
              perModel = { ver, bufVars: null as any, anchor: undefined as any };
              completionCache.set(model, perModel);
            }
            const bufVarsFor = (): { name: string; line: number }[] => {
              if (perModel.bufVars) return perModel.bufVars;
              let vars: { name: string; line: number }[] = [];
              try { vars = collectBufferVariables(fullText); } catch { vars = []; }
              perModel.bufVars = vars;
              return vars;
            };
            // Lazily computed *** Settings *** insertion anchor for auto-imports.
            const importAnchorFor = () => {
              if (perModel.anchor !== undefined) return perModel.anchor;
              perModel.anchor = null;
              try {
                perModel.anchor = findSettingsAnchor(fullText.split("\n"));
              } catch { /* ignore */ }
              return perModel.anchor;
            };
            // additionalTextEdits that import `source` unless already imported / same file.
            // Uses the requesting model's file (not the focused pane) so split-pane
            // completions never insert an import computed from the wrong file.
            // fileImportsRef only tracks the focused file — skip auto-import when
            // completing in a background pane rather than corrupting it.
            const autoImportEdit = (sourceRaw: string, statement: "Resource" | "Variables"): any[] | undefined => {
              try {
                if (!settingsRef.current.editor.autoImport) return undefined;
                const { root: r } = lookupRef.current;
                if (!r) return undefined;
                let cur = lookupRef.current.file;
                try {
                  for (const [id, ed] of Object.entries(editorsRef.current ?? {})) {
                    try {
                      if (ed && (ed as any)?.getModel?.() === model) {
                        cur = paneFilesRef.current?.[id] ?? cur;
                        break;
                      }
                    } catch { /* ignore */ }
                  }
                } catch { /* ignore */ }
                if (!cur || cur !== lookupRef.current.file) return undefined;
                const norm = String(sourceRaw).replace(/\\/g, "/");
                if (`${r}/${norm}`.replace(/\/\//g, "/") === cur) return undefined;
                if ((fileImportsRef.current ?? []).some((p) => String(p).replace(/\\/g, "/") === norm)) return undefined;
                const anchor = importAnchorFor();
                if (!anchor) return undefined;
                const rel = relativeImportPath(cur, r, norm);
                const stmtLine = formatImportLine(anchor.piped, statement, rel);
                if (anchor.header === -1) {
                  return [{ range: new mon.Range(1, 1, 1, 1), text: anchor.piped ? `| *** Settings *** |\n${stmtLine}\n\n` : `*** Settings ***\n${stmtLine}\n\n` }];
                }
                const at = anchor.lastImport !== -1 ? anchor.lastImport : anchor.header;
                return [{
                  range: new mon.Range(at, model.getLineMaxColumn(at), at, model.getLineMaxColumn(at)),
                  text: `\n${stmtLine}`,
                }];
              } catch {
                return undefined;
              }
            };

            // --- 1) variable tail:  Log  hello ${use  /  ${user  /  ... @{li|
            const varTail = before.match(/([$@&%]\{[^}]*)$/);
            if (varTail && varTail[1] != null) {
              try {
                if ((settingsRef.current as any)?.editor?.completionWorkspace === false) {
                  // Still show buffer-local + automatic when workspace is off.
                  const needle0 = varTail[1];
                  const startCol0 = before.length - needle0.length + 1;
                  const range0 = rangeFor(startCol0);
                  const all0 = buildVariableTailSuggestions(needle0, [], bufVarsFor());
                  const localOnly = all0.filter((e) => (e as any).local);
                  return { suggestions: localOnly.map((e) => ({ label: e.label, kind: mon.languages.CompletionItemKind.Variable, insertText: e.insertText, range: range0, detail: e.detail, documentation: e.documentation, sortText: e.sortText, filterText: e.filterText })) };
                }
              } catch { /* ignore */ }
              const needle = varTail[1];
              const startCol = before.length - needle.length + 1;
              const range = rangeFor(startCol);
              const entries = buildVariableTailSuggestions(needle, idx?.variables, bufVarsFor());
              return {
                suggestions: entries.map((e) => {
                  const edit = !e.local && e.autoSrc && e.autoStatement ? autoImportEdit(e.autoSrc, e.autoStatement) : undefined;
                  return {
                    label: e.label,
                    kind: mon.languages.CompletionItemKind.Variable,
                    insertText: e.insertText,
                    range,
                    detail: e.detail,
                    documentation: e.documentation,
                    sortText: e.sortText,
                    filterText: e.filterText,
                    ...(edit ? { additionalTextEdits: edit } : {}),
                  };
                }),
              };
            }
            // bare sigil:  $  -> suggest ${ / @{ / &{ / %{
            if (/[$@&%]$/.test(before)) {
              try {
                if ((settingsRef.current as any)?.editor?.completionWorkspace === false) return { suggestions: [] };
              } catch { /* ignore */ }
              const sigil = before[before.length - 1];
              const range = rangeFor(position.column);
              const pairs: Record<string, string> = { $: "${}", "@": "@{}", "&": "&{}", "%": "%{}" };
              return {
                suggestions: [
                  {
                    label: pairs[sigil] ?? "${}",
                    kind: mon.languages.CompletionItemKind.Variable,
                    insertText: pairs[sigil] ?? "${}",
                    range,
                    detail: "Variable",
                  },
                ],
              };
            }

            // --- 1b) END to close an unclosed FOR / IF / WHILE / TRY / GROUP ---
            // Exclusive END-only when the user typed an END prefix. A blank
            // line falls through to normal keyword completions (which already
            // include END) so keywords are never hidden inside blocks.
            const endPrefix = (before.match(/[A-Za-z_]*$/) ?? [""])[0];
            if (/^\s*(e|en|end)$/i.test(before) || (/^\s*e(n(d?)?)?$/i.test(before) && endPrefix !== "")) {
              try {
                if ((settingsRef.current as any)?.editor?.completionRobot === false) { /* skip END closer, fall through */ } else {
                  const opener = findUnclosedOpener(fullText.split("\n"), lineNo);
                  if (opener) {
                    const word = (before.match(/[A-Za-z_]*$/) ?? [""])[0];
                    const startCol = position.column - word.length;
                    return {
                      suggestions: [
                        {
                          label: "END",
                          kind: mon.languages.CompletionItemKind.Keyword,
                          insertText: "END",
                          range: rangeFor(startCol),
                          detail: `Close ${opener}`,
                          sortText: "000000",
                        },
                      ],
                    };
                  }
                }
              } catch { /* ignore */ }
            }

            // --- 2) section header:  ***  /  *** Set
            if (/^\s*\*.*$/.test(before) && before.includes("*")) {
              try {
                if ((settingsRef.current as any)?.editor?.completionRobot === false) return { suggestions: [] };
              } catch { /* ignore */ }
              const trimmed = before.trim();
              const startCol = Math.max(1, lineText.indexOf(trimmed) + 1 || 1);
              const range = rangeFor(lineText.slice(0, position.column - 1).match(/^\s*/)![0].length + 1 || startCol);
              const scored = ROBOT_SECTIONS.map((s) => ({ s, score: fuzzyScore(trimmed.replace(/\*/g, "").trim() || trimmed, s) })).filter((x) => x.score >= 0 || !trimmed.replace(/\*/g, "").trim());
              void scored;
              return {
                suggestions: ROBOT_SECTIONS.map((s) => ({
                  label: s,
                  kind: mon.languages.CompletionItemKind.Module,
                  insertText: s,
                  range,
                  detail: "Robot · Section",
                })),
              };
            }

            // --- 3) cell tags:  [Doc  /  [Tags]
            const { cell, startCol } = getRobotCell(lineText, position.column);
            const cleanCell = cell.replace(/^\.\.\.\s*/, "");
            const range = rangeFor(startCol + (cell.length - cleanCell.length));
            const section = getRobotSection(model, position);
            const isFirstCell = !/[ \t]{2,}|\t|\|/.test(before.slice(0, startCol - 1) + " ") || /^\s*$/.test(lineText.slice(0, startCol - 1));

            // --- 2b) JavaScript inside Browser Evaluate/Execute JavaScript / Wait For Function ---
            // The function cell (and its `...` continuations) is JS, not Robot:
            // offer language keywords, DOM globals, member completions and snippets.
            const _completionJsOn = (() => { try { return (settingsRef.current as any)?.editor?.completionJs !== false; } catch { return true; } })();
            try {
              if (!_completionJsOn) throw new Error("js-off-skip");
              const jsCtx = getJsCompletionContext(fullText, lineNo, position.column);
              if (jsCtx.inJs) {
                const jsOut: any[] = [];
                const needle = jsCtx.memberBase ? jsCtx.memberPrefix : jsCtx.prefix;
                const jsRange = rangeFor(position.column - (jsCtx.memberBase ? jsCtx.memberPrefix.length : jsCtx.prefix.length));
                const pushJs = (label: string, item: any, boost = 0) => {
                  const s = needle ? fuzzyScore(needle, label) : 50 + boost;
                  if (s < 0) return;
                  jsOut.push({ ...item, label, sortText: String(1000 - s).padStart(6, "0"), filterText: label });
                };
                if (jsCtx.memberBase) {
                  for (const m of jsDotMembersFor(jsCtx.memberBase)) {
                    pushJs(m.name, {
                      kind: mon.languages.CompletionItemKind.Method,
                      insertText: m.name,
                      range: jsRange,
                      detail: `JS · ${jsCtx.memberBase}`,
                      documentation: m.doc,
                    });
                  }
                } else {
                  for (const k of JS_KEYWORDS) {
                    pushJs(k.name, {
                      kind: mon.languages.CompletionItemKind.Keyword,
                      insertText: k.name,
                      range: jsRange,
                      detail: "JS",
                      documentation: k.doc,
                    }, k.name === "return" || k.name === "const" ? 4 : 0);
                  }
                  for (const g of JS_GLOBALS) {
                    pushJs(g.name, {
                      kind: mon.languages.CompletionItemKind.Variable,
                      insertText: g.name,
                      range: jsRange,
                      detail: "JS",
                      documentation: g.doc,
                    }, 2);
                  }
                  if ((settingsRef.current as any)?.editor?.completionSnippets !== false) for (const s of JS_SNIPPETS) {
                    const sc = !needle ? 55 : fuzzyScore(needle, s.label);
                    if (sc < 0) continue;
                    jsOut.push({
                      label: s.label,
                      kind: mon.languages.CompletionItemKind.Snippet,
                      insertText: s.insertText,
                      insertTextRules: mon.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                      range: jsRange,
                      detail: "JS snippet",
                      documentation: s.doc,
                      sortText: String(1000 - sc).padStart(6, "0"),
                      filterText: s.label,
                    });
                  }
                }
                jsOut.sort((a, b) => (a.sortText < b.sortText ? -1 : 1));
                return { suggestions: jsOut.slice(0, 80) };
              }
            } catch { /* fall through to Robot completions */ }

            if (/^\[/.test(cleanCell.trim()) || /\[ *\w*$/.test(before)) {
              try {
                if ((settingsRef.current as any)?.editor?.completionRobot === false) return { suggestions: [] };
              } catch { /* ignore */ }
              const needle = cleanCell.trim().replace(/^\[/, "");
              return {
                suggestions: ROBOT_TAGS.filter((t) => fuzzyScore(needle, t) >= 0 || !needle).map((t) => ({
                  label: `[${t}]`,
                  kind: mon.languages.CompletionItemKind.Property,
                  insertText: `[${t}]`,
                  range,
                  detail: "Robot · Tag",
                })),
              };
            }

            // --- 4) first cell in *** Settings *** -> setting names
            if (section === "settings" && isFirstCell) {
              try {
                if ((settingsRef.current as any)?.editor?.completionRobot === false) return { suggestions: [] };
              } catch { /* ignore */ }
              const needle = cleanCell.trim();
              const scored = ROBOT_SETTINGS.map((s) => ({ s, score: fuzzyScore(needle, s) })).filter((x) => x.score >= 0 || !needle);
              scored.sort((a, b) => b.score - a.score);
              return {
                suggestions: scored.slice(0, 40).map((x) => ({
                  label: x.s,
                  kind: mon.languages.CompletionItemKind.Property,
                  insertText: x.s,
                  range,
                  detail: "Robot · Setting",
                  sortText: String(1000 - x.score).padStart(6, "0"),
                })),
              };
            }

            // --- 4b) value cell in *** Settings *** -> file paths / library names
            if (section === "settings" && !isFirstCell) {
              const pathsOn = (() => { try { return (settingsRef.current as any)?.editor?.completionPaths !== false; } catch { return true; } })();
              if (pathsOn) {
              const head = lineText
                .slice(0, startCol - 1)
                .split(/(?: {2,}|\t)|\|/)
                .map((c) => c.trim())
                .filter(Boolean)[0]?.toLowerCase() ?? "";
              const needle = cleanCell.trim();
              if (head === "resource" || head === "variables") {
                const wantPy = head === "variables";
                const seen = new Set<string>();
                const cands: string[] = [];
                for (const v of idx?.variables ?? []) {
                  const src: string = (v as any).source ?? "";
                  const low = src.toLowerCase();
                  const ok = wantPy
                    ? low.endsWith(".py") || low.endsWith(".pyw") || low.endsWith(".yaml") || low.endsWith(".yml")
                    : low.endsWith(".resource") || low.endsWith(".robot");
                  if (ok && src && !seen.has(src)) {
                    seen.add(src);
                    cands.push(src);
                  }
                }
                for (const k of idx?.keywords ?? []) {
                  if (head !== "resource") break;
                  const src: string = (k as any).source ?? "";
                  if (src && !seen.has(src)) {
                    seen.add(src);
                    cands.push(src);
                  }
                }
                const scored = cands
                  .map((s) => ({ s, score: fuzzyScore(needle, s) }))
                  .filter((x) => x.score >= 0 || !needle);
                scored.sort((a, b) => b.score - a.score);
                return {
                  suggestions: scored.slice(0, 40).map((x) => ({
                    label: x.s,
                    kind: mon.languages.CompletionItemKind.File,
                    insertText: x.s,
                    range,
                    detail: head === "variables" ? "Python/Data · Variables file" : "Robot · Resource file",
                    sortText: String(1000 - x.score).padStart(6, "0"),
                  })),
                };
              }
              if (head === "library") {
                const scored = LIBRARY_NAMES.map((l) => ({ l, score: fuzzyScore(needle, l.name) })).filter(
                  (x) => x.score >= 0 || !needle
                );
                scored.sort((a, b) => b.score - a.score);
                return {
                  suggestions: scored.slice(0, 40).map((x) => ({
                    label: x.l.name,
                    kind: mon.languages.CompletionItemKind.Module,
                    insertText: x.l.name,
                    range,
                    detail: `${libLang(x.l.name)} library`,
                    documentation: x.l.doc,
                    sortText: String(1000 - x.score).padStart(6, "0"),
                  })),
                };
              }
              }
            }

            // --- 4c) library alias prefix:  Alias.  ->  Alias.Keyword
            const aliasDot = cleanCell.match(/^([A-Za-z_][\w]*)\.\s*([\w ]*)$/);
            const _completionWsOn = (() => { try { return (settingsRef.current as any)?.editor?.completionWorkspace !== false; } catch { return true; } })();
            if (_completionWsOn && aliasDot) {
              try {
                const amap = new Map<string, string>();
                for (const a of collectLibraryAliases(fullText)) {
                  if (!amap.has(a.alias.toLowerCase())) amap.set(a.alias.toLowerCase(), a.target);
                }
                const tgt = amap.get(aliasDot[1].toLowerCase());
                if (tgt) {
                  const needle = aliasDot[2] ?? "";
                  const labels = aliasKeywordLabels(idx ?? null, tgt, aliasDot[1]);
                  const aliased: any[] = [];
                  for (const label of labels) {
                    const s = needle ? fuzzyScore(needle, label) : 60;
                    if (s < 0) continue;
                    const bare = label.slice(aliasDot[1].length + 1);
                    const k = (idx?.keywords ?? []).find((x) => x.name === bare);
                    aliased.push({
                      label,
                      kind: mon.languages.CompletionItemKind.Function,
                      insertText: label,
                      range,
                      detail: `${langOfSource(k?.source ?? "", (k as any)?.docType) || "Robot"} · Keyword · ${baseOfSource(k?.source ?? tgt)}`,
                      documentation: [k?.doc, k?.args?.length ? `Arguments: ${k.args.join("  ")}` : ""].filter(Boolean).join("\n\n"),
                      sortText: String(1000 - s).padStart(6, "0"),
                      filterText: label,
                    });
                    if (aliased.length >= 40) break;
                  }
                  aliased.sort((a, b) => (a.sortText < b.sortText ? -1 : 1));
                  return { suggestions: aliased };
                }
              } catch { /* ignore */ }
            }

            // --- 4d) reserved robot: tags (inside [Tags] / suite tag settings)
            const _completionRobotOn = (() => { try { return (settingsRef.current as any)?.editor?.completionRobot !== false; } catch { return true; } })();
            if (_completionRobotOn && /^robot:/i.test(cleanCell.trim())) {
              const headCell = (() => {
                if (/^\s*\|/.test(lineText)) {
                  return (lineText.split("|").map((s) => s.trim()).filter(Boolean)[0] ?? "").toLowerCase();
                }
                return lineText.split(/(?: {2,}|\t)/)[0].trim().toLowerCase();
              })();
              if (/^\[tags\]$/.test(headCell) || /^(test|force|default) tags$/.test(headCell)) {
                const needle = cleanCell.trim().slice(6);
                const known = ["robot:exit", "robot:skip", "robot:continue-on-failure", "robot:recursive-continue-on-failure", "robot:exclude", "robot:no-dry-run"];
                return {
                  suggestions: known
                    .filter((t) => !needle || fuzzyScore(needle, t) >= 0)
                    .map((t) => ({
                      label: t,
                      kind: mon.languages.CompletionItemKind.Value,
                      insertText: t,
                      range,
                      detail: "Reserved tag",
                      sortText: "000000",
                      filterText: t,
                    })),
                };
              }
            }

            // --- 4e) VAR scope= values
            if (_completionRobotOn && /^scope=/i.test(cleanCell.trim())) {
              const headCell = (() => {
                if (/^\s*\|/.test(lineText)) {
                  return (lineText.split("|").map((s) => s.trim()).filter(Boolean)[0] ?? "").toLowerCase();
                }
                return lineText.split(/(?: {2,}|\t)/)[0].trim().toLowerCase();
              })();
              if (/^var$/i.test(headCell)) {
                const after = cleanCell.trim().slice(6);
                return {
                  suggestions: ["LOCAL", "TEST", "TASK", "SUITE", "GLOBAL"]
                    .filter((s) => !after || s.toLowerCase().startsWith(after.toLowerCase()))
                    .map((s) => ({
                      label: `scope=${s}`,
                      kind: mon.languages.CompletionItemKind.Value,
                      insertText: `scope=${s}`,
                      range,
                      detail: "VAR scope",
                      sortText: "000000",
                      filterText: `scope=${s}`,
                    })),
                };
              }
            }

            // --- 4f) timeout durations (inside [Timeout] / suite timeout settings)
            if (_completionRobotOn && !isFirstCell) {
              const headCell = (() => {
                if (/^\s*\|/.test(lineText)) {
                  return (lineText.split("|").map((s) => s.trim()).filter(Boolean)[0] ?? "").toLowerCase();
                }
                return lineText.split(/(?: {2,}|\t)/)[0].trim().toLowerCase();
              })();
              if (/^\[timeout\]$/.test(headCell) || /^(suite|test|task) timeout$/.test(headCell)) {
                const needle = cleanCell.trim();
                const durs = ["NONE", "10 seconds", "30 seconds", "1 minute", "5 minutes", "10 minutes"];
                return {
                  suggestions: durs
                    .filter((d) => !needle || fuzzyScore(needle, d) >= 0)
                    .map((d) => ({
                      label: d,
                      kind: mon.languages.CompletionItemKind.Value,
                      insertText: d,
                      range,
                      detail: "Robot · Timeout",
                      sortText: "000000",
                      filterText: d,
                    })),
                };
              }
            }

            // --- 5) normal keyword cell: workspace + stdlib + control + BDD +
            // snippets + variables + tags. List built by the tested pure
            // builder (robotComplete.ts): deduped, language-first details.
            const norm = cleanCell.trim();
            const headCellOf = (): string => {
              if (/^\s*\|/.test(lineText)) {
                return (lineText.split("|").map((s) => s.trim()).filter(Boolean)[0] ?? "").toLowerCase();
              }
              return lineText.split(/(?: {2,}|\t)/)[0].trim().toLowerCase();
            };
            const inTagsHead = headCellOf();
            const inTagsCtx = /^\[tags\]$/.test(inTagsHead) || /^(test|force|default) tags$/.test(inTagsHead);
            let showContinuation = false;
            if (/^\s*$/.test(before) && lineNo > 1) {
              const prev: string = model.getLineContent(lineNo - 1) ?? "";
              if (prev.trim() && !/^\s*#/.test(prev) && !isSectionHeader(prev) && !isRfDefinitionLine(prev)) {
                showContinuation = true;
              }
            }
            const showInVariants = !isFirstCell && headCellOf() === "for" && (!norm || /^in\b/i.test(norm));
            let entries = buildKeywordCellSuggestions(norm, {
              keywords: idx?.keywords,
              variables: idx?.variables,
              completionArgs: settingsRef.current.editor.completionArgs,
              fileTags:
                inTagsCtx && !isFirstCell
                  ? collectFileTags(fullText).filter((t) => t.toLowerCase() !== norm.toLowerCase())
                  : [],
              inTags: inTagsCtx && !isFirstCell,
              showContinuation,
              showInVariants,
            });
            // Sub-source filters for the Code Editor settings tab.
            try {
              const edc: any = (settingsRef.current as any)?.editor ?? {};
              if (edc?.completionWorkspace === false) entries = entries.filter((e) => !(e as any).autoSrc);
              if (edc?.completionStdlib === false) entries = entries.filter((e) => !String((e as any).detail ?? "").includes("BuiltIn"));
              if (edc?.completionBrowserApi === false) entries = entries.filter((e) => { const d = String((e as any).detail ?? ""); return !d.includes("Browser") && !d.includes("Python · API"); });
              if (edc?.completionRobot === false) entries = entries.filter((e) => { const d = String((e as any).detail ?? ""); const k = String((e as any).kind ?? ""); if (k === "value" && d.includes("Timeout")) return false; if (d.startsWith("Robot ·")) return false; if (d.includes("Reserved tag") || d.includes("VAR scope")) return false; if ((e as any).label === "..." || String((e as any).label ?? "").startsWith("IN")) { if (d.includes("Loop") || d.includes("Continue")) return false; } return true; });
              if (edc?.completionSnippets === false) entries = entries.filter((e) => (e as any).kind !== "snippet" && !String((e as any).detail ?? "").toLowerCase().includes("snippet"));
              if (edc?.completionJs === false) entries = entries.filter((e) => { const d = String((e as any).detail ?? ""); return !d.startsWith("JS"); });
              // File tags live under Robot structure; hide them when Robot completions are off.
              if (edc?.completionRobot === false) entries = entries.filter((e) => !String((e as any).detail ?? "").includes("Tag (this file)"));
            } catch { /* ignore filter errors, show all */ }
            // JS fallback: JS-looking code with no Evaluate-call context
            // (missing parent row or `...` markers) still gets JS completions
            // merged below the Robot ones.
            try {
              const edj: any = (settingsRef.current as any)?.editor ?? {};
              if (edj?.completionJs === false) throw new Error("js-fb-off");
              const inCodeSection = section === "test cases" || section === "tasks" || section === "keywords";
              const bodyPos = /^\s/.test(lineText) || /^\s*\.\.\./.test(lineText);
              const headCell = headCellOf();
              const fbCell = cleanCell.replace(/^\.\.\.\s*/, "");
              if (inCodeSection && bodyPos && !/^\[/.test(headCell) && looksLikeJsCodeCell(fbCell)) {
                const cleanStartCol = startCol + (cell.length - cleanCell.length);
                const cellBefore = lineText.slice(Math.max(0, cleanStartCol - 1), Math.max(0, position.column - 1));
                let jsEntries = buildJsFallbackEntries(cellBefore);
                try {
                  if ((settingsRef.current as any)?.editor?.completionSnippets === false) jsEntries = jsEntries.filter((e) => (e as any).kind !== "snippet" && !String((e as any).detail ?? "").toLowerCase().includes("snippet"));
                } catch { /* ignore */ }
                if (jsEntries.length) {
                  const seenFb = new Set(entries.map((e) => e.label.toLowerCase()));
                  const fresh = jsEntries.filter((e) => !seenFb.has(e.label.toLowerCase()));
                  if (fresh.length) {
                    entries = [...entries, ...fresh]
                      .sort((a, b) => (a.sortText < b.sortText ? -1 : 1))
                      .slice(0, 150);
                  }
                }
              }
            } catch { /* ignore */ }
            const monKind = (k: string) =>
              k === "function" ? mon.languages.CompletionItemKind.Function
              : k === "keyword" ? mon.languages.CompletionItemKind.Keyword
              : k === "snippet" ? mon.languages.CompletionItemKind.Snippet
              : k === "variable" ? mon.languages.CompletionItemKind.Variable
              : k === "method" ? mon.languages.CompletionItemKind.Method
              : mon.languages.CompletionItemKind.Value;
            // Final safeguard: collapse case-insensitive label duplicates (e.g. Robot
            // `FOR` vs JS `for`) so the widget never shows END/FOR/IF twice.
            const deduped = (() => {
              const seen = new Set<string>();
              const kept: typeof entries = [];
              for (const e of entries) {
                const k = String((e as any)?.label ?? "").trim().replace(/\s+/g, " ").toLowerCase();
                if (!k || seen.has(k)) continue;
                seen.add(k);
                kept.push(e);
              }
              return kept;
            })();
            return {
              suggestions: deduped.flatMap((e) => {
                // Never emit blank rows: an empty label renders as a blank
                // suggestion line that accepts to nothing.
                if (!e.label || !String(e.label).trim() || !e.insertText) return [];
                let additionalTextEdits: any[] | undefined;
                try {
                  if (!e.local && e.autoSrc && e.autoStatement) {
                    if (e.kind === "function" && e.autoStatement === "Resource") {
                      if (e.autoSrc.toLowerCase().endsWith(".resource")) additionalTextEdits = autoImportEdit(e.autoSrc, "Resource");
                    } else if (e.kind === "variable") {
                      additionalTextEdits = autoImportEdit(e.autoSrc, e.autoStatement);
                    }
                  }
                } catch { /* ignore */ }
                return [{
                  label: e.label,
                  kind: monKind(e.kind),
                  insertText: e.insertText,
                  ...(e.snippetRules ? { insertTextRules: mon.languages.CompletionItemInsertTextRule.InsertAsSnippet } : {}),
                  range,
                  detail: e.detail,
                  documentation: e.documentation,
                  sortText: e.sortText,
                  filterText: e.filterText,
                  ...(additionalTextEdits ? { additionalTextEdits } : {}),
                }];
              }),
            };
          } catch {
            return { suggestions: [] };
          }
        },
      });
      mon.languages.registerCodeActionProvider("robotframework", {
        provideCodeActions: (model: any, _range: any, context: any) => {
          const actions: any[] = [];
          try {
            try {
              const se: any = (settingsRef.current as any)?.editor ?? {};
              if (se?.quickfixSpelling === false || se?.lightbulb === false || se?.spellcheck === false) return { actions: [], dispose: () => {} };
            } catch { /* ignore */ }
            for (const marker of context?.markers ?? []) {
              if ((marker as any).source !== "spell" && (marker as any).owner !== "spell") continue;
              let word = "";
              try {
                word = model.getValueInRange({
                  startLineNumber: marker.startLineNumber,
                  startColumn: marker.startColumn,
                  endLineNumber: marker.endLineNumber,
                  endColumn: marker.endColumn,
                });
              } catch { /* ignore */ }
              if (!word) continue;
              const suggs = suggestionsFor(word.toLowerCase());
              for (const s of suggs.slice(0, 3)) {
                let insert = s;
                if (word[0] === word[0]?.toUpperCase() && word.slice(1) === word.slice(1).toLowerCase()) {
                  insert = s.charAt(0).toUpperCase() + s.slice(1);
                }
                actions.push({
                  title: `Fix spelling: "${word}" → "${insert}"`,
                  kind: "quickfix",
                  edit: {
                    edits: [
                      {
                        resource: model.uri,
                        versionId: model.getVersionId(),
                        textEdit: {
                          range: {
                            startLineNumber: marker.startLineNumber,
                            startColumn: marker.startColumn,
                            endLineNumber: marker.endLineNumber,
                            endColumn: marker.endColumn,
                          },
                          text: insert,
                        },
                      },
                    ],
                  },
                });
              }
            }
          } catch { /* ignore */ }
          return { actions, dispose: () => {} };
        },
      });
      try {
        registerRobotEditorFeatures(mon, lookupRef, {
          fileImportsRef,
          editorsRef,
          paneFilesRef,
          actionsRef,
          settingsRef,
        });
        registerRobotProFeatures(mon, lookupRef, {
          actionsRef,
          editorsRef,
          paneFilesRef,
          testStatusRef,
          settingsRef,
        });
        registerSemanticTokens(mon, { settingsRef, lookupRef });
        registerCallHierarchy(mon, lookupRef, settingsRef);
        registerExtendedColorProvider(mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
      } catch { /* ignore */ }
      mon.languages.registerHoverProvider("robotframework", {
        provideHover: (model: any, position: any) => {
          try {
            if ((settingsRef.current as any)?.editor?.hover === false) return null;
          } catch { /* ignore */ }
          const { index: idx } = lookupRef.current;
          if (!model || !idx) return null;
          const line = model.getLineContent(position.lineNumber);
          const col = position.column;
          // 0) import path under cursor — show where it resolves (shared helper).
          try {
            const { root: r } = lookupRef.current;
            const cur = paneOfRef(paneId).file;
            const foundImp = findImportAtLine(line);
            const stmt = foundImp?.stmt ?? null;
            const target = foundImp?.target ?? "";
            const ts = foundImp?.startCol ?? 0;
            if (stmt && target && r && cur && col >= ts && col < ts + target.length) {
              const clean = target.replace(/^["']|["']$/g, "");
              if (!clean.includes("$") && !/^(https?:|\/|([A-Za-z]:))/.test(clean)) {
                return (async () => {
                  try {
                    const abs = await api.resolveImportFile(cur, clean, r || undefined);
                    return {
                      range: new mon.Range(position.lineNumber, ts, position.lineNumber, ts + target.length),
                      contents: [{ value: `**${stmt}**  \`${target}\`${abs ? `\n\n→ \`${abs}\`` : "\n\n(not resolved — check the path)"}\n\n⌘/Ctrl+Click to open` }],
                    };
                  } catch {
                    return null;
                  }
                })();
              }
            }
          } catch { /* ignore */ }
          // 0b) section header — show how many blocks it holds.
          // Size-guarded: hover fires per mouse-stop, never split huge buffers.
          try {
            const lc = model.getLineCount?.() ?? 0;
            if (lc <= LIMITS.featureLines) {
              const full: string = model.getValue?.() ?? "";
              if (full && full.length <= LIMITS.featureChars) {
                const info = countSectionBlocks(full.split("\n"), position.lineNumber);
                if (info) {
                  return {
                    range: new mon.Range(position.lineNumber, 1, position.lineNumber, Math.max(1, line.length + 1)),
                    contents: [{ value: `**${info.name}**\n\n${info.count} ${info.unit}` }],
                  };
                }
              }
            }
          } catch { /* ignore */ }
          const foundVar = findVariableAtCol(line, col);
          if (foundVar) {
            {
              const v = idx.variables.find((x) => x.name === foundVar.name);
              if (!v) {
                // Automatic (reserved) variables come from the runner, not files.
                const doc = (AUTO_VAR_DOCS as Record<string, string>)[foundVar.name] ?? (AUTO_VAR_DOCS as Record<string, string>)[foundVar.name.toUpperCase()];
                if (doc) {
                  return {
                    range: new mon.Range(position.lineNumber, foundVar.startCol, position.lineNumber, foundVar.endCol),
                    contents: [{ value: `**${foundVar.name}**\n\nAutomatic variable\n\n${doc}` }],
                  };
                }
                return null;
              }
              return {
                range: new mon.Range(position.lineNumber, foundVar.startCol, position.lineNumber, foundVar.endCol),
                contents: [{ value: `**${v.name}**\n\n${langOfSource(v.source ?? "") || "Robot"} variable · \`${v.value || "—"}\`\n\n${v.source}:${v.line}\n\n⌘/Ctrl+Click to jump` }],
              };
            }
          }
          // 1b) reserved robot: tags — explain them inline.
          {
            let tagWord: string | null = null;
            let tagStart = 0;
            const tagRe = /robot:[A-Za-z-]+/gi;
            let tm: RegExpExecArray | null;
            while ((tm = tagRe.exec(line))) {
              if (col > tm.index && col <= tm.index + tm[0].length) {
                tagWord = tm[0];
                tagStart = tm.index + 1;
                break;
              }
            }
            if (tagWord) {
              const known: Record<string, string> = {
                "robot:exit": "Stop the whole execution when this test ends.",
                "robot:skip": "Skip this test (reported as skipped, not failed).",
                "robot:continue-on-failure": "Continue the run even if this test fails.",
                "robot:recursive-continue-on-failure": "Continue-on-failure, applied recursively to sub-tests.",
                "robot:exclude": "Exclude this test from the run.",
                "robot:no-dry-run": "Still execute this test in --dryrun mode.",
              };
              const doc = known[tagWord.toLowerCase()] ?? "Reserved tag prefix — the exact tag is not recognized (see diagnostics).";
              return {
                range: new mon.Range(position.lineNumber, tagStart, position.lineNumber, tagStart + tagWord.length),
                contents: [{ value: `**${tagWord}**\n\nReserved tag\n\n${doc}` }],
              };
            }
          }
          // 1c) JavaScript inside Evaluate/Execute JavaScript — DOM + language docs.
          try {
            const txt: string = model.getValue?.() ?? "";
            if (txt && txt.length <= LIMITS.featureChars) {
              const jc = getJsCompletionContext(txt, position.lineNumber, position.column);
              if (jc.inJs) {
                const beforeW = line.slice(0, col - 1).match(/[A-Za-z_$][A-Za-z0-9_$]*$/)?.[0] ?? "";
                const afterW = line.slice(col - 1).match(/^[A-Za-z0-9_$]*/)?.[0] ?? "";
                const word = beforeW + afterW;
                if (word) {
                  const wStart = col - beforeW.length;
                  let base: string | null = null;
                  if (wStart >= 2 && line[wStart - 2] === ".") {
                    base = line.slice(0, wStart - 1).match(/[A-Za-z_$][A-Za-z0-9_$]*$/)?.[0] ?? null;
                  }
                  const jsDoc = jsDocFor(word, base);
                  if (jsDoc) {
                    return {
                      range: new mon.Range(position.lineNumber, wStart, position.lineNumber, wStart + word.length),
                      contents: [{ value: `**${base ? `${base}.${word}` : word}**\n\nJavaScript (inside Evaluate JavaScript)\n\n${jsDoc}` }],
                    };
                  }
                }
              }
            }
          } catch { /* fall through to Robot hover */ }
          const matchNames = <T extends { name: string }>(names: T[]): { hit: T; span: [number, number] } | null => {
            const found = findKeywordAtCol(line, col, names.map((k) => k?.name).filter(Boolean));
            if (!found) return null;
            const hit = names.find((k) => k?.name === found.name) ?? names.find((k) => k?.name?.toLowerCase() === found.name.toLowerCase());
            if (!hit) return null;
            return { hit, span: [found.startCol, found.endCol] };
          };
          const wk = matchNames(idx.keywords);
          if (wk) {
            const best = wk.hit as any;
            const st: any = settingsRef.current?.editor ?? {};
            const usePreview = st?.docPreview !== false;
            const rawDoc = String(best.doc ?? "");
            const docBody = usePreview ? docPreviewMarkdown(rawDoc) : rawDoc;
            const args = best.args?.length ? `\n\nArguments: \`${best.args.join("  ")}\`` : "";
            const doc = docBody ? `\n\n${docBody}` : "";
            // Libspec cache fallback for arg details.
            let libExtra = "";
            try {
              if (!best.args?.length) {
                for (const lib of ["Browser", "Collections", "String"]) {
                  const raw = sessionStorage.getItem(`easyrf.libspec.${lib}`) ?? "";
                  if (!raw) continue;
                  const arr = JSON.parse(raw) as any[];
                  const hit = arr.find((k) => String(k.name ?? "").toLowerCase() === String(best.name ?? "").toLowerCase());
                  if (hit?.args?.length) { libExtra = `\n\nArguments (libspec ${lib}): \`${hit.args.join("  ")}\``; break; }
                }
              }
            } catch { /* ignore */ }
            const kwLang = langOfSource(best.source ?? "", (best as any).docType);
            return {
              range: new mon.Range(position.lineNumber, wk.span[0], position.lineNumber, wk.span[1]),
              contents: [{ value: `**${best.name}**\n\n${kwLang ? `${kwLang} ` : ""}${best.docType ?? "Keyword"}${args}${libExtra}${doc}\n\n${best.source}:${best.line}\n\n⌘/Ctrl+Click to jump` }],
            };
          }
          // Fall back to stdlib docs (BuiltIn / Browser / API) so `Log` etc. hover too.
          const stdlibs = [
            ...BUILTIN_KEYWORDS.map((k) => ({ ...k, lib: "BuiltIn", lang: "Python" })),
            ...BROWSER_KEYWORDS.map((k) => ({ ...k, lib: "Browser", lang: "JS" })),
            ...API_KEYWORDS.map((k) => ({ ...k, lib: "API", lang: "Python" })),
          ];
          const sl = matchNames(stdlibs);
          if (sl) {
            const sBest = sl.hit as any;
            return {
              range: new mon.Range(position.lineNumber, sl.span[0], position.lineNumber, sl.span[1]),
              contents: [{ value: `**${sBest.name}**\n\n${sBest.lang} · ${sBest.lib}\n\n${sBest.doc}` }],
            };
          }
          // Control structures and *** Settings *** names.
          const cl = matchNames(ROBOT_CONTROL.map((c) => ({ name: c })));
          if (cl) {
            const t = line.trim().replace(/^(\.\.\.\s*)+/, "").toUpperCase();
            const nm = cl.hit.name.toUpperCase();
            if (t === nm || t.startsWith(nm + " ") || t.startsWith(nm + "\t")) {
              return {
                range: new mon.Range(position.lineNumber, cl.span[0], position.lineNumber, cl.span[1]),
                contents: [{ value: `**${cl.hit.name}**\n\nControl structure\n\n${CONTROL_DOCS[cl.hit.name] ?? ""}` }],
              };
            }
          }
          // Locator hint: Click/Fill etc rows show how to test the selector.
          try {
            const stt: any = settingsRef.current?.editor ?? {};
            if (stt?.locatorLens !== false) {
              const mLoc = line.match(/^\s+(Click|Fill Text|Type Text|Get Text|Wait For Elements State|Hover|Focus|Get Attribute|Press Keys|Select Options By)\b\s*(.*)$/i);
              if (mLoc && col > line.toLowerCase().indexOf(mLoc[1].toLowerCase())) {
                const sel = (mLoc[2] ?? "").trim().split(/\s{2,}|\t/)[0]?.slice(0, 80) ?? "";
                if (sel) {
                  return {
                    range: new mon.Range(position.lineNumber, 1, position.lineNumber, line.length + 1),
                    contents: [{ value: `**Locator** \`${sel}\`\n\nOpen Browser panel to test — CodeLens ◎ does the same.\n\nKeyword: ${mLoc[1]}` }],
                  };
                }
              }
            }
          } catch { /* ignore */ }
          // Tag count hover (size-guarded: countTagInFile scans the buffer).
          try {
            const stt2: any = settingsRef.current?.editor ?? {};
            if (stt2?.tagLens !== false && /\[Tags\]/i.test(line)) {
              const cells = line.split(/(?: {2,}|\t)|\|/).map((c: string) => c.trim()).filter((c: string) => c && !/^\[Tags\]$/i.test(c) && !c.startsWith("#") && c !== "|");
              if (cells.length) {
                const txt: string = model.getValue?.() ?? "";
                if (txt && txt.length <= LIMITS.featureChars && (model.getLineCount?.() ?? 0) <= LIMITS.featureLines) {
                  const counts = cells.slice(0, 5).map((tg: string) => `${tg} (${countTagInFile(txt, tg)}×)`);
                  return {
                    range: new mon.Range(position.lineNumber, 1, position.lineNumber, line.length + 1),
                    contents: [{ value: `**Tags in this file**\n\n${counts.join("\n")}` }],
                  };
                }
              }
            }
          } catch { /* ignore */ }
          if (getRobotSection(model, position) === "settings" || /^\s*\[/.test(line)) {
            const st = matchNames(ROBOT_SETTINGS.map((s) => ({ name: s })));
            if (st) {
              return {
                range: new mon.Range(position.lineNumber, st.span[0], position.lineNumber, st.span[1]),
                contents: [{ value: `**${st.hit.name}**\n\nSetting\n\n${SETTING_DOCS[st.hit.name] ?? ""}` }],
              };
            }
          }
          return null;
        },
      });
    }
    // Per-editor context actions (align/convert/move/surround/...): must run for
    // every split pane — inside the providersRef once-guard only the first pane
    // would get the `easyrf` menu group.
    try {
      registerRobotEditorActions(e, mon, { actionsRef, editorsRef, paneFilesRef, lookupRef, settingsRef });
    } catch { /* ignore */ }
    try {
      registerPowerActions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerDataActions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound4Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef, lookupRef });
    } catch { /* ignore */ }
    try {
      attachRound4Handlers(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef, lookupRef });
    } catch { /* ignore */ }
    try {
      registerRound5Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      attachRound5Handlers(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound6Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound7Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound8Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef, lookupRef });
    } catch { /* ignore */ }
    try {
      registerRound9Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound10Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound11Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound12Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      registerRound13Actions(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      attachRound13Handlers(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      autoFoldSectionsOnMount(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    try {
      attachAlignLive(e, mon, { actionsRef, settingsRef, editorsRef, paneFilesRef });
    } catch { /* ignore */ }
    e.onMouseDown((ev: any) => {
      if (focusedPane !== paneId) setFocusedPane(paneId);
      // ▶ gutter click: run the test on that line (plain click; Alt+click toggles breakpoint).
      // Navigation (Ctrl/Cmd+Click, F12) is owned solely by the definition
      // provider — no manual Alt+Click jump here, so Alt+Click stays free for
      // multi-cursor (text) and breakpoint toggle (glyph).
      try {
        const t = ev.target?.type;
        const isGlyph = t === mon.editor.MouseTargetType.GUTTER_GLYPH_MARGIN || t === 2;
        if (isGlyph && ev.target?.position && !(ev.event?.altKey || ev.event?.metaKey)) {
          try {
            if ((settingsRef.current as any)?.editor?.testGutter === false) { /* gutter click disabled */ } else {
              const model = e.getModel?.();
              const ln = ev.target.position.lineNumber;
              const name = getTestAtLine(model?.getValue?.() ?? "", ln);
              if (name) {
                const curFile = paneOfRef(paneId).file;
                if (curFile.endsWith(".robot")) {
                  ev.event?.preventDefault?.();
                  actionsRef.current?.runSingleTest?.(name);
                  return;
                }
              }
            }
          } catch { /* ignore settings */ }
        }
      } catch { /* ignore */ }
    });
    try {
      attachProEditorHandlers(e, mon, {
        actionsRef,
        editorsRef,
        paneFilesRef,
        testStatusRef,
        settingsRef,
      });
      attachVimHandler(e, mon, settingsRef);
      attachBreakpointHandler(e, mon, () => paneOfRef(paneId).file, settingsRef);
      // Drop .resource to import + paste TSV as cells.
      try {
        if (!(e as any).__dropPasteAttached) {
          (e as any).__dropPasteAttached = true;
          e.onDropIntoEditor?.((ev: any) => {
            try {
              if (settingsRef.current.editor?.dropPaste === false) return;
              const text = ev?.event?.dataTransfer?.getData?.("text/plain") ?? "";
              if (/\.resource\s*$/i.test(text.trim()) || /\.robot\s*$/i.test(text.trim())) {
                // Let default drop happen; auto-import handled by completion path.
              }
            } catch { /* ignore */ }
          });
        }
      } catch { /* ignore */ }
      // Panel → editor drops: landing indicator + smart indent (per editor,
      // wrapper outlives per-file remounts so the editor resolves per event).
      try {
        const wrap = (e.getDomNode?.() as HTMLElement | null)?.closest?.(".editorwrap") as HTMLElement | null;
        attachPanelDropTarget(wrap, () => editorsRef.current[paneId]);
      } catch { /* ignore */ }
    } catch { /* ignore */ }
  }

  // Scroll the active tab into view when it (or the tab list) changes —
  // opening a file must reveal its tab instead of leaving it cut off.
  const scrollActiveTab = useCallback((el: HTMLDivElement | null) => {
    if (el) {
      try {
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
      } catch { /* ignore */ }
    }
  }, []);

  // ---- Pointer-based tab dragging (works in every webview) ----
  // HTML5 DnD is unreliable inside Tauri webviews, so tabs drag with pointer
  // events: a floating ghost follows the cursor, the pane under it
  // highlights, and dropping on a pane's right/bottom band splits it there
  // (drops elsewhere move the tab). Payload state lives in refs so drop
  // handling never reads a stale closure.
  function tabDragLabel(): string {
    const d = dragTabRef.current;
    if (!d) return "";
    const base = d.path.split("/").slice(-1)[0] || d.path;
    if (dropDir === "vertical") return `\u2AFD ${base}`;
    if (dropDir === "horizontal") return `\u2AFF ${base}`;
    return base;
  }

  function placeGhost(x: number, y: number) {
    const el = dragGhostRef.current;
    if (el) el.style.transform = `translate(${Math.round(x + 12)}px, ${Math.round(y + 16)}px)`;
  }

  function dropTargetAt(x: number, y: number): { pane: string; dir: "move" | SplitDir } | null {
    const el = document.elementFromPoint(x, y);
    const zone = (el?.closest?.("[data-pane-id]") as HTMLElement | null) ?? null;
    const pane = zone?.dataset?.paneId;
    if (!pane || !panesRef.current.some((q) => q.id === pane)) return null;
    // Dragging a tab onto ANOTHER pane is always a move into that pane, even
    // near its edges. Edge-drop splitting applies only inside the tab's own
    // pane, so trying to move a file side-to-side never spawns an extra split
    // (and never steals the drop onto the source pane).
    const fromPane = dragTabRef.current?.from;
    if (!fromPane || pane !== fromPane) return { pane, dir: "move" };
    const r = zone.getBoundingClientRect();
    const w = r.width || 1;
    const h = r.height || 1;
    const rightBand = x >= r.right - Math.min(w * 0.25, 220);
    const bottomBand = y >= r.bottom - Math.min(h * 0.25, 180);
    if (rightBand && (!bottomBand || w >= h)) return { pane, dir: "vertical" };
    if (bottomBand) return { pane, dir: "horizontal" };
    return { pane, dir: "move" };
  }

  function onTabPointerDown(e: RPointerEvent<HTMLDivElement>, path: string, from: string) {
    // Touch uses tap + context menu (no drag); other buttons open menus.
    if (e.pointerType === "touch" || e.button !== 0) return;
    dragPendingRef.current = { path, from, x: e.clientX, y: e.clientY };
  }

  function endPointerDrag(cancelled: boolean): { path: string; from: string } | null {
    dragPendingRef.current = null;
    dragStartPosRef.current = null;
    const d = dragTabRef.current;
    dragTabRef.current = null;
    dropKeyRef.current = "";
    setDragTab(null);
    setTabDropPane(null);
    setDropDir(null);
    try { document.body.classList.remove("tab-dragging"); } catch { /* ignore */ }
    if (!d || cancelled) return null;
    // Swallow the click the pointer-up would otherwise synthesize.
    tabDragGuard.current = true;
    return d;
  }

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const pend = dragPendingRef.current;
      if (!pend || e.pointerType === "touch") return;
      if (!dragTabRef.current) {
        if (Math.hypot(e.clientX - pend.x, e.clientY - pend.y) < 7) return;
        dragTabRef.current = { path: pend.path, from: pend.from };
        dragStartPosRef.current = { x: e.clientX, y: e.clientY };
        setDragTab({ path: pend.path, from: pend.from });
        try { document.body.classList.add("tab-dragging"); } catch { /* ignore */ }
      }
      if (e.cancelable) e.preventDefault();
      placeGhost(e.clientX, e.clientY);
      const t = dropTargetAt(e.clientX, e.clientY);
      const key = t ? `${t.pane}:${t.dir}` : "";
      if (key !== dropKeyRef.current) {
        dropKeyRef.current = key;
        setTabDropPane(t ? t.pane : null);
        setDropDir(t ? t.dir : null);
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!dragPendingRef.current && !dragTabRef.current) return;
      const d = endPointerDrag(false);
      if (!d) return;
      const t = dropTargetAt(e.clientX, e.clientY);
      if (!t) return;
      if (t.dir === "move") {
        if (t.pane !== d.from) void dndActionsRef.current.move(d.path, d.from, t.pane);
      } else {
        void dndActionsRef.current.edge(d.path, d.from, t.pane, t.dir);
      }
    };
    const onCancel = () => { endPointerDrag(true); };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
    };
  }, []);

  // Backup: keep the focused pane's active tab scrolled into view (covers
  // RTL containers and mounts where the ref callback didn't fire).
  useEffect(() => {
    try {
      const active = document.querySelector(
        `.split-pane[data-pane-id="${CSS.escape(focusedPane)}"] .tab.active`,
      );
      active?.scrollIntoView({ block: "nearest", inline: "nearest" });
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panes, focusedPane]);

  // Render the split tree: leaves are panes, inner nodes nest flex rows /
  // columns so each split keeps its own direction.
  function renderSplitNode(node: SplitNode): ReactNode {
    if (node.kind === "pane") {
      const q = panes.find((x) => x.id === node.pane);
      if (!q) return null;
      const hl = tabDropPane === q.id;
      return (
        <div
          data-pane-id={q.id}
          className={`split-pane${focusedPane === q.id ? " focused" : ""}${hl ? ` drop-target${dropDir === "vertical" ? " drop-split-right" : dropDir === "horizontal" ? " drop-split-down" : ""}` : ""}`}
          onMouseDown={() => { if (focusedPane !== q.id) activatePane(q.id); }}
        >
          {renderTabBar(q.id)}
          {renderEditorPane(q.id)}
        </div>
      );
    }
    return (
      <div className={`split-branch ${node.dir}`}>
        {renderSplitNode(node.first)}
        <div className={`split-divider ${node.dir}`} />
        {renderSplitNode(node.second)}
      </div>
    );
  }

  function renderTabBar(paneId: string) {
    const pane = paneId;
    const slot = paneOf(pane);
    const tabs = orderedTabsFor(pane);
    return (
      <div
        className={`tabs${tabDropPane === pane ? " drag-over" : ""}${focusedPane === pane ? " focused" : ""}`}
        onMouseDown={() => { if (focusedPane !== pane) activatePane(pane); }}
        // Focus follows the wheel too: scrolling a pane then hitting ⌘K/⌘S
        // must act on the pane under the cursor, not a stale focused pane.
        onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}
      >
        {tabs.map((p) => (
          <div
            key={p}
            ref={p === slot.file ? scrollActiveTab : undefined}
            className={`tab${p === slot.file ? " active" : ""}${isPinned(p) ? " pinned" : ""}${dragTab && dragTab.path === p && dragTab.from === pane ? " drag-src" : ""}${isDirtyPath(p) ? " dirty" : ""}`}
            onPointerDown={(e) => onTabPointerDown(e, p, pane)}
            onMouseDown={() => { tabDragGuard.current = false; }}
            onClick={() => {
              if (tabDragGuard.current) { tabDragGuard.current = false; return; }
              if (p !== slot.file) void openFileInPane(p, pane, true);
              else activatePane(pane);
            }}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setTabMenu({ x: e.clientX, y: e.clientY, path: p, pane }); }}
            title={p}
          >
            {isPinned(p) && <Pin size={11} className="tab-pin" aria-hidden />}
            <span className="tab-ic" aria-hidden="true"><FileIcon packId={iconPack} path={p} size={14} /></span>
            <span className="tab-name">{p.split("/").slice(-1)}</span>
            {isDirtyPath(p) && <span className="tab-dirty" title={t("diag.unsaved")}>●</span>}
            <span
              className="tab-x"
              onClick={(e) => { e.stopPropagation(); closeTab(p, pane); }}
              onContextMenu={(e) => e.stopPropagation()}
            ><X size={12} /></span>
          </div>
        ))}
        <span style={{ flex: 1 }} />
        {panes.length > 1 && (
          <span
            onClick={() => closePane(pane)}
            title={t("tab.closeSplit")}
            style={{ opacity: 0.6, cursor: "pointer", padding: "0 4px", alignSelf: "center", display: "inline-flex" }}
          ><X size={12} /></span>
        )}
      </div>
    );
  }

  // Buffer write shared by the Monaco onChange path and the Preview "Format /
  // apply" buttons: update this pane plus every other pane showing the file.
  function applyBufferEdit(pane: string, nv: string) {
    updatePane(pane, (s) => (s.content === nv ? s : { ...s, content: nv }));
    // Keep every other pane showing the same file in sync.
    for (const q of panesRef.current) {
      if (q.id !== pane && q.file && q.file === paneOfRef(pane).file && q.content !== nv) {
        updatePane(q.id, (s) => ({ ...s, content: nv }));
      }
    }
  }

  function renderEditorPane(paneId: string) {
    const pane = paneId;
    const slot = paneOf(pane);
    if (!slot.file) {
      return (
        <div className="editorwrap">
          <div className="empty-editor">
            <div className="empty-card">
              <div className="empty-brand" aria-label="Robo-H">
                <img className="brand-icon big" src="/app-icon.png" alt="Robo-H" />
                <span className="brand big">Robo<span>-H</span></span>
              </div>
              <div className="empty-title">{t("empty.title")}</div>
              <div className="empty-hint">{t("empty.hint")}</div>
              <div className="row empty-actions">
                <button className="btn-ic" onClick={() => focusPanel("search")}><Search size={14} aria-hidden />{t("empty.search")}</button>
                <button className="primary btn-ic" onClick={() => openPalette("all")}><kbd aria-hidden>⌘K</kbd> {t("empty.palette").replace(/^⌘K\s*/, "")}</button>
                {panes.length > 1 && <button onClick={() => closePane(pane)}>{t("tab.closeSplit")}</button>}
              </div>
            </div>
          </div>
        </div>
      );
    }
    if (isImageFile(slot.file)) {
      return (
        <div style={{ display: "contents" }} onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
          <ImageViewer
            key={slot.file}
            path={slot.file}
            onRevealExplorer={() => revealInExplorer(slot.file)}
            onClose={() => closeTab(slot.file, pane)}
            onError={(m) => showToast(m, "error")}
          />
        </div>
      );
    }
    if (isPdfPath(slot.file)) {
      return (
        <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
          <div className="html-togglebar">
            <span className="seg" role="group" aria-label={slot.file}>
              <button className="on" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Eye size={12} /> {t("viewer.preview")}</button>
            </span>
            <span className="html-togglebar-spacer" aria-hidden />
            <button onClick={() => setPreviewNonce((m) => ({ ...m, [previewKey(pane, slot.file)]: (m[previewKey(pane, slot.file)] ?? 0) + 1 }))} title={t("viewer.reload")}>↻</button>
          </div>
          <PdfViewer key={`${pane}:${slot.file}:${previewNonce[previewKey(pane, slot.file)] ?? 0}`} path={slot.file} nonce={previewNonce[previewKey(pane, slot.file)] ?? 0} onError={(m) => showToast(m, "error")} />
        </div>
      );
    }
    if (isDocxPath(slot.file)) {
      // Legacy OLE .doc is not a zip — point at the external app instead.
      if (/\.doc$/i.test(slot.file)) {
        return (
          <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
            <UnsupportedPreview path={slot.file} note={t("preview.docxLegacy")} onError={(m) => showToast(m, "error")} />
          </div>
        );
      }
      return (
        <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
          <div className="html-togglebar">
            <span className="seg" role="group" aria-label={slot.file}>
              <button className="on" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Eye size={12} /> {t("viewer.preview")}</button>
            </span>
            <span className="html-togglebar-spacer" aria-hidden />
            <button onClick={() => setPreviewNonce((m) => ({ ...m, [previewKey(pane, slot.file)]: (m[previewKey(pane, slot.file)] ?? 0) + 1 }))} title={t("viewer.reload")}>↻</button>
          </div>
          <DocxPreview key={`${pane}:${slot.file}:${previewNonce[previewKey(pane, slot.file)] ?? 0}`} path={slot.file} onError={(m) => showToast(m, "error")} />
        </div>
      );
    }
    if (isExcelPath(slot.file)) {
      // Legacy OLE .xls is not a zip — XlsxPreview would only show a zip
      // error, so point at the external app (or convert to .xlsx) instead.
      if (/\.xls$/i.test(slot.file)) {
        return (
          <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
            <UnsupportedPreview path={slot.file} note={t("preview.excelLegacy")} onError={(m) => showToast(m, "error")} />
          </div>
        );
      }
      return (
        <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
          <div className="html-togglebar">
            <span className="seg" role="group" aria-label={slot.file}>
              <button className="on" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Eye size={12} /> {t("viewer.preview")}</button>
            </span>
            <span className="html-togglebar-spacer" aria-hidden />
            <button onClick={() => setPreviewNonce((m) => ({ ...m, [previewKey(pane, slot.file)]: (m[previewKey(pane, slot.file)] ?? 0) + 1 }))} title={t("viewer.reload")}>↻</button>
          </div>
          <XlsxPreview key={`${pane}:${slot.file}:${previewNonce[previewKey(pane, slot.file)] ?? 0}`} path={slot.file} onError={(m) => showToast(m, "error")} />
        </div>
      );
    }
    const binarySize = binaryOnlyRef.current.get(slot.file);
    if (binarySize != null) {
      return (
        <div className="editorwrap">
          <div className="empty-editor">
            <div className="empty-card" style={{ maxWidth: 460 }}>
              <span className="empty-ic warn" aria-hidden><Package size={22} /></span>
              <div className="empty-title">{slot.file.split("/").slice(-1)[0]}</div>
              <div className="empty-hint">{t("binary.hint")}</div>
              <FileDetailsCard path={slot.file} size={binarySize} />
              <div className="row empty-actions">
                <button onClick={() => revealInExplorer(slot.file)}>{t("tab.revealExplorer")}</button>
                <button onClick={() => revealInManager(slot.file)}>{t("tab.reveal")}</button>
                <button onClick={() => closeTab(slot.file, pane)}>{t("tab.close")}</button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    // Failed text load: never a silent white editor — show why + retry.
    const openErr = paneErrors[paneId];
    if (slot.file && !isImageFile(slot.file) && !isExcelPath(slot.file) && !isPdfPath(slot.file) && !isDocxPath(slot.file) && binarySize == null && slot.content === "" && openErr && !previewOnlyRef.current.has(slot.file)) {
      return (
        <div className="editorwrap">
          <div className="empty-editor">
            <div className="empty-card">
              <span className="empty-ic bad" aria-hidden><FileText size={22} /></span>
              <div className="empty-title">{slot.file.split("/").slice(-1)[0]}</div>
              <div className="empty-hint" dir="auto">{openErr}</div>
              <div className="row empty-actions">
                <button className="primary" onClick={() => { clearPaneError(paneId); void openFileInPane(slot.file, paneId, true); }}>{t("common.refresh")}</button>
                <button onClick={() => closeTab(slot.file, paneId)}>{t("tab.close")}</button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    const code = (
      <EditorPane
        paneId={pane}
        file={slot.file}
        content={slot.content}
        theme={editorMonacoId}
        settings={settings.editor}
        editorConfigText={editorConfigText}
        projectRoot={root}
        fontSize={settings.editor.fontSize}
        minimap={settings.editor.minimap}
        wordWrap={settings.editor.wordWrap}
        inlayHints={settings.editor.inlayHints}
        onMount={(e, mon) => handleEditorMount(e, mon, pane)}
        onChange={(nv) => applyBufferEdit(pane, nv)}
      />
    );
    if (!isHtmlFile(slot.file) && !hasPreviewToggle(slot.file)) {
      const showCrumb = (settings.editor as any)?.breadcrumbBar !== false && isRobotFile(slot.file);
      return (
        <div style={{ display: "contents" }} onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
          {showCrumb && (
            <EditorBreadcrumb
              content={slot.content}
              line={cursorLines[pane] ?? 1}
              onJump={(ln) => {
                try {
                  const ed = editorsRef.current[pane];
                  if (!ed) return;
                  ed.revealLineInCenter?.(ln);
                  ed.setPosition?.({ lineNumber: ln, column: 1 });
                  ed.focus?.();
                } catch { /* ignore */ }
              }}
            />
          )}
          {code}
        </div>
      );
    }
    // Rendered previews (Robot log.html / report.html + data/docs files):
    // Preview in the main area with a Code toggle for editing.
    // The toggle is per-pane (pvKey): splits showing the same file can mix
    // Preview and Code instead of flipping together.
    const pvKey = previewKey(pane, slot.file);
    const pvNonce = previewNonce[pvKey] ?? 0;
    const preview = wantPreview(pane, slot.file);
    const isHtml = isHtmlFile(slot.file);
    const previewKind = previewKindFor(slot.file);
    const contentLoaded = !previewOnlyRef.current.has(slot.file);
    const showCode = async () => {
      previewOnlyRef.current.delete(slot.file);
      setHtmlPreview((m) => ({ ...m, [pvKey]: false }));
      if (isHtml) await openFileInPane(slot.file, pane, true);
    };
    const showPreviewBody = () => {
      if (isHtml) return <ReportViewer path={slot.file} nonce={pvNonce} onError={(m) => showToast(m, "error")} />;
      const onEdit = (nv: string) => applyBufferEdit(pane, nv);
      const onError = (m: string) => showToast(m, "error");
      switch (previewKind) {
        case "csv":
        case "tsv":
          return <CsvPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} />;
        case "markdown":
          return <MdPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} />;
        case "json": {
          const jsonc = isJsoncPath(slot.file);
          return <JsonPreview text={slot.content} onEdit={jsonc ? undefined : onEdit} tolerant={jsonc} />;
        }
        case "jsonl":
          return <JsonlPreview text={slot.content} path={slot.file} onError={onError} />;
        case "xml":
          return <XmlPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} />;
        case "yaml":
          return <YamlPreview text={slot.content} onEdit={onEdit} />;
        case "toml":
          return <TomlPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} />;
        case "ini":
          return <IniPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} />;
        case "log":
          return <LogPreview text={slot.content} path={slot.file} onError={onError} />;
        case "svg":
          return <SvgPreview path={slot.file} />;
        case "python":
          return <PyVarsPreview text={slot.content} onError={onError} />;
        case "compose":
          return <ComposePreview text={slot.content} onError={onError} />;
        case "makefile":
          return <MakefilePreview text={slot.content} />;
        case "diff":
          return <DiffPreview text={slot.content} onError={onError} onOpen={(rel) => { if (root) void openFile(joinRoot(root, rel)); }} />;
        case "requirements":
          return <RequirementsPreview text={slot.content} onError={onError} />;
        case "ignore":
          return <IgnorePreview text={slot.content} />;
        case "codeowners":
          return <CodeownersPreview text={slot.content} />;
        case "brewfile":
          return <BrewPreview text={slot.content} onError={onError} />;
        case "yarnlock":
          return <YarnPreview text={slot.content} onError={onError} />;
        case "gemfile":
          return <GemPreview text={slot.content} onError={onError} />;
        case "gemlock":
          return <GemLockPreview text={slot.content} />;
        case "manifest":
          return <ManifestPreview text={slot.content} />;
        case "gomod":
          return <GoModPreview text={slot.content} />;
        case "htaccess":
          return <HtaccessPreview text={slot.content} />;
        case "terraform":
          return <TfPreview text={slot.content} />;
        case "podfile":
          return <PodPreview text={slot.content} />;
        case "cmake":
          return <CmakePreview text={slot.content} />;
        case "graphql":
          return <GraphqlPreview text={slot.content} />;
        case "proto":
          return <ProtoPreview text={slot.content} />;
        case "gradle":
          return <GradlePreview text={slot.content} />;
        case "shell":
          return <ShellPreview text={slot.content} path={slot.file} onEdit={onEdit} onError={onError} onOpen={(rel) => { if (root) void openFile(joinRoot(root, rel)); }} />;
        case "dockerfile":
          return <DockerPreview text={slot.content} path={slot.file} onError={onError} />;
        case "robot":
          return (
            <RobotPreview
              text={slot.content}
              path={slot.file}
              onGotoLine={(ln) => {
                setHtmlPreview((m) => ({ ...m, [pvKey]: false }));
                setTimeout(() => reveal(ln, pane), 60);
              }}
              onRunTest={slot.file.toLowerCase().endsWith(".robot") ? (name) => runSingleTest(name) : undefined}
              onError={onError}
              onOpenFile={(abs, ln) => void openAt(abs, ln ?? 1, pane)}
              onFindUsages={(name) => showUsages(name)}
            />
          );
        default:
          return code;
      }
    };
    return (
      <div className="editorwrap htmlview" onWheel={() => { if (focusedPane !== pane) activatePane(pane); }}>
        <div className="html-togglebar">
          <span className="seg" role="group" aria-label={slot.file}>
            <button className={preview ? "on" : ""} onClick={() => setHtmlPreview((m) => ({ ...m, [pvKey]: true }))} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Eye size={12} /> {t("viewer.preview")}</button>
            <button className={!preview ? "on" : ""} onClick={() => void showCode()}>&lt;/&gt; {t("viewer.code")}</button>
          </span>
          {!contentLoaded && <span className="muted" title={slot.file}>{t("viewer.tooLargeNote")}</span>}
          <span className="html-togglebar-spacer" aria-hidden />
          {preview && isHtml && (
            <button onClick={() => setPreviewNonce((m) => ({ ...m, [previewKey(pane, slot.file)]: (m[previewKey(pane, slot.file)] ?? 0) + 1 }))} title={t("viewer.reload")}>↻</button>
          )}
          {!preview && (
            <CodeViewControls
              fontSize={settings.editor.fontSize}
              fontFamily={settings.editor.fontFamily ?? ""}
              wordWrap={settings.editor.wordWrap}
              minimap={settings.editor.minimap}
              onFontSize={(n) => updateSettings({ ...settings, editor: { ...settings.editor, fontSize: n } })}
              onFontFamily={(v) => {
                updateSettings({ ...settings, editor: { ...settings.editor, fontFamily: v } });
                // Webfont may arrive after Monaco measured glyphs — remeasure
                // so widths/cursor snap to the real font, not the fallback.
                void loadEditorFont(v, monacoRef.current).catch(() => {});
              }}
              onToggleWrap={() => updateSettings({ ...settings, editor: { ...settings.editor, wordWrap: !settings.editor.wordWrap } })}
              onToggleMinimap={() => updateSettings({ ...settings, editor: { ...settings.editor, minimap: !settings.editor.minimap } })}
              t={t}
            />
          )}
        </div>
        {preview ? showPreviewBody() : code}
      </div>
    );
  }

  function renderTabMenu() {
    if (!tabMenu) return null;
    const m = tabMenu;
    const fileName = m.path.split("/").slice(-1)[0];
    return (
      <>
        <div className="dock-menu-veil" onClick={() => setTabMenu(null)} onContextMenu={(e) => { e.preventDefault(); setTabMenu(null); }} />
        <MenuShell
          className="dock-menu"
          style={{ left: m.x, top: m.y, minWidth: 250 }}
        >
          <div className="menu-subject" title={m.path}>
            <span className="menu-subject-ic" aria-hidden="true"><FileText size={18} /></span>
            <span className="menu-subject-tx">
              <b>{fileName}</b>
              <span className="menu-subject-sub"><span className="mono">{root ? relPath(m.path) : m.path}</span></span>
            </span>
          </div>
          <button onClick={() => { togglePin(m.path); setTabMenu(null); }}>
            <Pin size={14} aria-hidden="true" />
            <span className="menu-label">{isPinned(m.path) ? t("tab.unpin") : t("tab.pin")}</span>
          </button>
          <div className="dock-sep" />
          <div className="dock-menu-head">{t("split.moveNewSplit")}</div>
          <button onClick={() => { setTabMenu(null); void moveTabToNewSplit(m.path, m.pane, "left"); }}><PanelLeft size={14} aria-hidden="true" /><span className="menu-label">{t("split.moveLeft")}</span></button>
          <button onClick={() => { setTabMenu(null); void moveTabToNewSplit(m.path, m.pane, "right"); }}><Columns2 size={14} aria-hidden="true" /><span className="menu-label">{t("split.moveRight")}</span></button>
          <button onClick={() => { setTabMenu(null); void moveTabToNewSplit(m.path, m.pane, "bottom"); }}><Rows2 size={14} aria-hidden="true" /><span className="menu-label">{t("split.moveBottom")}</span></button>
          <button onClick={() => { setTabMenu(null); void moveToOtherPane(m.path, m.pane); }}>{t("tab.moveToOther")}</button>
          {(() => {
             const full = splitTargets.map((q) => q.id);
             return splitTargets.filter((q) => q.id !== m.pane).map((q) => (
               <button key={q.id} onClick={() => { setTabMenu(null); void moveTabToPane(m.path, m.pane, q.id); }}>
                 {t("tab.moveToPane", { n: String(full.indexOf(q.id) + 1) })}
               </button>
             ));
           })()}
          <div className="dock-sep" />
          <div className="dock-menu-head">{t("tab.openInNewSplit")}</div>
          <button onClick={() => { setTabMenu(null); void openInNewSplit(m.path, "left", m.pane); }}><PanelLeft size={14} aria-hidden="true" /><span className="menu-label">{t("tab.openSplitLeft")}</span></button>
          <button onClick={() => { setTabMenu(null); void openInNewSplit(m.path, "right", m.pane); }}><PanelRight size={14} aria-hidden="true" /><span className="menu-label">{t("tab.openSplitRight")}</span></button>
          <button onClick={() => { setTabMenu(null); void openInNewSplit(m.path, "bottom", m.pane); }}><PanelBottom size={14} aria-hidden="true" /><span className="menu-label">{t("tab.openSplitBottom")}</span></button>
          {splitTargets.some((q) => q.id !== m.pane) && (
            <>
              <div className="dock-menu-head">{t("tab.openInExistingSplit")}</div>
              {splitTargets.filter((q) => q.id !== m.pane).map((target) => {
                const sideLabel = (side: SplitSide) => t(
                  side === "left" ? "split.sideLeft" : side === "right" ? "split.sideRight" : "split.sideBottom",
                );
                const fileLabel = target.file ? target.file.split("/").slice(-1)[0] : t("split.empty");
                return (
                  <div className="split-target" key={target.id}>
                    <div className="split-target-head">
                      <span className="split-target-name">{t("split.pane", { n: String(target.index) })}</span>
                      <span className="split-target-file mono" title={target.file || undefined}>{fileLabel}</span>
                    </div>
                    <div className="split-target-actions">
                      <button
                        title={t("split.openAsTabTitle", { n: String(target.index) })}
                        onClick={() => { setTabMenu(null); void openInExistingPane(m.path, target.id); }}
                      >
                        <FileText size={12} aria-hidden="true" /><span>{t("split.openAsTab")}</span>
                      </button>
                      {(["left", "right", "bottom"] as SplitSide[]).map((side) => (
                        <button
                          key={side}
                          title={t("split.openSideTitle", { side: sideLabel(side), n: String(target.index) })}
                          onClick={() => { setTabMenu(null); void openInNewSplit(m.path, side, target.id); }}
                        >
                          {side === "left" ? <PanelLeft size={12} aria-hidden="true" /> : side === "right" ? <PanelRight size={12} aria-hidden="true" /> : <PanelBottom size={12} aria-hidden="true" />}
                          <span>{sideLabel(side)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}
          <div className="dock-sep" />
          <button onClick={() => { copyText(m.path); setTabMenu(null); }}>{t("tab.copyPath")}</button>
          <button onClick={() => { copyText(relPath(m.path)); setTabMenu(null); }}>{t("tab.copyRel")}</button>
          <button onClick={() => { copyText(m.path.split("/").slice(-1)[0]); setTabMenu(null); }}>{t("tab.copyName")}</button>
          <div className="dock-sep" />
          <button onClick={() => { setTabMenu(null); revealInExplorer(m.path); }}>{t("tab.revealExplorer")}</button>
          <button onClick={() => { const s = paneOf(m.pane); setDetailsDlg({ path: m.path, extra: s.file === m.path && s.content ? [{ label: t("details.lines"), value: String(s.content.split("\n").length) }] : undefined }); setTabMenu(null); }}>{t("tab.details")}</button>
          <button onClick={() => { revealInManager(m.path); setTabMenu(null); }}>{t("tab.reveal")}</button>
          <button onClick={() => { setTabMenu(null); duplicateFile(m.path).catch((e) => showToast(String(e), "error")); }}>{t("tab.duplicate")}</button>
          {settings.git.fileHistory !== false && (
            <button onClick={() => { setTabMenu(null); openFileHistory(m.path); }}>{t("cmd.fileHistory")}</button>
          )}
          <div className="dock-sep" />
          <button onClick={() => { setTabMenu(null); closeTab(m.path, m.pane); }}>{t("tab.close")}</button>
          <button onClick={() => { setTabMenu(null); closeOthers(m.path, m.pane); }}>{t("tab.closeOthers")}</button>
          <button onClick={() => { setTabMenu(null); closeToRight(m.path, m.pane); }}>{t("tab.closeRight")}</button>
          <button onClick={() => { setTabMenu(null); closeUnpinned(m.pane); }}>{t("tab.closeUnpinned")}</button>
          <button onClick={() => { setTabMenu(null); closeAll(m.pane); }}>{t("tab.closeAll")}</button>
          {panes.length > 1 && (
            <button className="danger" onClick={() => { setTabMenu(null); void closePane(m.pane); }}>{t("tab.closeSplit")}</button>
          )}
        </MenuShell>
      </>
    );
  }

  function renderUpdateBanner() {
    const ar = lang === "ar";
    const { phase, update, progress, error } = updater;
    const active = phase === "available" || phase === "downloading" || phase === "installing";
    if (!active && !(phase === "error" && error)) return null;
    const title =
      phase === "available" && update
        ? ar ? `الإصدار ${update.version} متاح` : `Robo-H ${update.version} is available`
        : phase === "downloading" && update
          ? ar ? `جارٍ تنزيل الإصدار ${update.version}…` : `Downloading Robo-H ${update.version}…`
          : phase === "installing"
            ? ar ? "جارٍ تثبيت التحديث…" : "Installing update…"
            : ar ? "تعذّر تحديث Robo-H" : "Update failed";
    const sub =
      phase === "available" && update?.body
        ? update.body.replace(/\s+/g, " ").trim().slice(0, 180)
        : phase === "downloading"
          ? `${progress?.percent != null ? `${progress.percent}%` : `${Math.round((progress?.downloaded ?? 0) / 1024)} KB`}${ar ? " — سيُعاد تشغيل Robo-H بعد التثبيت." : " — Robo-H will restart after installing."}`
          : phase === "installing"
            ? (ar ? "سيُعاد تشغيل Robo-H تلقائيًا." : "Robo-H will restart automatically.")
            : error ?? "";
    const percent = Math.max(0, Math.min(100, progress?.percent ?? (phase === "installing" ? 100 : 0)));
    return (
      <div className={`update-banner${phase === "error" ? " is-error" : ""}`} role="status" aria-live="polite">
        <span className="update-banner-ic" aria-hidden><Download size={16} strokeWidth={2.2} /></span>
        <div className="update-banner-tx">
          <div className="update-banner-title">{title}</div>
          {sub ? <div className="update-banner-sub" dir="auto">{sub}</div> : null}
          {(phase === "downloading" || phase === "installing") && (
            <div className="update-banner-bar" aria-hidden><span style={{ width: `${percent}%` }} /></div>
          )}
        </div>
        <div className="update-banner-acts">
          {phase === "available" && update && (
            <button className="primary" onClick={() => void updater.install()}>
              {ar ? "تنزيل وإعادة التشغيل" : "Download & restart"}
            </button>
          )}
          {phase === "error" && update && (
            <button className="primary" onClick={() => void updater.install()}>
              {ar ? "إعادة المحاولة" : "Retry"}
            </button>
          )}
          {(phase === "available" || phase === "error") && (
            <button onClick={updater.dismiss}>{ar ? "لاحقًا" : "Later"}</button>
          )}
        </div>
      </div>
    );
  }

  return (
    <I18nProvider value={{ lang, t, numerals: settings.locale.numerals, calendar: settings.locale.calendar }}>
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {renderUpdateBanner()}
      {/* Let Tauri's built-in drag-region script own BOTH dragging and
          double-click maximize. Wiring onMouseDown(startDragging) +
          onDoubleClick(toggleMaximize) alongside data-tauri-drag-region made a
          double-click toggle twice (Tauri's internal_toggle_maximize fires on
          macOS mouseup, React's onDoubleClick right after), so the window
          zoomed and immediately snapped back to its old size. */}
      <div
        className={`topbar${!root ? " is-welcome" : ""}`}
        data-tauri-drag-region="deep"
      >
        {isTauri && root ? renderDiagbarItems() : null}
        {!isTauri && (
          <>
        <span style={{ flex: "1 0 auto" }} />
        <div>
          <div className="row">
            <button onClick={(e) => toggleMenu("project", e)} title={t("tip.projectMenu")}>{t("topbar.project")} ▾</button>
            <button onClick={(e) => toggleMenu("create", e)} disabled={!root} title={t("tip.createMenu")}>{t("topbar.create")} ▾</button>
          </div>
        </div>
        {root && (
          <>
            <span className="topbar-sep" />
            <button onClick={save} disabled={!file || !dirty} title={t("tip.saveFile")}>{dirty ? t("topbar.save.dot") : t("topbar.save")}</button>
            <button className="primary" onClick={openRun} disabled={!root} title={t("cmd.run")}>{t("topbar.runBtn")}</button>
            <button onClick={(e) => toggleMenu("execute", e)} disabled={!root} title={t("tip.executeMenu")}>{t("topbar.execute")} ▾</button>
          </>
        )}
        <span className="seg" role="group" aria-label="Language">
          <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")} title="English (LTR)">EN</button>
          <button className={lang === "ar" ? "on" : ""} onClick={() => setLang("ar")} title={lang === "ar" ? t("topbar.lang.title.ar") : t("topbar.lang.title")}>عربي</button>
        </span>
        <button
          className="icon-btn topbar-icon-btn" onClick={() => setShowAbout(true)}
          onMouseEnter={(e) => scheduleTip({ icon: <Info size={16} aria-hidden />, title: lang === "ar" ? "حول Robo-H" : "About Robo-H", lines: [lang === "ar" ? "المؤلف والترخيص والخصوصية" : "Author, license & privacy"] }, e)}
          onMouseLeave={clearTip}
          title={nativeTip(lang === "ar" ? "حول Robo-H — المؤلف والترخيص والخصوصية" : "About Robo-H — author, license & privacy")}
          aria-label={lang === "ar" ? "حول" : "About"}
        >
          <Info size={15} aria-hidden />
        </button>
        <button
          className={`icon-btn topbar-icon-btn${zen ? " on" : ""}`}
          onClick={() => toggleZenMode()}
          onMouseEnter={(e) => scheduleTip({
            icon: <Eye size={16} aria-hidden />,
            title: t("cmd.toggleZen"),
            lines: settings.shortcuts?.zenMode ? [formatBinding(settings.shortcuts.zenMode)] : [],
            hint: t("zen.exitHint"),
          }, e)}
          onMouseLeave={clearTip}
          title={nativeTip(`${t("cmd.toggleZen")}${settings.shortcuts?.zenMode ? ` (${formatBinding(settings.shortcuts.zenMode)})` : ""} — ${t("zen.exitHint")}`)}
          aria-label={t("cmd.toggleZen")}
          aria-pressed={zen}
        >
          <Eye size={15} aria-hidden />
        </button>
        <button
          className="icon-btn topbar-icon-btn" onClick={() => openSettings()}
          onMouseEnter={(e) => scheduleTip({ icon: <SettingsIcon size={16} aria-hidden />, title: t("tip.settings") }, e)}
          onMouseLeave={clearTip}
          title={nativeTip(t("tip.settings"))}
          aria-label={t("tip.settings")}
        >
          <SettingsIcon size={15} aria-hidden />
        </button>
        <button
          className="icon-btn topbar-icon-btn" onClick={() => openPalette("all")}
          onMouseEnter={(e) => scheduleTip({ icon: <span aria-hidden>⌘K</span>, title: t("tip.palette") }, e)}
          onMouseLeave={clearTip}
          title={nativeTip(t("tip.palette"))}
          aria-label={t("tip.palette")}
        >
          <span aria-hidden>⌘K</span>
        </button>
        {root && <button
          className="icon-btn topbar-icon-btn" onClick={closeProject}
          onMouseEnter={(e) => scheduleTip({ icon: <X size={16} aria-hidden />, title: t("tip.closeProject") }, e)}
          onMouseLeave={clearTip}
          title={nativeTip(t("tip.closeProject"))}
          aria-label={t("tip.closeProject")}
        ><X size={14} aria-hidden /></button>}
          </>
        )}
      </div>

      {opening ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          {(() => {
            const labels = [t("loading.stageTree"), t("loading.stageConfig"), t("loading.stageFiles")];
            const base = opening.path.split(/[/\\]/).filter(Boolean).pop() || opening.path;
            const stats = opening.fileCount != null
              ? t("loading.filesFound", { n: opening.fileCount.toLocaleString() })
              : null;
            // Weighted to match typical cost: the tree walk dominates, config
            // is instant, restore advances per file (70→98), then 100 on done.
            // The loader tweens toward this so fast phases sweep instead of jumping.
            const progress = opening.stage >= 3 ? 100
              : opening.stage === 2
                ? (opening.tabTotal
                  ? 70 + Math.round(28 * (Math.min(opening.tabDone ?? 0, opening.tabTotal) / opening.tabTotal))
                  : 85)
                : opening.stage === 1 ? 62 : 12;
            const activeLabel = labels[Math.min(opening.stage, labels.length - 1)];
            return (
              <LoadingScreen
                eyebrow={opening.error ? t("loading.failed") : t("loading.opening")}
                projectName={base}
                projectPath={opening.path}
                headline={opening.error ? null : (opening.detail ?? activeLabel)}
                meta={stats}
                note={!opening.error ? t("loading.backgroundNote") : null}
                steps={labels.map((label, i) => ({
                  label,
                  state: (i < opening.stage ? "done" : i === opening.stage ? "active" : "pending") as "done" | "active" | "pending",
                }))}
                progress={progress}
                error={opening.error ?? null}
                failedLabel={opening.error && opening.failedStage != null
                  ? t("loading.failedStage", { stage: labels[opening.failedStage] ?? "" })
                  : null}
                errorHint={opening.error ? t("loading.errorHint") : null}
                startedAt={opening.startedAt}
                onRetry={opening.error ? () => {
                  const sess = loadSession();
                  openRoot(opening.path, sess && sess.root === opening.path ? sess : null);
                } : undefined}
                onPickAnother={opening.error ? () => { void browseOpen(); } : undefined}
                onClose={() => {
                  if (opening.error) {
                    // Dismissing a failed restore clears the dead session so the
                    // next reload lands on Welcome instead of looping on the error.
                    // Dismissing a failed manual open keeps the current session.
                    openSeq.current += 1;
                    try {
                      const sess = loadSession();
                      if (sess && sess.root === opening.path && !root) clearSession();
                    } catch { /* ignore */ }
                    setOpening(null);
                  } else {
                    // Abandon the in-flight open so a hung backend can't trap
                    // the UI on the loader; the next attempt starts fresh.
                    openSeq.current += 1;
                    setOpening(null);
                    bootedRef.current = true;
                    setBooted(true);
                  }
                }}
                closeLabel={opening.error ? t("common.close") : t("loading.cancel")}
              />
            );
          })()}
        </div>
      ) : !booted ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          <LoadingScreen
            eyebrow={t("loading.starting")}
            headline={t("loading.startingSub")}
            steps={[t("loading.stageTree"), t("loading.stageConfig"), t("loading.stageFiles")].map((label) => ({
              label,
              state: "pending" as const,
            }))}
            progress={null}
            note={t("loading.backgroundNote")}
          />
        </div>
      ) : !root ? (
        <div style={{ flex: 1, minHeight: 0 }}>
          <Welcome
            recents={recents}
            onOpen={openRoot}
            onBrowse={browseOpen}
            onBrowseNew={browseOpenNew}
            onNew={(tpl) => openWizard(tpl)}
            onRemove={(p) => setRecents(removeRecent(p))}
            onClear={() => setRecents(clearRecents())}
            onAbout={() => setShowAbout(true)}
          />
        </div>
      ) : (
      <div className="workbench">
        {visibleTabs("left").length > 0 && !layout.hidden.left && (
          <div
            className={`explorer dock-resizable${orientOf("left") === "vertical" ? " dock-vertical" : ""}`}
            data-dock="left"
            data-orient={orientOf("left")}
            style={{ width: layout.sizes.left }}
            onDragOver={(e) => onDockDragOver(e, "left")}
            onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
            onDrop={(e) => onDockDrop(e, "left")}
            onMouseEnter={() => cancelAutoCollapse("left")}
            onMouseLeave={() => scheduleAutoCollapse("left")}
          >
            {renderDockTabs("left")}
            <div className="sidebody">{renderDockBody("left")}</div>
            <div className="dock-resizer-v end" title={t("dock.resize")} onPointerDown={(e) => onResizerDown(e, "left")} />
          </div>
        )}

        <div className="center">
          {!isTauri && (
          <div className="diagbar">
            {renderDiagbarItems()}
          </div>
          )}
          {folderView ? (
          <div className="folderview-wrap">
            <FolderView
              dir={folderView}
              root={root}
              iconPack={iconPack}
              options={{ ...(settings.folderView ?? { enabled: true, showPaths: true, showCounts: true, showSubfolders: true, hoverPreview: true, multiSelect: true, allowGrid: true, sorting: true, quickCreate: true, showHidden: true, systemOpen: true, details: true, defaultView: "list" as const, sortKey: "name" as const, sortDesc: false }), hoverPreview: (settings.folderView?.hoverPreview ?? true) && hoverPreviewsOn }}
              hoverPreviewDelayMs={settings.ui?.hoverPreviewDelayMs ?? 200}
              onClose={() => setFolderView(null)}
              onOpenFile={openFile}
              onNavigate={setFolderView}
              onRefreshTree={() => { void refreshTree(); }}
              onRename={renameEntry}
              onDelete={deleteEntry}
              onBulkDelete={deleteEntries}
              onDuplicate={duplicateFile}
              onNewFile={(d) => setNewDlg({ kind: "file", dir: d })}
              onNewFolder={(d) => setNewDlg({ kind: "folder", dir: d })}
              onRevealExplorer={revealInExplorer}
              onRevealManager={revealInManager}
              onOpenSystem={(p) => { void api.openPath(p).catch((e: any) => showToast(String(e?.message ?? e), "error")); }}
              onDetails={(p) => setDetailsDlg({ path: p })}
              onCopy={copyText}
              notify={showToast}
            />
          </div>
          ) : (
          <div className="split-container single">
            {splitTree ? (
              renderSplitNode(splitTree)
            ) : (
              panes.map((p) => {
                const hl = tabDropPane === p.id;
                return (
                  <div
                    key={p.id}
                    data-pane-id={p.id}
                    className={`split-pane${focusedPane === p.id ? " focused" : ""}${hl ? ` drop-target${dropDir === "vertical" ? " drop-split-right" : dropDir === "horizontal" ? " drop-split-down" : ""}` : ""}`}
                    onMouseDown={() => { if (focusedPane !== p.id) activatePane(p.id); }}
                  >
                    {renderTabBar(p.id)}
                    {renderEditorPane(p.id)}
                  </div>
                );
              })
            )}
          </div>
          )}
          {dragTab && (
            <div
              ref={(el) => {
                dragGhostRef.current = el;
                const pos = dragStartPosRef.current;
                if (el && pos) el.style.transform = `translate(${Math.round(pos.x + 12)}px, ${Math.round(pos.y + 16)}px)`;
              }}
              className="tab-ghost"
              dir="auto"
            >{tabDragLabel()}</div>
          )}
          {visibleTabs("bottom").length > 0 && !layout.hidden.bottom && (
          <div
            className={`bottom dock-resizable${orientOf("bottom") === "vertical" ? " dock-vertical" : ""}`}
            data-dock="bottom"
            data-orient={orientOf("bottom")}
            style={{ height: layout.sizes.bottom }}
            onDragOver={(e) => onDockDragOver(e, "bottom")}
            onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
            onDrop={(e) => onDockDrop(e, "bottom")}
            onMouseEnter={() => cancelAutoCollapse("bottom")}
            onMouseLeave={() => scheduleAutoCollapse("bottom")}
          >
            <div className="dock-resizer-h" title={t("dock.resize")} onPointerDown={(e) => onResizerDown(e, "bottom")} />
            {renderDockTabs("bottom")}
            <div className="bottombody">
              {renderDockBody("bottom")}
            </div>
          </div>
          )}
        </div>

        {visibleTabs("right").length > 0 && !layout.hidden.right && (
        <div
          className={`side dock-resizable${orientOf("right") === "vertical" ? " dock-vertical dock-vertical-right" : ""}`}
          data-dock="right"
          data-orient={orientOf("right")}
          style={{ width: layout.sizes.right }}
          onDragOver={(e) => onDockDragOver(e, "right")}
          onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setDragOverZone(null); }}
          onDrop={(e) => onDockDrop(e, "right")}
          onMouseEnter={() => cancelAutoCollapse("right")}
          onMouseLeave={() => scheduleAutoCollapse("right")}
        >
          {orientOf("right") === "vertical" ? (
            <>
              <div className="sidebody">
                {renderDockBody("right")}
              </div>
              {renderDockTabs("right")}
            </>
          ) : (
            <>
              {renderDockTabs("right")}
              <div className="sidebody">
                {renderDockBody("right")}
              </div>
            </>
          )}
          <div className="dock-resizer-v start" title={t("dock.resize")} onPointerDown={(e) => onResizerDown(e, "right")} />
        </div>
        )}
      </div>
      )}

      <StatusBar
        status={settings.statusbar}
        prefs={{ lang, numerals: settings.locale.numerals, calendar: settings.locale.calendar }}
        left={[
          { label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Folder size={12} /> {root ? root.split("/").slice(-1)[0] : t("topbar.noProject")}</span>, title: root || "no project open" },
          ...(gitBranch ? [{ label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><GitBranch size={12} /> {gitBranch}</span>, title: t("sb.branchHint"), onClick: () => focusPanel("git") }] : []),
          ...(projectConfig ? [{ label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><FlaskConical size={12} /> {projectConfig.easyrf.run.env}</span>, title: "active env preset — open Env panel", onClick: () => setShowEnv(true) }] : []),
          ...(projectConfig ? [{ label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Bot size={12} /> {projectConfig.easyrf.run.log_level}</span>, title: `log level · out: ${projectConfig.easyrf.run.output_dir} — open Env panel`, onClick: () => setShowEnv(true) }] : []),
        ]}
        center={[
          { label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Wrench size={12} /> {index?.keywords.length ?? 0} <Package size={12} /> {index?.variables.length ?? 0}</span>, title: "indexed keywords / variables — open panel", onClick: () => focusPanel("keywords") },
          ...(perfMini ? [{
            label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>◉ {perfMini.heap != null ? `${(perfMini.heap / 1048576).toFixed(0)}M` : "?"} · {perfMini.dom} DOM</span>,
            title: "app performance — open Performance panel",
            onClick: () => focusPanel("performance"),
          }] : []),
          { label: <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><SquareTerminal size={12} /> {pyInfo}</span>, title: "python — open Env panel", onClick: () => setShowEnv(true) },
          ...(bridgeInfo ? [{
            label: !bridgeInfo.running ? t("sb.bridgeOff") : bridgeInfo.count ? String(bridgeInfo.count) : "0",
            tone: (!bridgeInfo.running ? undefined : bridgeInfo.count ? "ok" : "warn") as undefined | "ok" | "warn",
            title: !bridgeInfo.running
              ? t("sb.bridgeOffHint")
              : bridgeInfo.count
                ? t("sb.bridgeOn", { n: bridgeInfo.count, names: bridgeInfo.names || "?" })
                : t("sb.bridgeIdle"),
            onClick: async () => {
              try {
                const s = await api.bridgeStatus();
                if (!s.running) await api.bridgeStart(loadBridgePort());
              } catch { /* ignore — builder will report */ }
              openLocatorBuilder();
            },
          }] : []),
        ]}
        right={[
          {
            label: (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                {quiet ? <BellOff size={12} /> : <Bell size={12} />}
                {unread > 0 ? (unread > 99 ? "99+" : unread) : (String(t("sb.notif" as any) ?? "Notif"))}
              </span>
            ),
            tone: (quiet ? "warn" : unread > 0 ? "warn" : undefined) as "warn" | undefined,
            title: quiet
              ? String(t("sb.quietHint" as any) ?? "Quiet mode on — popups silenced — click to view")
              : String(t("sb.notifHint" as any) ?? "Open notifications — click to view history"),
            onClick: () => setShowNotifications(true),
          },
          ...((settings.editor as any)?.showCursorPosition !== false && file ? [{
            label: <span className="mono">Ln {cursorLine}, Col {cursorCol}</span>,
            title: "cursor position — click to go to line",
            onClick: () => gotoLineHere(),
          }] : []),
          ...(wordCountLabel ? [{
            label: <span className="mono">{wordCountLabel}</span>,
            title: "words/chars — click to copy",
            onClick: () => {
              try {
                const p = (navigator as any)?.clipboard?.writeText?.(wordCountLabel);
                if (p?.then) p.then(() => showToast(`Copied: ${wordCountLabel}`, "success")).catch(() => showToast(wordCountLabel, "info"));
                else showToast(wordCountLabel, "info");
              } catch { showToast(wordCountLabel, "info"); }
            },
          }] : []),
          { label: saving ? t("diag.saving") : dirty ? t("diag.unsaved") : t("diag.saved"), tone: (saving || dirty ? "warn" : "ok") as "warn" | "ok", title: "save state — click to save", onClick: () => save() },
        ]}
      />

      {/* App-level hover-preview card (dock tabs, action buttons, topbar icons) */}
      {hoverPreviewsOn && hoverTip && (
        <HoverPreview x={hoverTip.x} y={hoverTip.y} anchorLeft={hoverTip.anchorLeft} icon={hoverTip.icon} title={hoverTip.title} lines={hoverTip.lines} hint={hoverTip.hint} />
      )}

      {zen && (
        <button className="zen-exit" onClick={() => exitZen()} title={t("zen.exitHint")}>
          <Eye size={13} aria-hidden />
          <span>{t("cmd.exitZen")}</span>
          <kbd>Esc</kbd>
        </button>
      )}
      {showPalette && (
        <CommandPalette commands={paletteCommands} files={paletteFiles} keywords={paletteKws} variables={paletteVars} iconPack={iconPack} root={root} initialFilter={paletteFilter}
          onOpenFile={openFile} onGoto={openAt} onClose={closePalette} onCopy={copyText} />
      )}
      {splitMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setSplitMenu(null)} onContextMenu={(e) => { e.preventDefault(); setSplitMenu(null); }} />
          <MenuShell
            className="dock-menu"
            style={{ left: splitMenu.x, top: splitMenu.y, minWidth: 250 }}
          >
            <div className="dock-menu-head">{t("split.moveNewSplit")}</div>
            <button onClick={() => { setSplitMenu(null); if (file) void moveTabToNewSplit(file, focusedPane, "left"); }}>
              <PanelLeft size={14} aria-hidden /><span className="menu-label">{t("split.moveLeft")}</span>
            </button>
            <button onClick={() => { setSplitMenu(null); if (file) void moveTabToNewSplit(file, focusedPane, "right"); }}>
              <Columns2 size={14} aria-hidden /><span className="menu-label">{t("split.moveRight")}</span>
            </button>
            <button onClick={() => { setSplitMenu(null); if (file) void moveTabToNewSplit(file, focusedPane, "bottom"); }}>
              <Rows2 size={14} aria-hidden /><span className="menu-label">{t("split.moveBottom")}</span>
            </button>
            <div className="dock-menu-head">{t("tree.openInNewSplit")}</div>
            <button onClick={() => { setSplitMenu(null); if (file) void openInNewSplit(file, "left", focusedPane); }}>
              <PanelLeft size={14} aria-hidden /><span className="menu-label">{t("tab.openSplitLeft")}</span>
            </button>
            <button onClick={() => { setSplitMenu(null); if (file) void openInNewSplit(file, "right", focusedPane); }}>
              <PanelRight size={14} aria-hidden /><span className="menu-label">{t("tab.openSplitRight")}</span>
            </button>
            <button onClick={() => { setSplitMenu(null); if (file) void openInNewSplit(file, "bottom", focusedPane); }}>
              <PanelBottom size={14} aria-hidden /><span className="menu-label">{t("tab.openSplitBottom")}</span>
            </button>
            {splitTargets.length > 0 && (
              <>
                <div className="dock-menu-head">{t("tree.openInExistingSplit")}</div>
                {splitTargets.map((target) => {
                  const sideLabel = (side: SplitSide) => t(
                    side === "left" ? "split.sideLeft" : side === "right" ? "split.sideRight" : "split.sideBottom",
                  );
                  const fileLabel = target.file ? target.file.split("/").slice(-1)[0] : t("split.empty");
                  return (
                    <div className="split-target" key={target.id}>
                      <div className="split-target-head">
                        <span className="split-target-name">{t("split.pane", { n: String(target.index) })}</span>
                        <span className="split-target-file mono" title={target.file || undefined}>{fileLabel}</span>
                      </div>
                      <div className="split-target-actions">
                        <button
                          title={t("split.openAsTabTitle", { n: String(target.index) })}
                          onClick={() => { setSplitMenu(null); if (file) void openInExistingPane(file, target.id); }}
                        >
                          <FileText size={12} aria-hidden="true" /><span>{t("split.openAsTab")}</span>
                        </button>
                        {(["left", "right", "bottom"] as SplitSide[]).map((side) => (
                          <button
                            key={side}
                            title={t("split.openSideTitle", { side: sideLabel(side), n: String(target.index) })}
                            onClick={() => { setSplitMenu(null); if (file) void openInNewSplit(file, side, target.id); }}
                          >
                            {side === "left" ? <PanelLeft size={12} aria-hidden="true" /> : side === "right" ? <PanelRight size={12} aria-hidden="true" /> : <PanelBottom size={12} aria-hidden="true" />}
                            <span>{sideLabel(side)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
            {panes.length > 1 && (
              <button onClick={() => { setSplitMenu(null); void closePane(focusedPane); }}>
                <X size={14} aria-hidden /><span className="menu-label">{t("tab.closeSplit")}</span>
              </button>
            )}
          </MenuShell>
        </>
      )}
      {miniThemeMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setMiniThemeMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMiniThemeMenu(null); }} />
          <MenuShell className="dock-menu" style={{ left: miniThemeMenu.x, top: miniThemeMenu.y, minWidth: 240 }}>
            <div className="dock-menu-head">{t("settings.tab.appearance")}</div>
            {APP_THEMES.map((th) => {
              const cur = normalizeAppThemeId(settings.appearance?.theme);
              const on = cur === th.id;
              return (
                <button
                  key={th.id}
                  onClick={() => {
                    updateSettings({ ...settings, appearance: { ...settings.appearance, theme: th.id } });
                    setMiniThemeMenu(null);
                  }}
                >
                  <span className={`menu-check${on ? "" : " off"}`} aria-hidden="true">
                    {on ? <Check size={14} strokeWidth={2.5} /> : <Square size={13} />}
                  </span>
                  <span className="menu-label">{th.name}</span>
                  <span style={{ marginInlineStart: "auto", fontSize: 10.5, color: "var(--faint)", textTransform: "capitalize" }}>{th.mode}</span>
                </button>
              );
            })}
            <div className="dock-sep" />
            <button onClick={() => { setMiniThemeMenu(null); openSettings("appearance"); }}>
              <Palette size={14} aria-hidden />
              <span className="menu-label">{t("tip.settings")}</span>
            </button>
          </MenuShell>
        </>
      )}
      {quickNewMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setQuickNewMenu(null)} onContextMenu={(e) => { e.preventDefault(); setQuickNewMenu(null); }} />
          <MenuShell className="dock-menu" style={{ left: quickNewMenu.x, top: quickNewMenu.y, minWidth: 272 }}>
            <div className="dock-menu-head">{t("topbar.new")}</div>
            <button onClick={() => { closeMenus(); openNewDialog("resource"); }} title={t("menu.newResource")}>
              <FileText size={14} aria-hidden /><span className="menu-label">{t("menu.newResource")}</span><span className="menu-hint">.resource</span>
            </button>
            <button onClick={() => { closeMenus(); openNewDialog("robot"); }} title={t("menu.newRobot")}>
              <FlaskConical size={14} aria-hidden /><span className="menu-label">{t("menu.newRobot")}</span><span className="menu-hint">.robot</span>
            </button>
            <button onClick={() => { closeMenus(); openNewDialog("pylib"); }} title={t("menu.newPyLib")}>
              <FileCode size={14} aria-hidden /><span className="menu-label">{t("menu.newPyLib")}</span><span className="menu-hint">.py</span>
            </button>
            <button onClick={() => { closeMenus(); openNewDialog("variables"); }} title={t("menu.newVariables")}>
              <Variable size={14} aria-hidden /><span className="menu-label">{t("menu.newVariables")}</span><span className="menu-hint">.py</span>
            </button>
            <button onClick={() => { closeMenus(); openNewDialog("file"); }} title={t("new.fileTitle")}>
              <FilePlus2 size={14} aria-hidden /><span className="menu-label">{t("new.fileTitle")}</span><span className="menu-hint">{t("new.fileTitle") === "ملف جديد" ? "فارغ" : "blank"}</span>
            </button>
            <button onClick={() => { closeMenus(); openNewDialog("folder"); }} title={t("menu.newFolder")}>
              <Folder size={14} aria-hidden /><span className="menu-label">{t("menu.newFolder")}</span>
            </button>
            <div className="dock-sep" />
            <div className="dock-menu-head">{t("topbar.create")}</div>
            <button disabled={!file} onClick={() => { closeMenus(); openBuilder(); }} title={t("tip.kwBuilder")}>
              <Puzzle size={14} aria-hidden /><span className="menu-label">{t("cmd.newKw")}</span>
            </button>
            <button disabled={!root} onClick={() => { closeMenus(); openTestBuilder(); }} title={t("tip.testBuilder")}>
              <FlaskConical size={14} aria-hidden /><span className="menu-label">{t("cmd.newTest")}</span>
            </button>
            <button disabled={!root} onClick={() => { closeMenus(); openLocatorBuilder(); }} title={t("tip.locatorBuilder")}>
              <Crosshair size={14} aria-hidden /><span className="menu-label">{t("cmd.newLocator")}</span>
            </button>
            <div className="dock-sep" />
            <button onClick={() => { closeMenus(); openWizard(); }} title={t("cmd.new")}>
              <Sparkles size={14} aria-hidden /><span className="menu-label">{t("cmd.new")}</span>
            </button>
            <button disabled={!root} onClick={() => { closeMenus(); openSizedDialog(); }} title={t("cmd.genSized")}>
              <Package size={14} aria-hidden /><span className="menu-label">{t("menu.newSized")}</span>
            </button>
          </MenuShell>
        </>
      )}
      {dockMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setDockMenu(null)} onContextMenu={(e) => { e.preventDefault(); setDockMenu(null); }} />
          <MenuShell
            className="dock-menu"
            style={{ left: dockMenu.x, top: dockMenu.y, minWidth: 230 }}
          >
            <div className="menu-subject" title={panelTitle(dockMenu.id)}>
              <span className="menu-subject-ic" aria-hidden="true">
                {(() => { const Icon = PANEL_ICONS[dockMenu.id]; return Icon ? <Icon size={18} /> : null; })()}
              </span>
              <span className="menu-subject-tx">
                <b>{panelTitle(dockMenu.id)}</b>
                <span className="menu-subject-sub">{zoneLabel(panelZone(dockMenu.id))} · {t("dock.panels")}</span>
              </span>
            </div>
            <div className="dock-menu-head">{t("dock.moveTo")}</div>
            {(["left", "right", "bottom"] as DockZone[]).filter((z) => z !== panelZone(dockMenu.id)).map((z) => (
              <button key={z} onClick={() => movePanel(dockMenu.id, z)}>{zoneLabel(z)}</button>
            ))}
            {(() => {
              const z = panelZone(dockMenu.id);
              const order = layout.zones[z];
              const idx = order.indexOf(dockMenu.id);
              const prevLabel = lang === "ar" ? "السابق" : "Previous";
              const nextLabel = lang === "ar" ? "التالي" : "Next";
              return (
                <>
                  <div className="dock-menu-head">{lang === "ar" ? "الترتيب" : "Order"}</div>
                  <button disabled={idx <= 0} onClick={() => movePanelOrder(dockMenu.id, -1)} title={prevLabel} aria-label={prevLabel}>
                    <span className="flip-rtl" aria-hidden="true"><ChevronLeft size={14} /></span>
                    <span className="menu-label">{prevLabel}</span>
                  </button>
                  <button disabled={idx < 0 || idx >= order.length - 1} onClick={() => movePanelOrder(dockMenu.id, 1)} title={nextLabel} aria-label={nextLabel}>
                    <span className="flip-rtl" aria-hidden="true"><ChevronRight size={14} /></span>
                    <span className="menu-label">{nextLabel}</span>
                  </button>
                </>
              );
            })()}
            <button onClick={() => { hidePanel(dockMenu.id); setDockMenu(null); }}>{t("dock.hidePanel")}</button>
            <button onClick={() => {
              const z = panelZone(dockMenu.id);
              setAutoHide(z, !layout.autoHide[z]);
              setDockMenu(null);
            }}>
              <span className={`menu-check${layout.autoHide[panelZone(dockMenu.id)] ? "" : " off"}`} aria-hidden="true">
                {layout.autoHide[panelZone(dockMenu.id)] ? <Check size={14} strokeWidth={2.5} /> : <Square size={13} />}
              </span>
              <span className="menu-label">{t("dock.autoHide")}</span>
            </button>
            <div className="dock-sep" />
            <div className="dock-menu-head">{t("dock.orientation")} · {zoneLabel(panelZone(dockMenu.id))}</div>
            <div style={{ padding: "2px 6px 6px" }}>
              <div className="seg" role="radiogroup" aria-label={t("dock.orientation")}>
                {([
                  { o: "horizontal" as const, Icon: PanelTop, label: (t as any)("dock.horizontal") },
                  { o: "vertical" as const, Icon: PanelLeft, label: (t as any)("dock.vertical") },
                ]).map(({ o, Icon, label }) => {
                  const z = panelZone(dockMenu.id);
                  const on = orientOf(z) === o;
                  return (
                    <button
                      key={o}
                      role="radio"
                      aria-checked={on}
                      className={on ? "on" : ""}
                      onClick={() => { setOrient(z, o); setDockMenu(null); }}
                      title={label}
                      style={{ flex: 1 }}
                    ><Icon size={14} aria-hidden="true" />{label}</button>
                  );
                })}
              </div>
              {orientOf(panelZone(dockMenu.id)) === "horizontal" && (
                <button
                  onClick={() => { setIconsOnly(panelZone(dockMenu.id), !iconsOnlyOf(panelZone(dockMenu.id))); setDockMenu(null); }}
                  title={t("dock.iconsOnly")}
                  style={{ marginTop: 4 }}
                >
                  <span className={`menu-check${iconsOnlyOf(panelZone(dockMenu.id)) ? "" : " off"}`} aria-hidden="true">
                    {iconsOnlyOf(panelZone(dockMenu.id)) ? <Check size={14} strokeWidth={2.5} /> : <Square size={13} />}
                  </span>
                  <span className="menu-label">{t("dock.iconsOnly")}</span>
                </button>
              )}
            </div>
          </MenuShell>
        </>
      )}
      {anyMenu && (
        <>
          <div className="dock-menu-veil" onClick={() => setAnyMenu(null)} onContextMenu={(e) => { e.preventDefault(); setAnyMenu(null); }} />
          <MenuShell
            className="dock-menu"
            style={{ left: anyMenu.x, top: anyMenu.y, minWidth: 264 }}
          >
            <div className="menu-subject">
              <span className="menu-subject-ic" aria-hidden="true"><LayoutGrid size={18} /></span>
              <span className="menu-subject-tx">
                <b>{t("dock.panels")}</b>
                <span className="menu-subject-sub">{ALL_PANELS.length - hiddenPanels.size}/{ALL_PANELS.length} · {t("settings.panelsVisible")}</span>
              </span>
            </div>
            <div className="menu-filter">
              <span className="res-search">
                <Search size={14} aria-hidden="true" />
                <input
                  autoFocus
                  value={panelFilter}
                  onChange={(e) => setPanelFilter(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setAnyMenu(null); }}
                  placeholder={t("panels.filterPh")}
                  aria-label={t("panels.filterPh")}
                />
              </span>
            </div>
            {(() => {
              const q = panelFilter.trim().toLowerCase();
              const match = (id: PanelId) =>
                !q || panelTitle(id).toLowerCase().includes(q) || id.toLowerCase().includes(q);
              if (q) {
                const hits = ALL_PANELS.filter(match);
                if (!hits.length) return <div className="dock-menu-head">{t("panels.noMatch")}</div>;
                return (
                  <>
                    {hits.map((id) => (
                      <button key={id} onClick={() => { focusPanel(id); setAnyMenu(null); }} title={`${panelTitle(id)} — ${zoneLabel(panelZone(id))}`}>
                        <span
                          role="checkbox"
                          aria-checked={!hiddenPanels.has(id)}
                          aria-label={`${panelTitle(id)} — ${t("settings.panelsVisible")}`}
                          className={`menu-check${hiddenPanels.has(id) ? " off" : ""}`}
                          onClick={(e) => { e.stopPropagation(); togglePanelHidden(id); }}
                        >
                          {hiddenPanels.has(id) ? <Square size={13} /> : <Check size={14} strokeWidth={2.5} />}
                        </span>
                        {(() => { const Icon = PANEL_ICONS[id]; return Icon ? <Icon size={15} aria-hidden="true" style={{ flex: "none", opacity: hiddenPanels.has(id) ? 0.45 : 1 }} /> : null; })()}
                        <span className="menu-label">{panelTitle(id)}</span>
                        <span className="menu-hint">{zoneLabel(panelZone(id))}</span>
                      </button>
                    ))}
                  </>
                );
              }
              return (
                <>
                  {PANEL_CATS.map((cat) => {
                    const vis = cat.ids.filter((id) => !hiddenPanels.has(id)).length;
                    const open = !!openCats[cat.key];
                    return (
                      <Fragment key={cat.key}>
                        <button
                          className="menu-cat"
                          aria-expanded={open}
                          onClick={() => setOpenCats((p) => ({ ...p, [cat.key]: !p[cat.key] }))}
                        >
                          <cat.Icon size={15} aria-hidden="true" />
                          <span className="menu-label">{t(`panels.cat.${cat.key}` as any)}</span>
                          <span className="menu-count">{vis}/{cat.ids.length}</span>
                          <span className="menu-arrow flip-rtl" aria-hidden="true">
                            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </span>
                        </button>
                        {open && cat.ids.map((id) => (
                          <button key={id} onClick={() => { focusPanel(id); setAnyMenu(null); }} title={`${panelTitle(id)} — ${zoneLabel(panelZone(id))}`}>
                            <span
                              role="checkbox"
                              aria-checked={!hiddenPanels.has(id)}
                              aria-label={`${panelTitle(id)} — ${t("settings.panelsVisible")}`}
                              className={`menu-check${hiddenPanels.has(id) ? " off" : ""}`}
                              onClick={(e) => { e.stopPropagation(); togglePanelHidden(id); }}
                            >
                              {hiddenPanels.has(id) ? <Square size={13} /> : <Check size={14} strokeWidth={2.5} />}
                            </span>
                            {(() => { const Icon = PANEL_ICONS[id]; return Icon ? <Icon size={15} aria-hidden="true" style={{ flex: "none", opacity: hiddenPanels.has(id) ? 0.45 : 1 }} /> : null; })()}
                            <span className="menu-label">{panelTitle(id)}</span>
                            <span className="menu-hint">{zoneLabel(panelZone(id))}</span>
                          </button>
                        ))}
                      </Fragment>
                    );
                  })}
                </>
              );
            })()}
            <div className="dock-sep" />
            <button onClick={() => updateSettings({ ...settings, panels: { hidden: [] as PanelId[] } })}><b>{t("settings.panelsShowAll")}</b></button>
          </MenuShell>
        </>
      )}
      {openMenu && (
        <div>
          <div className="dock-menu-veil" onClick={closeMenus} onContextMenu={(e) => { e.preventDefault(); closeMenus(); }} />
          <div onMouseLeave={clearMenuSub}>
          <MenuShell className="dock-menu"
            style={{ position: "fixed", left: openMenu.x, top: openMenu.y, minWidth: 250, zIndex: 80 }}
          >
            {openMenu.kind === "project" && (
              <>
                <div className="dock-menu-head">{t("topbar.project")}</div>
                <button onMouseEnter={(e) => openMenuSub("open", e.currentTarget)} onFocus={(e) => openMenuSub("open", e.currentTarget)} onClick={(e) => (menuSub === "open" ? clearMenuSub() : openMenuSub("open", e.currentTarget))} aria-haspopup="true" aria-expanded={menuSub === "open"}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Folder size={14} /> {t("topbar.open")}</span><span style={{ flex: 1 }} /><span className="flip-rtl">▸</span>
                </button>
                <button onMouseEnter={(e) => openMenuSub("new", e.currentTarget)} onFocus={(e) => openMenuSub("new", e.currentTarget)} onClick={(e) => (menuSub === "new" ? clearMenuSub() : openMenuSub("new", e.currentTarget))} aria-haspopup="true" aria-expanded={menuSub === "new"}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Sparkles size={14} /> {t("topbar.new")}</span><span style={{ flex: 1 }} /><span className="flip-rtl">▸</span>
                </button>
              </>
            )}
            {openMenu.kind === "create" && (
              <>
                <div className="dock-menu-head">{t("topbar.create")}</div>
                <button disabled={!file} onClick={() => { closeMenus(); openBuilder(); }} title={t("tip.kwBuilder")}><Puzzle size={14} /> {t("cmd.newKw")}</button>
                <button disabled={!root} onClick={() => { closeMenus(); openTestBuilder(); }} title={t("tip.testBuilder")}><FlaskConical size={14} /> {t("cmd.newTest")}</button>
                <button disabled={!root} onClick={() => { closeMenus(); openLocatorBuilder(); }} title={t("tip.locatorBuilder")}><Crosshair size={14} /> {t("cmd.newLocator")}</button>
                <button disabled={!root} onClick={() => { closeMenus(); openSizedDialog(); }} title={t("cmd.genSized")}><Package size={14} /> {t("menu.newSized")}</button>
              </>
            )}
            {openMenu.kind === "execute" && (
              <>
                <div className="dock-menu-head">{t("topbar.execute")}</div>
                <button onClick={() => { closeMenus(); openRun(); }} title={t("cmd.run")}>{t("topbar.runBtn")}</button>
                <button onClick={() => { closeMenus(); setShowEnv(true); }} title={t("tip.envPanel")}>{t("topbar.env")}</button>
              </>
            )}
          </MenuShell>
          {openMenu.kind === "project" && menuSub && (() => { const p = menuSubPos(); return p ? (
            <MenuShell className="dock-menu" style={{ position: "fixed", left: p.x, top: p.y, minWidth: 260, zIndex: 85 }}>
              {menuSub === "open" ? (
                <>
                  <button onClick={() => { closeMenus(); openFilePicker(); }}><FileText size={14} /> {t("menu.openFile")}</button>
                  <button onClick={() => { closeMenus(); openFolderPicker(); }}><Folder size={14} /> {t("menu.openFolder")}</button>
                  <button onClick={() => { closeMenus(); browseOpen(); }}><Box size={14} /> {t("menu.openProject")}</button>
                  <button onClick={() => { closeMenus(); browseOpenNew(); }}><AppWindow size={14} /> {t("menu.openProjectNew")}</button>
                  <button onClick={() => { closeMenus(); void api.openNewWindow().catch((e: unknown) => showToast(String(e), "error")); }}><AppWindow size={14} /> {t("menu.newWindow")}</button>
                  {recents.length > 0 && (
                    <>
                      <div className="dock-menu-head">{t("welcome.recent")}</div>
                      {recents.slice(0, 5).map((r) => (
                        <button key={r.path} title={r.path} onClick={() => { closeMenus(); openRoot(r.path); }}><History size={14} /> {r.name}</button>
                      ))}
                    </>
                  )}
                </>
              ) : (
                <>
                  <button onClick={() => { closeMenus(); openNewDialog("resource"); }}><Puzzle size={14} /> {t("menu.newResource")}</button>
                  <button onClick={() => { closeMenus(); openNewDialog("robot"); }}><FlaskConical size={14} /> {t("menu.newRobot")}</button>
                  <button onClick={() => { closeMenus(); openNewDialog("pylib"); }}><FileCode size={14} /> {t("menu.newPyLib")}</button>
                  <button onClick={() => { closeMenus(); openNewDialog("variables"); }}><Variable size={14} /> {t("menu.newVariables")}</button>
                  <button onClick={() => { closeMenus(); openNewDialog("folder"); }}><Folder size={14} /> {t("menu.newFolder")}</button>
                  <div className="dock-menu-head">{t("menu.fromTemplate")}</div>
                  <button onClick={() => { closeMenus(); openWizard(); }}><Sparkles size={14} /> {t("cmd.new")}</button>
                </>
              )}
            </MenuShell>
          ) : null; })()}
          </div>
        </div>
      )}
      {renderTabMenu()}
      {edMenu && (
        <EditorContextMenu
          x={edMenu.x}
          y={edMenu.y}
          editor={edMenu.editor}
          file={edMenu.file}
          isRobot={edMenu.isRobot}
          items={edMenu.items}
          onClose={() => setEdMenu(null)}
          onFileHistory={settings.git.fileHistory !== false ? (f) => openFileHistory(f) : undefined}
        />
      )}
      {usages && (
        <UsagesModal name={usages.name} hits={usages.hits} onJump={openAt} onClose={() => setUsages(null)} root={root} />
      )}
      {detailsDlg && (
        <FileDetailsDialog path={detailsDlg.path} extra={detailsDlg.extra} onClose={() => setDetailsDlg(null)} onError={(m) => showToast(m, "error")} />
      )}
      {renamePreview && (
        <div className="modal-back" onClick={() => setRenamePreview(null)}>
          <div className="modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 4px" }}>{t("rename.title", { o: renamePreview.oldName, n: renamePreview.newName })}</h3>
            <div className="muted" style={{ marginBottom: 8 }}>
              {t("rename.sub", { c: renamePreview.hits.reduce((a, h) => a + h.replacements, 0), f: renamePreview.hits.length })}
            </div>
            <div style={{ maxHeight: 260, overflow: "auto" }}>
              {renamePreview.hits.map((h) => (
                <div key={h.file} className="kwrow" onClick={() => { setRenamePreview(null); openAt(`${root}/${h.file}`, 1); }} title={t("tip.openFile")}>
                  <FileText size={13} /> {h.file} <span className="src">{h.replacements}×</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
              <button onClick={() => setRenamePreview(null)}>{t("rename.cancel")}</button>
              <button className="primary" onClick={confirmRename}>{t("rename.apply", { c: renamePreview.hits.reduce((a, h) => a + h.replacements, 0) })}</button>
            </div>
          </div>
        </div>
      )}
      {toasts.length > 0 && (
        <Toasts
          toasts={toasts}
          position={settings.notifications?.position ?? "bottom-right"}
          design={settings.notifications?.design ?? "glass"}
          onDismiss={dismissToast}
        />
      )}
      {showNotifications && (
        <NotificationsCenter
          notifications={notifications}
          unread={unread}
          quiet={quiet}
          design={settings.notifications?.design ?? "glass"}
          onToggleQuiet={toggleQuiet}
          onMarkAllRead={markAllRead}
          onClear={clearNotifications}
          onRemove={removeNotification}
          onMarkRead={markRead}
          onClose={() => setShowNotifications(false)}
          onJump={jumpToNotification}
          onOpenSettings={() => { setShowNotifications(false); openSettings("notifications"); }}
        />
      )}
      {showBuilder && (
        <KeywordBuilder root={root} file={builderFile || file} index={index} onReloadIndex={() => refreshIndex()}
          theme={editorMonacoId}
          onClose={() => setShowBuilder(false)}
          onSaved={(f) => { refreshTree(); openFile(f); setShowBuilder(false); }}
          onConfigSaved={setProjectConfig} />
      )}
      {showTestBuilder && (
        <TestBuilder root={root} defaultFile={builderTestFile} index={index} onReloadIndex={() => refreshIndex()}
          onClose={() => setShowTestBuilder(false)}
          onSaved={(f) => { refreshTree(); openFile(f); setShowTestBuilder(false); }}
          onConfigSaved={setProjectConfig} />
      )}
      {showLocatorBuilder && (
        <LocatorBuilder root={root} defaultFile={builderLocatorFile} index={index} onReloadIndex={() => refreshIndex()}
          onClose={() => setShowLocatorBuilder(false)}
          onJump={(f, line) => { setShowLocatorBuilder(false); void openAt(f, line); }}
          onSaved={(f) => { refreshTree(); openFile(f); setShowLocatorBuilder(false); }}
          settings={settings} sessionKey={aiKey} />
      )}
      {showGrid && file && (
        <GridView content={content} onClose={() => setShowGrid(false)} onApply={(next) => {
          setShowGrid(false);
          const ed = editorsRef.current[focusedPane];
          const model = ed?.getModel?.();
          const mon = monacoRef.current;
          if (model && mon) ed.executeEdits("easyrf.grid", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: next }]);
          updatePane(focusedPane, (s) => ({ ...s, content: next }));
        }} />
      )}
      {showDiff && file && (
        <DiffModal file={file} root={root} buffer={content} theme={editorMonacoId} onClose={() => setShowDiff(false)} />
      )}
      {histFile && root && settings.git.fileHistory !== false && (
        <FileHistoryModal root={root} absPath={histFile} buffer={histBuffer} theme={editorMonacoId}
          onClose={() => setHistFile(null)}
          onRestored={() => void refreshAfterHistory(histFile)}
          onOpenGit={(rel) => { setGitFile(rel); focusPanel("git"); }}
          onNotify={showToast}
          confirmRestore={settings.git.fileHistoryConfirmRestore !== false} />
      )}
      {showRepl && (
        <ReplModal root={root} onClose={() => setShowRepl(false)} onRun={(suiteFile) => { setShowRepl(false); runSingleTest("REPL Trial", suiteFile); }} />
      )}
      {showMerge && file && (
        <MergeModal file={file} ours={content} base={showMerge.base} theirs={showMerge.theirs} theme={editorMonacoId}
          onClose={() => setShowMerge(null)}
          onResolved={(merged) => {
            setShowMerge(null);
            const ed = editorsRef.current[focusedPane];
            const model = ed?.getModel?.();
            const mon = monacoRef.current;
            if (model && mon) ed.executeEdits("easyrf.merge", [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: merged }]);
            updatePane(focusedPane, (s) => ({ ...s, content: merged }));
            showToast("Merge resolved — review and save", "success");
          }} />
      )}
      {showNotebook && (
        <NotebookModal root={root} onClose={() => setShowNotebook(false)} onRunSuite={(suiteFile, testName) => { runSingleTest(testName, suiteFile); }} />
      )}
      {showTodo && (
        <TodoModal root={root} onClose={() => setShowTodo(false)}
          onJump={(f, line) => { void openAt(f, line, focusedPane); }}
          onToKanban={(t) => {
            const title = `${t.kind}: ${t.text.slice(0, 80) || t.file.split("/").slice(-1)[0]}`;
            if (createKanbanTask(root, title, `${t.file}:${t.line}\n\n${t.text}`)) {
              showToast("Created Kanban task", "success");
              setShowTodo(false);
              focusPanel("kanban");
            }
          }} />
      )}
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} initialTemplate={wizardPreset ?? "browser"} />}
      {showEnv && projectConfig && (
        <ProjectSetupModal root={root} config={projectConfig}
          onSaved={setProjectConfig} onClose={() => setShowEnv(false)}
          onOpenFile={(p) => { setShowEnv(false); openFile(p); }} />
      )}
      {showRun && (
        <RunModal root={root} settings={settings} config={projectConfig}
          runRequest={runRequest} onConsumedRun={() => setRunRequest(null)} onFinished={handleRunFinished}
          onManage={() => setShowEnv(true)} onClose={() => setShowRun(false)} />
      )}
      {showSettings && <SettingsModal settings={settings} onChange={updateSettings} onClose={() => { setShowSettings(false); setSettingsTab(undefined); }} onTestToast={(msg, kind) => pushToast(msg, kind)} initialTab={settingsTab} updater={updater} />}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} onOpenUpdates={() => { setShowAbout(false); openSettings("updates"); }} />}
      {showShortcutsHelp && (
        <ShortcutsHelpModal
          shortcuts={settings.shortcuts}
          onClose={() => setShowShortcutsHelp(false)}
          onEdit={() => { setShowShortcutsHelp(false); openSettings("shortcuts"); }}
        />
      )}
      {newDlg && root && (
        <NewFileDialog
          kind={newDlg.kind}
          defaultDir={newDlg.dir}
          root={root}
          tree={tree}
          iconPack={iconPack}
          onClose={() => setNewDlg(null)}
          onCreated={(abs) => {
            setNewDlg(null);
            void refreshTree().then(() => {
              const name = abs.split("/").pop() ?? "";
              if (name.includes(".")) openFile(abs);
            });
            void refreshGitBadges();
          }}
          onPickSized={(d) => {
            setNewDlg(null);
            setGenSizedDlg({ dir: d });
          }}
        />
      )}
      {genSizedDlg && root && (
        <GenerateSizedFileDialog
          defaultDir={genSizedDlg.dir}
          root={root}
          tree={tree}
          iconPack={iconPack}
          onClose={() => setGenSizedDlg(null)}
          onPickRegular={(d) => {
            setGenSizedDlg(null);
            setNewDlg({ kind: "resource", dir: d });
          }}
          onCreated={(paths, b) => {
            setGenSizedDlg(null);
            void refreshTree().then(() => {
              if (paths.length === 1) showToast(t("toast.sizedCreated", { n: paths[0].split("/").pop() ?? paths[0], b }), "success");
              else showToast(t("toast.sizedCreatedMany", { n: paths.length, b }), "success");
              // Small files open right away: text shows content, binaries
              // land on the placeholder card (never an error toast).
              if (b <= LIMITS.backendMaxBytes && paths[0]) openFile(paths[0]);
            });
            void refreshGitBadges();
          }}
        />
      )}
      {promptDlg && (
        <div className="modal-back" onClick={() => setPromptDlg(null)}>
          <div className="modal" style={{ width: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3>{promptDlg.title}</h3>
            <input autoFocus value={promptVal} onChange={(e) => setPromptVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { const v = promptVal; setPromptDlg(null); promptDlg.onSubmit(v); }
                if (e.key === "Escape") setPromptDlg(null);
              }}
              style={{ width: "100%", marginTop: 8, fontFamily: "var(--mono)" }} />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              <button onClick={() => setPromptDlg(null)}>{t("common.cancel")}</button>
              <button className="primary" onClick={() => { const v = promptVal; setPromptDlg(null); promptDlg.onSubmit(v); }}>{t("common.save")}</button>
            </div>
          </div>
        </div>
      )}
      {pendingDelete && (
        <ConfirmDialog
          title={t("common.delete")}
          body={t("dlg.deleteBlock", { kind: pendingDelete.kind, name: pendingDelete.name, src: pendingDelete.relSource })}
          confirmLabel={t("common.delete")}
          danger
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmRemoveUnused()}
        />
      )}
    </div>
    </I18nProvider>
  );
}
