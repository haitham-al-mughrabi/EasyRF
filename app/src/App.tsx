import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import type { TreeNode } from "./api";
import { api } from "./api";
import RightPanel from "./RightPanel";
import Runner from "./Runner";
import Results from "./Results";
import NewKeywordModal from "./NewKeywordModal";
import ProjectWizard from "./ProjectWizard";
import AiPanel from "./AiPanel";

function badge(path: string): { label: string; cls: string } | null {
  const p = path.replace(/\\/g, "/");
  if (p.includes("UI/Generic")) return { label: "GENERIC", cls: "gen" };
  if (p.includes("UI/Pages")) return { label: "PAGE", cls: "page" };
  if (p.includes("UI/Modules")) return { label: "MODULE", cls: "mod" };
  if (p.includes("API/Calls")) return { label: "CALL", cls: "call" };
  if (p.includes("API/Actions")) return { label: "ACTION", cls: "act" };
  if (p.includes("/Tests/") || p.endsWith(".robot")) return { label: "TEST", cls: "mod" };
  return null;
}

export default function App() {
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [pyInfo, setPyInfo] = useState("no python check yet");
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [file, setFile] = useState("");
  const [content, setContent] = useState("// Open a project, then a file.");
  const [savedContent, setSavedContent] = useState("");
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const [outline, setOutline] = useState<{ name: string; docType?: string }[]>([]);
  const [filter, setFilter] = useState("");
  const [bottom, setBottom] = useState<"run" | "results" | "problems">("run");
  const [side, setSide] = useState<"kw" | "ai">("kw");
  const [showNew, setShowNew] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const dirty = content !== savedContent;

  useEffect(() => {
    api.detectPython().then((p) => setPyInfo(`${p.python} · robot=${p.robot ? "yes" : "MISSING"}`)).catch((e) => setPyInfo(String(e)));
  }, []);

  async function openRoot(path: string) {
    setRoot(path);
    setTree(await api.listTree(path));
    setOpenFiles([]);
    setFile("");
  }

  async function persist(path: string, text: string) {
    await api.writeFile(path, text);
    setSavedContent(text);
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
    }
  }

  async function openFile(path: string) {
    if (file && dirty) await persist(file, content);
    setFile(path);
    if (!openFiles.includes(path)) setOpenFiles((o) => [...o, path]);
    const text = await api.readFile(path);
    setContent(text);
    setSavedContent(text);
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
      setOutline((await api.parseFile(path)).keywords);
    } else {
      setDiagnostics([]);
      setOutline([]);
    }
  }

  async function save() {
    if (file) await persist(file, content);
  }

  function closeTab(path: string) {
    setOpenFiles((o) => o.filter((x) => x !== path));
    if (file === path) {
      const rest = openFiles.filter((x) => x !== path);
      if (rest.length) openFile(rest[rest.length - 1]);
      else {
        setFile("");
        setContent("// Open a file from the explorer.");
      }
    }
  }

  async function onInsert(text: string, source?: string) {
    if (!file) return;
    if (source) {
      const stmt: string = await api.applyImport(file, source);
      void stmt;
    }
    const next = content.endsWith("\n") ? `${content}${text}\n` : `${content}\n${text}\n`;
    setContent(next);
  }

  const visibleTree = useMemo(() => tree, [tree]);

  function renderTree(n: TreeNode, depth = 0): React.ReactNode {
    const f = filter.toLowerCase();
    const kids = (n.children ?? []).map((c) => renderTree(c, depth + 1)).filter(Boolean);
    if (n.is_dir) {
      if (f && !n.path.toLowerCase().includes(f) && kids.every((k) => k == null)) return null;
      return (
        <div key={n.path}>
          <details open={depth < 3}>
            <summary className="tnode" title={n.path}>📁 {n.name}</summary>
            <div>{kids}</div>
          </details>
        </div>
      );
    }
    if (f && !n.path.toLowerCase().includes(f)) return null;
    const b = badge(n.path);
    return (
      <div
        key={n.path}
        className={`tnode file${file === n.path ? " active" : ""}`}
        style={{ paddingLeft: 8 + depth * 4 }}
        onClick={() => openFile(n.path)}
        title={n.path}
      >
        📄 {n.name}{b && <span className={`badge ${b.cls}`}>{b.label}</span>}
      </div>
    );
  }

  return (
    <div style={{ height: "100%" }}>
      <div className="topbar">
        <div className="brand">Easy<span>RF</span></div>
        <span className="pill" title="project root">{root || "no project"}</span>
        <span className={`pill ${pyInfo.includes("MISSING") ? "bad" : "ok"}`} title="python">{pyInfo}</span>
        <span style={{ flex: 1 }} />
        <button onClick={() => { const p = prompt("Project root path:"); if (p) openRoot(p); }}>Open</button>
        <button onClick={() => setShowWizard(true)}>New</button>
        <button onClick={save} disabled={!file || !dirty}>{dirty ? "● Save" : "Save"}</button>
        <button onClick={() => setShowNew(true)} disabled={!file}>+ Keyword</button>
      </div>

      <div className="workbench">
        <div className="explorer">
          <div className="tools">
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="filter files…" style={{ flex: 1, minWidth: 0 }} />
          </div>
          <div className="tree">{visibleTree ? renderTree(visibleTree) : <div style={{ color: "var(--muted)" }}>Open a project, or New from the musaned template.</div>}</div>
          {outline.length > 0 && (
            <div style={{ borderTop: "1px solid var(--border)", padding: 8, maxHeight: 180, overflow: "auto" }}>
              <div style={{ color: "var(--muted)", fontSize: 11 }}>OUTLINE</div>
              {outline.map((k) => (
                <div key={k.name} className="tnode" title={k.docType ?? ""} onClick={() => onInsert(k.name)}>◈ {k.name}</div>
              ))}
            </div>
          )}
        </div>

        <div className="center">
          <div className="tabs">
            {openFiles.map((p) => (
              <div key={p} className={`tab${p === file ? " active" : ""}`} onClick={() => openFile(p)} title={p}>
                {p.split("/").slice(-1)}{dirty && p === file ? " ●" : ""} <span onClick={(e) => { e.stopPropagation(); closeTab(p); }} style={{ opacity: 0.6 }}>✕</span>
              </div>
            ))}
          </div>
          <div className="diagbar">
            <span>{file || "no file"}</span>
            {diagnostics.length === 0 ? <span className="ok">✓ layers ok</span> : <span className="warn">⚠ {diagnostics.length} layer issue(s) — see Problems</span>}
            <span style={{ flex: 1 }} />
            <span>root-relative imports enforced</span>
          </div>
          <div className="editorwrap">
            <Editor
              height="100%"
              theme="vs-dark"
              language={file.endsWith(".py") ? "python" : "robotframework"}
              value={content}
              onChange={(v) => setContent(v ?? "")}
              options={{ minimap: { enabled: false }, wordWrap: "on", fontSize: 13 }}
            />
          </div>
          <div className="bottom">
            <div className="bottomtabs">
              <button className={bottom === "run" ? "active" : ""} onClick={() => setBottom("run")}>Run</button>
              <button className={bottom === "results" ? "active" : ""} onClick={() => setBottom("results")}>Results</button>
              <button className={bottom === "problems" ? "active" : ""} onClick={() => setBottom("problems")}>Problems ({diagnostics.length})</button>
            </div>
            <div className="bottombody">
              {bottom === "run" && <Runner root={root} />}
              {bottom === "results" && <Results root={root} />}
              {bottom === "problems" && (diagnostics.length ? diagnostics.map((d, i) => <div key={i} style={{ color: "var(--yellow)", fontFamily: "var(--mono)", fontSize: 12 }}>⚠ {d}</div>) : <div style={{ color: "var(--muted)" }}>No layer violations in this file.</div>)}
            </div>
          </div>
        </div>

        <div className="side">
          <div className="sidetabs">
            <button className={side === "kw" ? "active" : ""} onClick={() => setSide("kw")}>Keywords / Vars</button>
            <button className={side === "ai" ? "active" : ""} onClick={() => setSide("ai")}>AI</button>
          </div>
          <div className="sidebody">
            {side === "kw" ? <RightPanel projectRoot={root} onInsert={onInsert} /> : <AiPanel currentFile={file} currentContent={content} />}
          </div>
        </div>
      </div>

      {showNew && <NewKeywordModal file={file} content={content} onClose={() => setShowNew(false)} onInserted={openFile} />}
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} />}
    </div>
  );
}
