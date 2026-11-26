import { useCallback, useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import type { TreeNode } from "./api";
import { api } from "./api";
import { open as pickDir } from "@tauri-apps/plugin-dialog";
import RightPanel from "./RightPanel";
import Tree from "./Tree";
import Runner from "./Runner";
import Results from "./Results";
import NewKeywordModal from "./NewKeywordModal";
import ProjectWizard from "./ProjectWizard";
import AiPanel from "./AiPanel";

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
  const [bottom, setBottom] = useState<"run" | "results" | "problems">("run");
  const [side, setSide] = useState<"kw" | "ai">("kw");
  const [showNew, setShowNew] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const dirty = content !== savedContent;
  const [index, setIndex] = useState<{
    keywords: { name: string; source: string; docType?: string }[];
    variables: { name: string; source: string }[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const indexing = useRef(false);
  const indexTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshIndex = useCallback(async (proj?: string) => {
    const r = proj ?? root;
    if (!r || indexing.current) return;
    indexing.current = true;
    try {
      setIndex(await api.indexWorkspace(r));
    } catch {
      // keep previous index on failure
    }
    indexing.current = false;
  }, [root]);

  function indexSoon() {
    if (indexTimer.current) clearTimeout(indexTimer.current);
    indexTimer.current = setTimeout(() => { void refreshIndex(); }, 1200);
  }

  useEffect(() => {
    api.detectPython().then((p) => setPyInfo(`${p.python} · robot=${p.robot ? "yes" : "MISSING"}`)).catch((e) => setPyInfo(String(e)));
  }, []);

  async function openRoot(path: string) {
    setRoot(path);
    setTree(await api.listTree(path));
    setOpenFiles([]);
    setFile("");
    void refreshIndex(path);
  }

  async function refreshTree() {
    if (!root) return;
    setTree(await api.listTree(root));
    void refreshIndex();
    // prune tabs whose files were deleted
    for (const p of openFiles) {
      try {
        await api.readFile(p);
      } catch {
        setOpenFiles((o) => o.filter((x) => x !== p));
        if (file === p) {
          setFile("");
          setContent("// Open a file from the explorer.");
        }
      }
    }
  }

  async function persist(path: string, text: string) {
    setSaving(true);
    try {
      await api.writeFile(path, text);
      setSavedContent(text);
    } finally {
      setSaving(false);
    }
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
    }
    indexSoon();
  }

  // Auto-save: persist 1.5s after the user stops typing.
  useEffect(() => {
    if (!file || content === savedContent) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void persist(file, content); }, 1500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, file]);

  async function openFile(path: string) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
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

  return (
    <div style={{ height: "100%" }}>
      <div className="topbar">
        <div className="brand">Easy<span>RF</span></div>
        <span className="pill" title="project root">{root || "no project"}</span>
        <span className={`pill ${pyInfo.includes("MISSING") ? "bad" : "ok"}`} title="python">{pyInfo}</span>
        <span style={{ flex: 1 }} />
        <button onClick={async () => {
          if ("__TAURI_INTERNALS__" in window || "__TAURI__" in window) {
            const dir = await pickDir({ directory: true, multiple: false, title: "Open project folder" }).catch(() => null);
            if (typeof dir === "string" && dir) openRoot(dir);
          } else {
            const p = prompt("Project root path:");
            if (p) openRoot(p);
          }
        }}>Open</button>
        <button onClick={() => setShowWizard(true)}>New</button>
        <button onClick={save} disabled={!file || !dirty}>{dirty ? "● Save" : "Save"}</button>
        <button onClick={() => setShowNew(true)} disabled={!file}>+ Keyword</button>
      </div>

      <div className="workbench">
        <div className="explorer">
          {tree ? (
            <Tree root={root} tree={tree} activeFile={file} onOpen={openFile} onRefresh={refreshTree} />
          ) : (
            <div style={{ color: "var(--muted)", padding: 8 }}>Open a project, or New from the musaned template.</div>
          )}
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
            <span title="Auto-save is on (1.5s after typing stops)">{saving ? "saving…" : dirty ? "● unsaved · autosave on" : "✓ saved"}</span>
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
            {side === "kw" ? <RightPanel projectRoot={root} index={index} onReload={() => refreshIndex()} onInsert={onInsert} /> : <AiPanel currentFile={file} currentContent={content} />}
          </div>
        </div>
      </div>

      {showNew && <NewKeywordModal file={file} content={content} onClose={() => setShowNew(false)} onInserted={openFile} />}
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} />}
    </div>
  );
}
