// File-explorer icon packs: real vector icons (lucide-react, plus a vendored
// line-md animated subset) with per-type folder/file mappings. Pickable from
// Settings → Appearance or ⌘K palette.
import type { ComponentType, CSSProperties } from "react";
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
  FileDiff,
  FileImage,
  FileJson2,
  FileSpreadsheet,
  FileText,
  FileType,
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
import {
  LineMdDocument,
  LineMdDocumentCode,
  LineMdDocumentList,
  LineMdDocumentReport,
  LineMdFileDocument,
  LineMdFolder,
  LineMdFolderTwotone,
  LineMdImage,
} from "./lineMdIcons";

export type IconPackId = string;

/** Any icon the packs can render: Lucide or vendored line-md (same props). */
export type AnyIcon = ComponentType<{
  size?: number | string;
  strokeWidth?: number | string;
  style?: CSSProperties;
  className?: string;
  color?: string;
  "aria-hidden"?: boolean | "true" | "false";
  "aria-label"?: string;
}>;

export type IconSpec = { Icon: AnyIcon; color?: string };

export type IconPack = {
  id: string;
  name: string;
  nameAr: string;
  blurb: string;
  blurbAr: string;
  /** Lucide stroke width for the whole pack (default 1.9). */
  stroke?: number;
  /** Always-on motion for live packs (driven by [data-iconpack] CSS + real SMIL). */
  motion?: "pulse" | "orbit" | "line";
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
  // Extensionless Dockerfile / Containerfile (and siblings) map to the
  // `dockerfile` file entry when a pack defines one.
  if (
    name === "dockerfile" ||
    name === "containerfile" ||
    name.startsWith("dockerfile.") ||
    name.startsWith("containerfile.") ||
    name.endsWith(".dockerfile")
  ) {
    if (pack.files["dockerfile"]) return pack.files["dockerfile"];
  }
  // `.env`, `.env.local`, … are INI-style config files.
  if (name === ".env" || name.startsWith(".env.")) {
    if (pack.files[".env"]) return pack.files[".env"];
    if (pack.files[".cfg"]) return pack.files[".cfg"];
    if (pack.files[".ini"]) return pack.files[".ini"];
  }
  // Makefiles by any conventional name.
  if (name === "makefile" || name === "gnumakefile" || name === "bsdmakefile" || name.startsWith("makefile.")
    || name === "justfile" || name === ".justfile" || name.startsWith("justfile.")) {
    if (pack.files["makefile"]) return pack.files["makefile"];
    if (pack.files[".mk"]) return pack.files[".mk"];
  }
  // Container/process manifests reuse their closest family glyph.
  if (name === "earthfile") {
    if (pack.files["dockerfile"]) return pack.files["dockerfile"];
  }
  if (name === "procfile") {
    if (pack.files[".cfg"]) return pack.files[".cfg"];
    if (pack.files[".ini"]) return pack.files[".ini"];
  }
  const ext = extOf(path);
  if (ext && pack.files[ext]) return pack.files[ext];
  // Alias extensions fall back to their family icon so every pack (even ones
  // with literal file maps) renders a meaningful glyph without per-pack edits.
  if (ext) {
    const alias: Record<string, string> = {
      ".jsonl": ".json",
      ".ndjson": ".json",
      ".jsonlines": ".json",
      ".tsv": ".csv",
      ".tab": ".csv",
      ".psv": ".csv",
      ".xlsm": ".xlsx",
      ".xls": ".xlsx",
      ".ods": ".xlsx",
      ".xltx": ".xlsx",
      ".xltm": ".xlsx",
      ".bash": ".sh",
      ".zsh": ".sh",
      ".ksh": ".sh",
      ".patch": ".diff",
      ".mk": "makefile",
      ".mak": "makefile",
      ".make": "makefile",
      ".markdown": ".md",
      ".mdown": ".md",
      ".mkd": ".md",
      ".xsl": ".xml",
      ".xslt": ".xml",
      ".xsd": ".xml",
    };
    const fam = alias[ext];
    if (fam && pack.files[fam]) return pack.files[fam];
  }
  return null;
}

const CODE_FILES: Record<string, IconSpec> = {
  ".robot": { Icon: Bot, color: "var(--green)" },
  ".resource": { Icon: Boxes, color: "var(--purple)" },
  ".py": { Icon: FileCode2, color: "var(--accent)" },
  ".yaml": { Icon: FileCog, color: "var(--muted)" },
  ".yml": { Icon: FileCog, color: "var(--muted)" },
  ".json": { Icon: FileJson2, color: "var(--yellow)" },
  ".jsonl": { Icon: FileJson2, color: "var(--yellow)" },
  ".ndjson": { Icon: FileJson2, color: "var(--yellow)" },
  ".js": { Icon: FileCode2, color: "var(--yellow)" },
  ".mjs": { Icon: FileCode2, color: "var(--yellow)" },
  ".cjs": { Icon: FileCode2, color: "var(--yellow)" },
  ".ts": { Icon: FileCode2, color: "var(--accent)" },
  ".tsx": { Icon: FileCode2, color: "var(--accent)" },
  ".csv": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".tsv": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".xlsx": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".xlsm": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".xls": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".ods": { Icon: FileSpreadsheet, color: "var(--green)" },
  ".docx": { Icon: FileType, color: "var(--accent)" },
  ".doc": { Icon: FileType, color: "var(--accent)" },
  ".pdf": { Icon: FileText, color: "var(--red)" },
  ".toml": { Icon: Settings2, color: "var(--muted)" },
  ".cfg": { Icon: Settings2, color: "var(--muted)" },
  ".ini": { Icon: Settings2, color: "var(--muted)" },
  ".args": { Icon: Settings2, color: "var(--muted)" },
  ".md": { Icon: BookOpen, color: "var(--muted)" },
  ".txt": { Icon: FileText, color: "var(--muted)" },
  ".env": { Icon: FileCog, color: "var(--muted)" },
  ".properties": { Icon: FileCog, color: "var(--muted)" },
  ".diff": { Icon: FileDiff, color: "var(--yellow)" },
  ".patch": { Icon: FileDiff, color: "var(--yellow)" },
  makefile: { Icon: FileCog, color: "var(--green)" },
  ".html": { Icon: Globe, color: "var(--accent)" },
  ".xml": { Icon: FileCode, color: "var(--muted)" },
  ".png": { Icon: FileImage, color: "var(--purple)" },
  ".jpg": { Icon: FileImage, color: "var(--purple)" },
  ".jpeg": { Icon: FileImage, color: "var(--purple)" },
  ".gif": { Icon: FileImage, color: "var(--purple)" },
  ".svg": { Icon: FileImage, color: "var(--purple)" },
  ".webp": { Icon: FileImage, color: "var(--purple)" },
  ".bmp": { Icon: FileImage, color: "var(--purple)" },
  ".ico": { Icon: FileImage, color: "var(--purple)" },
  ".log": { Icon: ScrollText, color: "var(--faint)" },
  ".db": { Icon: Database, color: "var(--yellow)" },
  ".sqlite": { Icon: Database, color: "var(--yellow)" },
  ".sh": { Icon: SquareTerminal, color: "var(--green)" },
  ".bash": { Icon: SquareTerminal, color: "var(--green)" },
  ".zsh": { Icon: SquareTerminal, color: "var(--green)" },
  ".ksh": { Icon: SquareTerminal, color: "var(--green)" },
  ".ps1": { Icon: SquareTerminal, color: "var(--green)" },
  dockerfile: { Icon: FileCog, color: "var(--accent)" },
  ".dockerignore": { Icon: FileCog, color: "var(--muted)" },
};

/** Base shapes shared by the palette packs below (colors differ per pack). */
const FOLDER_SHAPES: Record<string, LucideIcon> = {
  tests: FlaskConical,
  test: FlaskConical,
  results: Archive,
  pom: Blocks,
  libraries: Package,
  library: Package,
  resources: Boxes,
  utilities: Wrench,
  utility: Wrench,
  locators: MapPin,
  keywords: Puzzle,
  variables: Braces,
  configurations: Settings2,
  downloads: FolderDown,
  uploads: FolderUp,
  docs: BookOpen,
  ".git": GitBranch,
};

const FILE_SHAPES: Record<string, LucideIcon> = {
  ".robot": Bot,
  ".resource": Boxes,
  ".py": FileCode2,
  ".yaml": FileCog,
  ".yml": FileCog,
  ".json": FileJson2,
  ".jsonl": FileJson2,
  ".ndjson": FileJson2,
  ".js": FileCode2,
  ".mjs": FileCode2,
  ".cjs": FileCode2,
  ".ts": FileCode2,
  ".tsx": FileCode2,
  ".csv": FileSpreadsheet,
  ".tsv": FileSpreadsheet,
  ".xlsx": FileSpreadsheet,
  ".xlsm": FileSpreadsheet,
  ".xls": FileSpreadsheet,
  ".ods": FileSpreadsheet,
  ".docx": FileType,
  ".doc": FileType,
  ".pdf": FileText,
  ".toml": Settings2,
  ".cfg": Settings2,
  ".ini": Settings2,
  ".args": Settings2,
  ".md": BookOpen,
  ".txt": FileText,
  ".env": FileCog,
  ".properties": FileCog,
  ".diff": FileDiff,
  ".patch": FileDiff,
  makefile: FileCog,
  ".html": Globe,
  ".xml": FileCode,
  ".png": FileImage,
  ".jpg": FileImage,
  ".jpeg": FileImage,
  ".gif": FileImage,
  ".svg": FileImage,
  ".webp": FileImage,
  ".bmp": FileImage,
  ".ico": FileImage,
  ".log": ScrollText,
  ".db": Database,
  ".sqlite": Database,
  ".sh": SquareTerminal,
  ".bash": SquareTerminal,
  ".zsh": SquareTerminal,
  ".ksh": SquareTerminal,
  ".ps1": SquareTerminal,
  dockerfile: FileCog,
  ".dockerignore": FileCog,
};

function paint(
  shapes: Record<string, AnyIcon>,
  colors: Record<string, string>,
  fallback: string,
): Record<string, IconSpec> {
  const out: Record<string, IconSpec> = {};
  for (const [k, Icon] of Object.entries(shapes)) out[k] = { Icon, color: colors[k] ?? fallback };
  return out;
}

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
    id: "pastel",
    name: "Pastel",
    nameAr: "باستيل",
    blurb: "Soft candy tones · easy on the eyes",
    blurbAr: "ألوان حلوى ناعمة · مريحة للعين",
    folderClosed: { Icon: Folder, color: "#e3b778" },
    folderOpen: { Icon: FolderOpen, color: "#e3b778" },
    fileDefault: { Icon: File, color: "#9aa5b1" },
    folders: {
      tests: { Icon: FlaskConical, color: "#8fd6a8" },
      test: { Icon: FlaskConical, color: "#8fd6a8" },
      results: { Icon: Archive, color: "#9aa5b1" },
      pom: { Icon: Blocks, color: "#c9aef2" },
      libraries: { Icon: Package, color: "#93b8e8" },
      library: { Icon: Package, color: "#93b8e8" },
      resources: { Icon: Boxes, color: "#c9aef2" },
      utilities: { Icon: Wrench, color: "#9aa5b1" },
      utility: { Icon: Wrench, color: "#9aa5b1" },
      locators: { Icon: MapPin, color: "#e8989a" },
      keywords: { Icon: Puzzle, color: "#c9aef2" },
      variables: { Icon: Braces, color: "#93b8e8" },
      configurations: { Icon: Settings2, color: "#9aa5b1" },
      downloads: { Icon: FolderDown, color: "#8fd6a8" },
      uploads: { Icon: FolderUp, color: "#93b8e8" },
      docs: { Icon: BookOpen, color: "#e8c877" },
      ".git": { Icon: GitBranch, color: "#e8989a" },
    },
    files: {
      ".robot": { Icon: Bot, color: "#8fd6a8" },
      ".resource": { Icon: Boxes, color: "#c9aef2" },
      ".py": { Icon: FileCode2, color: "#93b8e8" },
      ".yaml": { Icon: FileCog, color: "#9aa5b1" },
      ".yml": { Icon: FileCog, color: "#9aa5b1" },
      ".json": { Icon: FileJson2, color: "#e8c877" },
      ".toml": { Icon: Settings2, color: "#9aa5b1" },
      ".cfg": { Icon: Settings2, color: "#9aa5b1" },
      ".ini": { Icon: Settings2, color: "#9aa5b1" },
      ".args": { Icon: Settings2, color: "#9aa5b1" },
      ".md": { Icon: BookOpen, color: "#93b8e8" },
      ".txt": { Icon: FileText, color: "#9aa5b1" },
      ".html": { Icon: Globe, color: "#e8989a" },
      ".xml": { Icon: FileCode, color: "#93b8e8" },
      ".png": { Icon: FileImage, color: "#c9aef2" },
      ".jpg": { Icon: FileImage, color: "#c9aef2" },
      ".jpeg": { Icon: FileImage, color: "#c9aef2" },
      ".gif": { Icon: FileImage, color: "#c9aef2" },
      ".svg": { Icon: FileImage, color: "#c9aef2" },
      ".log": { Icon: ScrollText, color: "#9aa5b1" },
      ".db": { Icon: Database, color: "#e8c877" },
      ".sqlite": { Icon: Database, color: "#e8c877" },
      ".sh": { Icon: SquareTerminal, color: "#8fd6a8" },
      ".ps1": { Icon: SquareTerminal, color: "#93b8e8" },
    },
  },
  {
    id: "bold",
    name: "Bold",
    nameAr: "عريض",
    blurb: "Thick strokes · maximum pop",
    blurbAr: "خطوط سميكة · أقصى وضوح",
    stroke: 2.5,
    folderClosed: { Icon: Folder, color: "var(--yellow)" },
    folderOpen: { Icon: FolderOpen, color: "var(--yellow)" },
    fileDefault: { Icon: FileText, color: "var(--text)" },
    folders: {
      tests: { Icon: FlaskConical, color: "var(--green)" },
      test: { Icon: FlaskConical, color: "var(--green)" },
      results: { Icon: Archive, color: "var(--text)" },
      pom: { Icon: Blocks, color: "var(--purple)" },
      libraries: { Icon: Package, color: "var(--accent)" },
      library: { Icon: Package, color: "var(--accent)" },
      resources: { Icon: Boxes, color: "var(--purple)" },
      utilities: { Icon: Wrench, color: "var(--text)" },
      utility: { Icon: Wrench, color: "var(--text)" },
      locators: { Icon: MapPin, color: "var(--red)" },
      keywords: { Icon: Puzzle, color: "var(--purple)" },
      variables: { Icon: Braces, color: "var(--accent)" },
      configurations: { Icon: Settings2, color: "var(--text)" },
      downloads: { Icon: FolderDown, color: "var(--green)" },
      uploads: { Icon: FolderUp, color: "var(--accent)" },
      docs: { Icon: BookOpen, color: "var(--yellow)" },
      ".git": { Icon: GitBranch, color: "var(--red)" },
    },
    files: CODE_FILES,
  },
  {
    id: "thin",
    name: "Thin",
    nameAr: "رفيع",
    blurb: "Hairline strokes · calm monochrome",
    blurbAr: "خطوط رفيعة · أحادي هادئ",
    stroke: 1.25,
    folderClosed: { Icon: Folder, color: "var(--muted)" },
    folderOpen: { Icon: FolderOpen, color: "var(--muted)" },
    fileDefault: { Icon: File, color: "var(--faint)" },
    folders: {
      tests: { Icon: FlaskConical, color: "var(--muted)" },
      test: { Icon: FlaskConical, color: "var(--muted)" },
      results: { Icon: Archive, color: "var(--muted)" },
      pom: { Icon: Blocks, color: "var(--muted)" },
      libraries: { Icon: Package, color: "var(--muted)" },
      library: { Icon: Package, color: "var(--muted)" },
      resources: { Icon: Boxes, color: "var(--muted)" },
      utilities: { Icon: Wrench, color: "var(--muted)" },
      utility: { Icon: Wrench, color: "var(--muted)" },
      locators: { Icon: MapPin, color: "var(--muted)" },
      keywords: { Icon: Puzzle, color: "var(--muted)" },
      variables: { Icon: Braces, color: "var(--muted)" },
      configurations: { Icon: Settings2, color: "var(--muted)" },
      downloads: { Icon: FolderDown, color: "var(--muted)" },
      uploads: { Icon: FolderUp, color: "var(--muted)" },
      docs: { Icon: BookOpen, color: "var(--muted)" },
      ".git": { Icon: GitBranch, color: "var(--muted)" },
    },
    files: {
      ".robot": { Icon: Bot, color: "var(--muted)" },
      ".resource": { Icon: Boxes, color: "var(--muted)" },
      ".py": { Icon: FileCode2, color: "var(--muted)" },
      ".yaml": { Icon: FileCog, color: "var(--faint)" },
      ".yml": { Icon: FileCog, color: "var(--faint)" },
      ".json": { Icon: FileJson2, color: "var(--muted)" },
      ".toml": { Icon: Settings2, color: "var(--faint)" },
      ".cfg": { Icon: Settings2, color: "var(--faint)" },
      ".ini": { Icon: Settings2, color: "var(--faint)" },
      ".args": { Icon: Settings2, color: "var(--faint)" },
      ".md": { Icon: BookOpen, color: "var(--faint)" },
      ".txt": { Icon: FileText, color: "var(--faint)" },
      ".html": { Icon: Globe, color: "var(--muted)" },
      ".xml": { Icon: FileCode, color: "var(--faint)" },
      ".png": { Icon: FileImage, color: "var(--faint)" },
      ".jpg": { Icon: FileImage, color: "var(--faint)" },
      ".jpeg": { Icon: FileImage, color: "var(--faint)" },
      ".gif": { Icon: FileImage, color: "var(--faint)" },
      ".svg": { Icon: FileImage, color: "var(--faint)" },
      ".log": { Icon: ScrollText, color: "var(--faint)" },
      ".db": { Icon: Database, color: "var(--muted)" },
      ".sqlite": { Icon: Database, color: "var(--muted)" },
      ".sh": { Icon: SquareTerminal, color: "var(--muted)" },
      ".ps1": { Icon: SquareTerminal, color: "var(--muted)" },
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    nameAr: "محيط",
    blurb: "Cool blues & teals · calm sea",
    blurbAr: "أزرق بارد · بحر هادئ",
    folderClosed: { Icon: Folder, color: "#5aa9e6" },
    folderOpen: { Icon: FolderOpen, color: "#5aa9e6" },
    fileDefault: { Icon: File, color: "#9aa5b1" },
    folders: {
      tests: { Icon: FlaskConical, color: "#64dfdf" },
      test: { Icon: FlaskConical, color: "#64dfdf" },
      results: { Icon: Archive, color: "#9aa5b1" },
      pom: { Icon: Blocks, color: "#4895ef" },
      libraries: { Icon: Package, color: "#4cc9f0" },
      library: { Icon: Package, color: "#4cc9f0" },
      resources: { Icon: Boxes, color: "#48cae4" },
      utilities: { Icon: Wrench, color: "#9aa5b1" },
      utility: { Icon: Wrench, color: "#9aa5b1" },
      locators: { Icon: MapPin, color: "#00b4d8" },
      keywords: { Icon: Puzzle, color: "#90e0ef" },
      variables: { Icon: Braces, color: "#5aa9e6" },
      configurations: { Icon: Settings2, color: "#9aa5b1" },
      downloads: { Icon: FolderDown, color: "#64dfdf" },
      uploads: { Icon: FolderUp, color: "#4cc9f0" },
      docs: { Icon: BookOpen, color: "#90e0ef" },
      ".git": { Icon: GitBranch, color: "#0077b6" },
    },
    files: {
      ".robot": { Icon: Bot, color: "#64dfdf" },
      ".resource": { Icon: Boxes, color: "#48cae4" },
      ".py": { Icon: FileCode2, color: "#5aa9e6" },
      ".yaml": { Icon: FileCog, color: "#9aa5b1" },
      ".yml": { Icon: FileCog, color: "#9aa5b1" },
      ".json": { Icon: FileJson2, color: "#90e0ef" },
      ".toml": { Icon: Settings2, color: "#9aa5b1" },
      ".cfg": { Icon: Settings2, color: "#9aa5b1" },
      ".ini": { Icon: Settings2, color: "#9aa5b1" },
      ".args": { Icon: Settings2, color: "#9aa5b1" },
      ".md": { Icon: BookOpen, color: "#4cc9f0" },
      ".txt": { Icon: FileText, color: "#9aa5b1" },
      ".html": { Icon: Globe, color: "#00b4d8" },
      ".xml": { Icon: FileCode, color: "#5aa9e6" },
      ".png": { Icon: FileImage, color: "#90e0ef" },
      ".jpg": { Icon: FileImage, color: "#90e0ef" },
      ".jpeg": { Icon: FileImage, color: "#90e0ef" },
      ".gif": { Icon: FileImage, color: "#90e0ef" },
      ".svg": { Icon: FileImage, color: "#90e0ef" },
      ".log": { Icon: ScrollText, color: "#9aa5b1" },
      ".db": { Icon: Database, color: "#0077b6" },
      ".sqlite": { Icon: Database, color: "#0077b6" },
      ".sh": { Icon: SquareTerminal, color: "#64dfdf" },
      ".ps1": { Icon: SquareTerminal, color: "#4cc9f0" },
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    nameAr: "غروب",
    blurb: "Warm ambers & embers · cozy glow",
    blurbAr: "كهرمان دافئ · توهج مريح",
    folderClosed: { Icon: Folder, color: "#ee964b" },
    folderOpen: { Icon: FolderOpen, color: "#ee964b" },
    fileDefault: { Icon: File, color: "#9aa5b1" },
    folders: {
      tests: { Icon: FlaskConical, color: "#e76f51" },
      test: { Icon: FlaskConical, color: "#e76f51" },
      results: { Icon: Archive, color: "#9aa5b1" },
      pom: { Icon: Blocks, color: "#f4a261" },
      libraries: { Icon: Package, color: "#e9c46a" },
      library: { Icon: Package, color: "#e9c46a" },
      resources: { Icon: Boxes, color: "#e76f51" },
      utilities: { Icon: Wrench, color: "#9aa5b1" },
      utility: { Icon: Wrench, color: "#9aa5b1" },
      locators: { Icon: MapPin, color: "#f95738" },
      keywords: { Icon: Puzzle, color: "#f4a261" },
      variables: { Icon: Braces, color: "#e9c46a" },
      configurations: { Icon: Settings2, color: "#9aa5b1" },
      downloads: { Icon: FolderDown, color: "#e76f51" },
      uploads: { Icon: FolderUp, color: "#f4a261" },
      docs: { Icon: BookOpen, color: "#e9c46a" },
      ".git": { Icon: GitBranch, color: "#f95738" },
    },
    files: {
      ".robot": { Icon: Bot, color: "#f95738" },
      ".resource": { Icon: Boxes, color: "#e76f51" },
      ".py": { Icon: FileCode2, color: "#f4a261" },
      ".yaml": { Icon: FileCog, color: "#9aa5b1" },
      ".yml": { Icon: FileCog, color: "#9aa5b1" },
      ".json": { Icon: FileJson2, color: "#e9c46a" },
      ".toml": { Icon: Settings2, color: "#9aa5b1" },
      ".cfg": { Icon: Settings2, color: "#9aa5b1" },
      ".ini": { Icon: Settings2, color: "#9aa5b1" },
      ".args": { Icon: Settings2, color: "#9aa5b1" },
      ".md": { Icon: BookOpen, color: "#e9c46a" },
      ".txt": { Icon: FileText, color: "#9aa5b1" },
      ".html": { Icon: Globe, color: "#f95738" },
      ".xml": { Icon: FileCode, color: "#f4a261" },
      ".png": { Icon: FileImage, color: "#e9c46a" },
      ".jpg": { Icon: FileImage, color: "#e9c46a" },
      ".jpeg": { Icon: FileImage, color: "#e9c46a" },
      ".gif": { Icon: FileImage, color: "#e9c46a" },
      ".svg": { Icon: FileImage, color: "#e9c46a" },
      ".log": { Icon: ScrollText, color: "#9aa5b1" },
      ".db": { Icon: Database, color: "#ee964b" },
      ".sqlite": { Icon: Database, color: "#ee964b" },
      ".sh": { Icon: SquareTerminal, color: "#e76f51" },
      ".ps1": { Icon: SquareTerminal, color: "#f4a261" },
    },
  },
  {
    id: "mono",
    name: "Mono",
    nameAr: "أحادي",
    blurb: "No colors · inherits text color",
    blurbAr: "بدون ألوان · يتبع لون النص",
    folderClosed: { Icon: Folder },
    folderOpen: { Icon: FolderOpen },
    fileDefault: { Icon: File },
    folders: {
      tests: { Icon: FlaskConical },
      test: { Icon: FlaskConical },
      results: { Icon: Archive },
      pom: { Icon: Blocks },
      libraries: { Icon: Package },
      library: { Icon: Package },
      resources: { Icon: Boxes },
      utilities: { Icon: Wrench },
      utility: { Icon: Wrench },
      locators: { Icon: MapPin },
      keywords: { Icon: Puzzle },
      variables: { Icon: Braces },
      configurations: { Icon: Settings2 },
      downloads: { Icon: FolderDown },
      uploads: { Icon: FolderUp },
      docs: { Icon: BookOpen },
      ".git": { Icon: GitBranch },
    },
    files: {
      ".robot": { Icon: Bot },
      ".resource": { Icon: Boxes },
      ".py": { Icon: FileCode2 },
      ".yaml": { Icon: FileCog },
      ".yml": { Icon: FileCog },
      ".json": { Icon: FileJson2 },
      ".toml": { Icon: Settings2 },
      ".cfg": { Icon: Settings2 },
      ".ini": { Icon: Settings2 },
      ".args": { Icon: Settings2 },
      ".md": { Icon: BookOpen },
      ".txt": { Icon: FileText },
      ".html": { Icon: Globe },
      ".xml": { Icon: FileCode },
      ".png": { Icon: FileImage },
      ".jpg": { Icon: FileImage },
      ".jpeg": { Icon: FileImage },
      ".gif": { Icon: FileImage },
      ".svg": { Icon: FileImage },
      ".log": { Icon: ScrollText },
      ".db": { Icon: Database },
      ".sqlite": { Icon: Database },
      ".sh": { Icon: SquareTerminal },
      ".ps1": { Icon: SquareTerminal },
    },
  },
  {
    id: "forest",
    name: "Forest",
    nameAr: "غابة",
    blurb: "Greens & earth tones · forest calm",
    blurbAr: "أخضر وترابي · هدوء الغابة",
    folderClosed: { Icon: Folder, color: "#a7c080" },
    folderOpen: { Icon: FolderOpen, color: "#a7c080" },
    fileDefault: { Icon: File, color: "#9da9a0" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#8fbf6b", test: "#8fbf6b", pom: "#6b8f71",
      libraries: "#a7c080", library: "#a7c080", resources: "#8fbf6b",
      locators: "#d3c6aa", keywords: "#a7c080", variables: "#8fbf6b",
      downloads: "#8fbf6b", uploads: "#a7c080", docs: "#d3c6aa", ".git": "#5d8a4d",
    }, "#9da9a0"),
    files: paint(FILE_SHAPES, {
      ".robot": "#8fbf6b", ".resource": "#a7c080", ".py": "#7fb069",
      ".json": "#d3c6aa", ".md": "#a7c080", ".html": "#6b8f71",
      ".xml": "#7fb069", ".png": "#d3c6aa", ".jpg": "#d3c6aa",
      ".jpeg": "#d3c6aa", ".gif": "#d3c6aa", ".svg": "#d3c6aa",
      ".db": "#5d8a4d", ".sqlite": "#5d8a4d",
      ".sh": "#8fbf6b", ".ps1": "#7fb069",
    }, "#9da9a0"),
  },
  {
    id: "rose",
    name: "Rosé",
    nameAr: "وردي",
    blurb: "Pinks & golds · soft romantic glow",
    blurbAr: "وردي وذهبي · توهج رومانسي ناعم",
    folderClosed: { Icon: Folder, color: "#ebbcba" },
    folderOpen: { Icon: FolderOpen, color: "#ebbcba" },
    fileDefault: { Icon: File, color: "#908caa" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#f6c177", test: "#f6c177", pom: "#c4a7e7",
      libraries: "#ebbcba", library: "#ebbcba", resources: "#c4a7e7",
      locators: "#eb6f92", keywords: "#c4a7e7", variables: "#9ccfd8",
      downloads: "#f6c177", uploads: "#9ccfd8", docs: "#ebbcba", ".git": "#eb6f92",
    }, "#908caa"),
    files: paint(FILE_SHAPES, {
      ".robot": "#eb6f92", ".resource": "#c4a7e7", ".py": "#9ccfd8",
      ".json": "#f6c177", ".md": "#ebbcba", ".html": "#eb6f92",
      ".xml": "#9ccfd8", ".png": "#c4a7e7", ".jpg": "#c4a7e7",
      ".jpeg": "#c4a7e7", ".gif": "#c4a7e7", ".svg": "#c4a7e7",
      ".db": "#f6c177", ".sqlite": "#f6c177",
      ".sh": "#31748f", ".ps1": "#9ccfd8",
    }, "#908caa"),
  },
  {
    id: "grape",
    name: "Grape",
    nameAr: "عنبي",
    blurb: "Purples & violets · deep dusk",
    blurbAr: "بنفسجي · غسق عميق",
    folderClosed: { Icon: Folder, color: "#a78bfa" },
    folderOpen: { Icon: FolderOpen, color: "#a78bfa" },
    fileDefault: { Icon: File, color: "#a8a29e" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#e879f9", test: "#e879f9", pom: "#8b5cf6",
      libraries: "#c4b5fd", library: "#c4b5fd", resources: "#a78bfa",
      locators: "#f0abfc", keywords: "#c4b5fd", variables: "#a78bfa",
      downloads: "#e879f9", uploads: "#c4b5fd", docs: "#ddd6fe", ".git": "#8b5cf6",
    }, "#a8a29e"),
    files: paint(FILE_SHAPES, {
      ".robot": "#e879f9", ".resource": "#c4b5fd", ".py": "#a78bfa",
      ".json": "#f0abfc", ".md": "#ddd6fe", ".html": "#e879f9",
      ".xml": "#a78bfa", ".png": "#f0abfc", ".jpg": "#f0abfc",
      ".jpeg": "#f0abfc", ".gif": "#f0abfc", ".svg": "#f0abfc",
      ".db": "#8b5cf6", ".sqlite": "#8b5cf6",
      ".sh": "#e879f9", ".ps1": "#c4b5fd",
    }, "#a8a29e"),
  },
  {
    id: "accent",
    name: "Accent",
    nameAr: "مميز",
    blurb: "Everything in your accent color",
    blurbAr: "كل شيء بلون التمييز",
    folderClosed: { Icon: Folder, color: "var(--accent)" },
    folderOpen: { Icon: FolderOpen, color: "var(--accent)" },
    fileDefault: { Icon: File, color: "var(--accent)" },
    folders: paint(FOLDER_SHAPES, {}, "var(--accent)"),
    files: paint(FILE_SHAPES, {}, "var(--accent)"),
  },
  {
    id: "neon",
    name: "Neon",
    nameAr: "نيون",
    blurb: "Electric brights · high voltage",
    blurbAr: "ألوان كهربائية · جهد عالٍ",
    folderClosed: { Icon: Folder, color: "#06b6d4" },
    folderOpen: { Icon: FolderOpen, color: "#06b6d4" },
    fileDefault: { Icon: File, color: "#64748b" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#84cc16", test: "#84cc16", pom: "#a855f7",
      libraries: "#06b6d4", library: "#06b6d4", resources: "#a855f7",
      locators: "#f43f5e", keywords: "#d946ef", variables: "#22d3ee",
      downloads: "#84cc16", uploads: "#22d3ee", docs: "#e879f9", ".git": "#f43f5e",
    }, "#64748b"),
    files: paint(FILE_SHAPES, {
      ".robot": "#84cc16", ".resource": "#d946ef", ".py": "#06b6d4",
      ".json": "#eab308", ".md": "#22d3ee", ".html": "#f43f5e",
      ".xml": "#06b6d4", ".png": "#e879f9", ".jpg": "#e879f9",
      ".jpeg": "#e879f9", ".gif": "#e879f9", ".svg": "#e879f9",
      ".db": "#a855f7", ".sqlite": "#a855f7",
      ".sh": "#84cc16", ".ps1": "#22d3ee",
    }, "#64748b"),
  },
  {
    id: "crimson",
    name: "Crimson",
    nameAr: "قرمزي",
    blurb: "Reds & embers · bold and warm",
    blurbAr: "أحمر وجمر · جريء ودافئ",
    folderClosed: { Icon: Folder, color: "#dc2626" },
    folderOpen: { Icon: FolderOpen, color: "#dc2626" },
    fileDefault: { Icon: File, color: "#78716c" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#f87171", test: "#f87171", pom: "#b91c1c",
      libraries: "#ef4444", library: "#ef4444", resources: "#dc2626",
      locators: "#be123c", keywords: "#f87171", variables: "#ef4444",
      downloads: "#f87171", uploads: "#ef4444", docs: "#fca5a5", ".git": "#991b1b",
    }, "#78716c"),
    files: paint(FILE_SHAPES, {
      ".robot": "#dc2626", ".resource": "#f87171", ".py": "#ef4444",
      ".json": "#fca5a5", ".md": "#fca5a5", ".html": "#b91c1c",
      ".xml": "#ef4444", ".png": "#f9a8d4", ".jpg": "#f9a8d4",
      ".jpeg": "#f9a8d4", ".gif": "#f9a8d4", ".svg": "#f9a8d4",
      ".db": "#991b1b", ".sqlite": "#991b1b",
      ".sh": "#dc2626", ".ps1": "#f87171",
    }, "#78716c"),
  },
  {
    id: "sand",
    name: "Sand",
    nameAr: "رملي",
    blurb: "Warm neutrals · desert calm",
    blurbAr: "ترابي دافئ · هدوء الصحراء",
    folderClosed: { Icon: Folder, color: "#b8956a" },
    folderOpen: { Icon: FolderOpen, color: "#b8956a" },
    fileDefault: { Icon: File, color: "#8a7f72" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#7d9b4a", test: "#7d9b4a", pom: "#96613c",
      libraries: "#c2a878", library: "#c2a878", resources: "#b87d4b",
      locators: "#c2410c", keywords: "#c2a878", variables: "#7d9b4a",
      downloads: "#7d9b4a", uploads: "#c2a878", docs: "#c9b183", ".git": "#6f4e37",
    }, "#8a7f72"),
    files: paint(FILE_SHAPES, {
      ".robot": "#7d9b4a", ".resource": "#b87d4b", ".py": "#b8956a",
      ".json": "#c9a227", ".md": "#c2a878", ".html": "#c2410c",
      ".xml": "#b8956a", ".png": "#d6c39a", ".jpg": "#d6c39a",
      ".jpeg": "#d6c39a", ".gif": "#d6c39a", ".svg": "#d6c39a",
      ".db": "#6f4e37", ".sqlite": "#6f4e37",
      ".sh": "#7d9b4a", ".ps1": "#b8956a",
    }, "#8a7f72"),
  },
  {
    id: "arctic",
    name: "Arctic",
    nameAr: "قطبي",
    blurb: "Glacial steel · frost calm",
    blurbAr: "فولاذ جليدي · هدوء الصقيع",
    folderClosed: { Icon: Folder, color: "#5b8db8" },
    folderOpen: { Icon: FolderOpen, color: "#5b8db8" },
    fileDefault: { Icon: File, color: "#8a9aa8" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#63b3b3", test: "#63b3b3", pom: "#4a7ebb",
      libraries: "#7aa7cc", library: "#7aa7cc", resources: "#63b3b3",
      locators: "#2f6f8f", keywords: "#7aa7cc", variables: "#63b3b3",
      downloads: "#63b3b3", uploads: "#7aa7cc", docs: "#9db8cc", ".git": "#2f6f8f",
    }, "#8a9aa8"),
    files: paint(FILE_SHAPES, {
      ".robot": "#3d9999", ".resource": "#7aa7cc", ".py": "#5b8db8",
      ".json": "#9db8cc", ".md": "#7aa7cc", ".html": "#2f6f8f",
      ".xml": "#5b8db8", ".png": "#9db8cc", ".jpg": "#9db8cc",
      ".jpeg": "#9db8cc", ".gif": "#9db8cc", ".svg": "#9db8cc",
      ".db": "#2f6f8f", ".sqlite": "#2f6f8f",
      ".sh": "#3d9999", ".ps1": "#5b8db8",
    }, "#8a9aa8"),
  },
  {
    id: "lime",
    name: "Lime",
    nameAr: "ليموني",
    blurb: "Zesty lime · electric spring",
    blurbAr: "ليمون منعش · ربيع كهربائي",
    folderClosed: { Icon: Folder, color: "#65a30d" },
    folderOpen: { Icon: FolderOpen, color: "#65a30d" },
    fileDefault: { Icon: File, color: "#78716c" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#84cc16", test: "#84cc16", pom: "#4d7c0f",
      libraries: "#84cc16", library: "#84cc16", resources: "#65a30d",
      locators: "#3f6212", keywords: "#a3e635", variables: "#65a30d",
      downloads: "#84cc16", uploads: "#a3e635", docs: "#bef264", ".git": "#365314",
    }, "#78716c"),
    files: paint(FILE_SHAPES, {
      ".robot": "#4d7c0f", ".resource": "#65a30d", ".py": "#84cc16",
      ".json": "#bef264", ".md": "#a3e635", ".html": "#3f6212",
      ".xml": "#65a30d", ".png": "#bef264", ".jpg": "#bef264",
      ".jpeg": "#bef264", ".gif": "#bef264", ".svg": "#bef264",
      ".db": "#365314", ".sqlite": "#365314",
      ".sh": "#4d7c0f", ".ps1": "#65a30d",
    }, "#78716c"),
  },
  {
    id: "royal",
    name: "Royal",
    nameAr: "ملكي",
    blurb: "Deep blue & gold · regal glow",
    blurbAr: "أزرق عميق وذهبي · توهج ملكي",
    folderClosed: { Icon: Folder, color: "#2b5cb8" },
    folderOpen: { Icon: FolderOpen, color: "#2b5cb8" },
    fileDefault: { Icon: File, color: "#64748b" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#b8952e", test: "#b8952e", pom: "#1e40af",
      libraries: "#3b82f6", library: "#3b82f6", resources: "#2b5cb8",
      locators: "#c9a227", keywords: "#3b82f6", variables: "#b8952e",
      downloads: "#b8952e", uploads: "#3b82f6", docs: "#d9c27a", ".git": "#7f1d1d",
    }, "#64748b"),
    files: paint(FILE_SHAPES, {
      ".robot": "#b8952e", ".resource": "#3b82f6", ".py": "#2b5cb8",
      ".json": "#d4af37", ".md": "#d9c27a", ".html": "#1e40af",
      ".xml": "#3b82f6", ".png": "#d4af37", ".jpg": "#d4af37",
      ".jpeg": "#d4af37", ".gif": "#d4af37", ".svg": "#d4af37",
      ".db": "#312e81", ".sqlite": "#312e81",
      ".sh": "#b8952e", ".ps1": "#2b5cb8",
    }, "#64748b"),
  },
  {
    id: "candy",
    name: "Candy",
    nameAr: "حلوى",
    blurb: "Full rainbow · sweet scan",
    blurbAr: "قوس قزح · مسح سريع",
    folderClosed: { Icon: Folder, color: "#ff5d8f" },
    folderOpen: { Icon: FolderOpen, color: "#ff5d8f" },
    fileDefault: { Icon: File, color: "#8a8f98" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#ff4d6d", test: "#ff4d6d", pom: "#9d4edd",
      libraries: "#4cc9f0", library: "#4cc9f0", resources: "#7b2cbf",
      locators: "#ff006e", keywords: "#8338ec", variables: "#3a86ff",
      downloads: "#06d6a0", uploads: "#4cc9f0", docs: "#ffbe0b", ".git": "#6c757d",
    }, "#8a8f98"),
    files: paint(FILE_SHAPES, {
      ".robot": "#ff4d6d", ".resource": "#9d4edd", ".py": "#3a86ff",
      ".json": "#ffbe0b", ".md": "#06d6a0", ".html": "#ff5400",
      ".xml": "#8338ec", ".png": "#f72585", ".jpg": "#f72585",
      ".jpeg": "#f72585", ".gif": "#f72585", ".svg": "#f72585",
      ".db": "#5a189a", ".sqlite": "#5a189a",
      ".sh": "#06d6a0", ".ps1": "#3a86ff",
    }, "#8a8f98"),
  },
  {
    id: "ember",
    name: "Ember",
    nameAr: "جمرة",
    blurb: "Burnt orange & charcoal · smoldering glow",
    blurbAr: "برتقالي محترق وفحمي · توهج مشتعل",
    folderClosed: { Icon: Folder, color: "#b45309" },
    folderOpen: { Icon: FolderOpen, color: "#b45309" },
    fileDefault: { Icon: File, color: "#57534c" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#f97316", test: "#f97316", pom: "#7c2d12",
      libraries: "#ea580c", library: "#ea580c", resources: "#c2410c",
      locators: "#dc2626", keywords: "#f97316", variables: "#ea580c",
      downloads: "#f97316", uploads: "#ea580c", docs: "#fdba74", ".git": "#7f1d1d",
    }, "#57534c"),
    files: paint(FILE_SHAPES, {
      ".robot": "#ea580c", ".resource": "#c2410c", ".py": "#f97316",
      ".json": "#fdba74", ".md": "#fdba74", ".html": "#dc2626",
      ".xml": "#f97316", ".png": "#fed7aa", ".jpg": "#fed7aa",
      ".jpeg": "#fed7aa", ".gif": "#fed7aa", ".svg": "#fed7aa",
      ".db": "#7c2d12", ".sqlite": "#7c2d12",
      ".sh": "#ea580c", ".ps1": "#f97316",
    }, "#57534c"),
  },
  {
    id: "retro",
    name: "Retro",
    nameAr: "قديم",
    blurb: "Cream & faded poster · washed vintage",
    blurbAr: "كريمي وباهت · عتيق مغسول",
    folderClosed: { Icon: Folder, color: "#d4a373" },
    folderOpen: { Icon: FolderOpen, color: "#d4a373" },
    fileDefault: { Icon: File, color: "#93897f" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#c1666b", test: "#c1666b", pom: "#4d908e",
      libraries: "#d4a373", library: "#d4a373", resources: "#b5c99a",
      locators: "#c1666b", keywords: "#e9c46a", variables: "#4d908e",
      downloads: "#b5c99a", uploads: "#4d908e", docs: "#e9c46a", ".git": "#6f4e37",
    }, "#93897f"),
    files: paint(FILE_SHAPES, {
      ".robot": "#c1666b", ".resource": "#b5c99a", ".py": "#4d908e",
      ".json": "#e9c46a", ".md": "#d4a373", ".html": "#c1666b",
      ".xml": "#4d908e", ".png": "#d4a373", ".jpg": "#d4a373",
      ".jpeg": "#d4a373", ".gif": "#d4a373", ".svg": "#d4a373",
      ".db": "#6f4e37", ".sqlite": "#6f4e37",
      ".sh": "#b5c99a", ".ps1": "#4d908e",
    }, "#93897f"),
  },
  {
    id: "gold",
    name: "Gold",
    nameAr: "ذهبي",
    blurb: "Brass & amber · metallic shine",
    blurbAr: "نحاسي وكهرماني · لمعة معدنية",
    folderClosed: { Icon: Folder, color: "#ca8a04" },
    folderOpen: { Icon: FolderOpen, color: "#ca8a04" },
    fileDefault: { Icon: File, color: "#78716c" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#eab308", test: "#eab308", pom: "#854d0e",
      libraries: "#eab308", library: "#eab308", resources: "#ca8a04",
      locators: "#92400e", keywords: "#facc15", variables: "#d4af37",
      downloads: "#eab308", uploads: "#facc15", docs: "#fde68a", ".git": "#713f12",
    }, "#78716c"),
    files: paint(FILE_SHAPES, {
      ".robot": "#a16207", ".resource": "#ca8a04", ".py": "#d4af37",
      ".json": "#fde68a", ".md": "#facc15", ".html": "#92400e",
      ".xml": "#d4af37", ".png": "#fde68a", ".jpg": "#fde68a",
      ".jpeg": "#fde68a", ".gif": "#fde68a", ".svg": "#fde68a",
      ".db": "#713f12", ".sqlite": "#713f12",
      ".sh": "#a16207", ".ps1": "#ca8a04",
    }, "#78716c"),
  },
  {
    id: "storm",
    name: "Storm",
    nameAr: "عاصفة",
    blurb: "Slate & lightning · thunder charge",
    blurbAr: "رمادي وبرق · شحنة رعدية",
    folderClosed: { Icon: Folder, color: "#475569" },
    folderOpen: { Icon: FolderOpen, color: "#475569" },
    fileDefault: { Icon: File, color: "#64748b" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#facc15", test: "#facc15", pom: "#334155",
      libraries: "#38bdf8", library: "#38bdf8", resources: "#0ea5e9",
      locators: "#fb7185", keywords: "#38bdf8", variables: "#7dd3fc",
      downloads: "#facc15", uploads: "#38bdf8", docs: "#94a3b8", ".git": "#334155",
    }, "#64748b"),
    files: paint(FILE_SHAPES, {
      ".robot": "#facc15", ".resource": "#0ea5e9", ".py": "#38bdf8",
      ".json": "#eab308", ".md": "#7dd3fc", ".html": "#0284c7",
      ".xml": "#38bdf8", ".png": "#94a3b8", ".jpg": "#94a3b8",
      ".jpeg": "#94a3b8", ".gif": "#94a3b8", ".svg": "#94a3b8",
      ".db": "#334155", ".sqlite": "#334155",
      ".sh": "#facc15", ".ps1": "#38bdf8",
    }, "#64748b"),
  },
  {
    id: "pulse",
    name: "Pulse",
    nameAr: "نبض",
    blurb: "Candy colors · always pulsing (explorer + panels)",
    blurbAr: "ألوان حلوى · نابض دائمًا (المستكشف + اللوحات)",
    stroke: 2.1,
    motion: "pulse",
    folderClosed: { Icon: Folder, color: "#ff5d8f" },
    folderOpen: { Icon: FolderOpen, color: "#ff5d8f" },
    fileDefault: { Icon: File, color: "#8a8f98" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#ff4d6d", test: "#ff4d6d", pom: "#9d4edd",
      libraries: "#4cc9f0", library: "#4cc9f0", resources: "#7b2cbf",
      locators: "#ff006e", keywords: "#8338ec", variables: "#3a86ff",
      downloads: "#06d6a0", uploads: "#4cc9f0", docs: "#ffbe0b", ".git": "#6c757d",
    }, "#8a8f98"),
    files: paint(FILE_SHAPES, {
      ".robot": "#ff4d6d", ".resource": "#9d4edd", ".py": "#3a86ff",
      ".json": "#ffbe0b", ".md": "#06d6a0", ".html": "#ff5400",
      ".xml": "#8338ec", ".png": "#f72585", ".jpg": "#f72585",
      ".jpeg": "#f72585", ".gif": "#f72585", ".svg": "#f72585",
      ".db": "#5a189a", ".sqlite": "#5a189a",
      ".sh": "#06d6a0", ".ps1": "#3a86ff",
    }, "#8a8f98"),
  },
  {
    id: "orbit",
    name: "Orbit",
    nameAr: "مدار",
    blurb: "Ocean blues · always floating (explorer + panels)",
    blurbAr: "أزرق محيطي · عائم دائمًا (المستكشف + اللوحات)",
    motion: "orbit",
    folderClosed: { Icon: Folder, color: "#5aa9e6" },
    folderOpen: { Icon: FolderOpen, color: "#5aa9e6" },
    fileDefault: { Icon: File, color: "#9aa5b1" },
    folders: paint(FOLDER_SHAPES, {
      tests: "#64dfdf", test: "#64dfdf", pom: "#4895ef",
      libraries: "#4cc9f0", library: "#4cc9f0", resources: "#48cae4",
      locators: "#00b4d8", keywords: "#90e0ef", variables: "#5aa9e6",
      downloads: "#64dfdf", uploads: "#4cc9f0", docs: "#90e0ef", ".git": "#0077b6",
    }, "#9aa5b1"),
    files: paint(FILE_SHAPES, {
      ".robot": "#64dfdf", ".resource": "#48cae4", ".py": "#5aa9e6",
      ".json": "#90e0ef", ".md": "#4cc9f0", ".html": "#00b4d8",
      ".xml": "#5aa9e6", ".png": "#90e0ef", ".jpg": "#90e0ef",
      ".jpeg": "#90e0ef", ".gif": "#90e0ef", ".svg": "#90e0ef",
      ".db": "#0077b6", ".sqlite": "#0077b6",
      ".sh": "#64dfdf", ".ps1": "#4cc9f0",
    }, "#9aa5b1"),
  },
  {
    id: "linemotion",
    name: "Line Motion",
    nameAr: "حركة خطية",
    blurb: "Real line-md animated SVG · draw-once files, looping panels",
    blurbAr: "أيقونات line-md متحركة حقيقية · ملفات تُرسم مرة، ولوحات تدور",
    motion: "line",
    folderClosed: { Icon: LineMdFolder, color: "#e8b64c" },
    folderOpen: { Icon: LineMdFolderTwotone, color: "#e8b64c" },
    fileDefault: { Icon: LineMdDocument, color: "#8b94a7" },
    folders: {
      tests: { Icon: LineMdFolder, color: "#34d399" },
      test: { Icon: LineMdFolder, color: "#34d399" },
      results: { Icon: LineMdFolder, color: "#8b94a7" },
      pom: { Icon: LineMdFolder, color: "#c084fc" },
      libraries: { Icon: LineMdFolder, color: "#6b9bff" },
      library: { Icon: LineMdFolder, color: "#6b9bff" },
      resources: { Icon: LineMdFolder, color: "#c084fc" },
      utilities: { Icon: LineMdFolder, color: "#8b94a7" },
      utility: { Icon: LineMdFolder, color: "#8b94a7" },
      locators: { Icon: LineMdFolder, color: "#f87171" },
      keywords: { Icon: LineMdFolder, color: "#c084fc" },
      variables: { Icon: LineMdFolder, color: "#6b9bff" },
      configurations: { Icon: LineMdFolder, color: "#8b94a7" },
      downloads: { Icon: LineMdFolder, color: "#34d399" },
      uploads: { Icon: LineMdFolder, color: "#6b9bff" },
      docs: { Icon: LineMdFolder, color: "#e8b64c" },
      ".git": { Icon: LineMdFolder, color: "#f87171" },
    },
    files: {
      ".robot": { Icon: LineMdDocumentCode, color: "#34d399" },
      ".resource": { Icon: LineMdDocumentList, color: "#c084fc" },
      ".py": { Icon: LineMdDocumentCode, color: "#6b9bff" },
      ".yaml": { Icon: LineMdDocumentReport, color: "#8b94a7" },
      ".yml": { Icon: LineMdDocumentReport, color: "#8b94a7" },
      ".json": { Icon: LineMdDocumentReport, color: "#fbbf24" },
      ".jsonl": { Icon: LineMdDocumentReport, color: "#fbbf24" },
      ".ndjson": { Icon: LineMdDocumentReport, color: "#fbbf24" },
      ".js": { Icon: LineMdDocumentCode, color: "#fbbf24" },
      ".mjs": { Icon: LineMdDocumentCode, color: "#fbbf24" },
      ".cjs": { Icon: LineMdDocumentCode, color: "#fbbf24" },
      ".ts": { Icon: LineMdDocumentCode, color: "#6b9bff" },
      ".tsx": { Icon: LineMdDocumentCode, color: "#6b9bff" },
      ".csv": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".tsv": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".xlsx": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".xlsm": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".xls": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".ods": { Icon: LineMdDocumentReport, color: "#34d399" },
      ".docx": { Icon: LineMdDocumentList, color: "#6b9bff" },
      ".doc": { Icon: LineMdDocumentList, color: "#6b9bff" },
      ".pdf": { Icon: LineMdFileDocument, color: "#f87171" },
      ".toml": { Icon: LineMdDocument, color: "#8b94a7" },
      ".cfg": { Icon: LineMdDocument, color: "#8b94a7" },
      ".ini": { Icon: LineMdDocument, color: "#8b94a7" },
      ".args": { Icon: LineMdDocument, color: "#8b94a7" },
      ".md": { Icon: LineMdDocumentList, color: "#6b9bff" },
      ".txt": { Icon: LineMdDocument, color: "#8b94a7" },
      ".env": { Icon: LineMdDocument, color: "#8b94a7" },
      ".properties": { Icon: LineMdDocument, color: "#8b94a7" },
      ".diff": { Icon: LineMdFileDocument, color: "#fbbf24" },
      ".patch": { Icon: LineMdFileDocument, color: "#fbbf24" },
      makefile: { Icon: LineMdDocumentList, color: "#34d399" },
      ".html": { Icon: LineMdDocumentCode, color: "#f87171" },
      ".xml": { Icon: LineMdDocumentReport, color: "#6b9bff" },
      ".png": { Icon: LineMdImage, color: "#c084fc" },
      ".jpg": { Icon: LineMdImage, color: "#c084fc" },
      ".jpeg": { Icon: LineMdImage, color: "#c084fc" },
      ".gif": { Icon: LineMdImage, color: "#c084fc" },
      ".svg": { Icon: LineMdImage, color: "#c084fc" },
      ".webp": { Icon: LineMdImage, color: "#c084fc" },
      ".bmp": { Icon: LineMdImage, color: "#c084fc" },
      ".ico": { Icon: LineMdImage, color: "#c084fc" },
      ".log": { Icon: LineMdFileDocument, color: "#8b94a7" },
      ".db": { Icon: LineMdDocumentReport, color: "#fbbf24" },
      ".sqlite": { Icon: LineMdDocumentReport, color: "#fbbf24" },
      ".sh": { Icon: LineMdDocumentCode, color: "#34d399" },
      ".bash": { Icon: LineMdDocumentCode, color: "#34d399" },
      ".zsh": { Icon: LineMdDocumentCode, color: "#34d399" },
      ".ksh": { Icon: LineMdDocumentCode, color: "#34d399" },
      ".ps1": { Icon: LineMdDocumentCode, color: "#6b9bff" },
      dockerfile: { Icon: LineMdDocumentReport, color: "#6b9bff" },
      ".dockerignore": { Icon: LineMdDocument, color: "#8b94a7" },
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

/** Packs with always-on motion (explorer tree + dock panels via [data-iconpack] CSS). */
export const MOTION_PACK_IDS = ["pulse", "orbit", "linemotion"] as const;
export type MotionPackId = (typeof MOTION_PACK_IDS)[number];

export function isMotionPack(id: unknown): boolean {
  return typeof id === "string" && (MOTION_PACK_IDS as readonly string[]).includes(id.trim());
}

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
