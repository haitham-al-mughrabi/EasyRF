import { useEffect, useMemo, useState } from "react";
import { api, type TreeNode } from "./api";
import { suggestTemplate } from "./fileTemplates";
import { useT, type TKey } from "./i18n";
import { FolderIcon } from "./icons";
import { Bot, FileCode, FileText, Folder, Package, Variable } from "lucide-react";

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

export function buildFileContent(kind: NewFileKind, opts: {
  fileName: string; template?: string; keywordName?: string; testName?: string;
  doc?: string; tags?: string; imports?: string; className?: string;
  varName?: string; varValue?: string; varFormat?: string;
}): string {
  const title = (opts.fileName || "New").replace(/_/g, " ");
  switch (kind) {
    case "resource": {
      const kw = (opts.keywordName || title || "New Keyword").trim() || "New Keyword";
      const doc = (opts.doc || "").trim();
      const extra = (opts.imports || "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const seen = new Set<string>();
      const importLines = extra.filter((l) => !seen.has(l.toLowerCase()) && (seen.add(l.toLowerCase()), true))
        .map((l) => `Resource    ${l}`).join("\n");
      const head = importLines ? `${importLines}\n` : "";
      // Reuse layer-flavoured body when a template was picked.
      if (opts.template && opts.template !== "blank") {
        // Backend template already includes a keyword; prefix custom imports.
        // We generate here to honour the doc + keyword name uniformly.
        const baseKw = kw;
        const docLine = doc ? `    [Documentation]    ${doc}\n` : `    [Documentation]    Name: ${baseKw}\n`;
        return `*** Settings ***\n${head || "Resource    POM/Keywords/UI/Generic/Clickables.resource\n"}\n\n*** Keywords ***\n${baseKw}\n${docLine}    Log    TODO: implement\n`;
      }
      return `*** Settings ***\n${head}\n*** Keywords ***\n${kw}\n${doc ? `    [Documentation]    ${doc}\n` : ""}    Log    TODO: implement\n`;
    }
    case "robot": {
      const suiteDoc = (opts.doc || title).trim() || title;
      const tName = (opts.testName || `${title} Smoke`).trim() || "Smoke Test";
      const tags = (opts.tags || "").trim();
      const extra = (opts.imports || "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
      const defaults = ["POM/Keywords/UI/Modules/Login.resource", "POM/Keywords/API/Actions/Health.resource"];
      const all = [...defaults, ...extra].filter((v, i, a) => a.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i);
      return `*** Settings ***\nDocumentation     ${suiteDoc}\n${all.map((r) => `Resource    ${r}`).join("\n")}\n\n\n*** Test Cases ***\n${tName}\n    [Documentation]    ${suiteDoc}\n${tags ? `    [Tags]    ${tags}\n` : ""}    Log    TODO: implement\n`;
    }
    case "pylib": {
      const cls = toClassName(opts.className || opts.fileName || "MyLibrary");
      return `"""${(opts.doc || `${title} library`).trim()}"""\n\n\nclass ${cls}:\n    """Robot Framework test library. Methods with documentation become keywords."""\n\n    ROBOT_LIBRARY_SCOPE = "GLOBAL"\n\n    def __init__(self):\n        pass\n\n    def ${(opts.keywordName || "example_keyword").trim().replace(/[\s-]+/g, "_").toLowerCase() || "example_keyword"}(self):\n        """TODO: document this keyword."""\n        raise NotImplementedError\n`;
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

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 720, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <h3>{t("sized.title")}</h3>
        <div className="muted" style={{ marginBottom: 10 }}>{t("sized.sub")}</div>
        <div style={{ fontSize: 12, marginBottom: 8 }}>
          <div style={{ marginBottom: 4 }}>{t("sized.dir")}</div>
          <DirPicker root={root} tree={treeData} selected={dir || root} onSelect={setDir} iconPack={iconPack} />
        </div>
        <div className="row" style={{ marginBottom: 8, gap: 8 }}>
          <label style={{ fontSize: 12, flex: 2 }}>{t("sized.name")}
            <input value={fileName} autoFocus onChange={(e) => setFileName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
              placeholder="test-upload" dir="ltr"
              style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12, flex: 1 }}>{t("sized.category")}
            <select value={category} onChange={(e) => {
              const v = e.target.value;
              setCategory(v);
              const first = SIZED_EXT_GROUPS.find((g) => g.label === v)?.exts[0] ?? ".bin";
              applyExt(first);
            }} dir="ltr" style={{ width: "100%", marginTop: 4 }}>
              {SIZED_EXT_GROUPS.map((g) => (
                <option key={g.label} value={g.label}>{g.label}</option>
              ))}
            </select>
          </label>
          <label style={{ fontSize: 12, flex: 1 }}>{t("sized.ext")}
            <select value={ext} onChange={(e) => applyExt(e.target.value)} dir="ltr" style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)" }}>
              {groupExts.map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="row" style={{ marginBottom: 8, gap: 8 }}>
          <label style={{ fontSize: 12, flex: 1 }}>{t("sized.size")}
            <input value={sizeValue} onChange={(e) => setSizeValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
              inputMode="decimal" dir="ltr" placeholder="1"
              style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12 }}>{t("sized.unit")}
            <select value={unit} onChange={(e) => setUnit(e.target.value)} dir="ltr" style={{ marginInlineStart: 6, marginTop: 22 }}>
              {Object.keys(SIZED_UNIT_MULT).map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </label>
          <label style={{ fontSize: 12, flex: 1 }}>{t("sized.fill")}
            <select value={fill} onChange={(e) => setFill(e.target.value as SizedFill)} style={{ width: "100%", marginTop: 4 }}>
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
          <label style={{ fontSize: 12, flex: 0.7 }}>{t("sized.count")}
            <input value={count} onChange={(e) => setCount(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
              inputMode="numeric" dir="ltr" placeholder="1"
              style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
          </label>
        </div>
        {fill === "custom" && (
          <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("sized.customPattern")}
            <input value={customPattern} onChange={(e) => setCustomPattern(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
              placeholder={t("sized.customPatternPh")} dir="ltr" maxLength={1024}
              style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
          </label>
        )}
        <label style={{ display: "block", fontSize: 12, marginBottom: 4 }}>{t("sized.embedText")}
          <textarea value={embedText} onChange={(e) => setEmbedText(e.target.value)} disabled={!embedOk}
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
            placeholder={t("sized.embedTextPh")} dir="ltr" rows={2}
            style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4, resize: "vertical" }} />
        </label>
        <div style={{ fontSize: 11, marginBottom: 8 }}>
          {!embedOk ? (
            <span className="muted">{t("sized.embedUnsupported")}</span>
          ) : embedText ? (
            <span style={embedTooBig ? { color: "var(--red)" } : undefined}>
              {t("sized.embedHint", { u: embedBytes.toLocaleString("en-US"), t: bytes != null ? bytes.toLocaleString("en-US") : "…" })}
              {fill === "image" && !embedTooBig ? ` ${t(SIZED_DRAWN_IMAGE_EXTS.has(ext) ? "sized.embedVisible" : "sized.embedImageHint")}` : ""}
            </span>
          ) : (
            <span className="muted">{fill === "image" ? t(SIZED_DRAWN_IMAGE_EXTS.has(ext) ? "sized.embedVisible" : "sized.embedImageHint") : t("sized.embedTextPh")}</span>
          )}
        </div>
        <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("sized.bytesExact")}
          <input value={bytes != null ? String(bytes) : ""} onChange={(e) => {
            const raw = e.target.value.replace(/[^\d]/g, "");
            if (!raw) { setSizeValue(""); return; }
            const n = Number(raw);
            if (!Number.isSafeInteger(n)) return;
            setSizeValue(raw);
            setUnit("B");
          }}
            onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
            inputMode="numeric" dir="ltr" placeholder="1048576"
            style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
        </label>
        <div className="row wrap" style={{ marginBottom: 8, gap: 4 }}>
          <span className="muted" style={{ fontSize: 11 }}>{t("sized.presets")}:</span>
          {presets.map((p) => (
            <button key={p.label} onClick={() => { setSizeValue(p.v); setUnit(p.u); }} title={`${p.v} ${p.u}`}>{p.label}</button>
          ))}
        </div>
        <div className="row wrap" style={{ marginBottom: 8, gap: 16, fontSize: 12 }}>
          <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
            <input type="checkbox" checked={magic} onChange={(e) => setMagic(e.target.checked)} />
            {t("sized.magic")}
          </label>
          <label style={{ display: "flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
            <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
            {t("sized.overwrite")}
          </label>
        </div>
        <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, marginBottom: 4 }} dir="ltr">
          {previewPaths.map((p) => (
            <div key={p}>→ {p}</div>
          ))}
          {countNum != null && countNum > 5 && <div>… +{countNum - 5} more</div>}
        </div>
        <div style={{ fontSize: 12, marginBottom: 6 }}>
          {bytes != null && !tooLarge ? (
            <span>≡ {t("sized.exact", { n: bytes.toLocaleString("en-US") })} · {humanSize(bytes)}</span>
          ) : bytes != null && tooLarge ? (
            <span style={{ color: "var(--red)" }}>{t("sized.errTooLarge")}</span>
          ) : (
            <span className="muted">{t("sized.errSize")}</span>
          )}
        </div>
        {SIZED_TEXT_LIKE_EXTS.has(ext) && (SIZED_BINARY_FILLS as string[]).includes(fill) && (
          <div style={{ color: "var(--amber, #b7791f)", fontSize: 12, marginBottom: 8 }}>
            ⚠ {t("sized.warnBinaryText")}
          </div>
        )}
        {fill === "image" && (
          <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
            {SIZED_VALID_IMAGE_EXTS.has(ext) ? t("sized.imageHint") : <span style={{ color: "var(--red)" }}>{t("sized.imageHintBad", { e: ext })}</span>}
          </div>
        )}
        <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>
          {t("sized.fillHint")}
          {magic && SIZED_MAGIC_EXTS.has(ext) && (
            <span> {t("sized.magicOn", { e: ext })}</span>
          )}
        </div>
        {error && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 8 }}>{error}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
          <div>
            {onPickRegular && (
              <button
                onClick={() => onPickRegular(dir || root)}
                title={t("new.sub")}
                style={{ fontSize: 12, color: "var(--muted)" }}
              >
                ← {t("new.fileTitle")}
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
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

export function DirPicker({ root, tree, selected, onSelect, iconPack = "emoji" }: {
  root: string; tree: TreeNode | null; selected: string; onSelect: (p: string) => void; iconPack?: string;
}) {
  const { t } = useT();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [filter, setFilter] = useState("");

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
    const isSel = selected === n.path;
    const label = depth === 0 ? (n.name || n.path) : n.name;
    return (
      <div key={n.path}>
        <div
          className={`tnode${isSel ? " file active" : ""}`}
          style={{ paddingInlineStart: 6 }}
          title={n.path}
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
      </div>
    );
  }

  const rel = (abs: string) => {
    const b = root.replace(/\/$/, "").replace(/\\/g, "/");
    const s = abs.replace(/\\/g, "/");
    return s.startsWith(b) ? s.slice(b.length).replace(/^[/]/, "") || "." : abs;
  };

  return (
    <div>
      <div className="row" style={{ marginBottom: 6, gap: 6 }}>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t("tree.filter")}
          aria-label={t("tree.filter")}
          style={{ flex: 1, minWidth: 0 }}
        />
        <button
          className="explorer-view-btn"
          style={{ flex: "none", paddingInline: 10 }}
          title={t("tree.expand")}
          onClick={() => { if (tree) setExpanded(new Set(expandAll(tree))); }}
        >{t("tree.expandShort")}</button>
        <button
          className="explorer-view-btn"
          style={{ flex: "none", paddingInline: 10 }}
          title={t("tree.collapse")}
          onClick={() => setExpanded(new Set())}
        >{t("tree.collapseShort")}</button>
      </div>
      <div
        className="tree"
        style={{
          maxHeight: 210, overflow: "auto", border: "1px solid var(--border)",
          borderRadius: 8, padding: "4px 6px", background: "var(--bg)",
        }}
      >
        {!tree && <div className="muted" style={{ fontSize: 12, padding: 6 }}>…</div>}
        {tree && renderDir(tree, 0)}
      </div>
      <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, marginTop: 4 }} dir="ltr" title={selected}>
        <Folder size={13} style={{ verticalAlign: "-2px" }} /> {rel(selected || root)}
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
  const [tags, setTags] = useState("smoke");
  const [imports, setImports] = useState("");
  const [className, setClassName] = useState("");
  const [varName, setVarName] = useState("MY_VAR");
  const [varValue, setVarValue] = useState("");
  const [varFormat, setVarFormat] = useState("py");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (kind === "folder") return `${d}/${sanitizeStem(fileName) || "…"}`;
    const stem = sanitizeStem(fileName) || "…";
    return `${d}/${stem}${ext}`;
  }, [dir, fileName, kind, ext, root]);

  const previewContent = useMemo(() => {
    if (kind === "folder") return "";
    return buildFileContent(kind, {
      fileName: sanitizeStem(fileName) || "New", template,
      keywordName: keywordName || undefined, testName: testName || undefined,
      doc, tags, imports, className, varName, varValue, varFormat,
    });
  }, [kind, fileName, template, keywordName, testName, doc, tags, imports, className, varName, varValue, varFormat]);

  async function submit() {
    setError("");
    const stem = sanitizeStem(fileName);
    if (!stem && kind !== "folder") { setError(t("new.errName")); return; }
    if (!stem && kind === "folder") { setError(t("new.errName")); return; }
    if (!dir.trim()) { setError(t("new.errDir")); return; }
    setBusy(true);
    try {
      const d = dir.trim().replace(/\/$/, "");
      if (kind === "folder") {
        await api.createDir(`${d}/${stem}`);
        onCreated(`${d}/${stem}`);
        onClose();
        return;
      }
      const abs = `${d}/${stem}${ext}`;
      const content = kind === "file"
        ? undefined
        : buildFileContent(kind, {
            fileName: `${stem}${ext}`, template,
            keywordName: keywordName || undefined, testName: testName || undefined,
            doc, tags, imports, className: className || stem, varName, varValue, varFormat,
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

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal create-modal" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
        <h3>{t(meta.titleKey)}</h3>
        <div className="muted" style={{ marginBottom: 10 }}>{t("new.sub")}</div>
        <div className="create-kinds row wrap" style={{ marginBottom: 10 }}>
          {((["resource", "robot", "pylib", "variables", "folder"] as NewFileKind[]).map((k) => (
            <button
              key={k}
              className={kind === k ? "primary create-kind-btn" : "create-kind-btn"}
              onClick={() => setKind(k)}
              title={t(KIND_LABELS[k as Exclude<NewFileKind, "file">])}
            >
              <span className="create-kind-ic" aria-hidden>
                {(() => { const KI = k === "resource" ? FileText : k === "robot" ? Bot : k === "pylib" ? FileCode : k === "variables" ? Variable : Folder; return <KI size={13} />; })()}
              </span>
              <span>{t(KIND_LABELS[k as Exclude<NewFileKind, "file">])}</span>
            </button>
          )))}
        </div>
        <div style={{ fontSize: 12, marginBottom: 8 }}>
          <div style={{ marginBottom: 4 }}>{t("new.dir")}</div>
          <DirPicker root={root} tree={treeData} selected={dir || root} onSelect={setDir} iconPack={iconPack} />
        </div>
        <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>
          {t("new.name")}{ext ? ` (${ext} ${t("new.autoExt")})` : ""}
          <input value={fileName} autoFocus onChange={(e) => setFileName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") void submit(); if (e.key === "Escape") onClose(); }}
            placeholder={t(NAME_PLACEHOLDERS[kind as Exclude<NewFileKind, "file">] ?? "new.namePh.resource")} dir="ltr"
            style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
        </label>
        {kind === "resource" && (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.template")}
                <select value={template} onChange={(e) => setTemplate(e.target.value)} style={{ width: "100%", marginTop: 4 }}>
                  {[["blank", t("new.tpl.blank")], ["page", "Page"], ["module", "Module"], ["calls", "Calls"], ["actions", "Actions"], ["db-command", "DB Command"]].map(([v, l]) => (
                    <option key={v} value={v}>{l as string}</option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.keyword")}
                <input value={keywordName} onChange={(e) => setKeywordName(e.target.value)} placeholder={t("new.keywordPh")} style={{ width: "100%", marginTop: 4 }} />
              </label>
            </div>
            <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("new.doc")}
              <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} style={{ width: "100%", marginTop: 4 }} />
            </label>
            <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("new.imports")}
              <textarea value={imports} onChange={(e) => setImports(e.target.value)} placeholder={t("new.importsPh")} dir="ltr"
                rows={2} style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
            </label>
          </>
        )}
        {kind === "robot" && (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, flex: 2 }}>{t("new.testName")}
                <input value={testName} onChange={(e) => setTestName(e.target.value)} placeholder={t("new.testNamePh")} style={{ width: "100%", marginTop: 4 }} />
              </label>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.tags")}
                <input value={tags} onChange={(e) => setTags(e.target.value)} dir="ltr" style={{ width: "100%", marginTop: 4 }} />
              </label>
            </div>
            <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("new.doc")}
              <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} style={{ width: "100%", marginTop: 4 }} />
            </label>
            <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("new.imports")}
              <textarea value={imports} onChange={(e) => setImports(e.target.value)} placeholder={t("new.importsPh")} dir="ltr"
                rows={2} style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
            </label>
          </>
        )}
        {kind === "pylib" && (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.className")}
                <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder={t("new.classPh")} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
              </label>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.keyword")}
                <input value={keywordName} onChange={(e) => setKeywordName(e.target.value)} placeholder={t("new.kwPh")} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
              </label>
            </div>
            <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>{t("new.doc")}
              <input value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("new.docPh")} style={{ width: "100%", marginTop: 4 }} />
            </label>
          </>
        )}
        {kind === "variables" && (
          <>
            <div className="row" style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12 }}>{t("new.format")}
                <select value={varFormat} onChange={(e) => setVarFormat(e.target.value)} style={{ marginInlineStart: 6 }}>
                  <option value="py">.py</option>
                  <option value="yaml">.yaml</option>
                </select>
              </label>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.varName")}
                <input value={varName} onChange={(e) => setVarName(e.target.value)} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
              </label>
              <label style={{ fontSize: 12, flex: 1 }}>{t("new.varValue")}
                <input value={varValue} onChange={(e) => setVarValue(e.target.value)} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
              </label>
            </div>
          </>
        )}
        <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, marginBottom: 6 }} dir="ltr">→ {previewPath}</div>
        {previewContent && (
          <pre className="log" style={{ maxHeight: 140, marginBottom: 8 }}>{previewContent.slice(0, 1200)}</pre>
        )}
        {error && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 8 }}>{error}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
          <div>
            {onPickSized && (
              <button
                onClick={() => onPickSized(dir || root)}
                title={t("tree.genSized")}
                style={{ fontSize: 12, color: "var(--muted)" }}
              >
                <Package size={13} style={{ verticalAlign: "-2px" }} /> {t("menu.newSized")}
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={onClose}>{t("common.cancel")}</button>
            <button className="primary" disabled={busy} onClick={() => void submit()}>{busy ? t("common.adding") : t("common.add")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
