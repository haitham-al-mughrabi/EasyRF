// Central panel metadata: every dock panel gets a VS Code-style activity icon.
// Used by the horizontal tab strip (icon + label) and the vertical activity
// bar (icon-only, label in tooltip) so vertical mode stays usable.
import type { LucideIcon } from "lucide-react";
import {
  Bookmark,
  BookOpen,
  Bot,
  ChartColumn,
  Copy,
  Database,
  FlaskConical,
  Folder,
  Gauge,
  GitBranch,
  HeartPulse,
  Import,
  Layers,
  LayoutGrid,
  Library,
  Puzzle,
  Scissors,
  Search,
  SquareKanban,
  SquareTerminal,
  StickyNote,
  Tags,
  TriangleAlert,
  Variable,
} from "lucide-react";
import type { PanelId } from "./settings";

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
};

export function panelIconFor(id: PanelId): LucideIcon {
  return PANEL_ICONS[id] ?? Folder;
}
