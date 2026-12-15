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
import type { AnyIcon } from "./icons";
import {
  LineMdCompassLoop,
  LineMdSpeedLoop,
  LineMdStarPulsatingLoop,
  LineMdWatchLoop,
} from "./lineMdIcons";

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

export function panelIconForPack(id: PanelId, packId: unknown): AnyIcon {
  if (typeof packId === "string" && packId === "linemotion") {
    return PANEL_LINE_MD[id] ?? PANEL_ICONS[id] ?? Folder;
  }
  return PANEL_ICONS[id] ?? Folder;
}
