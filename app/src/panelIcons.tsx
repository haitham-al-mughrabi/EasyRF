// Central panel metadata: every dock panel gets a VS Code-style activity icon.
// Used by the horizontal tab strip (icon + label) and the vertical activity
// bar (icon-only, label in tooltip) so vertical mode stays usable.
import type { LucideIcon } from "lucide-react";
import {
  Bookmark,
  BookOpen,
  Bot,
  Bug,
  ChartColumn,
  ClipboardList,
  Code2,
  Copy,
  Database,
  FlaskConical,
  Folder,
  Gauge,
  GitBranch,
  HeartPulse,
  History,
  Image as ImageIcon,
  Import,
  Layers,
  LayoutGrid,
  Library,
  Link2,
  ListChecks,
  ListTodo,
  ListTree,
  PieChart,
  Puzzle,
  Scissors,
  Search,
  SlidersHorizontal,
  SquareKanban,
  SquareTerminal,
  StickyNote,
  Table,
  Tags,
  TriangleAlert,
  Variable,
} from "lucide-react";
import type { PanelId } from "./settings";
import { isLineMdPack, type AnyIcon } from "./icons";
import {
  LineMdCompassLoop,
  LineMdSpeedLoop,
  LineMdStarPulsatingLoop,
  LineMdWatchLoop,
} from "./lineMdIcons";
import {
  MotionBookText,
  MotionBookmark,
  MotionBot,
  MotionChartLine,
  MotionCopy,
  MotionDownload,
  MotionFolderKanban,
  MotionGauge,
  MotionGitBranch,
  MotionHeartPulse,
  MotionHistory,
  MotionHome,
  MotionLayers,
  MotionLayoutGrid,
  MotionLoaderCircle,
  MotionPlay,
  MotionRoute,
  MotionSearch,
  MotionSettings,
  MotionSparkles,
  MotionWrench,
} from "./lucideMotionPanels";
import { MotionBoxes, MotionDatabaseBackup, MotionTerminal } from "./lucideMotionFiles";

export const PANEL_ICONS: Record<PanelId, LucideIcon> = {
  explorer: Folder,
  keywords: Puzzle,
  ai: Bot,
  results: FlaskConical,
  search: Search,
  notes: StickyNote,
  kanban: SquareKanban,
  terminal: SquareTerminal,
  git: GitBranch,
  stats: ChartColumn,
  filehistory: History,
  problems: TriangleAlert,
  tags: Tags,
  bookmarks: Bookmark,
  snippets: Scissors,
  profiles: Layers,
  imports: Import,
  vars: Variable,
  docs: BookOpen,
  dupes: Copy,
  health: HeartPulse,
  libs: Library,
  widgets: LayoutGrid,
  datagen: Database,
  performance: Gauge,
  outline: ListTree,
  suites: ListChecks,
  debug: Bug,
  history: History,
  coverage: PieChart,
  env: SlidersHorizontal,
  db: Table,
  trace: Link2,
  evidence: ImageIcon,
  todos: ListTodo,
  clipboard: ClipboardList,
  codeeditor: Code2,
};

export function panelIconFor(id: PanelId): LucideIcon {
  return PANEL_ICONS[id] ?? Folder;
}

/** Real line-md loop icons for panels with a fitting match (explorer compass,
// performance speedometer, history watch, bookmarks star). Used when the
// active icon pack is `linemotion`; everything else falls back to Lucide. */
const PANEL_LINE_MD: Partial<Record<PanelId, AnyIcon>> = {
  explorer: LineMdCompassLoop,
  performance: LineMdSpeedLoop,
  history: LineMdWatchLoop,
  filehistory: LineMdWatchLoop,
  bookmarks: LineMdStarPulsatingLoop,
};

/** Real lucide-animated (Motion) icons for panels with a fitting match.
   Used when the active icon pack is `lucidemotion`; rest fall back to Lucide. */
const PANEL_LUCIDE_MOTION: Partial<Record<PanelId, AnyIcon>> = {
  explorer: MotionHome,
  keywords: MotionWrench,
  ai: MotionBot,
  results: MotionPlay,
  search: MotionSearch,
  terminal: MotionTerminal,
  git: MotionGitBranch,
  stats: MotionChartLine,
  history: MotionHistory,
  filehistory: MotionHistory,
  performance: MotionGauge,
  bookmarks: MotionBookmark,
  profiles: MotionSettings,
  imports: MotionDownload,
  docs: MotionBookText,
  dupes: MotionCopy,
  health: MotionHeartPulse,
  libs: MotionBoxes,
  widgets: MotionLayoutGrid,
  datagen: MotionSparkles,
  suites: MotionLayers,
  db: MotionDatabaseBackup,
  trace: MotionRoute,
  kanban: MotionFolderKanban,
  clipboard: MotionCopy,
};

export function panelIconForPack(id: PanelId, packId: unknown): AnyIcon {
  if (isLineMdPack(packId)) {
    return PANEL_LINE_MD[id] ?? PANEL_ICONS[id] ?? Folder;
  }
  if (typeof packId === "string" && packId === "lucidemotion") {
    return PANEL_LUCIDE_MOTION[id] ?? PANEL_ICONS[id] ?? Folder;
  }
  return PANEL_ICONS[id] ?? Folder;
}
