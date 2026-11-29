import { useMemo, useState } from "react";
import { api } from "./api";
import { suggestTemplate } from "./Tree";
import { useT, type TKey } from "./i18n";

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

export default function NewFileDialog({ kind: initialKind, defaultDir, root, onClose, onCreated }: {
  kind: NewFileKind; defaultDir: string; root: string;
  onClose: () => void;
  onCreated: (absPath: string) => void;
}) {
  const { t } = useT();
  const [kind, setKind] = useState<NewFileKind>(initialKind);
  const meta = kindMeta(kind);
  const [dir, setDir] = useState(defaultDir || root);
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
      <div className="modal" style={{ width: 560 }} onClick={(e) => e.stopPropagation()}>
        <h3>{t(meta.titleKey)}</h3>
        <div className="muted" style={{ marginBottom: 10 }}>{t("new.sub")}</div>
        <div className="row wrap" style={{ marginBottom: 10 }}>
          {((["resource", "robot", "pylib", "variables", "folder"] as NewFileKind[]).map((k) => (
            <button key={k} className={kind === k ? "primary" : ""} onClick={() => setKind(k)}>{t(KIND_LABELS[k as Exclude<NewFileKind, "file">])}</button>
          )))}
        </div>
        <label style={{ display: "block", fontSize: 12, marginBottom: 8 }}>
          {t("new.dir")}
          <input value={dir} onChange={(e) => setDir(e.target.value)} dir="ltr"
            placeholder={root} style={{ width: "100%", fontFamily: "var(--mono)", marginTop: 4 }} />
        </label>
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
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose}>{t("common.cancel")}</button>
          <button className="primary" disabled={busy} onClick={() => void submit()}>{busy ? t("common.adding") : t("common.add")}</button>
        </div>
      </div>
    </div>
  );
}
