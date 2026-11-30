// File-explorer icon packs: real vector icons (lucide-react) with per-type
// folder/file mappings. Pickable from Settings → Appearance or ⌘K palette.
import type { LucideIcon } from "lucide-react";
import {
  Archive,
  Blocks,
  BookOpen,
  Bot,
  Boxes,
  Braces,
  Database,
  File,
  FileCode,
  FileCode2,
  FileCog,
  FileImage,
  FileJson2,
  FileText,
  FlaskConical,
  Folder,
  FolderDown,
  FolderOpen,
  FolderUp,
  GitBranch,
  Globe,
  MapPin,
  Package,
  Puzzle,
  ScrollText,
  Settings2,
  SquareTerminal,
  Wrench,
} from "lucide-react";

export type IconPackId = string;

export type IconSpec = { Icon: LucideIcon; color?: string };

export type IconPack = {
  id: string;
  name: string;
  nameAr: string;
  blurb: string;
  blurbAr: string;
  /** Lucide stroke width for the whole pack (default 1.9). */
  stroke?: number;
  folderClosed: IconSpec;
  folderOpen: IconSpec;
  fileDefault: IconSpec;
  /** Special folder icons keyed by lowercase folder name. */
  folders?: Record<string, IconSpec>;
  /** Special file icons keyed by lowercase extension (with dot) or full filename. */
  files?: Record<string, IconSpec>;
};

function lowerName(path: string): string {
  const p = path.replace(/\\/g, "/");
  const base = p.split("/").filter(Boolean).pop() ?? p;
  return base.toLowerCase();
}

function extOf(path: string): string {
  const base = lowerName(path);
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot);
}

function matchFolder(pack: IconPack, path: string): IconSpec | null {
  if (!pack.folders) return null;
  const name = lowerName(path);
  if (pack.folders[name]) return pack.folders[name];
  for (const [k, v] of Object.entries(pack.folders)) {
    if (name.includes(k)) return v;
  }
  return null;
}

function matchFile(pack: IconPack, path: string): IconSpec | null {
  if (!pack.files) return null;
  const name = lowerName(path);
  if (pack.files[name]) return pack.files[name];
  const ext = extOf(path);
  if (ext && pack.files[ext]) return pack.files[ext];
  return null;
}

const CODE_FILES: Record<string, IconSpec> = {
  ".robot": { Icon: Bot, color: "var(--green)" },
  ".resource": { Icon: Boxes, color: "var(--purple)" },
  ".py": { Icon: FileCode2, color: "var(--accent)" },
  ".yaml": { Icon: FileCog, color: "var(--muted)" },
  ".yml": { Icon: FileCog, color: "var(--muted)" },
  ".json": { Icon: FileJson2, color: "var(--yellow)" },
  ".toml": { Icon: Settings2, color: "var(--muted)" },
  ".cfg": { Icon: Settings2, color: "var(--muted)" },
  ".ini": { Icon: Settings2, color: "var(--muted)" },
  ".args": { Icon: Settings2, color: "var(--muted)" },
  ".md": { Icon: BookOpen, color: "var(--muted)" },
  ".txt": { Icon: FileText, color: "var(--muted)" },
  ".html": { Icon: Globe, color: "var(--accent)" },
  ".xml": { Icon: FileCode, color: "var(--muted)" },
  ".png": { Icon: FileImage, color: "var(--purple)" },
  ".jpg": { Icon: FileImage, color: "var(--purple)" },
  ".jpeg": { Icon: FileImage, color: "var(--purple)" },
  ".gif": { Icon: FileImage, color: "var(--purple)" },
  ".svg": { Icon: FileImage, color: "var(--purple)" },
  ".log": { Icon: ScrollText, color: "var(--faint)" },
  ".db": { Icon: Database, color: "var(--yellow)" },
  ".sqlite": { Icon: Database, color: "var(--yellow)" },
  ".sh": { Icon: SquareTerminal, color: "var(--green)" },
  ".ps1": { Icon: SquareTerminal, color: "var(--green)" },
};

export const ICON_PACKS: IconPack[] = [
  {
    id: "lucide",
    name: "Lucide",
    nameAr: "لوسيد",
    blurb: "Clean outline icons · per-type file glyphs",
    blurbAr: "أيقونات محددة نظيفة · رموز حسب النوع",
    folderClosed: { Icon: Folder, color: "var(--yellow)" },
    folderOpen: { Icon: FolderOpen, color: "var(--yellow)" },
    fileDefault: { Icon: File, color: "var(--muted)" },
    folders: {
      tests: { Icon: FlaskConical, color: "var(--green)" },
      test: { Icon: FlaskConical, color: "var(--green)" },
      results: { Icon: Archive, color: "var(--muted)" },
      pom: { Icon: Blocks, color: "var(--purple)" },
      libraries: { Icon: Package, color: "var(--accent)" },
      library: { Icon: Package, color: "var(--accent)" },
      resources: { Icon: Boxes, color: "var(--purple)" },
      utilities: { Icon: Wrench, color: "var(--muted)" },
      utility: { Icon: Wrench, color: "var(--muted)" },
      locators: { Icon: MapPin, color: "var(--red)" },
      keywords: { Icon: Puzzle, color: "var(--purple)" },
      variables: { Icon: Braces, color: "var(--accent)" },
      configurations: { Icon: Settings2, color: "var(--muted)" },
      downloads: { Icon: FolderDown, color: "var(--green)" },
      uploads: { Icon: FolderUp, color: "var(--accent)" },
      docs: { Icon: BookOpen, color: "var(--muted)" },
      ".git": { Icon: GitBranch, color: "var(--red)" },
    },
    files: CODE_FILES,
  },
  {
    id: "color",
    name: "Color",
    nameAr: "ملوّن",
    blurb: "Same shapes, vivid colors · scan at a glance",
    blurbAr: "نفس الأشكال بألوان زاهية · مسح سريع",
    folderClosed: { Icon: Folder, color: "#e8b64c" },
    folderOpen: { Icon: FolderOpen, color: "#e8b64c" },
    fileDefault: { Icon: File, color: "#8b94a7" },
    folders: {
      tests: { Icon: FlaskConical, color: "#34d399" },
      test: { Icon: FlaskConical, color: "#34d399" },
      results: { Icon: Archive, color: "#8b94a7" },
      pom: { Icon: Blocks, color: "#c084fc" },
      libraries: { Icon: Package, color: "#6b9bff" },
      library: { Icon: Package, color: "#6b9bff" },
      resources: { Icon: Boxes, color: "#c084fc" },
      utilities: { Icon: Wrench, color: "#8b94a7" },
      utility: { Icon: Wrench, color: "#8b94a7" },
      locators: { Icon: MapPin, color: "#f87171" },
      keywords: { Icon: Puzzle, color: "#c084fc" },
      variables: { Icon: Braces, color: "#6b9bff" },
      configurations: { Icon: Settings2, color: "#8b94a7" },
      downloads: { Icon: FolderDown, color: "#34d399" },
      uploads: { Icon: FolderUp, color: "#6b9bff" },
      docs: { Icon: BookOpen, color: "#e8b64c" },
      ".git": { Icon: GitBranch, color: "#f87171" },
      ".venv": { Icon: SquareTerminal, color: "#34d399" },
      venv: { Icon: SquareTerminal, color: "#34d399" },
      node_modules: { Icon: Package, color: "#8b94a7" },
    },
    files: {
      ".robot": { Icon: Bot, color: "#34d399" },
      ".resource": { Icon: Boxes, color: "#c084fc" },
      ".py": { Icon: FileCode2, color: "#6b9bff" },
      ".yaml": { Icon: FileCog, color: "#8b94a7" },
      ".yml": { Icon: FileCog, color: "#8b94a7" },
      ".json": { Icon: FileJson2, color: "#fbbf24" },
      ".toml": { Icon: Settings2, color: "#8b94a7" },
      ".cfg": { Icon: Settings2, color: "#8b94a7" },
      ".ini": { Icon: Settings2, color: "#8b94a7" },
      ".args": { Icon: Settings2, color: "#8b94a7" },
      ".md": { Icon: BookOpen, color: "#6b9bff" },
      ".txt": { Icon: FileText, color: "#8b94a7" },
      ".html": { Icon: Globe, color: "#f87171" },
      ".xml": { Icon: FileCode, color: "#6b9bff" },
      ".png": { Icon: FileImage, color: "#c084fc" },
      ".jpg": { Icon: FileImage, color: "#c084fc" },
      ".jpeg": { Icon: FileImage, color: "#c084fc" },
      ".gif": { Icon: FileImage, color: "#c084fc" },
      ".svg": { Icon: FileImage, color: "#c084fc" },
      ".log": { Icon: ScrollText, color: "#8b94a7" },
      ".db": { Icon: Database, color: "#fbbf24" },
      ".sqlite": { Icon: Database, color: "#fbbf24" },
      ".sh": { Icon: SquareTerminal, color: "#34d399" },
      ".ps1": { Icon: SquareTerminal, color: "#6b9bff" },
    },
  },
  {
    id: "minimal",
    name: "Minimal",
    nameAr: "بسيط",
    blurb: "Monochrome · folders + files only",
    blurbAr: "أحادي · مجلدات وملفات فقط",
    folderClosed: { Icon: Folder, color: "var(--muted)" },
    folderOpen: { Icon: FolderOpen, color: "var(--muted)" },
    fileDefault: { Icon: File, color: "var(--faint)" },
    folders: {},
    files: {},
  },
  {
    id: "none",
    name: "No icons",
    nameAr: "بدون أيقونات",
    blurb: "Hide all file icons · names only",
    blurbAr: "إخفاء كل الأيقونات · أسماء فقط",
    folderClosed: { Icon: Folder },
    folderOpen: { Icon: FolderOpen },
    fileDefault: { Icon: File },
    folders: {},
    files: {},
  },
];

export const DEFAULT_ICON_PACK = "lucide";

/** Legacy emoji-era ids map onto the real packs so old settings keep working. */
const LEGACY_IDS: Record<string, string> = {
  emoji: "lucide",
  developer: "color",
  colorful: "color",
  outline: "lucide",
};

export function normalizeIconPack(v: unknown): string {
  if (typeof v === "string") {
    const id = v.trim();
    if (ICON_PACKS.some((p) => p.id === id)) return id;
    if (LEGACY_IDS[id]) return LEGACY_IDS[id];
  }
  return DEFAULT_ICON_PACK;
}

export function getIconPack(id: unknown): IconPack {
  const nid = normalizeIconPack(id);
  return ICON_PACKS.find((p) => p.id === nid) ?? ICON_PACKS[0];
}

export function folderSpecFor(packId: unknown, path: string, open: boolean): IconSpec | null {
  const pack = getIconPack(packId);
  if (pack.id === "none") return null;
  const special = matchFolder(pack, path);
  if (special) return special;
  return open ? pack.folderOpen : pack.folderClosed;
}

export function fileSpecFor(packId: unknown, path: string): IconSpec | null {
  const pack = getIconPack(packId);
  if (pack.id === "none") return null;
  return matchFile(pack, path) ?? pack.fileDefault;
}

export function FolderIcon({
  packId,
  path,
  open,
  size = 15,
}: {
  packId: unknown;
  path: string;
  open: boolean;
  size?: number;
}) {
  const spec = folderSpecFor(packId, path, open);
  if (!spec) return null;
  const { Icon, color } = spec;
  const stroke = getIconPack(packId).stroke ?? 1.9;
  return (
    <span className="tree-ico" aria-hidden="true">
      <Icon size={size} strokeWidth={stroke} style={color ? { color } : undefined} />
    </span>
  );
}

export function FileIcon({
  packId,
  path,
  size = 15,
}: {
  packId: unknown;
  path: string;
  size?: number;
}) {
  const spec = fileSpecFor(packId, path);
  if (!spec) return null;
  const { Icon, color } = spec;
  const stroke = getIconPack(packId).stroke ?? 1.9;
  return (
    <span className="tree-ico" aria-hidden="true">
      <Icon size={size} strokeWidth={stroke} style={color ? { color } : undefined} />
    </span>
  );
}

/** Short preview specs for the settings picker (folder, open, robot, resource, py). */
export function packPreview(pack: IconPack): IconSpec[] {
  if (pack.id === "none") return [];
  if (pack.id === "minimal") return [pack.folderClosed, pack.fileDefault];
  return [
    pack.folderClosed,
    pack.folderOpen,
    matchFile(pack, "x.robot") ?? pack.fileDefault,
    matchFile(pack, "x.resource") ?? pack.fileDefault,
    matchFile(pack, "x.py") ?? pack.fileDefault,
  ];
}
