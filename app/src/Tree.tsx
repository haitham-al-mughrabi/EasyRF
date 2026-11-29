import { useEffect, useMemo, useState } from "react";
import { api, type TreeNode } from "./api";
import { useT } from "./i18n";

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
  gitBadges,
  onOpen,
  onRefresh,
  onReveal,
  onCopy,
  onDuplicate,
  onNewKeyword,
  onNewTest,
  onNotify,
}: {
  root: string;
  tree: TreeNode;
  activeFile: string;
  gitBadges?: { staged: string[]; unstaged: string[]; untracked: string[] } | null;
  onOpen: (path: string) => void;
  onRefresh: () => void;
  onReveal: (path: string) => void;
  onCopy: (text: string) => void;
  onDuplicate: (path: string) => void;
  onNewKeyword: (file: string) => void;
  onNewTest: (file: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const { t } = useT();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  // Git change sets, keyed by repo-relative path. Folders inherit a dot when
  // any descendant is dirty (computed once per status refresh, not per row).
  const gitState = useMemo(() => {
    const staged = new Set(gitBadges?.staged ?? []);
    const unstaged = new Set(gitBadges?.unstaged ?? []);
    const untracked = new Set(gitBadges?.untracked ?? []);
    const dirtyDirs = new Set<string>();
    const stagedDirs = new Set<string>();
    const mark = (rel: string, stagedOnly: boolean) => {
      let d = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
      while (d) {
        (stagedOnly ? stagedDirs : dirtyDirs).add(d);
        d = d.includes("/") ? d.slice(0, d.lastIndexOf("/")) : "";
      }
    };
    for (const p of staged) mark(p, true);
    for (const p of unstaged) mark(p, false);
    for (const p of untracked) mark(p, false);
    return { staged, unstaged, untracked, dirtyDirs, stagedDirs };
  }, [gitBadges]);
  const base = root.replace(/\/$/, "");
  const relOf = (abs: string) => {
    const s = abs.replace(/\\/g, "/");
    const b = base.replace(/\\/g, "/");
    return s.startsWith(b) ? s.slice(b.length).replace(/^[/]/, "") : s;
  };

  // Default: expand the first two levels whenever a new tree loads.
  useEffect(() => {
    const init = new Set<string>();
    const walk = (n: TreeNode, depth: number) => {
      if (n.is_dir && depth <= 1) {
        init.add(n.path);
        (n.children ?? []).forEach((c) => walk(c, depth + 1));
      }
    };
    walk(tree, 0);
    setExpanded(init);
  }, [tree]);

  function allDirPaths(n: TreeNode, out: string[] = []): string[] {
    if (n.is_dir) {
      out.push(n.path);
      (n.children ?? []).forEach((c) => allDirPaths(c, out));
    }
    return out;
  }

  function findNode(n: TreeNode, path: string): TreeNode | null {
    if (n.path === path) return n;
    for (const c of n.children ?? []) {
      const hit = findNode(c, path);
      if (hit) return hit;
    }
    return null;
  }

  function filesUnder(n: TreeNode, out: string[] = []): string[] {
    if (!n.is_dir) out.push(n.path);
    else (n.children ?? []).forEach((c) => filesUnder(c, out));
    return out;
  }

  function rel(p: string) {
    return p.replace(/\\/g, "/").replace(root.replace(/\\/g, "/"), "").replace(/^[/\\]/, "");
  }

  function toggle(path: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function expandAll() {
    setExpanded(new Set(allDirPaths(tree)));
  }

  function collapseAll() {
    setExpanded(new Set());
  }

  function setSubtree(path: string, open: boolean) {
    const node = findNode(tree, path);
    if (!node) return;
    const paths = allDirPaths(node);
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const p of paths) {
        if (open) next.add(p);
        else next.delete(p);
      }
      return next;
    });
  }

  async function refresh() {
    setMenu(null);
    await onRefresh();
  }

  async function newFolder(base: string) {
    const name = prompt(t("tree.folderPrompt"));
    if (!name) return;
    await api.createDir(`${base}/${name}`);
    await refresh();
  }

  async function newFile(base: string) {
    const { template, ext } = suggestTemplate(base);
    const name = prompt(t("tree.filePrompt", { t: template, e: ext }));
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
    try {
      const fixed = await api.updateImports(root, old, next);
      const total = fixed.reduce((a, f) => a + f.replacements, 0);
      if (total > 0) onNotify(`Updated ${total} import(s) in ${fixed.length} file(s).`);
    } catch (e: any) {
      onNotify(`Moved, but import update failed: ${e}`);
    }
    await refresh();
    if (!next.includes(".") || /\.(resource|robot|py)$/.test(next)) onOpen(next);
  }

  async function moveWithImports(src: string, destDir: string) {
    try {
      const dest = await api.movePath(src, destDir);
      try {
        const fixed = await api.updateImports(root, src, dest);
        const total = fixed.reduce((a, f) => a + f.replacements, 0);
        if (total > 0) onNotify(`Updated ${total} import(s) in ${fixed.length} file(s).`);
      } catch (e: any) {
        onNotify(`Moved, but import update failed: ${e}`);
      }
      await refresh();
    } catch (e: any) {
      alert(String(e));
    }
  }

  async function doDelete(path: string) {
    if (!confirm(t("tree.deleteConfirm", { n: path.split("/").pop() ?? path }))) return;
    await api.deletePath(path);
    await refresh();
  }

  function renderNode(n: TreeNode, depth = 0): React.ReactNode {
    const f = filter.toLowerCase();
    const kids = (n.children ?? []).map((c) => renderNode(c, depth + 1)).filter(Boolean);
    if (n.is_dir) {
      if (f && !n.path.toLowerCase().includes(f) && kids.every((k) => k == null)) return null;
      const open = !!f || expanded.has(n.path);
      return (
        <div key={n.path}>
          <div
            className="tnode"
            style={{ paddingInlineStart: 6 + depth * 14 }}
            title={n.path}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const src = e.dataTransfer.getData("text/easyrf-move");
              if (src && src !== n.path) void moveWithImports(src, n.path);
            }}
            onClick={() => toggle(n.path)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, path: n.path, isDir: true });
            }}
          >
            <span style={{ color: open ? "var(--accent)" : "var(--faint)", display: "inline-block", width: 14 }}>
              {open ? "▾" : "▸"}
            </span>{" "}
            📁 {n.name}
            {(() => {
              const rel = relOf(n.path);
              const allStaged = gitState.stagedDirs.has(rel) && !gitState.dirtyDirs.has(rel);
              if (allStaged) return <span className="git-dot staged" title={t("git.treeStaged")} />;
              if (gitState.stagedDirs.has(rel) || gitState.dirtyDirs.has(rel)) return <span className="git-dot unstaged" title={t("git.treeDirty")} />;
              return null;
            })()}
          </div>
          {open && <div style={{ marginInlineStart: 11 + depth * 14, borderInlineStart: "1px solid var(--border)", paddingInlineStart: 4 }}>{kids}</div>}
        </div>
      );
    }
    if (f && !n.path.toLowerCase().includes(f)) return null;
    const b = badge(n.path);
    if (renaming === n.path) {
      return (
        <div key={n.path} style={{ paddingInlineStart: 22 + depth * 14 }}>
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
        style={{ paddingInlineStart: 22 + depth * 14 }}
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
        {(() => {
          const rel = relOf(n.path);
          if (gitState.staged.has(rel)) return <span className="git-dot staged" title={t("git.treeStagedFile")} />;
          if (gitState.unstaged.has(rel)) return <span className="git-dot unstaged" title={t("git.treeUnstagedFile")} />;
          if (gitState.untracked.has(rel)) return <span className="git-dot untracked" title={t("git.treeUntrackedFile")} />;
          return null;
        })()}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="tools" style={{ padding: 8, display: "flex", gap: 4 }}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("tree.filter")} style={{ flex: 1, minWidth: 0 }} />
        <button title={t("tree.expand")} onClick={expandAll}>⤢</button>
        <button title={t("tree.collapse")} onClick={collapseAll}>⤡</button>
        <button title={t("tree.newFileRoot")} onClick={() => newFile(root).catch((e) => alert(String(e)))}>+F</button>
        <button title={t("tree.newFolderRoot")} onClick={() => newFolder(root).catch((e) => alert(String(e)))}>+D</button>
        <button title={t("tree.refresh")} onClick={() => refresh()}>↻</button>
      </div>
      <div className="tree" onClick={() => setMenu(null)}>
        {renderNode(tree)}
      </div>
      {menu && (
        <div
          className="modal"
          style={{ position: "fixed", left: Math.min(menu.x, window.innerWidth - 250), top: Math.min(menu.y, window.innerHeight - 380), width: 230, padding: 6, zIndex: 60 }}
          onMouseLeave={() => setMenu(null)}
        >
          <div style={{ fontSize: 11, color: "var(--faint)", padding: "2px 8px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={menu.path}>
            {menu.path.split("/").slice(-1)[0]}
          </div>
          {menu.isDir && (
            <>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => newFile(menu.path).catch((e) => alert(String(e)))}>{t("tree.newFile")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => newFolder(menu.path).catch((e) => alert(String(e)))}>{t("tree.newFolder")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => { setSubtree(menu.path, true); setMenu(null); }}>{t("tree.expandSub")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => { setSubtree(menu.path, false); setMenu(null); }}>{t("tree.collapseSub")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => {
                const node = findNode(tree, menu.path);
                const files = node ? filesUnder(node).map(rel) : [];
                onCopy(files.join("\n"));
                setMenu(null);
              }}>{t("tree.copyRecursive")} ({(() => { const n = findNode(tree, menu.path); return n ? filesUnder(n).length : 0; })()})</button>
            </>
          )}
          <button
            style={{ width: "100%", textAlign: "start" }}
            onClick={() => {
              setRenameVal(menu.path.split("/").slice(-1)[0]);
              setRenaming(menu.path);
              setMenu(null);
            }}
          >
            {t("tree.rename")}
          </button>
          <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onCopy(menu.path); setMenu(null); }}>
            {t("tree.copyPath")}
          </button>
          <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onCopy(rel(menu.path)); setMenu(null); }}>
            {t("tree.copyRel")}
          </button>
          {!menu.isDir && (
            <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onCopy(menu.path.split("/").slice(-1)[0]); setMenu(null); }}>
              {t("tree.copyName")}
            </button>
          )}
          <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onReveal(menu.path); setMenu(null); }}>
            {t("tree.reveal")}
          </button>
          {!menu.isDir && (
            <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onDuplicate(menu.path); setMenu(null); }}>
              {t("tree.duplicate")}
            </button>
          )}
          {!menu.isDir && menu.path.endsWith(".resource") && (
            <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onNewKeyword(menu.path); setMenu(null); }}>
              {t("tree.kwHere")}
            </button>
          )}
          {!menu.isDir && menu.path.endsWith(".robot") && (
            <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onNewTest(menu.path); setMenu(null); }}>
              {t("tree.testHere")}
            </button>
          )}
          <button className="danger" style={{ width: "100%", textAlign: "start", color: "var(--red)" }} onClick={() => doDelete(menu.path).catch((e) => alert(String(e)))}>
            {t("tree.delete")}
          </button>
        </div>
      )}
    </div>
  );
}
