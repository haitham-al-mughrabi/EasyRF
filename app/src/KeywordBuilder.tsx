import { useEffect, useMemo, useState } from "react";
import { api, type KwDef, type ProjectConfig, type VarDef } from "./api";
import { suggestTemplate } from "./Tree";
import BrowserPanel from "./BrowserPanel";

export type Index = { keywords: KwDef[]; variables: VarDef[] } | null;

function layerOf(path: string): string {
  const p = path.replace(/\\/g, "/");
  if (p.includes("UI/Generic")) return "UI/Generic";
  if (p.includes("UI/Pages")) return "UI/Pages";
  if (p.includes("UI/Modules")) return "UI/Modules";
  if (p.includes("API/Calls")) return "API/Calls";
  if (p.includes("API/Actions")) return "API/Actions";
  if (p.includes("Keywords/DB")) return "DB";
  if (p.includes("/Tests") || p.endsWith(".robot")) return "Tests";
  return "Other";
}

function parseBlock(block: string): { name: string; doc: string; args: string; returns: string; rows: string[] } {
  const lines = block.split("\n");
  const out = { name: "", doc: "", args: "", returns: "", rows: [] as string[] };
  if (!lines.length) return out;
  out.name = lines[0].trim();
  const docParts: string[] = [];
  let i = 1;
  const head = lines[1]?.trim() ?? "";
  if (head.toLowerCase().startsWith("[documentation]")) {
    docParts.push(head.slice("[documentation]".length).trim());
    i = 2;
    while (i < lines.length && lines[i].trim().startsWith("...")) {
      docParts.push(lines[i].trim().slice(3).trim());
      i++;
    }
    out.doc = docParts.join("\n");
  }
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (t.toLowerCase().startsWith("[arguments]")) {
      out.args = t.slice("[arguments]".length).trim();
    } else if (/^return\b/i.test(t)) {
      out.returns = t.replace(/^return\b/i, "").trim();
    } else if (/^\[return\]/i.test(t)) {
      out.returns = t.replace(/^\[return\]/i, "").trim();
    } else {
      out.rows.push(t);
    }
  }
  return out;
}

function localPreview(layer: string, name: string, doc: string, args: string, rows: string[], returns: string): string {
  const tag = layer === "UI/Generic" || layer === "UI/Pages" ? "Single-Action-Keyword"
    : layer === "UI/Modules" ? "Module-Keyword"
    : layer === "API/Calls" ? "Single-Action Keyword"
    : layer === "DB" ? (name.toLowerCase().includes("action") ? "DB-Action Keyword" : "Single-Action Keyword")
    : "API-Action Keyword";
  const docLines = doc.split("\n");
  let out = `${name || "<Name>"}\n    [Documentation]    ${docLines[0] ?? ""}\n`;
  for (const d of docLines.slice(1)) out += `    ...    ${d}\n`;
  if (!doc) out = `${name || "<Name>"}\n    [Documentation]    Name: ${name || "<Name>"}\n    ...    Type: [${tag}]\n`;
  if (args.trim()) out += `    [Arguments]    ${args.trim()}\n`;
  if (!rows.length) out += "    No Operation\n";
  else for (const r of rows) out += `    ${r}\n`;
  if (returns.trim()) out += `    RETURN    ${returns.trim()}\n`;
  return out;
}

export default function KeywordBuilder({ root, file, index, onReloadIndex, onClose, onSaved, onConfigSaved }: {
  root: string;
  file: string;
  index: Index;
  onReloadIndex: () => void;
  onClose: () => void;
  onSaved: (file: string) => void;
  onConfigSaved: (cfg: ProjectConfig) => void;
}) {
  const [targetFile, setTargetFile] = useState(file);
  const [newFileMode, setNewFileMode] = useState(false);
  const [newPath, setNewPath] = useState("");
  const [template, setTemplate] = useState("page");
  const [editName, setEditName] = useState("");
  const [fileKws, setFileKws] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [doc, setDoc] = useState("");
  const [args, setArgs] = useState("");
  const [returns, setReturns] = useState("");
  const [rows, setRows] = useState<string[]>([]);
  const [selRow, setSelRow] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");

  const kws = index?.keywords ?? [];
  const vars = index?.variables ?? [];

  const varTargets = useMemo(() => {
    const seen = new Set<string>();
    for (const v of vars) {
      if (v.source.endsWith(".resource") || v.source.endsWith(".py")) seen.add(v.source);
    }
    const curRaw = newFileMode ? newPath.trim() : targetFile.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "");
    const cur = curRaw.replace(/\\/g, "/");
    if (cur && (cur.endsWith(".resource") || cur.endsWith(".py"))) {
      return [cur, ...[...seen].filter((s) => s !== cur)];
    }
    return [...seen];
  }, [vars, targetFile, newFileMode, newPath, root]);
  const layer = layerOf(newFileMode ? newPath : targetFile);

  useEffect(() => {
    setTemplate(suggestTemplate(newFileMode ? `${root}/${newPath}` : targetFile).template);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newPath, newFileMode]);

  useEffect(() => {
    if (!targetFile || newFileMode) {
      setFileKws([]);
      return;
    }
    api.parseFile(targetFile).then((p) => setFileKws(p.keywords.map((k) => k.name))).catch(() => setFileKws([]));
  }, [targetFile, newFileMode]);

  useEffect(() => {
    if (!editName || newFileMode) return;
    api.getKeywordBlock(targetFile, editName).then((b) => {
      if (!b) return;
      const f = parseBlock(b);
      setName(f.name);
      setDoc(f.doc);
      setArgs(f.args);
      setReturns(f.returns);
      setRows(f.rows);
      setSelRow(f.rows.length - 1);
    }).catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editName]);

  function startNew() {
    setEditName("");
    setName("");
    setDoc("");
    setArgs("");
    setReturns("");
    setRows([]);
    setError("");
  }

  function addStep(kw: KwDef) {
    const suffix = kw.args.length ? "    " + kw.args.join("    ") : "";
    setRows((r) => [...r, `${kw.name}${suffix}`]);
    setSelRow(rows.length);
  }

  function addVar(v: string) {
    setRows((r) => {
      if (!r.length) return [v];
      const i = selRow >= 0 && selRow < r.length ? selRow : r.length - 1;
      const next = [...r];
      next[i] = `${next[i]} ${v}`;
      return next;
    });
  }

  async function setDefaultVar(key: string, value: string) {
    try {
      const cfg = await api.readProjectConfig(root);
      const setName = cfg.easyrf.run.variable_set;
      const set = cfg.easyrf.variable_sets.find((x) => x.name === setName) ?? cfg.easyrf.variable_sets[0];
      if (!set) {
        setSavedNote("No variable set yet — create one in the Env panel first.");
        return;
      }
      const entry = `${key}:${value}`;
      const next = {
        ...cfg.easyrf,
        variable_sets: cfg.easyrf.variable_sets.map((x) =>
          x.name === set.name ? { ...x, vars: [...x.vars.filter((v) => v.split(":")[0].trim() !== key), entry] } : x
        ),
      };
      await api.writeEasyrfConfig(root, next);
      onConfigSaved(await api.readProjectConfig(root));
      setSavedNote(`${key} default → ${value} (variable set "${set.name}")`);
    } catch (e: any) {
      setError(String(e));
    }
  }

  async function addNewVariable(name: string, value: string, targetRel: string) {
    const abs = `${root.replace(/\/$/, "")}/${targetRel.replace(/^[/\\]/, "")}`;
    await api.addVariable(abs, name, value);
    onReloadIndex();
    setSavedNote(`Added ${name}${value ? ` = ${value}` : ""} → ${targetRel}`);
    return `Added ${name} → ${targetRel}`;
  }

  function moveRow(i: number, dir: -1 | 1) {
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setSelRow(i + dir);
  }

  const preview = useMemo(() => localPreview(layer, name, doc, args, rows, returns), [layer, name, doc, args, rows, returns]);

  async function save() {
    if (!name.trim()) {
      setError("Keyword name is required.");
      return;
    }
    setBusy(true);
    setError("");
    setSavedNote("");
    try {
      let target = targetFile;
      if (newFileMode) {
        if (!newPath.trim()) throw new Error("New file path is required.");
        target = `${root}/${newPath.trim()}`;
        try {
          await api.createFile(target, template);
        } catch (e: any) {
          if (!String(e).includes("already exists")) throw e;
        }
      }
      if (!target) throw new Error("No target file.");
      const steps = rows.map((r) => ({ keyword: r, args: "" }));
      const block = await api.keywordBlock(layerOf(target), name.trim(), doc, args, steps, returns);
      await api.upsertKeywordInFile(target, editName || null, block);
      const stmts = await api.importsForBody(root, target, `${block}\n${args}`);
      let applied: string[] = [];
      if (stmts.length) applied = await api.applyImportStatements(target, stmts);
      setSavedNote(applied.length ? `saved + ${applied.length} import(s): ${applied.join(", ")}` : "saved (no new imports needed)");
      onSaved(target);
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back">
      <div className="modal" style={{ width: 860, maxWidth: "94vw", maxHeight: "92vh", overflow: "auto" }}>
        <h3 style={{ margin: "0 0 4px" }}>Keyword Builder <span className="pill">{layer}</span></h3>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>New or update · all imports are added automatically on save.</div>

        <div className="builder-grid">
          <div>
            <div className="row" style={{ marginTop: 8 }}>
              <label style={{ fontSize: 12 }}><input type="checkbox" checked={newFileMode} onChange={(e) => setNewFileMode(e.target.checked)} /> New file</label>
            </div>
            {newFileMode ? (
              <div className="row">
                <input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="POM/Keywords/UI/Pages/Shared/New.resource"
                  style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                <select value={template} onChange={(e) => setTemplate(e.target.value)} title="File template">
                  {["page", "module", "calls", "actions", "db-command", "db-action", "locators", "constants", "test", "blank"].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            ) : (
              <div className="row">
                <input value={targetFile} onChange={(e) => setTargetFile(e.target.value)} title="Target .resource file"
                  style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                <select value={editName} onChange={(e) => { e.target.value ? setEditName(e.target.value) : startNew(); }} title="Edit existing or create new">
                  <option value="">＋ New keyword</option>
                  {fileKws.map((k) => <option key={k} value={k}>✎ {k}</option>)}
                </select>
              </div>
            )}

            <label style={{ fontSize: 12 }}>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Login As Training Provider" style={{ width: "100%" }} />
            <label style={{ fontSize: 12 }}>Documentation</label>
            <textarea value={doc} onChange={(e) => setDoc(e.target.value)} placeholder="One line per row; extra lines become ... continuations" style={{ width: "100%", height: 48 }} />
            <div className="row">
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12 }}>[Arguments]</label>
                <input value={args} onChange={(e) => setArgs(e.target.value)} placeholder="${a}  ${b}=default" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12 }}>RETURN</label>
                <input value={returns} onChange={(e) => setReturns(e.target.value)} placeholder="${result}" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
            </div>

            <label style={{ fontSize: 12 }}>Steps ({rows.length}) — click a step to target variable inserts</label>
            {rows.map((r, i) => (
              <div key={i} className="row" style={{ marginBottom: 2 }}>
                <input value={r} onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                  onFocus={() => setSelRow(i)} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12, borderColor: selRow === i ? "var(--accent)" : undefined }} />
                <button title="Move up" onClick={() => moveRow(i, -1)}>↑</button>
                <button title="Move down" onClick={() => moveRow(i, 1)}>↓</button>
                <button title="Delete" onClick={() => setRows((all) => all.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            {!rows.length && <div className="muted">No steps — pick keywords on the right.</div>}

            <label style={{ fontSize: 12, marginTop: 6 }}>Preview</label>
            <pre className="log" style={{ maxHeight: 130 }}>{preview}</pre>
          </div>

          <div className="builder-browser">
            <BrowserPanel
              kws={kws}
              vars={vars}
              hasIndex={!!index}
              onAddKeyword={addStep}
              onAddVar={addVar}
              onSetDefaultVar={setDefaultVar}
              varTargets={varTargets}
              varDefaultTarget={varTargets[0] ?? ""}
              onAddVariable={addNewVariable}
              onReload={onReloadIndex}
            />
          </div>
        </div>

        {error && <div style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>}
        {savedNote && <div style={{ color: "var(--green)", fontSize: 12 }}>{savedNote}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={save} disabled={busy}>{busy ? "Saving…" : editName ? "Update keyword" : "Add keyword"}</button>
        </div>
      </div>
    </div>
  );
}
