import { useState } from "react";
import { api, type TreeNode } from "./api";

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

export function suggestTemplate(dir: string): { template: string; ext: string } {  const p = dir.replace(/\\/g, "/");
  if (p.includes("UI/Pages")) return { template: "page", ext: ".resource" };
  if (p.includes("UI/Modules")) return { template: "module", ext: ".resource" };
  if (p.includes("API/Calls")) return { template: "calls", ext: ".resource" };
  if (p.includes("API/Actions")) return { template: "actions", ext: ".resource" };
  if (p.includes("Keywords/DB")) return { template: "db-command", ext: ".resource" };
  if (p.includes("Locators")) return { template: "locators", ext: ".py" };
  if (p.includes("Variables") || p.includes("DataSources")) return { template: "constants", ext: ".py" };
  if (p.includes("/Tests")) return { template: "test", ext: ".robot" };
  return { template: "blank", ext: ".resource" };
}

type Menu = { x: number; y: number; path: string; isDir: boolean };

export default function Tree({
  root,
  tree,
  activeFile,
  onOpen,
  onRefresh,
  onReveal,
  onCopy,
  onDuplicate,
  onNewKeyword,
}: {
  root: string;
  tree: TreeNode;
  activeFile: string;
  onOpen: (path: string) => void;
  onRefresh: () => void;
  onReveal: (path: string) => void;
  onCopy: (text: string) => void;
  onDuplicate: (path: string) => void;
  onNewKeyword: (file: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  async function refresh() {
    setMenu(null);
    await onRefresh();
  }

  async function newFolder(base: string) {
    const name = prompt("Folder name:");
    if (!name) return;
    await api.createDir(`${base}/${name}`);
    await refresh();
  }

  async function newFile(base: string) {
    const { template, ext } = suggestTemplate(base);
    const name = prompt(`File name (${template}${ext}):`);
    if (!name) return;
    const withExt = /\.[a-z]+$/i.test(name) ? name : `${name}${ext}`;
    await api.createFile(`${base}/${withExt}`, template);
    await refresh();
    onOpen(`${base}/${withExt}`);
  }

  async function doRename(old: string) {
    const dir = old.split("/").slice(0, -1).join("/");
    const next = `${dir}/${renameVal}`;
    await api.renamePath(old, next);
    setRenaming(null);
    await refresh();
    if (!next.includes(".") || /\.(resource|robot|py)$/.test(next)) onOpen(next);
  }

  async function doDelete(path: string) {
    if (!confirm(`Delete ${path.split("/").slice(-1)}? This cannot be undone.`)) return;
    await api.deletePath(path);
    await refresh();
  }

  function renderNode(n: TreeNode, depth = 0): React.ReactNode {
    const f = filter.toLowerCase();
    const kids = (n.children ?? []).map((c) => renderNode(c, depth + 1)).filter(Boolean);
    if (n.is_dir) {
      if (f && !n.path.toLowerCase().includes(f) && kids.every((k) => k == null)) return null;
      return (
        <div key={n.path}>
          <details open={depth < 2}>
            <summary
              className="tnode"
              style={{ paddingLeft: 6 + depth * 14 }}
              title={n.path}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const src = e.dataTransfer.getData("text/easyrf-move");
                if (src && src !== n.path) api.movePath(src, n.path).then(refresh).catch((err) => alert(String(err)));
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ x: e.clientX, y: e.clientY, path: n.path, isDir: true });
              }}
            >
              📁 {n.name}
            </summary>
            <div style={{ marginLeft: 11 + depth * 14, borderLeft: "1px solid var(--border)", paddingLeft: 4 }}>{kids}</div>
          </details>
        </div>
      );
    }
    if (f && !n.path.toLowerCase().includes(f)) return null;
    const b = badge(n.path);
    if (renaming === n.path) {
      return (
        <div key={n.path} style={{ paddingLeft: 22 + depth * 14 }}>
          <input
            autoFocus
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") doRename(n.path).catch((err) => alert(String(err)));
              if (e.key === "Escape") setRenaming(null);
            }}
            onBlur={() => setRenaming(null)}
            style={{ width: "90%", fontFamily: "var(--mono)", fontSize: 12 }}
          />
        </div>
      );
    }
    return (
      <div
        key={n.path}
        className={`tnode file${activeFile === n.path ? " active" : ""}`}
        style={{ paddingLeft: 22 + depth * 14 }}
        onClick={() => onOpen(n.path)}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY, path: n.path, isDir: false });
        }}
        title={n.path}
      >
        📄 {n.name}{b && <span className={`badge ${b.cls}`}>{b.label}</span>}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="tools" style={{ padding: 8, display: "flex", gap: 4 }}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="filter files…" style={{ flex: 1, minWidth: 0 }} />
        <button title="New file in project root" onClick={() => newFile(root).catch((e) => alert(String(e)))}>+F</button>
        <button title="New folder in project root" onClick={() => newFolder(root).catch((e) => alert(String(e)))}>+D</button>
        <button title="Refresh" onClick={() => refresh()}>↻</button>
      </div>
      <div className="tree" onClick={() => setMenu(null)}>
        {renderNode(tree)}
      </div>
      {menu && (
        <div
          className="modal"
          style={{ position: "fixed", left: menu.x, top: menu.y, width: 210, padding: 6, zIndex: 60 }}
          onMouseLeave={() => setMenu(null)}
        >
          {menu.isDir && (
            <>
              <button style={{ width: "100%", textAlign: "left" }} onClick={() => newFile(menu.path).catch((e) => alert(String(e)))}>+ New File…</button>
              <button style={{ width: "100%", textAlign: "left" }} onClick={() => newFolder(menu.path).catch((e) => alert(String(e)))}>+ New Folder…</button>
            </>
          )}
          <button
            style={{ width: "100%", textAlign: "left" }}
            onClick={() => {
              setRenameVal(menu.path.split("/").slice(-1)[0]);
              setRenaming(menu.path);
              setMenu(null);
            }}
          >
            ✎ Rename…
          </button>
          <button style={{ width: "100%", textAlign: "left" }} onClick={() => { onCopy(menu.path); setMenu(null); }}>
            📋 Copy path
          </button>
          <button style={{ width: "100%", textAlign: "left" }} onClick={() => { onCopy(menu.path.replace(root, "").replace(/^[/\\]/, "")); setMenu(null); }}>
            📋 Copy relative path
          </button>
          <button style={{ width: "100%", textAlign: "left" }} onClick={() => { onReveal(menu.path); setMenu(null); }}>
            📂 Reveal in file manager
          </button>
          {!menu.isDir && (
            <button style={{ width: "100%", textAlign: "left" }} onClick={() => { onDuplicate(menu.path); setMenu(null); }}>
              ⧉ Duplicate
            </button>
          )}
          {!menu.isDir && menu.path.endsWith(".resource") && (
            <button style={{ width: "100%", textAlign: "left" }} onClick={() => { onNewKeyword(menu.path); setMenu(null); }}>
              + Keyword here…
            </button>
          )}
          <button style={{ width: "100%", textAlign: "left", color: "var(--red)" }} onClick={() => doDelete(menu.path).catch((e) => alert(String(e)))}>
            🗑 Delete…
          </button>
        </div>
      )}
    </div>
  );
}
