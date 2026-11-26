import { useState } from "react";
import Editor from "@monaco-editor/react";
import type { TreeNode } from "./api";
import { api } from "./api";
import RightPanel from "./RightPanel";
import Runner from "./Runner";
import NewKeywordModal from "./NewKeywordModal";
import ProjectWizard from "./ProjectWizard";
import AiPanel from "./AiPanel";

export default function App() {
  const [root, setRoot] = useState("");
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [file, setFile] = useState("");
  const [content, setContent] = useState("// open a .resource / .robot / .py file from the tree");
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [showWizard, setShowWizard] = useState(false);

  async function openRoot(path: string) {
    setRoot(path);
    setTree(await api.listTree(path));
  }

  async function openFile(path: string) {
    setFile(path);
    setContent(await api.readFile(path));
    if (path.endsWith(".resource") || path.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(path));
    } else {
      setDiagnostics([]);
    }
  }

  async function save() {
    if (!file) return;
    await api.writeFile(file, content);
    if (file.endsWith(".resource") || file.endsWith(".robot")) {
      setDiagnostics(await api.validateLayer(file));
    }
  }

  function renderTree(n: TreeNode, depth = 0) {
    return (
      <div key={n.path}>
        <div
          style={{ paddingLeft: depth * 12, cursor: "pointer", whiteSpace: "nowrap" }}
          onClick={() => !n.is_dir && openFile(n.path)}
          title={n.path}
        >
          {n.is_dir ? "📁 " : "📄 "}{n.name}
        </div>
        {n.children?.map((c) => renderTree(c, depth + 1))}
      </div>
    );
  }

  // Drag-drop from right panel: insert text + auto-import from root.
  async function onDropInsert(text: string, source?: string, hint?: string) {
    if (!file) return;
    if (source) await api.applyImport(file, source, hint);
    // naive insert at end; Monaco binding updates via setContent below by re-read
    const next = content.endsWith("\n") ? `${content}${text}\n` : `${content}\n${text}\n`;
    setContent(next);
  }

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "sans-serif" }}>
      <div style={{ width: 260, borderRight: "1px solid #ddd", overflow: "auto", padding: 8 }}>
        <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
          <button onClick={() => { const p = prompt("Project root path:"); if (p) openRoot(p); }}>Open</button>
          <button onClick={() => setShowWizard(true)}>New</button>
          <button onClick={save} disabled={!file}>Save</button>
          <button onClick={() => setShowNew(true)} disabled={!file}>+Keyword</button>
        </div>
        {tree ? renderTree(tree) : <div>Open a project, or create New from template.</div>}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: 4, borderBottom: "1px solid #ddd", fontSize: 12 }}>
          {file || "no file"} {diagnostics.map((d, i) => <div key={i} style={{ color: "#a60" }}>⚠ {d}</div>)}
        </div>
        <div style={{ flex: 1 }}>
          <Editor
            height="100%"
            language={file.endsWith(".py") ? "python" : "robotframework"}
            value={content}
            onChange={(v) => setContent(v ?? "")}
            options={{ minimap: { enabled: false }, wordWrap: "on" }}
          />
        </div>
        <Runner root={root} />
      </div>

      <div style={{ width: 320, borderLeft: "1px solid #ddd", overflow: "auto" }}>
        <RightPanel projectRoot={root} onInsert={onDropInsert} />
        <AiPanel currentFile={file} currentContent={content} />
      </div>

      {showNew && <NewKeywordModal file={file} content={content} onClose={() => setShowNew(false)} onInserted={openFile} />}
      {showWizard && <ProjectWizard onClose={() => setShowWizard(false)} onCreated={openRoot} />}
    </div>
  );
}
