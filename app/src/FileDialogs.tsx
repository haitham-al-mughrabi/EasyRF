import { useEffect, useMemo, useState } from "react";
import { api, type TreeNode } from "./api";
import { suggestTemplate } from "./fileTemplates";
import { useT, type TKey } from "./i18n";
import { FolderIcon } from "./icons";
import { Bot, Boxes, FileCode, FileText, FlaskConical, Folder, ListChecks, Package, Plus, Settings2, Variable, X, Zap } from "lucide-react";
import { joinRoot, stripRootPrefix } from "./paths";

export type NewFileKind = "resource" | "robot" | "pylib" | "variables" | "folder" | "file";

export function kindMeta(kind: NewFileKind): { ext: string; titleKey: TKey } {
  switch (kind) {
    case "resource": return { ext: ".resource", titleKey: "new.resourceTitle" };
    case "robot": return { ext: ".robot", titleKey: "new.robotTitle" };
    case "pylib": return { ext: ".py", titleKey: "new.pyTitle" };
    case "variables": return { ext: ".py", titleKey: "new.varsTitle" };
    case "folder": return { ext: "", titleKey: "new.folderTitle" };
    default: return { ext: "", titleKey: "new.fileTitle" };
  }
}

function sanitizeStem(s: string): string {
  return s.trim().replace(/[\\/:*?"<>|]/g, "").replace(/[\s-]+/g, "_");
}

function toClassName(s: string): string {
  const parts = sanitizeStem(s).split("_").filter(Boolean);
  const cap = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("") || "MyLibrary";
  return /^[A-Za-z]/.test(cap) ? cap : `Lib${cap}`;
}

export function toSnakeCase(s: string): string {
  const spaced = String(s || "").trim().replace(/([a-z0-9])([A-Z])/g, "$1_$2");
  return spaced
    .replace(/[\\/:*?"<>|\s-]+/g, "_")
    .replace(/[^A-Za-z0-9_]/g, "")
    .replace(/__+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

function toFuncName(s: string): string {
  return toSnakeCase(s) || "example_keyword";
}

function toVarToken(s: string): string {
  const raw = String(s || "").trim().replace(/^\$\{|\}$/g, "").trim() || "MY_VAR";
  return raw;
}

export type ImportItemKind = "Resource" | "Library" | "Variables";
export type ImportItem = { path: string; kind: ImportItemKind };

export function importKindForPath(p: string): ImportItemKind {
  const low = String(p || "").toLowerCase();
  if (low.endsWith(".py")) {
    if (low.includes("/locators/") || low.includes("locators/")) return "Variables";
    if (low.includes("/resources/")) return "Variables";
    return "Library";
  }
  if (low.endsWith(".resource")) return "Resource";
  if (low.endsWith(".yaml") || low.endsWith(".yml") || low.endsWith(".json")) return "Variables";
  if (low.includes("/locators/") || low.includes("/resources/")) return "Variables";
  return "Resource";
}

export function toImportStatement(kind: ImportItemKind, path: string): string {
  return `${kind}    ${path}`;
}

function parseLegacyImports(s: string): ImportItem[] {
  return String(s || "")
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((p) => ({ path: p, kind: importKindForPath(p) }));
}

function dedupeImports(items: ImportItem[]): ImportItem[] {
  const seen = new Set<string>();
  const out: ImportItem[] = [];
  for (const it of items) {
    const k = `${it.kind.toLowerCase()}::${it.path.toLowerCase()}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(it);
  }
  return out;
}

// Layer template: 2-level picker (group -> type).
export const LAYER_GROUPS = ["UI", "API", "DB"] as const;
export type LayerGroup = (typeof LAYER_GROUPS)[number];
export const LAYER_TYPES: Record<LayerGroup, { value: string; label: string }[]> = {
  UI: [
    { value: "generic", label: "Generic" },
    { value: "page", label: "Page" },
    { value: "module", label: "Module" },
  ],
  API: [
    { value: "calls", label: "Call" },
    { value: "actions", label: "Action" },
  ],
  DB: [
    { value: "db-command", label: "Command" },
    { value: "db-action", label: "Action" },
  ],
};
export const TEMPLATE_TO_GROUP: Record<string, string> = {
  generic: "UI", page: "UI", module: "UI",
  calls: "API", actions: "API",
  "db-command": "DB", "db-action": "DB",
};
export const TEMPLATE_EXPECTED_DIR: Record<string, string> = {
  generic: "POM/Keywords/UI/Generic",
  page: "POM/Keywords/UI/Pages/Shared",
  module: "POM/Keywords/UI/Modules",
  calls: "POM/Keywords/API/Calls/Shared",
  actions: "POM/Keywords/API/Actions",
  "db-command": "POM/Keywords/DB/Commands",
  "db-action": "POM/Keywords/DB/Actions",
};
export function defaultImportsForTemplate(template: string): ImportItem[] {
  switch (template) {
    case "generic":
      return [{ path: "Utilities/PageSupport.resource", kind: "Resource" }];
    case "page":
      return [
        { path: "POM/Keywords/UI/Generic/Clickables.resource", kind: "Resource" },
        { path: "POM/Locators/Shared/Login.py", kind: "Variables" },
      ];
    case "module":
      return [{ path: "POM/Keywords/UI/Pages/Shared/Login.resource", kind: "Resource" }];
    case "calls":
      return [
        { path: "Libraries/Keywords/RobotRequestsManager.py", kind: "Library" },
        { path: "Resources/Configurations/RootURLs.resource", kind: "Resource" },
        { path: "Resources/Configurations/Execution.resource", kind: "Resource" },
      ];
    case "actions":
      return [
        { path: "Collections", kind: "Library" },
        { path: "POM/Keywords/API/Calls/Shared/Health.resource", kind: "Resource" },
      ];
    case "db-command":
      return [{ path: "DatabaseLibrary", kind: "Library" }];
    case "db-action":
      return [{ path: "POM/Keywords/DB/Commands/Single.resource", kind: "Resource" }];
    default:
      return [];
  }
}

function parseTags(tags: string | undefined, tagsList: string[] | undefined): string[] {
  if (tagsList) return tagsList.map((s) => String(s || "").trim()).filter(Boolean);
  return String(tags || "")
    .split(/[\n,]+/)
    .flatMap((s) => s.trim().split(/\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
}

export function buildFileContent(kind: NewFileKind, opts: {
  fileName: string; template?: string; keywordName?: string; testName?: string;
  doc?: string; tags?: string; tagsList?: string[]; imports?: string; importItems?: ImportItem[]; excludeDefaults?: string[]; className?: string; robotLibs?: string[];
  varName?: string; varValue?: string; varFormat?: string;
  incSettings?: boolean; incKeywords?: boolean; incVariables?: boolean; incTestCases?: boolean;
  pyMode?: "class" | "function";
}): string {
  const title = (opts.fileName || "New").replace(/_/g, " ");
  switch (kind) {
    case "resource": {
      const incS = opts.incSettings ?? true;
      const incK = opts.incKeywords ?? true;
      const incV = opts.incVariables ?? false;
      if (!incS && !incK && !incV) return "";
      const kw = (opts.keywordName || title || "New Keyword").trim() || "New Keyword";
      const doc = (opts.doc || "").trim();
      const userItems = opts.importItems ?? parseLegacyImports(opts.imports || "");
      const excluded = new Set((opts.excludeDefaults ?? []).map((s) => s.toLowerCase()));
      const defaults = opts.template && opts.template !== "blank"
        ? defaultImportsForTemplate(opts.template).filter((d) => !excluded.has(d.path.toLowerCase()))
        : [];
      const merged = dedupeImports([...defaults, ...userItems]);
      const importLines = merged.map((it) => toImportStatement(it.kind, it.path)).join("\n");
      const head = importLines ? `${importLines}\n` : "";
      const parts: string[] = [];
      if (incS) {
        parts.push(`*** Settings ***\n${head}`.trimEnd());
      }
      if (incV) {
        const vn = toVarToken(opts.varName || "MY_VAR");
        const vv = (opts.varValue ?? "").trim() || "hello";
        const token = vn.startsWith("$") ? vn : `\${${vn}}`;
        parts.push(`*** Variables ***\n${token}    ${vv}`);
      }
      if (incK) {
        const tagList = parseTags(opts.tags, opts.tagsList);
        const tagLine = tagList.length ? `    [Tags]    ${tagList.join("    ")}\n` : "";
        // Reuse layer-flavoured body when a template was picked.
        if (opts.template && opts.template !== "blank") {
          const docLine = doc ? `    [Documentation]    ${doc}\n` : `    [Documentation]    Name: ${kw}\n`;
          parts.push(`*** Keywords ***\n${kw}\n${docLine}${tagLine}    Log    TODO: implement`);
        } else {
          parts.push(`*** Keywords ***\n${kw}\n${doc ? `    [Documentation]    ${doc}\n` : ""}${tagLine}    Log    TODO: implement`);
        }
      }
      return parts.join("\n\n\n") + "\n";
    }
    case "robot": {
      const incS = opts.incSettings ?? true;
      const incV = opts.incVariables ?? false;
      const incT = opts.incTestCases ?? true;
      const incK = opts.incKeywords ?? false;
      if (!incS && !incV && !incT && !incK) return "";
      const suiteDoc = (opts.doc || title).trim() || title;
      const tName = (opts.testName || `${title} Smoke`).trim() || "Smoke Test";
      const tagList = parseTags(opts.tags, opts.tagsList);
      const tagsLine = tagList.length ? `    [Tags]    ${tagList.join("    ")}\n` : "";
      const userItems = opts.importItems ?? parseLegacyImports(opts.imports || "");
      const excluded = new Set((opts.excludeDefaults ?? []).map((s) => s.toLowerCase()));
      const defaults = ([
        { path: "POM/Keywords/UI/Modules/Login.resource", kind: "Resource" },
        { path: "POM/Keywords/API/Actions/Health.resource", kind: "Resource" },
      ] as ImportItem[]).filter((d) => !excluded.has(d.path.toLowerCase()));
      const all = dedupeImports([...defaults, ...userItems]);
      const parts: string[] = [];
      if (incS) {
        parts.push(`*** Settings ***\nDocumentation     ${suiteDoc}\n${all.map((it) => toImportStatement(it.kind, it.path)).join("\n")}`);
      }
      if (incV) {
        const vn = toVarToken(opts.varName || "MY_VAR");
        const vv = (opts.varValue ?? "").trim() || "hello";
        const token = vn.startsWith("$") ? vn : `\${${vn}}`;
        parts.push(`*** Variables ***\n${token}    ${vv}`);
      }
      if (incT) {
        parts.push(`*** Test Cases ***\n${tName}\n    [Documentation]    ${suiteDoc}\n${tagsLine}    Log    TODO: implement`);
      }
      if (incK) {
        const kw = (opts.keywordName || `${title} Keyword`).trim() || "New Keyword";
        const docLine = (opts.doc || "").trim() ? `    [Documentation]    ${(opts.doc || "").trim()}\n` : "";
        parts.push(`*** Keywords ***\n${kw}\n${docLine}    Log    TODO: implement`);
      }
      return parts.join("\n\n\n") + "\n";
    }
    case "pylib": {
      const mode = opts.pyMode ?? "class";
      const docText = (opts.doc || `${title} library`).trim();
      const { imports: libImports, initLines } = robotLibCode(opts.robotLibs ?? []);
      const importBlock = libImports.length ? `${libImports.join("\n")}\n` : "";
      if (mode === "function") {
        const fn = toFuncName(opts.keywordName || opts.fileName || "example_keyword");
        const bodyInit = initLines.map((l) => `    ${l.replace(/^self\./, "")}`).join("\n");
        const body = [`    """TODO: document this keyword."""`, bodyInit, `    raise NotImplementedError`].filter(Boolean).join("\n");
        return `"""${docText}"""\n${importBlock}\n\ndef ${fn}():\n${body}\n`;
      }
      const cls = toClassName(opts.className || opts.fileName || "MyLibrary");
      const initBody = initLines.length ? initLines.map((l) => `        ${l}`).join("\n") : "        pass";
      return `"""${docText}"""\n${importBlock}\n\nclass ${cls}:\n    """Robot Framework test library. Methods with documentation become keywords."""\n\n    ROBOT_LIBRARY_SCOPE = "GLOBAL"\n\n    def __init__(self):\n${initBody}\n\n    def ${toFuncName(opts.keywordName || "example_keyword")}(self):\n        """TODO: document this keyword."""\n        raise NotImplementedError\n`;
    }
    case "variables": {
      const fmt = opts.varFormat || "py";
      const vn = (opts.varName || "MY_VAR").trim().replace(/^\$\{|\}$/g, "") || "MY_VAR";
      const vv = opts.varValue ?? "";
      if (fmt === "yaml") {
        return `${vn}: ${vv || '""'}\n`;
      }
      return `# Variables for <suite> — import with \`Variables    ${opts.fileName || "Variables.py"}\`.\n${vn} = ${vv ? JSON.stringify(vv) : '""'}\n`;
    }
    default:
      return "";
  }
}

const KIND_LABELS: Record<Exclude<NewFileKind, "file">, TKey> = {
  resource: "new.kind.resource",
  robot: "new.kind.robot",
  pylib: "new.kind.pylib",
  variables: "new.kind.variables",
  folder: "new.kind.folder",
};

const NAME_PLACEHOLDERS: Record<Exclude<NewFileKind, "file">, TKey> = {
  resource: "new.namePh.resource",
  robot: "new.namePh.robot",
  pylib: "new.namePh.lib",
  variables: "new.namePh.vars",
  folder: "new.namePh.folder",
};

export const SIZED_FILE_MAX_BYTES = 2 * 1024 * 1024 * 1024;
export const SIZED_UNIT_MULT: Record<string, number> = { B: 1, KB: 1024, MB: 1024 * 1024, GB: 1024 * 1024 * 1024 };

export function sizedBytesFrom(value: string, unit: string): number | null {
  const v = Number(String(value).trim());
  if (!Number.isFinite(v) || v <= 0) return null;
  const mult = SIZED_UNIT_MULT[unit] ?? NaN;
  if (!Number.isFinite(mult)) return null;
  const bytes = Math.round(v * mult);
  if (!Number.isSafeInteger(bytes) || bytes < 1) return null;
  return bytes;
}

export function humanSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let v = bytes;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) { v /= 1024; u += 1; }
  const s = v >= 100 ? String(Math.round(v)) : String(Math.round(v * 100) / 100);
  return `${s} ${units[u]}`;
}

export type SizedFill = "random" | "zeros" | "ones" | "alternating" | "text" | "csv" | "json" | "custom" | "image";

// Extensions for which the generator can build a real decodable image.
export const SIZED_VALID_IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".bmp"]);
// ...of which these draw embedded text visibly on the pixels (the rest
// carry it as metadata: JPEG COM, GIF comment).
export const SIZED_DRAWN_IMAGE_EXTS = new Set([".png", ".bmp"]);

export const SIZED_EXT_GROUPS: { label: string; exts: string[] }[] = [
  { label: "Documents", exts: [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".rtf", ".txt", ".epub", ".pages", ".numbers", ".key", ".tex"] },
  { label: "Images", exts: [".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp", ".svg", ".tiff", ".ico", ".heic", ".avif", ".psd", ".ai", ".eps", ".raw", ".dng"] },
  { label: "Audio & Video", exts: [".mp3", ".wav", ".flac", ".aac", ".ogg", ".oga", ".m4a", ".wma", ".opus", ".aiff", ".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v", ".wmv", ".flv", ".3gp"] },
  { label: "Archives & Disk", exts: [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz", ".cab", ".iso", ".dmg", ".pkg"] },
  { label: "Text, Data & DB", exts: [".csv", ".tsv", ".json", ".jsonl", ".xml", ".html", ".log", ".md", ".yaml", ".yml", ".toml", ".ini", ".sql", ".db", ".sqlite", ".parquet"] },
  { label: "Code", exts: [".py", ".js", ".ts", ".java", ".c", ".cpp", ".rb", ".go", ".rs", ".sh", ".ps1", ".bat"] },
  { label: "Fonts", exts: [".ttf", ".otf", ".woff", ".woff2"] },
  { label: "Apps", exts: [".apk", ".exe", ".msi", ".deb", ".rpm"] },
  { label: "Other", exts: [".bin", ".dat", ".tmp", ".dummy"] },
];

export const SIZED_FLAT_EXTS: string[] = SIZED_EXT_GROUPS.flatMap((g) => g.exts);

const SIZED_TEXT_LIKE_EXTS = new Set([
  ".txt", ".csv", ".tsv", ".json", ".jsonl", ".xml", ".html",
  ".log", ".md", ".yaml", ".yml", ".toml", ".ini", ".sql",
]);

// Extensions that accept embedded header text (mirrors the backend gate:
// text formats only, never combined with the valid-image fill).
const SIZED_TEXT_EMBED_EXTS = new Set([
  ".txt", ".log", ".md", ".csv", ".tsv", ".json", ".jsonl", ".xml",
  ".html", ".yaml", ".yml", ".toml", ".ini", ".sql",
]);

const SIZED_BINARY_FILLS: SizedFill[] = ["random", "zeros", "ones", "alternating"];

const SIZED_MAGIC_EXTS = new Set([
  ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp", ".avif", ".tiff", ".psd", ".ico", ".heic",
  ".zip", ".docx", ".xlsx", ".pptx", ".odt", ".ods", ".epub", ".apk", ".gz", ".bz2", ".xz", ".7z", ".rar", ".cab",
  ".mp3", ".ogg", ".oga", ".flac", ".wav", ".aiff", ".avi", ".mp4", ".mov", ".m4v", ".m4a", ".mkv", ".webm", ".flv", ".wmv",
  ".doc", ".xls", ".ppt", ".msi", ".exe",
  ".ttf", ".otf", ".woff", ".woff2",
  ".sqlite", ".db", ".parquet", ".rtf", ".ps", ".eps",
]);

export function GenerateSizedFileDialog({ defaultDir, root, tree: treeProp, iconPack = "emoji", onClose, onCreated, onPickRegular }: {
  defaultDir: string; root: string; tree?: TreeNode | null; iconPack?: string;
  onClose: () => void;
  onCreated: (absPaths: string[], sizeBytes: number) => void;
  onPickRegular?: (dir: string) => void;
}) {
  const { t } = useT();
  const [dir, setDir] = useState(defaultDir || root);
  const [treeData, setTreeData] = useState<TreeNode | null>(treeProp ?? null);
  const [fileName, setFileName] = useState("test-upload");
  const [category, setCategory] = useState("Other");
  const [ext, setExt] = useState(".bin");
  const [embedText, setEmbedText] = useState("");
  const [sizeValue, setSizeValue] = useState("1");
  const [unit, setUnit] = useState("MB");
  const [fill, setFill] = useState<SizedFill>("random");
  const [customPattern, setCustomPattern] = useState("TEST-123-");
  const [count, setCount] = useState("1");
  const [magic, setMagic] = useState(true);
  const [overwrite, setOverwrite] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (treeProp) { setTreeData(treeProp); return; }
    let alive = true;
    api.listTree(root).then((tr) => { if (alive) setTreeData(tr); }).catch(() => {});
    return () => { alive = false; };
  }, [root, treeProp]);

  useEffect(() => { setDir(defaultDir || root); }, [defaultDir, root]);

  const stem = sanitizeStem(fileName);
  const bytes = useMemo(() => sizedBytesFrom(sizeValue, unit), [sizeValue, unit]);
  const countNum = useMemo(() => {
    const n = Number(String(count).trim());
    if (!Number.isInteger(n) || n < 1 || n > 100) return null;
    return n;
  }, [count]);
  const previewPaths = useMemo(() => {
    const d = (dir || root).replace(/\/$/, "");
    const base = stem || "…";
    if (countNum == null || countNum === 1) return [`${d}/${base}${ext}`];
    return Array.from({ length: Math.min(countNum, 5) }, (_, i) => `${d}/${base}-${i + 1}${ext}`);
  }, [dir, stem, ext, root, countNum]);
  const tooLarge = bytes != null && bytes > SIZED_FILE_MAX_BYTES;
  // Embedded text is honored for text formats, and for valid images (stored
  // as image metadata so the picture stays decodable). The backend enforces
  // the same gate; this just drives the UI.
  const embedOk = (SIZED_TEXT_EMBED_EXTS.has(ext) && fill !== "image")
    || (fill === "image" && SIZED_VALID_IMAGE_EXTS.has(ext));
  const embedBytes = useMemo(() => new TextEncoder().encode(embedText).length, [embedText]);
  const embedTooBig = embedText.length > 0 && bytes != null && embedBytes >= bytes;
  const groupExts = useMemo(
    () => SIZED_EXT_GROUPS.find((g) => g.label === category)?.exts ?? SIZED_FLAT_EXTS,
    [category],
  );

  function applyExt(v: string) {
    setExt(v);
    // Image extensions render in the viewer only with a real
    // image fill; drop back to random bytes for anything else.
    if (SIZED_VALID_IMAGE_EXTS.has(v) && (SIZED_BINARY_FILLS as string[]).includes(fill)) setFill("image");
    else if (!SIZED_VALID_IMAGE_EXTS.has(v) && fill === "image") setFill("random");
  }

  async function submit() {
    setError("");
    if (!stem) { setError(t("sized.errName")); return; }
    if (!dir.trim()) { setError(t("sized.errDir")); return; }
    if (bytes == null) { setError(t("sized.errSize")); return; }
    if (bytes > SIZED_FILE_MAX_BYTES) { setError(t("sized.errTooLarge")); return; }
    if (countNum == null) { setError(t("sized.errCount")); return; }
    if (fill === "custom" && !customPattern) { setError(t("sized.errPattern")); return; }
    if (embedText && !embedOk) { setError(t("sized.embedUnsupported")); return; }
    if (embedText && bytes != null && new TextEncoder().encode(embedText).length >= bytes) {
      setError(t("sized.errEmbedTooLarge"));
      return;
    }
    setBusy(true);
    try {
      const d = dir.trim().replace(/\/$/, "");
      const created: string[] = [];
      for (let i = 0; i < countNum; i++) {
        const name = countNum === 1 ? `${stem}${ext}` : `${stem}-${i + 1}${ext}`;
        const abs = `${d}/${name}`;
        const res = await api.generateSizedFile(abs, bytes, fill, overwrite, magic, fill === "custom" ? customPattern : null, embedText || null);
        created.push(res.path || abs);
      }
      onCreated(created, bytes);
      onClose();
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const presets: { label: string; v: string; u: string }[] = [
    { label: "1 B", v: "1", u: "B" },
    { label: "512 B", v: "512", u: "B" },
    { label: "1 KB", v: "1", u: "KB" },
    { label: "10 KB", v: "10", u: "KB" },
    { label: "100 KB", v: "100", u: "KB" },
    { label: "500 KB", v: "500", u: "KB" },
    { label: "1 MB", v: "1", u: "MB" },
    { label: "2 MB", v: "2", u: "MB" },
    { label: "5 MB", v: "5", u: "MB" },
    { label: "10 MB", v: "10", u: "MB" },
    { label: "25 MB", v: "25", u: "MB" },
    { label: "50 MB", v: "50", u: "MB" },
    { label: "100 MB", v: "100", u: "MB" },
    { label: "500 MB", v: "500", u: "MB" },
    { label: "1 GB", v: "1", u: "GB" },
    { label: "2 GB", v: "2", u: "GB" },
  ];

  const sizePillClass = bytes == null ? "sized-size-pill muted" : tooLarge ? "sized-size-pill bad" : "sized-size-pill";
  const sizePillText = bytes == null ? "—" : tooLarge ? `⚠ ${humanSize(bytes)}` : `≡ ${bytes.toLocaleString("en-US")} · ${humanSize(bytes)}`;

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal sized-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t("sized.title")}>
        <div className="sized-head">
          <span className="sized-tile" aria-hidden><Package size={20} /></span>
          <div className="sized-head-tx">
            <div className="sized-title">{t("sized.title")} <span className={sizePillClass}>{sizePillText}</span></div>
            <div className="sized-sub">{t("sized.sub")}</div>
          </div>
          <button className="icon-btn" onClick={onClose} title={t("common.close")} aria-label={t("common.close")}><X size={16} aria-hidden /></button>
        </div>
        <div className="sized-body">
          <section className="sized-card" aria-label={t("sized.dir")}>
            <h4>{t("sized.dir")}</h4>
            <DirPicker root={root} tree={treeData} selected={dir || root} onSelect={setDir} iconPack={iconPack} />
          </section>
          <section className="sized-card" aria-label={t("new.fileTitle")}>
            <h4>{t("new.fileTitle")}</h4>
            <div className="sized-grid g-name">
              <label className="sized-field"><span>{t("sized.name")}</span>
                <input className="mono" value={fileName} autoFocus onChange={(e) => setFileName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                  placeholder="test-upload" dir="ltr" />
              </label>
              <label className="sized-field"><span>{t("sized.category")}</span>
                <select value={category} onChange={(e) => {
                  const v = e.target.value;
                  setCategory(v);
                  const first = SIZED_EXT_GROUPS.find((g) => g.label === v)?.exts[0] ?? ".bin";
                  applyExt(first);
                }} dir="ltr">
                  {SIZED_EXT_GROUPS.map((g) => (
                    <option key={g.label} value={g.label}>{g.label}</option>
                  ))}
                </select>
              </label>
              <label className="sized-field"><span>{t("sized.ext")}</span>
                <select className="mono" value={ext} onChange={(e) => applyExt(e.target.value)} dir="ltr">
                  {groupExts.map((e) => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="sized-card" aria-label={t("sized.size")}>
            <h4>{t("sized.size")} · {t("sized.fill")}</h4>
            <div className="sized-grid g-size">
              <label className="sized-field"><span>{t("sized.size")}</span>
                <input className="mono" value={sizeValue} onChange={(e) => setSizeValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                  inputMode="decimal" dir="ltr" placeholder="1" />
              </label>
              <label className="sized-field"><span>{t("sized.unit")}</span>
                <select value={unit} onChange={(e) => setUnit(e.target.value)} dir="ltr">
                  {Object.keys(SIZED_UNIT_MULT).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </label>
              <label className="sized-field"><span>{t("sized.fill")}</span>
                <select value={fill} onChange={(e) => setFill(e.target.value as SizedFill)}>
                  <option value="random">{t("sized.fill.random")}</option>
                  <option value="zeros">{t("sized.fill.zeros")}</option>
                  <option value="ones">{t("sized.fill.ones")}</option>
                  <option value="alternating">{t("sized.fill.alternating")}</option>
                  <option value="text">{t("sized.fill.text")}</option>
                  <option value="csv">{t("sized.fill.csv")}</option>
                  <option value="json">{t("sized.fill.json")}</option>
                  <option value="custom">{t("sized.fill.custom")}</option>
                  <option value="image">{t("sized.fill.image")}</option>
                </select>
              </label>
              <label className="sized-field"><span>{t("sized.count")}</span>
                <input className="mono" value={count} onChange={(e) => setCount(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                  inputMode="numeric" dir="ltr" placeholder="1" />
              </label>
            </div>
            {fill === "custom" && (
              <label className="sized-field" style={{ marginTop: 10 }}><span>{t("sized.customPattern")}</span>
                <input className="mono" value={customPattern} onChange={(e) => setCustomPattern(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                  placeholder={t("sized.customPatternPh")} dir="ltr" maxLength={1024} />
              </label>
            )}
            <div className="sized-presets" style={{ marginTop: 10 }}>
              <span className="lbl">{t("sized.presets")}</span>
              {presets.map((pr) => {
                const active = bytes != null && sizedBytesFrom(pr.v, pr.u) === bytes;
                return (
                  <button key={pr.label} className={`preset-btn${active ? " on" : ""}`} onClick={() => { setSizeValue(pr.v); setUnit(pr.u); }} title={`${pr.v} ${pr.u}`}>{pr.label}</button>
                );
              })}
            </div>
            <div className="sized-checks" style={{ marginTop: 10 }}>
              <label className="sized-check">
                <input type="checkbox" checked={magic} onChange={(e) => setMagic(e.target.checked)} />
                {t("sized.magic")}
              </label>
              <label className="sized-check">
                <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
                {t("sized.overwrite")}
              </label>
            </div>
          </section>
          <section className="sized-card" aria-label={t("sized.embedText")}>
            <h4>{t("sized.embedText")}</h4>
            <label className="sized-field">
              <textarea className="mono" value={embedText} onChange={(e) => setEmbedText(e.target.value)} disabled={!embedOk}
                onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
                placeholder={t("sized.embedTextPh")} dir="ltr" rows={2} />
            </label>
            <div className={`sized-hint${embedText && embedTooBig ? " err" : ""}`} style={{ marginTop: 8 }}>
              {!embedOk ? (
                <span>{t("sized.embedUnsupported")}</span>
              ) : embedText ? (
                <span>
                  {t("sized.embedHint", { u: embedBytes.toLocaleString("en-US"), t: bytes != null ? bytes.toLocaleString("en-US") : "…" })}
                  {fill === "image" && !embedTooBig ? ` ${t(SIZED_DRAWN_IMAGE_EXTS.has(ext) ? "sized.embedVisible" : "sized.embedImageHint")}` : ""}
                </span>
              ) : (
                <span>{fill === "image" ? t(SIZED_DRAWN_IMAGE_EXTS.has(ext) ? "sized.embedVisible" : "sized.embedImageHint") : t("sized.embedTextPh")}</span>
              )}
            </div>
          </section>
          <section className="sized-card" aria-label={t("sized.bytesExact")}>
            <label className="sized-field"><span>{t("sized.bytesExact")}</span>
              <input className="mono" value={bytes != null ? String(bytes) : ""} onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, "");
                if (!raw) { setSizeValue(""); return; }
                const n = Number(raw);
                if (!Number.isSafeInteger(n)) return;
                setSizeValue(raw);
                setUnit("B");
              }}
                onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                inputMode="numeric" dir="ltr" placeholder="1048576" />
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
              {previewPaths.map((x) => (
                <div key={x} className="sized-path" dir="ltr" title={x}>→ {x}</div>
              ))}
              {countNum != null && countNum > 5 && <div className="sized-hint">… +{countNum - 5} more</div>}
            </div>
            <div className="sized-meta">
              {bytes != null && !tooLarge ? (
                <span className="ok">≡ {t("sized.exact", { n: bytes.toLocaleString("en-US") })} · {humanSize(bytes)}</span>
              ) : bytes != null && tooLarge ? (
                <span className="bad">{t("sized.errTooLarge")}</span>
              ) : (
                <span className="sized-hint">{t("sized.errSize")}</span>
              )}
            </div>
            {SIZED_TEXT_LIKE_EXTS.has(ext) && (SIZED_BINARY_FILLS as string[]).includes(fill) && (
              <div className="sized-warn" style={{ marginTop: 8 }}>
                <span aria-hidden>⚠</span><span>{t("sized.warnBinaryText")}</span>
              </div>
            )}
            {fill === "image" && (
              <div className="sized-hint" style={{ marginTop: 8 }}>
                {SIZED_VALID_IMAGE_EXTS.has(ext) ? t("sized.imageHint") : <span className="sized-hint err">{t("sized.imageHintBad", { e: ext })}</span>}
              </div>
            )}
            <div className="sized-hint" style={{ marginTop: 8 }}>
              {t("sized.fillHint")}
              {magic && SIZED_MAGIC_EXTS.has(ext) && (
                <span> {t("sized.magicOn", { e: ext })}</span>
              )}
            </div>
            {error && <div className="sized-err" style={{ marginTop: 8 }}><span aria-hidden>⚠</span><span>{error}</span></div>}
          </section>
        </div>
        <div className="sized-foot">
          <div>
            {onPickRegular && (
              <button
                className="ghost"
                onClick={() => onPickRegular(dir || root)}
                title={t("new.sub")}
              >
                ← {t("new.fileTitle")}
              </button>
            )}
          </div>
          <div className="actions">
            <button onClick={onClose}>{t("common.cancel")}</button>
            <button className="primary" disabled={busy} onClick={() => void submit()}>{busy ? t("common.adding") : t("common.add")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, danger, onCancel, onConfirm }: {
  title: string; body: string; confirmLabel: string; danger?: boolean;
  onCancel: () => void; onConfirm: () => void;
}) {
  const { t } = useT();
  return (
    <div className="modal-back" onClick={onCancel}>
      <div className="modal" style={{ width: 440 }} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div className="muted" style={{ margin: "8px 0 16px", whiteSpace: "pre-wrap" }}>{body}</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onCancel}>{t("common.cancel")}</button>
          <button className={danger ? "danger" : "primary"} style={danger ? { color: "var(--red)" } : undefined} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

function normDir(p: string): string {
  return String(p || "").replace(/\\/g, "/").replace(/\/+$/, "");
}

export function DirPicker({ root, tree, selected, onSelect, iconPack = "emoji", onCreateFolder }: {
  root: string; tree: TreeNode | null; selected: string; onSelect: (p: string) => void; iconPack?: string;
  onCreateFolder?: (parentAbs: string, subpath: string) => Promise<string | null>;
}) {
  const { t } = useT();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [createErr, setCreateErr] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const selectedNorm = normDir(selected);
  const treePaths = useMemo(() => {
    const s = new Set<string>();
    const walk = (n: TreeNode | null) => {
      if (!n) return;
      if (n.is_dir) s.add(normDir(n.path));
      (n.children ?? []).forEach(walk);
    };
    walk(tree);
    return s;
  }, [tree]);
  const selectedMissing = !!selected && !treePaths.has(selectedNorm);
  const pendingParent = useMemo(() => {
    if (!selectedMissing) return null;
    let best: string | null = null;
    for (const p of treePaths) {
      if (!p || selectedNorm === p) continue;
      if (selectedNorm.startsWith(`${p}/`) && (!best || p.length > best.length)) best = p;
    }
    return best;
  }, [selectedMissing, selectedNorm, treePaths]);
  const pendingName = pendingParent ? selectedNorm.slice(pendingParent.length + 1).split("/")[0] : "";

  // Default: expand first two levels + ancestors of the initial selection.
  useEffect(() => {
    if (!tree) return;
    const init = new Set<string>();
    const walk = (n: TreeNode, depth: number) => {
      if (n.is_dir && depth <= 1) {
        init.add(n.path);
        (n.children ?? []).forEach((c) => { if (c.is_dir) walk(c, depth + 1); });
      }
    };
    walk(tree, 0);
    if (selected) {
      const trail: string[] = [];
      const find = (n: TreeNode): boolean => {
        if (n.path === selected) return true;
        for (const c of n.children ?? []) {
          if (!c.is_dir) continue;
          trail.push(c.path);
          if (c.path === selected) return true;
          if (find(c)) return true;
          trail.pop();
        }
        return false;
      };
      if (find(tree)) trail.forEach((p) => init.add(p));
      init.add(selected);
    }
    setExpanded(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, root]);

  // Follow external selection (e.g. layer template auto-moves Location):
  // expand ancestors of the new folder so the highlight is visible.
  // Only ever adds to `expanded`, never collapses what the user opened.
  useEffect(() => {
    if (!tree || !selected) return;
    const target = normDir(selected);
    const trail: string[] = [];
    const find = (n: TreeNode): boolean => {
      if (normDir(n.path) === target) return true;
      for (const c of n.children ?? []) {
        if (!c.is_dir) continue;
        trail.push(c.path);
        if (normDir(c.path) === target) return true;
        if (find(c)) return true;
        trail.pop();
      }
      return false;
    };
    if (find(tree)) {
      setExpanded((prev) => {
        const next = new Set(prev);
        trail.forEach((p) => next.add(p));
        next.add(selected);
        return next;
      });
      // Bring the newly selected folder into view.
      requestAnimationFrame(() => {
        try {
          const el = document.querySelector(`[data-dirpath="${CSS.escape(selected)}"]`);
          el?.scrollIntoView({ block: "nearest" });
        } catch { /* ignore selector errors */ }
      });
      return;
    }
    // Folder doesn't exist in the tree yet (will be created on Add):
    // expand down to the nearest existing ancestor instead.
    let anc = target;
    while (anc && !treePaths.has(anc)) {
      const idx = anc.lastIndexOf("/");
      if (idx <= 0) break;
      anc = anc.slice(0, idx);
    }
    if (anc && treePaths.has(anc)) {
      const t2: string[] = [];
      const find2 = (n: TreeNode): boolean => {
        if (normDir(n.path) === anc) return true;
        for (const c of n.children ?? []) {
          if (!c.is_dir) continue;
          t2.push(c.path);
          if (normDir(c.path) === anc) return true;
          if (find2(c)) return true;
          t2.pop();
        }
        return false;
      };
      if (find2(tree)) {
        setExpanded((prev) => {
          const next = new Set(prev);
          t2.forEach((p) => next.add(p));
          return next;
        });
      }
    }
  }, [selected, tree, treePaths]);

  function toggle(p: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }

  function expandAll(n: TreeNode, out: string[] = []): string[] {
    if (n.is_dir) {
      out.push(n.path);
      (n.children ?? []).forEach((c) => expandAll(c, out));
    }
    return out;
  }

  function subtreeMatches(n: TreeNode, f: string): boolean {
    if (n.path.toLowerCase().includes(f)) return true;
    return (n.children ?? []).some((c) => c.is_dir && subtreeMatches(c, f));
  }

  function renderDir(n: TreeNode, depth: number): React.ReactNode {
    const f = filter.trim().toLowerCase();
    const dirs = (n.children ?? []).filter((c) => c.is_dir);
    const kids = dirs.map((c) => renderDir(c, depth + 1)).filter(Boolean);
    if (depth > 0) {
      if (f && !subtreeMatches(n, f)) return null;
    } else if (f) {
      if (kids.every((k) => k == null)) return null;
    }
    const open = !!f || expanded.has(n.path);
    const isSel = !selectedMissing && normDir(selected) === normDir(n.path);
    const label = depth === 0 ? (n.name || n.path) : n.name;
    const showPending = !!pendingParent && normDir(n.path) === pendingParent && !!pendingName;
    return (
      <div key={n.path}>
        <div
          className={`tnode${isSel ? " file active" : ""}`}
          style={{ paddingInlineStart: 6 }}
          title={n.path}
          data-dirpath={n.path}
          onClick={() => onSelect(n.path)}
          onDoubleClick={() => toggle(n.path)}
        >
          <span
            role="button"
            onClick={(e) => { e.stopPropagation(); toggle(n.path); }}
            style={{ color: open ? "var(--accent)" : "var(--faint)", display: "inline-block", width: 14 }}
          >
            {open ? "▾" : "▸"}
          </span>{" "}
          <FolderIcon packId={iconPack} path={n.path} open={open} />
          {label}
        </div>
        {open && kids.length > 0 && <div className="tree-children">{kids}</div>}
        {open && showPending && (
          <div className="tree-children">
            <div
              className="tnode file active pending"
              title={`${selected} (will be created on Add)`}
              data-dirpath={selected}
            >
              <span style={{ display: "inline-block", width: 14, color: "var(--accent)" }}>+</span>{" "}
              <FolderIcon packId={iconPack} path={selected} open={false} />
              {pendingName}
              <span className="pending-badge">new</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  const rel = (abs: string) => stripRootPrefix(root, abs) || ".";

  async function doCreate() {
    if (!onCreateFolder || createBusy) return;
    const name = newName.trim();
    if (!name) { setCreateErr("Enter a folder name."); return; }
    setCreateBusy(true);
    setCreateErr("");
    try {
      const created = await onCreateFolder(selected, name);
      if (created) {
        setCreating(false);
        setNewName("");
      } else {
        setCreateErr("Could not create folder.");
      }
    } catch (e: any) {
      setCreateErr(String(e?.message ?? e));
    } finally {
      setCreateBusy(false);
    }
  }

  return (
    <div>
      <div className="dirpicker-tools">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t("tree.filter")}
          aria-label={t("tree.filter")}
        />
        <button
          className="explorer-view-btn"
          title={t("tree.expand")}
          onClick={() => { if (tree) setExpanded(new Set(expandAll(tree))); }}
        >{t("tree.expandShort")}</button>
        <button
          className="explorer-view-btn"
          title={t("tree.collapse")}
          onClick={() => setExpanded(new Set())}
        >{t("tree.collapseShort")}</button>
        {onCreateFolder && (
          <button
            className="explorer-view-btn"
            title="New folder under the selected folder"
            aria-label="New folder here"
            onClick={() => { setCreating((v) => !v); setCreateErr(""); }}
          ><Plus size={13} aria-hidden /></button>
        )}
      </div>
      {onCreateFolder && creating && (
        <div className="dirpicker-create" dir="ltr">
          <input
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void doCreate();
              if (e.key === "Escape") { setCreating(false); setNewName(""); setCreateErr(""); }
            }}
            placeholder="New folder… e.g. UI/Modules"
            aria-label="New folder name"
            disabled={createBusy}
          />
          <button className="mini-btn" onClick={() => void doCreate()} disabled={createBusy}>Add</button>
        </div>
      )}
      {createErr && <div className="dirpicker-err" dir="ltr">{createErr}</div>}
      {!creating && !createErr && onCreateFolder && (
        <div className="dirpicker-create-under muted" dir="ltr" title={selected}>
          + creates under {rel(selected || root)}
        </div>
      )}
      <div className="dirpicker-tree">
        {!tree && <div className="muted" style={{ fontSize: 12, padding: 6 }}>…</div>}
        {tree && renderDir(tree, 0)}
      </div>
      <div className="dirpicker-current" dir="ltr" title={selected}>
        <Folder size={13} aria-hidden /> {rel(selected || root)}
      </div>
    </div>
  );
}

const IMPORTABLE_EXTS = [".py", ".resource", ".yaml", ".yml"];

function flattenImportables(n: TreeNode | null, out: { abs: string; name: string }[] = []): { abs: string; name: string }[] {
  if (!n) return out;
  if (!n.is_dir) {
    const low = n.path.toLowerCase();
    if (IMPORTABLE_EXTS.some((e) => low.endsWith(e))) out.push({ abs: n.path, name: n.name });
  }
  for (const c of n.children ?? []) flattenImportables(c, out);
  return out;
}

function ImportPicker({ root, tree, initialPath, onPick, onClose }: {
  root: string; tree: TreeNode | null; initialPath?: string;
  onPick: (relPath: string) => void; onClose: () => void;
}) {
  const [q, setQ] = useState(initialPath || "");
  const [scopeDir, setScopeDir] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<"all" | ImportItemKind>("all");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set());
  const files = useMemo(() => flattenImportables(tree).sort((a, b) => a.abs.localeCompare(b.abs)), [tree]);
  const filesWithMeta = useMemo(() => files.map((f) => {
    const rel = stripRootPrefix(root, f.abs) || f.abs;
    return { abs: f.abs, name: f.name, rel, kind: importKindForPath(rel) };
  }), [files, root]);

  const kindCounts = useMemo(() => {
    const c: Record<string, number> = { Resource: 0, Library: 0, Variables: 0 };
    for (const f of filesWithMeta) c[f.kind] = (c[f.kind] ?? 0) + 1;
    return c;
  }, [filesWithMeta]);

  // Count importables per directory (prefix match) for the tree badges.
  const countByDir = useMemo(() => {
    const m = new Map<string, number>();
    const normRoot = root.replace(/\/$/, "");
    for (const f of filesWithMeta) {
      let d = f.abs.slice(0, Math.max(0, f.abs.lastIndexOf("/")));
      let guard = 0;
      while (d && guard++ < 40) {
        m.set(d, (m.get(d) ?? 0) + 1);
        if (d === normRoot) break;
        if (d.length <= normRoot.length) break;
        const idx = d.lastIndexOf("/");
        if (idx < 0) break;
        d = d.slice(0, idx);
      }
    }
    return m;
  }, [filesWithMeta, root]);

  // Keep the folder tree fully collapsed by default — user expands what they need.

  function toggleDir(p: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }

  const scoped = useMemo(() => {
    let list = filesWithMeta;
    if (scopeDir) {
      const prefix = scopeDir.replace(/\/$/, "") + "/";
      list = list.filter((f) => f.abs === scopeDir || f.abs.startsWith(prefix));
    }
    if (kindFilter !== "all") list = list.filter((f) => f.kind === kindFilter);
    const f = q.trim().toLowerCase();
    if (f) list = list.filter((x) => x.rel.toLowerCase().includes(f) || x.name.toLowerCase().includes(f));
    return list.slice(0, 300);
  }, [filesWithMeta, scopeDir, kindFilter, q]);

  function dirOf(rel: string): string {
    const i = rel.lastIndexOf("/");
    return i < 0 ? "." : rel.slice(0, i);
  }
  const grouped = useMemo(() => {
    const m = new Map<string, typeof scoped>();
    for (const f of scoped) {
      const d = dirOf(f.rel);
      const arr = m.get(d);
      if (arr) arr.push(f);
      else m.set(d, [f]);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [scoped]);
  const isFiltering = !!q.trim() || kindFilter !== "all" || !!scopeDir;
  function toggleGroup(d: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });
  }
  function expandAllGroups() {
    setOpenGroups(new Set(grouped.map(([d]) => d)));
  }
  function collapseAllGroups() {
    setOpenGroups(new Set());
  }

  function renderFolder(n: TreeNode, depth: number): React.ReactNode {
    if (!n.is_dir) return null;
    const cnt = countByDir.get(n.path) ?? 0;
    const kidNodes = (n.children ?? []).filter((c) => c.is_dir);
    const kids = kidNodes.map((c) => renderFolder(c, depth + 1)).filter(Boolean);
    if (depth > 0 && cnt === 0 && kids.length === 0) return null;
    const open = expanded.has(n.path) || !!q.trim();
    const isSel = scopeDir === n.path;
    const label = depth === 0 ? "Project" : n.name;
    return (
      <div key={n.path}>
        <div
          className={`import-folder-row${isSel ? " sel" : ""}`}
          style={{ paddingInlineStart: 6 + depth * 12 }}
          title={n.path}
          onClick={() => setScopeDir(isSel ? null : n.path)}
          onDoubleClick={() => toggleDir(n.path)}
        >
          <span
            role="button"
            aria-label={open ? "Collapse" : "Expand"}
            onClick={(e) => { e.stopPropagation(); toggleDir(n.path); }}
            className="import-folder-caret"
          >
            {kidNodes.length > 0 ? (open ? "▾" : "▸") : "·"}
          </span>
          <Folder size={13} aria-hidden />
          <span className="import-folder-name">{label}</span>
          <span className="import-folder-count">{cnt}</span>
        </div>
        {open && kids.length > 0 && <div>{kids}</div>}
      </div>
    );
  }

  const scopeRel = scopeDir ? (stripRootPrefix(root, scopeDir) || scopeDir) : null;

  return (
    <div className="modal-back import-picker-back" onClick={onClose}>
      <div className="modal import-picker wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Pick import file">
        <div className="import-picker-head">
          <div>
            <div className="import-picker-title">Pick a file to import</div>
            <div className="import-picker-sub">Path is stored project-relative · kind auto-detected</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={15} /></button>
        </div>
        <input
          className="mono import-picker-search"
          value={q} autoFocus onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
          placeholder="Filter files…  e.g. Clickables  Health  Login.py"
          dir="ltr"
        />
        <div className="import-picker-body">
          <aside className="import-picker-side" aria-label="Folders and kind filters">
            <div className="import-side-head">Folders</div>
            <div className="import-folder-tree" dir="ltr">
              <div
                className={`import-folder-row${scopeDir === null ? " sel" : ""}`}
                onClick={() => setScopeDir(null)}
                title="Show files from every folder"
              >
                <span className="import-folder-caret">·</span>
                <Folder size={13} aria-hidden />
                <span className="import-folder-name">All files</span>
                <span className="import-folder-count">{filesWithMeta.length}</span>
              </div>
              {tree && renderFolder(tree, 0)}
              {!tree && <div className="muted" style={{ padding: 8, fontSize: 12 }}>…</div>}
            </div>
            <div className="import-side-head" style={{ marginTop: 10 }}>Kind</div>
            <div className="import-kind-list">
              {([["all", "All", filesWithMeta.length], ["Resource", "Resource", kindCounts.Resource ?? 0], ["Library", "Library", kindCounts.Library ?? 0], ["Variables", "Variables", kindCounts.Variables ?? 0]] as const).map(([v, label, n]) => (
                <button
                  key={v}
                  className={`import-kind-btn${kindFilter === v ? " on" : ""}`}
                  onClick={() => setKindFilter(v as "all" | ImportItemKind)}
                >
                  <span>{label}</span>
                  <span className="import-kind-count">{n}</span>
                </button>
              ))}
            </div>
          </aside>
          <div className="import-picker-main">
            <div className="import-picker-meta import-bar" dir="ltr">
              <span className="muted">{scoped.length} shown{filesWithMeta.length > scoped.length ? ` of ${filesWithMeta.length}` : ""} · {grouped.length} folders</span>
              {scopeRel && (
                <button className="import-scope-pill" onClick={() => setScopeDir(null)} title={scopeDir ?? ""}>
                  📁 {scopeRel} ✕
                </button>
              )}
              {kindFilter !== "all" && (
                <button className="import-scope-pill" onClick={() => setKindFilter("all")}>
                  {kindFilter} ✕
                </button>
              )}
              <span className="import-meta-spacer" />
              <button type="button" className="import-mini-link" onClick={expandAllGroups} title="Expand all folders">Expand all</button>
              <span aria-hidden>·</span>
              <button type="button" className="import-mini-link" onClick={collapseAllGroups} title="Collapse all folders">Collapse all</button>
            </div>
            <div className="import-picker-list tall" dir="ltr">
              {scoped.length === 0 && <div className="muted" style={{ padding: 12, fontSize: 12 }}>No importable files match. Clear folder / kind / text filter.</div>}
              {grouped.map(([d, items]) => {
                const open = isFiltering ? true : openGroups.has(d);
                return (
                  <div key={d} className="import-group">
                    <button
                      type="button"
                      className={`import-group-head${open ? " open" : ""}`}
                      onClick={() => toggleGroup(d)}
                      title={d}
                      aria-expanded={open}
                    >
                      <span className="import-folder-caret" aria-hidden>{open ? "▾" : "▸"}</span>
                      <Folder size={13} aria-hidden />
                      <span className="import-group-name">{d}</span>
                      <span className="import-folder-count">{items.length}</span>
                    </button>
                    {open && (
                      <div className="import-group-items">
                        {items.map((f) => (
                          <button key={f.abs} className="import-pick-row indented" onClick={() => { onPick(f.rel); onClose(); }} title={f.abs}>
                            <span className="import-pick-ic" aria-hidden>
                              {f.kind === "Library" ? <Boxes size={14} /> : f.kind === "Variables" ? <Variable size={14} /> : <FileText size={14} />}
                            </span>
                            <span className="import-pick-path" title={f.rel}>{f.name}</span>
                            <span className={`import-badge k-${f.kind.toLowerCase()}`}>{f.kind}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="import-picker-hint import-bar">
          <span><code>.py</code> → Library (Locators/Resources → Variables)</span>
          <span><code>.resource</code> → Resource (even under Resources)</span>
        </div>
      </div>
    </div>
  );
}

function sanitizeTag(s: string): string {
  return String(s || "").trim().replace(/\s+/g, "_").replace(/,/g, "").slice(0, 64);
}

const TAG_SUGGESTIONS = [
  "smoke", "regression", "sanity", "critical", "wip",
  "generic", "page", "module", "calls", "actions", "db-command", "db-action",
];

function mergeTags(base: string[], extra?: string): string[] {
  const seen = new Set(base.map((x) => x.toLowerCase()));
  const out = [...base];
  const v = String(extra || "").trim();
  if (v && !seen.has(v.toLowerCase())) out.push(v);
  return out;
}

// Folder presets: subpaths appended under the selected Location.
export const FOLDER_PRESETS: { group: string; label: string; subpath: string }[] = [
  { group: "Layer", label: "UI · Generic", subpath: "UI/Generic" },
  { group: "Layer", label: "UI · Pages", subpath: "UI/Pages/Shared" },
  { group: "Layer", label: "UI · Module", subpath: "UI/Modules" },
  { group: "Layer", label: "API · Calls", subpath: "API/Calls/Shared" },
  { group: "Layer", label: "API · Actions", subpath: "API/Actions" },
  { group: "Layer", label: "DB · Commands", subpath: "DB/Commands" },
  { group: "Layer", label: "DB · Actions", subpath: "DB/Actions" },
  { group: "General", label: "Scripts", subpath: "Scripts" },
  { group: "General", label: "Locators", subpath: "Locators/Shared" },
  { group: "General", label: "Tests suite", subpath: "Tests/Smoke" },
];

function sanitizeFolderPath(s: string): string[] {
  return String(s || "")
    .split("/")
    .map((seg) => sanitizeStem(seg).replace(/^_+|_+$/g, ""))
    .filter(Boolean);
}

// Robot Framework libraries usable from a .py test library.
// Mirrors patterns already in Libraries/: DateUtils (String/Collections
// direct + DateTime via import_library), SessionManager (RequestsLibrary),
// DynamicBrowserLib/BrowserScripting (Browser via get_library_instance).
export const ROBOT_LIB_SUGGESTIONS: { name: string; desc: string }[] = [
  { name: "BuiltIn", desc: "self.builtin" },
  { name: "Collections", desc: "self.collections_lib" },
  { name: "String", desc: "self.string_lib" },
  { name: "DateTime", desc: "via import_library" },
  { name: "OperatingSystem", desc: "self.os_lib" },
  { name: "Browser", desc: "get_library_instance" },
  { name: "RequestsLibrary", desc: "API sessions" },
  { name: "SeleniumLibrary", desc: "Selenium instance" },
  { name: "DatabaseLibrary", desc: "DB instance" },
];

// Instantiable in-process (from robot.libraries.X import X). Everything else
// (Browser, RequestsLibrary, DateTime, …) goes through BuiltIn, exactly like
// SessionManager / DateUtils / EnhancedScreenshot do.
const DIRECT_ROBOT_LIBS = new Set(["BuiltIn", "Collections", "String", "OperatingSystem"]);

export function robotLibAttr(name: string): string {
  const map: Record<string, string> = {
    BuiltIn: "builtin",
    Collections: "collections_lib",
    String: "string_lib",
    DateTime: "datetime_lib",
    OperatingSystem: "os_lib",
    Browser: "browser_lib",
    RequestsLibrary: "requests_lib",
    SeleniumLibrary: "selenium_lib",
    DatabaseLibrary: "db_lib",
  };
  return map[name] ?? `${toSnakeCase(name) || "custom"}_lib`;
}

function canonRobotLib(name: string): string {
  const t = String(name || "").trim();
  return ROBOT_LIB_SUGGESTIONS.find((s) => s.name.toLowerCase() === t.toLowerCase())?.name ?? t;
}

function cleanRobotLibName(name: string): string | null {
  const t = String(name || "").trim().replace(/[^A-Za-z0-9_]/g, "");
  return /^[A-Za-z][A-Za-z0-9_]*$/.test(t) ? t : null;
}

export function robotLibCode(names: string[]): { imports: string[]; initLines: string[] } {
  const seen = new Set<string>();
  const uniq: string[] = [];
  for (const raw of names) {
    const clean = cleanRobotLibName(canonRobotLib(raw));
    if (!clean) continue;
    const k = clean.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(clean);
  }
  const usesBuiltin = uniq.some((n) => n === "BuiltIn" || !DIRECT_ROBOT_LIBS.has(n));
  const imports: string[] = [];
  if (usesBuiltin) imports.push("from robot.libraries.BuiltIn import BuiltIn");
  for (const n of uniq) {
    if (n === "BuiltIn" || !DIRECT_ROBOT_LIBS.has(n)) continue;
    imports.push(`from robot.libraries.${n} import ${n}`);
  }
  const initLines: string[] = [];
  for (const n of uniq) {
    const attr = robotLibAttr(n);
    if (n === "BuiltIn") {
      // Keep BuiltIn first, like DynamicBrowserLib / DateUtils do.
      initLines.unshift(`self.${attr} = BuiltIn()`);
    } else if (DIRECT_ROBOT_LIBS.has(n)) {
      initLines.push(`self.${attr} = ${n}()`);
    } else if (n === "Browser") {
      // Suite provides Browser; just grab the running instance.
      initLines.push(`self.${attr} = BuiltIn().get_library_instance('Browser')`);
    } else {
      initLines.push(`BuiltIn().import_library('${n}')`);
      initLines.push(`self.${attr} = BuiltIn().get_library_instance("${n}")`);
    }
  }
  return { imports, initLines };
}

export type AutoTagKind = "file" | "folder";

function TagListEditor({ tags, onChange, placeholder, suggestions, autoTags, removedAuto, onRemoveAuto, onEditAuto, onRestoreAuto, emptyText }: {
  tags: string[]; onChange: (next: string[]) => void; placeholder?: string;
  suggestions?: string[]; autoTags?: { kind: string; value: string; source: string }[];
  removedAuto?: { kind: string; label: string }[];
  onRemoveAuto?: (kind: string) => void; onEditAuto?: (kind: string, value: string) => void; onRestoreAuto?: (kind: string) => void;
  emptyText?: string;
}) {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editVal, setEditVal] = useState("");
  const [editingAuto, setEditingAuto] = useState<string | null>(null);
  const [editAutoVal, setEditAutoVal] = useState("");
  function addFromDraft() {
    const parts = String(draft || "").split(/[\s,]+/).map(sanitizeTag).filter(Boolean);
    if (parts.length === 0) return;
    onChange(dedupeTags([...tags, ...parts]));
    setDraft("");
  }
  function dedupeTags(list: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const x of list) {
      const k = x.toLowerCase();
      if (!x || seen.has(k)) continue;
      seen.add(k);
      out.push(x);
    }
    return out;
  }
  function commitEdit(idx: number) {
    const v = sanitizeTag(editVal);
    if (!v) { setEditing(null); return; }
    onChange(tags.map((x, j) => (j === idx ? v : x)).filter((x, j, a) => x && a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === j));
    setEditing(null);
  }
  const autos = (autoTags ?? []).filter((a) => a && a.value);
  const autoValues = autos.map((a) => a.value);
  const visibleSuggestions = (suggestions ?? []).filter(
    (s) => s && !tags.some((x) => x.toLowerCase() === s.toLowerCase()) && !autoValues.some((a) => a.toLowerCase() === s.toLowerCase())
  );
  function commitAutoEdit(kind: string) {
    const v = sanitizeTag(editAutoVal).toLowerCase();
    if (v) onEditAuto?.(kind, v);
    setEditingAuto(null);
  }
  return (
    <div className="tag-list" dir="ltr">
      {autos.map((a) => {
        const isEditing = editingAuto === a.kind;
        return (
          <div key={a.kind} className="tag-row auto" title="Added automatically (naming convention: lowercase) — hover to Edit / Remove">
            <span className="tag-pill auto-pill">✦ auto</span>
            {isEditing ? (
              <input
                className="mono tag-edit"
                value={editAutoVal}
                autoFocus
                dir="ltr"
                onChange={(e) => setEditAutoVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitAutoEdit(a.kind);
                  if (e.key === "Escape") setEditingAuto(null);
                }}
                onBlur={() => commitAutoEdit(a.kind)}
              />
            ) : (
              <span className="tag-name" title={a.value}>{a.value}</span>
            )}
            {!isEditing && (
              <span className="tag-actions">
                <button type="button" className="mini-btn" title="Edit auto tag" onClick={() => { setEditingAuto(a.kind); setEditAutoVal(a.value); }}>Edit</button>
                <button type="button" className="mini-btn danger" title="Remove auto tag" onClick={() => onRemoveAuto?.(a.kind)}>Delete</button>
              </span>
            )}
            <span className="tag-auto-note">{a.source}</span>
          </div>
        );
      })}
      {removedAuto && removedAuto.length > 0 && (
        <div className="import-excluded">
          <span className="muted">Auto off:</span>
          {removedAuto.map((r) => (
            <button key={r.kind} type="button" className="import-restore" title={`Restore ${r.label} auto tag`} onClick={() => onRestoreAuto?.(r.kind)}>
              {r.label} ↩
            </button>
          ))}
        </div>
      )}
      {visibleSuggestions.length > 0 && (
        <div className="tag-suggest-row">
          <span className="tag-suggest-label">Suggestions:</span>
          {visibleSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="tag-suggest"
              title={`Add ${s}`}
              onClick={() => onChange(dedupeTags([...tags, s]))}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
      {tags.length === 0 && autos.length === 0 && <div className="tag-empty">{emptyText || "No tags — add e.g. smoke, regression."}</div>}
      {tags.map((tg, idx) => {
        const isEditing = editing === idx;
        return (
          <div key={`${tg}-${idx}`} className="tag-row">
            <span className="tag-pill">#{idx + 1}</span>
            {isEditing ? (
              <input
                className="mono tag-edit"
                value={editVal}
                autoFocus
                dir="ltr"
                onChange={(e) => setEditVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit(idx);
                  if (e.key === "Escape") setEditing(null);
                }}
                onBlur={() => commitEdit(idx)}
              />
            ) : (
              <span className="tag-name" title={tg}>{tg}</span>
            )}
            {!isEditing && (
              <span className="tag-actions">
                <button type="button" className="mini-btn" title="Edit tag" onClick={() => { setEditing(idx); setEditVal(tg); }}>Edit</button>
                <button type="button" className="mini-btn danger" title="Delete tag" onClick={() => onChange(tags.filter((_, j) => j !== idx))}>Delete</button>
              </span>
            )}
          </div>
        );
      })}
      <div className="tag-add-row">
        <input
          className="mono tag-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") addFromDraft(); }}
          placeholder={placeholder || "Add tag… e.g. smoke"}
          dir="ltr"
        />
        <button type="button" className="add-btn" onClick={addFromDraft}>+ Add tag</button>
      </div>
    </div>
  );
}

export default function NewFileDialog({ kind: initialKind, defaultDir, root, tree: treeProp, iconPack = "emoji", onClose, onCreated, onPickSized }: {
  kind: NewFileKind; defaultDir: string; root: string; tree?: TreeNode | null; iconPack?: string;
  onClose: () => void;
  onCreated: (absPath: string) => void;
  onPickSized?: (dir: string) => void;
}) {
  const { t } = useT();
  const [kind, setKind] = useState<NewFileKind>(initialKind);
  const meta = kindMeta(kind);
  const [dir, setDir] = useState(defaultDir || root);
  const [treeData, setTreeData] = useState<TreeNode | null>(treeProp ?? null);
  const [fileName, setFileName] = useState("");
  const [template, setTemplate] = useState(() => suggestTemplate(defaultDir || root).template);
  const [keywordName, setKeywordName] = useState("");
  const [testName, setTestName] = useState("");
  const [doc, setDoc] = useState("");
  const [resTags, setResTags] = useState<string[]>([]);
  const [robTags, setRobTags] = useState<string[]>(["smoke"]);
  const [importItems, setImportItems] = useState<ImportItem[]>([]);
  const [excludedDefaults, setExcludedDefaults] = useState<string[]>([]);
  const [importPickerOpen, setImportPickerOpen] = useState(false);
  const [editingImport, setEditingImport] = useState<number | null>(null);
  const [selectedImport, setSelectedImport] = useState<number | null>(null);
  const [className, setClassName] = useState("");
  const [varName, setVarName] = useState("MY_VAR");
  const [varValue, setVarValue] = useState("");
  const [varFormat, setVarFormat] = useState("py");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Section picker — lives under Location to fill the left column.
  const [resSettings, setResSettings] = useState(true);
  const [resKeywords, setResKeywords] = useState(true);
  const [resVariables, setResVariables] = useState(false);
  const [robSettings, setRobSettings] = useState(true);
  const [robVariables, setRobVariables] = useState(false);
  const [robTestCases, setRobTestCases] = useState(true);
  const [robKeywords, setRobKeywords] = useState(false);
  const [pyMode, setPyMode] = useState<"class" | "function">("class");
  const [syncName, setSyncName] = useState(true);
  const [robotLibs, setRobotLibs] = useState<string[]>([]);
  const [folderInit, setFolderInit] = useState(false);

  // Use the passed-in tree when available (TreeView/App), otherwise fetch it
  // so the location picker always shows the real folder structure.
  useEffect(() => {
    if (treeProp) { setTreeData(treeProp); return; }
    let alive = true;
    api.listTree(root).then((tr) => { if (alive) setTreeData(tr); }).catch(() => {});
    return () => { alive = false; };
  }, [root, treeProp]);

  // Keep selection in sync if the dialog is reopened with another default.
  useEffect(() => { setDir(defaultDir || root); }, [defaultDir, root]);

  const ext = kind === "variables" && varFormat === "yaml" ? ".yaml" : meta.ext;
  const previewPath = useMemo(() => {
    const d = (dir || root).replace(/\/$/, "");
    if (kind === "folder") {
      const segs = sanitizeFolderPath(fileName);
      return `${d}/${segs.join("/") || "…"}`;
    }
    const stem = sanitizeStem(fileName) || "…";
    return `${d}/${stem}${ext}`;
  }, [dir, fileName, kind, ext, root]);
  const previewRel = useMemo(
    () => stripRootPrefix(root, previewPath) || previewPath,
    [root, previewPath]
  );

  // Effective include flags per kind.
  const incS = kind === "resource" ? resSettings : kind === "robot" ? robSettings : true;
  const incK = kind === "resource" ? resKeywords : kind === "robot" ? robKeywords : true;
  const incV = kind === "resource" ? resVariables : kind === "robot" ? robVariables : false;
  const incT = kind === "robot" ? robTestCases : true;

  // Python naming: file stem (snake_case) <-> Class (PascalCase) / function (snake_case).
  const fileStemRaw = sanitizeStem(fileName);
  const effectiveClass = (className.trim() || toClassName(fileStemRaw || "MyLibrary")).trim();
  const expectedFileForClass = toSnakeCase(effectiveClass) || "my_library";
  const effectiveFunc = toSnakeCase(keywordName || fileStemRaw || "example_keyword") || "example_keyword";
  const expectedFileForFunc = effectiveFunc;
  const pyMatch = kind !== "pylib" ? true
    : pyMode === "class"
      ? !!fileStemRaw && fileStemRaw === expectedFileForClass
      : !!fileStemRaw && fileStemRaw === expectedFileForFunc;
  const pyFileHint = pyMode === "class" ? expectedFileForClass : expectedFileForFunc;

  function handleFileNameChange(v: string) {
    setFileName(v);
    if (kind === "pylib" && syncName) {
      if (pyMode === "class") {
        const snake = toSnakeCase(v);
        if (snake) setClassName(toClassName(snake));
      } else {
        const snake = toSnakeCase(v);
        if (snake) setKeywordName(snake);
      }
    }
  }
  function handleClassNameChange(v: string) {
    setClassName(v);
    if (kind === "pylib" && syncName && pyMode === "class") {
      const snake = toSnakeCase(v);
      if (snake) setFileName(snake);
    }
  }
  function handleFuncNameChange(v: string) {
    const snake = toSnakeCase(v);
    setKeywordName(snake || v.replace(/[\s-]+/g, "_"));
    if (kind === "pylib" && syncName && pyMode === "function" && snake) {
      setFileName(snake);
    }
  }

  const layerGroup = template === "blank" ? "blank" : (TEMPLATE_TO_GROUP[template] ?? "UI");
  const expectedRel = TEMPLATE_EXPECTED_DIR[template];
  // The layer map is relative to POM/Keywords, but the live tree may nest it
  // deeper (e.g. Testing_RF/my-automation/POM/Keywords/...). Detect the real
  // prefix from the tree so the computed folder actually exists in it.
  const pomPrefix = useMemo(() => {
    const hits: string[] = [];
    const walk = (n: TreeNode | null) => {
      if (!n) return;
      if (n.is_dir) {
        const rel = stripRootPrefix(root, n.path).replace(/\\/g, "/");
        if (/(^|\/)POM\/Keywords$/.test(rel)) hits.push(rel);
      }
      (n.children ?? []).forEach(walk);
    };
    walk(treeData);
    if (hits.length === 0) return "";
    const here = stripRootPrefix(root, defaultDir || dir || root).replace(/\\/g, "/");
    const hit = hits.find((r) => here === r || here.startsWith(`${r}/`));
    const chosen = hit ?? hits.sort((a, b) => a.length - b.length)[0];
    return chosen.replace(/(^|\/)POM\/Keywords$/, "").replace(/\/$/, "");
  }, [treeData, root, defaultDir]);
  const layerAbs = (rel: string) => (rel ? joinRoot(root, pomPrefix, rel) : "");
  const expectedAbs = layerAbs(expectedRel ?? "");
  const expectedFullRel = expectedAbs ? stripRootPrefix(root, expectedAbs) || expectedRel : expectedRel;
  const expectedMismatch = !!expectedAbs && normDir(dir || root) !== normDir(expectedAbs);

  function applyTemplate(t: string) {
    setTemplate(t);
    // Changing the layer moves the location to that layer's folder.
    const rel = TEMPLATE_EXPECTED_DIR[t];
    if (rel) setDir(layerAbs(rel));
  }
  function handleGroupChange(g: string) {
    if (g === "blank") { setTemplate("blank"); return; }
    const first = LAYER_TYPES[g as LayerGroup]?.[0]?.value;
    if (first) applyTemplate(first);
  }

  function addImportPath(rel: string) {
    const p = String(rel || "").trim().replace(/\\/g, "/").replace(/^\/+/, "");
    if (!p) return;
    const kind = importKindForPath(p);
    setImportItems((prev) => {
      if (prev.some((it) => it.path.toLowerCase() === p.toLowerCase())) return prev;
      return [...prev, { path: p, kind }];
    });
    setSelectedImport(null);
    setEditingImport(null);
  }
  function removeImportAt(idx: number) {
    setImportItems((prev) => prev.filter((_, i) => i !== idx));
    setSelectedImport(null);
    setEditingImport(null);
  }
  async function refreshTree() {
    try {
      const tr = await api.listTree(root);
      setTreeData(tr);
    } catch { /* keep the stale tree */ }
  }
  async function handleCreateFolder(parentAbs: string, subpath: string): Promise<string | null> {
    const segs = sanitizeFolderPath(subpath);
    if (segs.length === 0) return null;
    const full = `${parentAbs.replace(/\/$/, "")}/${segs.join("/")}`;
    await api.createDir(full);
    await refreshTree();
    setDir(full);
    return full;
  }
  function isDefaultExcluded(path: string) {
    return excludedDefaults.some((p) => p.toLowerCase() === path.toLowerCase());
  }
  function toggleDefaultExclude(path: string) {
    setExcludedDefaults((prev) =>
      prev.some((p) => p.toLowerCase() === path.toLowerCase())
        ? prev.filter((p) => p.toLowerCase() !== path.toLowerCase())
        : [...prev, path]
    );
  }

  // File name as tag (naming convention: lowercase, spaces/commas stripped).
  const fileTag = sanitizeTag(toSnakeCase(fileStemRaw)).toLowerCase();
  // Parent folder as tag (same convention, e.g. Modules -> modules).
  const folderTag = useMemo(() => {
    const d = normDir(dir || root);
    if (!d || d === normDir(root)) return "";
    const base = d.slice(d.lastIndexOf("/") + 1);
    return sanitizeTag(toSnakeCase(base)).toLowerCase();
  }, [dir, root]);
  const [dismissedAutoTags, setDismissedAutoTags] = useState<AutoTagKind[]>([]);
  const [autoTagEdits, setAutoTagEdits] = useState<{ file?: string; folder?: string }>({});
  function removeAutoTag(k: string) {
    const kind = k as AutoTagKind;
    setDismissedAutoTags((prev) => (prev.includes(kind) ? prev : [...prev, kind]));
  }
  function editAutoTag(k: string, value: string) {
    const kind = k as AutoTagKind;
    const v = sanitizeTag(value).toLowerCase();
    if (!v) return;
    setAutoTagEdits((prev) => ({ ...prev, [kind]: v }));
    setDismissedAutoTags((prev) => prev.filter((x) => x !== kind));
  }
  function restoreAutoTag(k: string) {
    const kind = k as AutoTagKind;
    setDismissedAutoTags((prev) => prev.filter((x) => x !== kind));
    setAutoTagEdits((prev) => {
      const next = { ...prev };
      delete next[kind];
      return next;
    });
  }
  const effFileTag = dismissedAutoTags.includes("file") ? "" : (autoTagEdits.file || fileTag);
  const effFolderTag = dismissedAutoTags.includes("folder") ? "" : (autoTagEdits.folder || folderTag);
  const autoTagRows = useMemo(() => [
    ...(effFileTag ? [{ kind: "file", value: effFileTag, source: autoTagEdits.file ? "customized" : "from file name" }] : []),
    ...(effFolderTag ? [{ kind: "folder", value: effFolderTag, source: autoTagEdits.folder ? "customized" : "from folder" }] : []),
  ], [effFileTag, effFolderTag, autoTagEdits]);
  const removedAutoRows = useMemo(() => (["file", "folder"] as const)
    .filter((k) => dismissedAutoTags.includes(k) && (k === "file" ? fileTag : folderTag))
    .map((k) => ({ kind: k, label: k === "file" ? "file name" : "folder" })),
  [dismissedAutoTags, fileTag, folderTag]);
  const effResTags = useMemo(() => mergeTags(mergeTags(resTags, effFileTag), effFolderTag), [resTags, effFileTag, effFolderTag]);
  const effRobTags = useMemo(() => mergeTags(mergeTags(robTags, effFileTag), effFolderTag), [robTags, effFileTag, effFolderTag]);
  const activeTags = kind === "resource" ? effResTags : kind === "robot" ? effRobTags : [];

  // Folder tab: resolved segments + per-level existence (from the live tree, no IPC).
  const folderSegs = useMemo(
    () => (kind === "folder" ? sanitizeFolderPath(fileName) : []),
    [kind, fileName]
  );
  const dirSet = useMemo(() => {
    const s = new Set<string>();
    const walk = (n: TreeNode | null) => {
      if (!n) return;
      if (n.is_dir) s.add(normDir(n.path));
      (n.children ?? []).forEach(walk);
    };
    walk(treeData);
    return s;
  }, [treeData]);
  const folderLevels = useMemo(() => {
    let cur = (dir || root).replace(/\/$/, "");
    return folderSegs.map((seg) => {
      cur = `${cur}/${seg}`;
      const rel = stripRootPrefix(root, cur) || cur;
      return { seg, abs: cur, rel, exists: dirSet.has(normDir(cur)) };
    });
  }, [folderSegs, dir, root, dirSet]);
  const folderLeafExists = folderLevels.length > 0 && folderLevels[folderLevels.length - 1].exists;
  const folderNewCount = folderLevels.filter((l) => !l.exists).length;
  const folderSiblings = useMemo(() => {
    if (folderLevels.length === 0) return [] as string[];
    const parent = folderLevels.length > 1
      ? folderLevels[folderLevels.length - 2].abs
      : (dir || root).replace(/\/$/, "");
    const prefix = `${normDir(parent)}/`;
    const out: string[] = [];
    for (const p of dirSet) {
      if (!p.startsWith(prefix)) continue;
      const rest = p.slice(prefix.length);
      if (rest && !rest.includes("/")) out.push(rest);
    }
    return out.sort((a, b) => a.localeCompare(b)).slice(0, 12);
  }, [folderLevels, dir, root, dirSet]);
  const previewContent = useMemo(() => {
    if (kind === "folder") return "";
    return buildFileContent(kind, {
      fileName: sanitizeStem(fileName) || "New", template,
      keywordName: keywordName || undefined, testName: testName || undefined,
      doc, tagsList: activeTags, importItems, excludeDefaults: excludedDefaults,
      className: kind === "pylib" && pyMode === "class" ? (className || fileName || "MyLibrary") : (className || fileName),
      varName, varValue, varFormat, robotLibs,
      incSettings: incS, incKeywords: incK, incVariables: incV, incTestCases: incT,
      pyMode: kind === "pylib" ? pyMode : undefined,
    });
  }, [kind, fileName, template, keywordName, testName, doc, activeTags, importItems, excludedDefaults, className, varName, varValue, varFormat, incS, incK, incV, incT, pyMode, robotLibs]);

  async function submit() {
    setError("");
    let stem = sanitizeStem(fileName);
    if (!stem && kind !== "folder") { setError(t("new.errName")); return; }
    if (!stem && kind === "folder") { setError(t("new.errName")); return; }
    if (!dir.trim()) { setError(t("new.errDir")); return; }
    if (kind === "resource" && !resSettings && !resKeywords && !resVariables) {
      setError("Select at least one section (Settings / Keywords / Variables).");
      return;
    }
    if (kind === "robot" && !robSettings && !robVariables && !robTestCases && !robKeywords) {
      setError("Select at least one section (Settings / Variables / Test Cases / Keywords).");
      return;
    }
    // Enforce Python naming convention on submit when sync is on.
    let effClass = className;
    let effKw = keywordName;
    if (kind === "pylib" && syncName) {
      if (pyMode === "class") {
        effClass = className.trim() || toClassName(stem);
        const expected = toSnakeCase(effClass);
        if (expected) stem = expected;
      } else {
        effKw = toSnakeCase(keywordName || stem) || "example_keyword";
        if (effKw) stem = effKw;
      }
    }
    if (kind === "pylib" && !toSnakeCase(stem)) { setError(t("new.errName")); return; }
    setBusy(true);
    try {
      const d = dir.trim().replace(/\/$/, "");
      if (kind === "folder") {
        const segs = sanitizeFolderPath(fileName);
        if (segs.length === 0) { setError(t("new.errName")); return; }
        const full = `${d}/${segs.join("/")}`;
        await api.createDir(full);
        if (folderInit) {
          let cur = d;
          for (const seg of segs) {
            cur = `${cur}/${seg}`;
            const marker = `${cur}/__init__.robot`;
            const [exists] = await api.pathsExist([marker]);
            if (!exists) {
              const label = seg.replace(/_/g, " ");
              await api.createFile(marker, null, `# Init for ${label}\n`);
            }
          }
        }
        onCreated(full);
        onClose();
        return;
      }
      const abs = `${d}/${stem}${ext}`;
      const content = kind === "file"
        ? undefined
        : buildFileContent(kind, {
            fileName: `${stem}${ext}`, template,
            keywordName: (kind === "pylib" && pyMode === "function" ? effKw : effKw) || undefined,
            testName: testName || undefined,
            doc, tagsList: activeTags, importItems, excludeDefaults: excludedDefaults,
            className: (kind === "pylib" && pyMode === "class" ? effClass : className) || stem,
            varName, varValue, varFormat, robotLibs,
            incSettings: incS, incKeywords: incK, incVariables: incV, incTestCases: incT,
            pyMode: kind === "pylib" ? pyMode : undefined,
          });
      // Map our dialog kinds onto backend template hints when no explicit
      // content is needed (keeps old location-aware stubs for plain files).
      const tpl = content ? undefined : (kind === "file" ? suggestTemplate(d).template : undefined);
      await api.createFile(abs, tpl, content || undefined);
      onCreated(abs);
      onClose();
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const KIcon = kind === "resource" ? FileText : kind === "robot" ? Bot : kind === "pylib" ? FileCode : kind === "variables" ? Variable : Folder;
  const KIND_EXT: Record<string, string> = { resource: ".resource", robot: ".robot", pylib: ".py", variables: ext, folder: "" };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal create-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t(meta.titleKey)}>
        <div className="create-head">
          <span className="create-tile" aria-hidden><KIcon size={20} /></span>
          <div className="create-head-tx">
            <div className="create-title-row">
              <span className="create-title">{t(meta.titleKey)}</span>
              {KIND_EXT[kind] && <span className="create-extpill mono" dir="ltr">{KIND_EXT[kind]}</span>}
            </div>
            <div className="create-sub">{t("new.sub")}</div>
          </div>
          <button className="icon-btn create-x" onClick={onClose} title={t("common.close")} aria-label={t("common.close")}><X size={16} aria-hidden /></button>
        </div>
        <div className="create-tabs" role="tablist" aria-label={t("new.fileTitle")}>
          {((["resource", "robot", "pylib", "variables", "folder"] as NewFileKind[]).map((k) => {
            const KI = k === "resource" ? FileText : k === "robot" ? Bot : k === "pylib" ? FileCode : k === "variables" ? Variable : Folder;
            const kExt = k === "resource" ? ".resource" : k === "robot" ? ".robot" : k === "pylib" ? ".py" : k === "variables" ? (varFormat === "yaml" ? ".yaml" : ".py") : "";
            const on = kind === k;
            return (
              <button
                key={k}
                role="tab"
                aria-selected={on}
                className={`create-tab${on ? " on" : ""}`}
                onClick={() => setKind(k)}
                title={t(KIND_LABELS[k as Exclude<NewFileKind, "file">])}
              >
                <span className="create-tab-ic" aria-hidden><KI size={15} /></span>
                <span className="create-tab-tx">
                  <span className="create-tab-label">{t(KIND_LABELS[k as Exclude<NewFileKind, "file">])}</span>
                  {kExt ? <span className="create-tab-ext mono" dir="ltr">{kExt}</span> : <span className="create-tab-ext dim">—</span>}
                </span>
              </button>
            );
          }))}
        </div>
        <div className="create-body">
          <div className="create-grid">
            <div className="create-side">
              <section className="create-card" aria-label={t("new.dir")}>
                <h4>{t("new.dir")}</h4>
                <DirPicker root={root} tree={treeData} selected={dir || root} onSelect={setDir} iconPack={iconPack} onCreateFolder={handleCreateFolder} />
              </section>
              {kind === "resource" && (
                <section className="create-card create-include" aria-label="Include sections">
                  <h4>Include<span className="create-hint"> · sections</span></h4>
                  <div className="include-list">
                    <label className={`include-row${resSettings ? " on" : ""}`}>
                      <input type="checkbox" checked={resSettings} onChange={(e) => setResSettings(e.target.checked)} />
                      <span className="include-ic" aria-hidden><Settings2 size={15} /></span>
                      <span className="include-tx"><b>Settings</b><i>Imports &amp; setup</i></span>
                      <code dir="ltr">*** Settings ***</code>
                    </label>
                    <label className={`include-row${resKeywords ? " on" : ""}`}>
                      <input type="checkbox" checked={resKeywords} onChange={(e) => setResKeywords(e.target.checked)} />
                      <span className="include-ic" aria-hidden><ListChecks size={15} /></span>
                      <span className="include-tx"><b>Keywords</b><i>Reusable steps</i></span>
                      <code dir="ltr">*** Keywords ***</code>
                    </label>
                    <label className={`include-row${resVariables ? " on" : ""}`}>
                      <input type="checkbox" checked={resVariables} onChange={(e) => setResVariables(e.target.checked)} />
                      <span className="include-ic" aria-hidden><Variable size={15} /></span>
                      <span className="include-tx"><b>Variables</b><i>${"{...}"} table</i></span>
                      <code dir="ltr">*** Variables ***</code>
                    </label>
                  </div>
                  <div className="include-hint">Uncheck to start minimal — preview updates live.</div>
                </section>
              )}
              {kind === "robot" && (
                <section className="create-card create-include" aria-label="Include sections">
                  <h4>Include<span className="create-hint"> · sections</span></h4>
                  <div className="include-list">
                    <label className={`include-row${robSettings ? " on" : ""}`}>
                      <input type="checkbox" checked={robSettings} onChange={(e) => setRobSettings(e.target.checked)} />
                      <span className="include-ic" aria-hidden><Settings2 size={15} /></span>
                      <span className="include-tx"><b>Settings</b><i>Docs &amp; imports</i></span>
                      <code dir="ltr">*** Settings ***</code>
                    </label>
                    <label className={`include-row${robVariables ? " on" : ""}`}>
                      <input type="checkbox" checked={robVariables} onChange={(e) => setRobVariables(e.target.checked)} />
                      <span className="include-ic" aria-hidden><Variable size={15} /></span>
                      <span className="include-tx"><b>Variables</b><i>${"{...}"} table</i></span>
                      <code dir="ltr">*** Variables ***</code>
                    </label>
                    <label className={`include-row${robTestCases ? " on" : ""}`}>
                      <input type="checkbox" checked={robTestCases} onChange={(e) => setRobTestCases(e.target.checked)} />
                      <span className="include-ic" aria-hidden><FlaskConical size={15} /></span>
                      <span className="include-tx"><b>Test Cases</b><i>Runs first</i></span>
                      <code dir="ltr">*** Test Cases ***</code>
                    </label>
                    <label className={`include-row${robKeywords ? " on" : ""}`}>
                      <input type="checkbox" checked={robKeywords} onChange={(e) => setRobKeywords(e.target.checked)} />
                      <span className="include-ic" aria-hidden><ListChecks size={15} /></span>
                      <span className="include-tx"><b>Keywords</b><i>Local helpers</i></span>
                      <code dir="ltr">*** Keywords ***</code>
                    </label>
                  </div>
                  <div className="include-hint">Suite needs at least one section — Test Cases is the runner.</div>
                </section>
              )}
              {kind === "pylib" && (
                <section className="create-card create-include" aria-label="Python content">
                  <h4>Content<span className="create-hint"> · class or function</span></h4>
                  <div className="py-pick">
                    <button
                      type="button"
                      className={`py-opt${pyMode === "class" ? " on" : ""}`}
                      onClick={() => setPyMode("class")}
                      aria-pressed={pyMode === "class"}
                    >
                      <Boxes size={16} aria-hidden />
                      <span className="py-tx"><b>Class</b><i>PascalCase · library</i></span>
                      <code dir="ltr">class X:</code>
                    </button>
                    <button
                      type="button"
                      className={`py-opt${pyMode === "function" ? " on" : ""}`}
                      onClick={() => setPyMode("function")}
                      aria-pressed={pyMode === "function"}
                    >
                      <Zap size={16} aria-hidden />
                      <span className="py-tx"><b>Function</b><i>snake_case · keyword</i></span>
                      <code dir="ltr">def x():</code>
                    </button>
                  </div>
                  <label className="sized-check" style={{ marginTop: 10 }}>
                    <input type="checkbox" checked={syncName} onChange={(e) => setSyncName(e.target.checked)} />
                    Keep file name in sync
                  </label>
                  <div className={`naming-box${pyMatch ? " ok" : " bad"}`} dir="ltr">
                    {pyMode === "class" ? (
                      <span>File <code>{(fileStemRaw && toSnakeCase(fileStemRaw)) || "…"}.py</code> ↔ Class <code>{effectiveClass || "…"}</code></span>
                    ) : (
                      <span>File <code>{(fileStemRaw && toSnakeCase(fileStemRaw)) || "…"}.py</code> ↔ def <code>{effectiveFunc || "…"}()</code></span>
                    )}
                    <span className="naming-status">{pyMatch ? "✓ match" : `⚠ should be ${pyFileHint}.py`}</span>
                    {!pyMatch && (
                      <button
                        type="button"
                        className="naming-fix"
                        onClick={() => { if (pyFileHint) handleFileNameChange(pyFileHint); }}
                      >
                        Fix
                      </button>
                    )}
                  </div>
                  <div className="include-hint">Standard: files <code dir="ltr">snake_case.py</code>, classes <code dir="ltr">PascalCase</code>, functions <code dir="ltr">snake_case</code>.</div>
                </section>
              )}
            </div>
            <div className="create-main">
              <section className="create-card" aria-label={t("new.name")}>
                <h4>{t("new.name")}{ext ? <span className="create-hint"> · {ext} {t("new.autoExt")}</span> : null}</h4>
                <div className="create-name-row">
                  <input
                    className="mono create-name-input"
                    value={fileName} autoFocus onChange={(e) => handleFileNameChange(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
                    placeholder={t(NAME_PLACEHOLDERS[kind as Exclude<NewFileKind, "file">] ?? "new.namePh.resource")} dir="ltr"
                    aria-label={t("new.name")}
                  />
                  {ext ? <span className="create-extbadge mono" dir="ltr">{ext}</span> : null}
                </div>
                {kind === "pylib" && fileStemRaw && !pyMatch && (
                  <div className="naming-inline" dir="ltr">
                    <span>⚠ File <code>{fileStemRaw}.py</code> doesn&apos;t match {pyMode === "class" ? <>Class <code>{effectiveClass}</code></> : <>def <code>{effectiveFunc}()</code></>} — expected <code>{pyFileHint}.py</code>.</span>
                  </div>
                )}
                <div className="create-path" dir="ltr" title={previewPath}>→ {previewRel}</div>
                {kind === "folder" && (
                  <div className="create-hint" style={{ marginTop: 8 }} dir="ltr">Tip: use slashes for nested folders, e.g. <code>UI/Modules</code>.</div>
                )}
              </section>
              {kind !== "folder" && (
                <section className="create-card" aria-label={t(meta.titleKey)}>
                  <h4>{t(meta.titleKey)}</h4>
                  {kind === "resource" && (
                    <>
                      {(resSettings || resKeywords) && (
                        <>
                          <div className="create-2col">
                            <label className="create-field"><span>Layer</span>
                              <select value={layerGroup} onChange={(e) => handleGroupChange(e.target.value)} dir="ltr">
                                <option value="blank">{t("new.tpl.blank")}</option>
                                <option value="UI">UI</option>
                                <option value="API">API</option>
                                <option value="DB">DB</option>
                              </select>
                            </label>
                            <label className="create-field"><span>{t("new.template")}</span>
                              <select
                                value={template === "blank" ? "blank" : template}
                                onChange={(e) => applyTemplate(e.target.value)}
                                disabled={layerGroup === "blank"}
                                dir="ltr"
                              >
                                {layerGroup === "blank" ? (
                                  <option value="blank">{t("new.tpl.blank")}</option>
                                ) : (
                                  (LAYER_TYPES[layerGroup as LayerGroup] ?? []).map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                  ))
                                )}
                              </select>
                            </label>
                          </div>
                          {template !== "blank" && expectedRel && (
                            <div className={`layer-hint${expectedMismatch ? " warn" : " ok"}`} dir="ltr">
                              <span>Folder follows layer: <code>{expectedFullRel}</code></span>
                              {expectedMismatch ? (
                                <button type="button" className="layer-use" onClick={() => setDir(expectedAbs)}>
                                  Use folder
                                </button>
                              ) : (
                                <span className="layer-ok">✓ location matches</span>
                              )}
                            </div>
                          )}
                          <div className="create-2col">
                            {resKeywords ? (
                              <label className="create-field"><span>{t("new.keyword")}</span>
                                <input value={keywordName} onChange={(e) => setKeywordName(e.target.value)} placeholder={t("new.keywordPh")} />
                              </label>
                            ) : <div />}
                            {resKeywords ? (
                              <label className="create-field"><span>{t("new.doc")}</span>
                                <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} />
                              </label>
                            ) : null}
                          </div>
                          {resKeywords && (
                            <div className="create-field">
                              <span>{t("new.tags")} <span className="create-hint">· [Tags] list</span></span>
                              <TagListEditor tags={resTags} onChange={setResTags} placeholder="Add tag… e.g. smoke" suggestions={TAG_SUGGESTIONS} autoTags={autoTagRows} removedAuto={removedAutoRows} onRemoveAuto={removeAutoTag} onEditAuto={editAutoTag} onRestoreAuto={restoreAutoTag} />
                            </div>
                          )}
                        </>
                      )}
                      {resSettings && (
                        <div className="create-field">
                          <span>{t("new.imports")} <span className="create-hint">· hover a row for Edit / Remove</span></span>
                          <div className="import-list" dir="ltr">
                            {defaultImportsForTemplate(template).length > 0 && (
                              <div className="import-subhead">From layer template — hover to remove, blank layer for none</div>
                            )}
                            {defaultImportsForTemplate(template).map((d, i) => {
                              const ex = isDefaultExcluded(d.path);
                              if (ex) return null;
                              return (
                                <div key={`def-${i}`} className="import-row is-default" title="Comes from the layer template — hover to remove">
                                  <span className="import-ic" aria-hidden>
                                    {d.kind === "Library" ? <Boxes size={14} /> : d.kind === "Variables" ? <Variable size={14} /> : <FileText size={14} />}
                                  </span>
                                  <span className="import-path">{d.path}</span>
                                  <span className={`import-badge k-${d.kind.toLowerCase()}`}>{d.kind}</span>
                                  <span className="import-actions always" onClick={(e) => e.stopPropagation()}>
                                    <button type="button" className="mini-btn danger" title="Remove this template import (excluded from file)" onClick={() => toggleDefaultExclude(d.path)}>Remove</button>
                                  </span>
                                </div>
                              );
                            })}
                            {excludedDefaults.filter((p) => defaultImportsForTemplate(template).some((d) => d.path.toLowerCase() === p.toLowerCase())).length > 0 && (
                              <div className="import-excluded">
                                <span className="muted">Excluded:</span>
                                {excludedDefaults.filter((p) => defaultImportsForTemplate(template).some((d) => d.path.toLowerCase() === p.toLowerCase())).map((p) => (
                                  <button key={p} type="button" className="import-restore" onClick={() => toggleDefaultExclude(p)} title="Restore this import">
                                    {p} ↩
                                  </button>
                                ))}
                              </div>
                            )}
                            {importItems.length > 0 && <div className="import-subhead">Extra ({importItems.length}) — click a row, then Edit / Delete</div>}
                            {importItems.length === 0 && defaultImportsForTemplate(template).filter((d) => !isDefaultExcluded(d.path)).length === 0 && (
                              <div className="import-empty">No imports — click Add to pick a file, or pick a layer template above.</div>
                            )}
                            {importItems.map((it, idx) => {
                              const sel = selectedImport === idx;
                              const editing = editingImport === idx;
                              return (
                                <div key={`${it.path}-${idx}`} className={`import-row${sel ? " sel" : ""}`} onClick={() => setSelectedImport(sel ? null : idx)}>
                                  <span className="import-ic" aria-hidden>
                                    {it.kind === "Library" ? <Boxes size={14} /> : it.kind === "Variables" ? <Variable size={14} /> : <FileText size={14} />}
                                  </span>
                                  {editing ? (
                                    <input
                                      className="mono import-edit"
                                      defaultValue={it.path}
                                      autoFocus
                                      dir="ltr"
                                      onClick={(e) => e.stopPropagation()}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          const v = (e.target as HTMLInputElement).value.trim();
                                          if (v) {
                                            const k = importKindForPath(v);
                                            setImportItems((prev) => prev.map((x, j) => (j === idx ? { path: v, kind: k } : x)));
                                          }
                                          setEditingImport(null);
                                        }
                                        if (e.key === "Escape") setEditingImport(null);
                                      }}
                                      onBlur={(e) => {
                                        const v = e.target.value.trim();
                                        if (v && v !== it.path) {
                                          const k = importKindForPath(v);
                                          setImportItems((prev) => prev.map((x, j) => (j === idx ? { path: v, kind: k } : x)));
                                        }
                                        setEditingImport(null);
                                      }}
                                    />
                                  ) : (
                                    <span className="import-path" title={it.path}>{it.path}</span>
                                  )}
                                  <span className={`import-badge k-${it.kind.toLowerCase()}`}>{it.kind}</span>
                                  {!editing && (
                                    <span className="import-actions" onClick={(e) => e.stopPropagation()}>
                                      <button type="button" className="mini-btn" title="Edit path" onClick={() => setEditingImport(idx)}>Edit</button>
                                      <button type="button" className="mini-btn danger" title="Delete this import" onClick={() => removeImportAt(idx)}>Delete</button>
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <div className="import-foot">
                            <button type="button" className="add-btn" onClick={() => setImportPickerOpen(true)}>+ Add import</button>
                            <span className="import-legend">.py → Library · Locators/Resources .py → Variables · .resource → Resource</span>
                          </div>
                        </div>
                      )}
                      {resVariables && (
                        <div className="create-2col">
                          <label className="create-field"><span>{t("new.varName")}</span>
                            <input value={varName} onChange={(e) => setVarName(e.target.value)} dir="ltr" className="mono" placeholder="MY_VAR" />
                          </label>
                          <label className="create-field"><span>{t("new.varValue")}</span>
                            <input value={varValue} onChange={(e) => setVarValue(e.target.value)} dir="ltr" className="mono" placeholder="hello" />
                          </label>
                        </div>
                      )}
                      {!resSettings && !resKeywords && !resVariables && (
                        <div className="create-empty">Select a section on the left to configure content.</div>
                      )}
                    </>
                  )}
                  {kind === "robot" && (
                    <>
                      {robTestCases && (
                        <>
                          <label className="create-field"><span>{t("new.testName")}</span>
                            <input value={testName} onChange={(e) => setTestName(e.target.value)} placeholder={t("new.testNamePh")} />
                          </label>
                          <div className="create-field">
                            <span>{t("new.tags")} <span className="create-hint">· [Tags] list</span></span>
                            <TagListEditor tags={robTags} onChange={setRobTags} placeholder="Add tag… e.g. smoke" suggestions={TAG_SUGGESTIONS} autoTags={autoTagRows} removedAuto={removedAutoRows} onRemoveAuto={removeAutoTag} onEditAuto={editAutoTag} onRestoreAuto={restoreAutoTag} />
                          </div>
                        </>
                      )}
                      {robSettings && (
                        <>
                          <label className="create-field"><span>{t("new.doc")}</span>
                            <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} />
                          </label>
                          <div className="create-field">
                            <span>{t("new.imports")} <span className="create-hint">· hover a row for Edit / Remove</span></span>
                            <div className="import-list" dir="ltr">
                              <div className="import-subhead">Defaults + extra ({importItems.length} extra) — hover to remove defaults</div>
                              {[
                                { path: "POM/Keywords/UI/Modules/Login.resource", kind: "Resource" as const },
                                { path: "POM/Keywords/API/Actions/Health.resource", kind: "Resource" as const },
                              ].map((d, i) => {
                                if (isDefaultExcluded(d.path)) return null;
                                return (
                                  <div key={`rdef-${i}`} className="import-row is-default" title="Suite default — hover to remove">
                                    <span className="import-ic" aria-hidden><FileText size={14} /></span>
                                    <span className="import-path">{d.path}</span>
                                    <span className={`import-badge k-${d.kind.toLowerCase()}`}>{d.kind}</span>
                                    <span className="import-actions always" onClick={(e) => e.stopPropagation()}>
                                      <button type="button" className="mini-btn danger" title="Remove this default import" onClick={() => toggleDefaultExclude(d.path)}>Remove</button>
                                    </span>
                                  </div>
                                );
                              })}
                              {["POM/Keywords/UI/Modules/Login.resource", "POM/Keywords/API/Actions/Health.resource"].filter((p) => isDefaultExcluded(p)).length > 0 && (
                                <div className="import-excluded">
                                  <span className="muted">Excluded:</span>
                                  {["POM/Keywords/UI/Modules/Login.resource", "POM/Keywords/API/Actions/Health.resource"].filter((p) => isDefaultExcluded(p)).map((p) => (
                                    <button key={p} type="button" className="import-restore" onClick={() => toggleDefaultExclude(p)} title="Restore this import">
                                      {p} ↩
                                    </button>
                                  ))}
                                </div>
                              )}
                              {importItems.length === 0 && (
                                <div className="import-empty">No extra imports yet — click Add to pick a file.</div>
                              )}
                              {importItems.map((it, idx) => {
                                const sel = selectedImport === idx;
                                const editing = editingImport === idx;
                                return (
                                  <div key={`${it.path}-${idx}`} className={`import-row${sel ? " sel" : ""}`} onClick={() => setSelectedImport(sel ? null : idx)}>
                                    <span className="import-ic" aria-hidden>
                                      {it.kind === "Library" ? <Boxes size={14} /> : it.kind === "Variables" ? <Variable size={14} /> : <FileText size={14} />}
                                    </span>
                                    {editing ? (
                                      <input
                                        className="mono import-edit"
                                        defaultValue={it.path}
                                        autoFocus
                                        dir="ltr"
                                        onClick={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            const v = (e.target as HTMLInputElement).value.trim();
                                            if (v) {
                                              const k = importKindForPath(v);
                                              setImportItems((prev) => prev.map((x, j) => (j === idx ? { path: v, kind: k } : x)));
                                            }
                                            setEditingImport(null);
                                          }
                                          if (e.key === "Escape") setEditingImport(null);
                                        }}
                                        onBlur={(e) => {
                                          const v = e.target.value.trim();
                                          if (v && v !== it.path) {
                                            const k = importKindForPath(v);
                                            setImportItems((prev) => prev.map((x, j) => (j === idx ? { path: v, kind: k } : x)));
                                          }
                                          setEditingImport(null);
                                        }}
                                      />
                                    ) : (
                                      <span className="import-path" title={it.path}>{it.path}</span>
                                    )}
                                    <span className={`import-badge k-${it.kind.toLowerCase()}`}>{it.kind}</span>
                                    {!editing && (
                                      <span className="import-actions" onClick={(e) => e.stopPropagation()}>
                                        <button type="button" className="mini-btn" title="Edit path" onClick={() => setEditingImport(idx)}>Edit</button>
                                        <button type="button" className="mini-btn danger" title="Delete this import" onClick={() => removeImportAt(idx)}>Delete</button>
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <div className="import-foot">
                              <button type="button" className="add-btn" onClick={() => setImportPickerOpen(true)}>+ Add import</button>
                              <span className="import-legend">.py → Library · Locators/Resources .py → Variables · .resource → Resource</span>
                            </div>
                          </div>
                        </>
                      )}
                      {robVariables && (
                        <div className="create-2col">
                          <label className="create-field"><span>{t("new.varName")}</span>
                            <input value={varName} onChange={(e) => setVarName(e.target.value)} dir="ltr" className="mono" placeholder="MY_VAR" />
                          </label>
                          <label className="create-field"><span>{t("new.varValue")}</span>
                            <input value={varValue} onChange={(e) => setVarValue(e.target.value)} dir="ltr" className="mono" placeholder="hello" />
                          </label>
                        </div>
                      )}
                      {robKeywords && (
                        <label className="create-field"><span>{t("new.keyword")} (local helper)</span>
                          <input value={keywordName} onChange={(e) => setKeywordName(e.target.value)} placeholder={t("new.keywordPh")} />
                        </label>
                      )}
                      {!robSettings && !robVariables && !robTestCases && !robKeywords && (
                        <div className="create-empty">Select a section on the left to configure content.</div>
                      )}
                    </>
                  )}
                  {kind === "pylib" && (
                    <>
                      {pyMode === "class" ? (
                        <div className="create-2col">
                          <label className="create-field"><span>{t("new.className")} <span className="create-hint">· PascalCase</span></span>
                            <input value={className} onChange={(e) => handleClassNameChange(e.target.value)} placeholder={t("new.classPh")} dir="ltr" className="mono" />
                          </label>
                          <label className="create-field"><span>{t("new.keyword")} <span className="create-hint">· method</span></span>
                            <input value={keywordName} onChange={(e) => handleFuncNameChange(e.target.value)} placeholder={t("new.kwPh")} dir="ltr" className="mono" />
                          </label>
                        </div>
                      ) : (
                        <div className="create-2col">
                          <label className="create-field"><span>Function name <span className="create-hint">· snake_case</span></span>
                            <input value={keywordName} onChange={(e) => handleFuncNameChange(e.target.value)} placeholder={t("new.kwPh")} dir="ltr" className="mono" />
                          </label>
                          <label className="create-field"><span>File matches <span className="create-hint">· auto</span></span>
                            <input value={toSnakeCase(fileStemRaw) || ""} readOnly disabled dir="ltr" className="mono" title="Derived from function name when sync is on" />
                          </label>
                        </div>
                      )}
                      <label className="create-field"><span>{t("new.doc")}</span>
                        <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} />
                      </label>
                      <div className="create-field">
                        <span>Robot libraries <span className="create-hint">· {pyMode === "class" ? "initialized in __init__" : "initialized inside the keyword"}</span></span>
                        <TagListEditor
                          tags={robotLibs}
                          onChange={setRobotLibs}
                          placeholder="Add library… e.g. Browser"
                          suggestions={ROBOT_LIB_SUGGESTIONS.map((s) => s.name)}
                          emptyText="No libraries — click a suggestion (BuiltIn, Collections, Browser…) or add one."
                        />
                      </div>
                    </>
                  )}
                  {kind === "variables" && (
                    <div className="create-3col">
                      <label className="create-field"><span>{t("new.format")}</span>
                        <select value={varFormat} onChange={(e) => setVarFormat(e.target.value)} dir="ltr" className="mono">
                          <option value="py">.py</option>
                          <option value="yaml">.yaml</option>
                        </select>
                      </label>
                      <label className="create-field"><span>{t("new.varName")}</span>
                        <input value={varName} onChange={(e) => setVarName(e.target.value)} dir="ltr" className="mono" />
                      </label>
                      <label className="create-field"><span>{t("new.varValue")}</span>
                        <input value={varValue} onChange={(e) => setVarValue(e.target.value)} dir="ltr" className="mono" />
                      </label>
                    </div>
                  )}
                </section>
              )}
              {kind === "folder" && (
                <section className="create-card" aria-label="Folder structure">
                  <h4>Structure<span className="create-hint"> · presets & markers</span></h4>
                  {(["Layer", "General"] as const).map((g) => (
                    <div key={g} style={{ marginBottom: 8 }}>
                      <div className="import-subhead" style={{ padding: "0 4px 4px" }}>{g}</div>
                      <div className="tag-suggest-row">
                        {FOLDER_PRESETS.filter((p) => p.group === g).map((p) => (
                          <button
                            key={p.subpath}
                            type="button"
                            className="tag-suggest"
                            title={`Create ${p.subpath} under the selected location`}
                            onClick={() => setFileName(p.subpath)}
                          >
                            + {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <label className="sized-check" style={{ marginTop: 2 }}>
                    <input type="checkbox" checked={folderInit} onChange={(e) => setFolderInit(e.target.checked)} />
                    Add <code dir="ltr">__init__.robot</code> marker in created folder(s)
                  </label>
                  <div className="include-hint">Marker content is <code dir="ltr"># Init for &lt;name&gt;</code>, like the existing layer folders. Existing markers are left untouched.</div>
                </section>
              )}
              <section className="create-card create-preview-card" aria-label="Preview">
                <h4>Preview<span className="create-hint"> · {kind === "folder" ? (folderSegs.length ? `${folderSegs.length} level${folderSegs.length > 1 ? "s" : ""}` : "—") : `${previewContent ? previewContent.split("\n").length : 0} lines`}</span></h4>
                {kind === "folder" ? (
                  folderSegs.length === 0 ? (
                    <div className="create-empty">📁 Type a folder name — or pick a structure preset above.</div>
                  ) : (
                    <div className="flevel-list" dir="ltr">
                      {folderLevels.map((l, i) => (
                        <div key={`${l.abs}-${i}`} className="flevel-row" title={l.abs}>
                          <span className="flevel-seg">{l.seg}</span>
                          <span className="flevel-path">{l.rel}</span>
                          <span className={`flevel-badge ${l.exists ? "exists" : "new"}`}>{l.exists ? "exists" : "new"}</span>
                        </div>
                      ))}
                      {folderInit && folderNewCount > 0 && (
                        <div className="flevel-note">+ <code>__init__.robot</code> in {folderNewCount} new folder{folderNewCount > 1 ? "s" : ""}</div>
                      )}
                      {folderLeafExists && (
                        <div className="flevel-warn">⚠ Folder already exists — Add will open it{folderInit ? " and fill in missing markers" : ""}.</div>
                      )}
                      {folderSiblings.length > 0 && !folderLeafExists && (
                        <div className="fsib">Already here: {folderSiblings.join(", ")}{folderSiblings.length >= 12 ? ", …" : ""}</div>
                      )}
                    </div>
                  )
                ) : previewContent ? (
                  <pre className="log create-preview" dir="ltr">{previewContent.slice(0, 2000)}</pre>
                ) : (
                  <div className="create-empty">📁 {t("new.folderTitle")} — {t("new.sub")}</div>
                )}
                {error && <div className="sized-err" style={{ marginTop: 8 }}><span aria-hidden>⚠</span><span>{error}</span></div>}
              </section>
            </div>
          </div>
        </div>
        <div className="create-foot">
          <div>
            {onPickSized && (
              <button className="ghost" onClick={() => onPickSized(dir || root)} title={t("tree.genSized")}>
                <Package size={13} style={{ verticalAlign: "-2px" }} /> {t("menu.newSized")}
              </button>
            )}
          </div>
          <div className="actions">
            <button onClick={onClose}>{t("common.cancel")}</button>
            <button className="primary" disabled={busy} onClick={() => void submit()}>{busy ? t("common.adding") : t("common.add")}</button>
          </div>
        </div>
      </div>
      {importPickerOpen && (
        <ImportPicker
          root={root}
          tree={treeData}
          onClose={() => setImportPickerOpen(false)}
          onPick={(rel) => addImportPath(rel)}
        />
      )}
    </div>
  );
}
