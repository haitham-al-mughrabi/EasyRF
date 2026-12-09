// Central file-kind detection for rich previews.
// Single source of truth for: which files get a Preview/Code toggle in the
// main editor area, which default to Preview, and which are binary-only
// (excel workbooks read via base64, never through the text pipeline).
//
// KEEP IN SYNC: `languageForFile` in robotLanguage.ts (Monaco language for
// the Code side) and `icons.tsx` (explorer glyphs).

export type PreviewKind =
  | "csv"
  | "tsv"
  | "excel"
  | "markdown"
  | "json"
  | "jsonl"
  | "xml"
  | "yaml"
  | "toml"
  | "ini"
  | "log"
  | "docx"
  | "svg"
  | "python"
  | "compose"
  | "makefile"
  | "diff"
  | "ignore"
  | "requirements"
  | "shell"
  | "dockerfile"
  | "html"
  | "image"
  | "pdf"
  | "text";

/** Extensionless / conventional config basenames by content type. */
function specialBasename(path: string): PreviewKind | null {
  const base = lowerBase(path);
  if (
    base === "dockerfile" ||
    base === "containerfile" ||
    base === ".dockerignore" ||
    base === ".containerignore" ||
    base.startsWith("dockerfile.") ||
    base.startsWith("containerfile.") ||
    base.endsWith(".dockerfile")
  )
    return "dockerfile";
  // `.env`, `.env.local`, … are INI-style KEY=value files.
  if (base === ".env" || base.startsWith(".env.")) return "ini";
  // Extensionless build files.
  if (base === "makefile" || base === "gnumakefile" || base === "bsdmakefile" || base.startsWith("makefile.")) return "makefile";
  if (base === "justfile" || base === ".justfile" || base.startsWith("justfile.")) return "makefile";
  // Procfile (web: cmd) and Earthfile (FROM/RUN) reuse the ini/docker parsers.
  if (base === "procfile") return "ini";
  if (base === "earthfile") return "dockerfile";
  if (base === ".gitmodules") return "ini";
  if (base === ".yamllint" || base === ".yamllint.yml" || base === ".yamllint.yaml") return "yaml";
  if (base === ".editorconfig") return "ini";
  // Lockfiles / manifests known by name.
  if (base === "pipfile") return "toml";
  if (base === "pipfile.lock") return "json";
  if (base === "poetry.lock") return "toml";
  if (base === ".babelrc") return "json";
  // Config linters / tooling with INI shape but no (or misleading) extension.
  if (base === ".npmrc" || base === ".flake8" || base === ".bandit" || base === ".pylintrc" || base === ".coveragerc") return "ini";
  // Git ignore-style pattern files.
  if (base === ".gitignore" || base === ".gitattributes" || base === ".gitexclude") return "ignore";
  return null;
}

function lowerBase(path: string): string {
  const p = String(path ?? "").replace(/\\/g, "/");
  return p.split("/").filter(Boolean).pop()?.toLowerCase() ?? "";
}

function lowerExt(base: string): string {
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot).toLowerCase();
}

export function previewKindFor(path: string): PreviewKind {
  const base = lowerBase(path);
  const ext = lowerExt(base);

  // Extensionless / conventional basenames first (Dockerfile, .env,
  // Makefile, Pipfile, … have no useful extension to match on).
  const special = specialBasename(path);
  if (special) return special;
  if (isRequirementsTxt(base, ext)) return "requirements";
  // Compose files stay YAML for editing, but get their own service preview.
  if (/^(docker-)?compose(\..*)?\.ya?ml$/.test(base)) return "compose";

  switch (ext) {
    case ".csv":
    case ".psv":
      return "csv";
    case ".tsv":
    case ".tab":
      return "tsv";
    case ".xlsx":
    case ".xlsm":
    case ".xltx":
    case ".xltm":
    case ".xls":
    case ".xlt":
    case ".ods":
      return "excel";
    case ".md":
    case ".markdown":
    case ".mdown":
    case ".mkd":
    case ".mkdown":
      return "markdown";
    case ".json":
    case ".jsonc":
    case ".json5":
      return "json";
    case ".jsonl":
    case ".ndjson":
    case ".jsonlines":
      return "jsonl";
    case ".xml":
    case ".xsl":
    case ".xslt":
    case ".xsd":
    case ".wsdl":
    case ".plist":
    case ".rss":
    case ".atom":
    case ".svgz":
      return "xml";
    case ".svg":
      return "svg";
    case ".yml":
    case ".yaml":
      // docker-compose.*.yml stays yaml (correct language + yaml preview).
      return "yaml";
    case ".toml":
      return "toml";
    case ".ini":
    case ".cfg":
    case ".properties":
      return "ini";
    case ".log":
      return "log";
    case ".docx":
    case ".doc":
    case ".odt":
    case ".ott":
      return "docx";
    case ".py":
    case ".pyw":
      return "python";
    case ".mk":
    case ".mak":
    case ".make":
      return "makefile";
    case ".diff":
    case ".patch":
      return "diff";
    case ".sh":
    case ".bash":
    case ".zsh":
    case ".ksh":
    case ".sh.in":
      return "shell";
    case ".html":
    case ".htm":
    case ".xhtml":
      return "html";
    case ".png":
    case ".jpg":
    case ".jpeg":
    case ".gif":
    case ".bmp":
    case ".webp":
    case ".ico":
    case ".avif":
      return "image";
    case ".pdf":
      return "pdf";
    default:
      break;
  }
  // Extensionless shell scripts (e.g. `run.sh` without ext is covered above;
  // extensionless `install` scripts are plain text — leave as text).
  return "text";
}

/** Kinds that get a Preview/Code toggle in the main area. */
const TOGGLE_KINDS: ReadonlySet<PreviewKind> = new Set([
  "csv",
  "tsv",
  "markdown",
  "json",
  "jsonl",
  "xml",
  "yaml",
  "toml",
  "ini",
  "log",
  "svg",
  "python",
  "compose",
  "makefile",
  "diff",
  "requirements",
  "ignore",
  "shell",
  "dockerfile",
]);

export function hasPreviewToggle(path: string): boolean {
  return TOGGLE_KINDS.has(previewKindFor(path));
}

/** Kinds whose Preview is the default view (data/docs read better rendered).
 *  Code-first kinds (json/xml/yaml/shell/dockerfile/svg/python/makefile) still
 *  offer Preview via the toggle, but open in the editable Code view. */
export function defaultPreviewOn(path: string): boolean {
  const k = previewKindFor(path);
  return k === "csv" || k === "tsv" || k === "markdown" || k === "toml" || k === "ini" || k === "log" || k === "compose" || k === "diff" || k === "requirements" || k === "ignore";
}

/** `.txt`-family requirement lockfiles. */
function isRequirementsTxt(base: string, ext: string): boolean {
  if (ext !== ".txt") return false;
  if (base === "requirements.txt") return true;
  return /^(requirements[-_.].*|.*[-_.]requirements)\.txt$/.test(base);
}

/** `.jsonc` / `.json5` files, plus well-known JSON-with-comments configs
 *  (TypeScript configs are JSONC by definition). */
export function isJsoncPath(path: string): boolean {
  const base = path.replace(/\\/g, "/").split("/").pop()?.toLowerCase() ?? "";
  if (base.endsWith(".jsonc") || base.endsWith(".json5") || base === ".babelrc") return true;
  if (base === "tsconfig.json" || base === "jsconfig.json" || base === ".eslintrc.json") return true;
  return base.startsWith("tsconfig.") && base.endsWith(".json");
}

/** Binary workbooks: never through the text pipeline, viewer reads base64. */
export function isExcelPath(path: string): boolean {
  return previewKindFor(path) === "excel";
}

/** Word documents: same treatment as workbooks (zip read via base64). */
export function isDocxPath(path: string): boolean {
  return previewKindFor(path) === "docx";
}

/** PDFs render in the native webview viewer, never as text. */
export function isPdfPath(path: string): boolean {
  return previewKindFor(path) === "pdf";
}

export function isMarkdownPath(path: string): boolean {
  return previewKindFor(path) === "markdown";
}
