import { memo, useEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode } from "./api";
import { useT } from "./i18n";
import { FileText, Folder, Package, X } from "lucide-react";
import { FileIcon, FolderIcon } from "./icons";
import NewFileDialog, { ConfirmDialog, GenerateSizedFileDialog, type NewFileKind } from "./FileDialogs";
import FileDetailsDialog from "./FileDetails";
import { suggestTemplate } from "./fileTemplates";
import { stripRootPrefix } from "./paths";
import { LIMITS } from "./limits";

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

type Menu = { x: number; y: number; path: string; isDir: boolean };

export function TreeView({
  root,
  tree,
  activeFile,
  gitBadges,
  iconPack = "emoji",
  onOpen,
  onRefresh,
  onReveal,
  onCopy,
  onDuplicate,
  onNewKeyword,
  onNewTest,
  onNewLocator,
  onHistory,
  onNotify,
  revealPath,
  revealNonce,
}: {
  root: string;
  tree: TreeNode;
  activeFile: string;
  gitBadges?: { staged: string[]; unstaged: string[]; untracked: string[] } | null;
  iconPack?: string;
  onOpen: (path: string) => void;
  onRefresh: () => void;
  onReveal: (path: string) => void;
  onCopy: (text: string) => void;
  onDuplicate: (path: string) => void;
  onNewKeyword: (file: string) => void;
  onNewTest: (file: string) => void;
  onNewLocator?: (file: string) => void;
  onHistory: (absPath: string) => void;
  onNotify: (msg: string, kind?: "success" | "error" | "info" | "warning") => void;
  revealPath?: string | null;
  revealNonce?: number;
}) {
  const [filter, setFilter] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const { t } = useT();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  // Dialog state replaces window.prompt/confirm (blocked in Tauri webviews,
  // which is why New file/folder appeared to do nothing).
  const [createDlg, setCreateDlg] = useState<{ dir: string; kind: NewFileKind } | null>(null);
  const [sizedDlg, setSizedDlg] = useState<{ dir: string } | null>(null);
  const [detailsPath, setDetailsPath] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const treeRef = useRef<HTMLDivElement | null>(null);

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

  // "Reveal in explorer": expand all ancestors of the requested path so the
  // active file becomes visible (runs after the default-expand effect above).
  useEffect(() => {
    if (!revealPath) return;
    expandAncestors(revealPath);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealPath, revealNonce, tree]);

  // Follow the open file: whenever the active editor file changes, expand
  // its ancestors (additive — never collapses what the user closed) and
  // scroll it into view. Covers opening files and switching tabs/panes.
  function expandAncestors(target: string): boolean {
    const trail: string[] = [];
    const walk = (n: TreeNode): boolean => {
      if (n.path === target) return true;
      for (const c of n.children ?? []) {
        if (c.is_dir) trail.push(c.path);
        if (walk(c)) return true;
        if (c.is_dir) trail.pop();
      }
      return false;
    };
    if (!walk(tree)) return false;
    setExpanded((prev) => {
      if (trail.every((p) => prev.has(p))) return prev;
      return new Set([...prev, ...trail]);
    });
    return true;
  }

  useEffect(() => {
    if (!activeFile) return;
    expandAncestors(activeFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile, tree]);

  useEffect(() => {
    treeRef.current
      ?.querySelector(".tnode.file.active")
      ?.scrollIntoView({ block: "nearest" });
  }, [activeFile, expanded]);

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
    return stripRootPrefix(root, p);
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
    setMenu(null);
    setCreateDlg({ dir: base, kind: "folder" });
  }

  async function newFile(base: string) {
    setMenu(null);
    const { template } = suggestTemplate(base);
    // Map location-aware template to a dialog kind.
    const kind: NewFileKind =
      template === "test" ? "robot"
      : template === "locators" || template === "constants" || template === "db-command" ? "variables"
      : "resource";
    setCreateDlg({ dir: base, kind });
  }

  async function newSizedFile(base: string) {
    setMenu(null);
    setSizedDlg({ dir: base });
  }

  async function handleCreated(absPath: string) {
    await refresh();
    // Only auto-open files, not folders.
    if (/\.(resource|robot|py|yaml|yml|toml|txt|md|json)$/i.test(absPath) || !absPath.endsWith("/")) {
      try {
        const looksFile = absPath.split("/").pop()?.includes(".");
        if (looksFile) onOpen(absPath);
      } catch { /* ignore */ }
    }
  }

  async function doRename(old: string) {
    const dir = old.split("/").slice(0, -1).join("/");
    const next = `${dir}/${renameVal}`;
    await api.renamePath(old, next);
    setRenaming(null);
    try {
      const fixed = await api.updateImports(root, old, next);
      const total = fixed.reduce((a, f) => a + f.replacements, 0);
      if (total > 0) onNotify(`Updated ${total} import(s) in ${fixed.length} file(s).`, "success");
    } catch (e: any) {
      onNotify(`Moved, but import update failed: ${e}`, "warning");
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
        if (total > 0) onNotify(`Updated ${total} import(s) in ${fixed.length} file(s).`, "success");
      } catch (e: any) {
        onNotify(`Moved, but import update failed: ${e}`, "warning");
      }
      await refresh();
    } catch (e: any) {
      onNotify(String(e), "error");
    }
  }

  async function doDelete(path: string) {
    setMenu(null);
    setDeleteTarget(path);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const p = deleteTarget;
    setDeleteTarget(null);
    try {
      await api.deletePath(p);
      await refresh();
    } catch (e: any) {
      onNotify(String(e), "error");
    }
  }

  function renderNode(n: TreeNode, depth = 0): React.ReactNode {
    const f = filter.toLowerCase();
    const kids = (n.children ?? []).map((c) => renderNode(c, depth + 1)).filter(Boolean);
    if (n.is_dir) {
      if (f && !n.path.toLowerCase().includes(f) && kids.every((k) => k == null)) return null;
      const open = !!f || expanded.has(n.path);
      // NOTE: indentation comes from nesting alone (fixed ~15px per level via
      // the child wrapper below). Do NOT add `depth * N` padding here — combined
      // with nesting it grows quadratically and pushes deep levels off-screen
      // (names collapse to just "…").
      return (
        <div key={n.path}>
          <div
            className="tnode"
            style={{ paddingInlineStart: 6 }}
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
            <FolderIcon packId={iconPack} path={n.path} open={open} />
            {n.name}
            {(() => {
              const rel = relOf(n.path);
              const allStaged = gitState.stagedDirs.has(rel) && !gitState.dirtyDirs.has(rel);
              if (allStaged) return <span className="git-dot staged" title={t("git.treeStaged")} />;
              if (gitState.stagedDirs.has(rel) || gitState.dirtyDirs.has(rel)) return <span className="git-dot unstaged" title={t("git.treeDirty")} />;
              return null;
            })()}
          </div>
          {open && <div className="tree-children">{kids}</div>}
        </div>
      );
    }
    if (f && !n.path.toLowerCase().includes(f)) return null;
    const b = badge(n.path);
    if (renaming === n.path) {
      return (
        <div key={n.path} style={{ paddingInlineStart: 20 }}>
          <input
            autoFocus
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") doRename(n.path).catch((err) => onNotify(String(err), "error"));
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
        style={{ paddingInlineStart: 20 }}
        onClick={() => onOpen(n.path)}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY, path: n.path, isDir: false });
        }}
        title={n.path}
      >
        <FileIcon packId={iconPack} path={n.path} />
        {n.name}{b && <span className={`badge ${b.cls}`}>{b.label}</span>}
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
      <div className="explorer-tools">
        <div className="explorer-search-wrap">
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t("tree.filter")}
            aria-label={t("tree.filter")}
          />
          {!!filter && (
            <button
              className="explorer-search-clear"
              onClick={() => setFilter("")}
              title={t("common.clear")}
              aria-label={t("common.clear")}
            >
              <span aria-hidden><X size={12} /></span>
            </button>
          )}
        </div>
        <div className="explorer-create-row">
          <button
            className="explorer-create-btn"
            title={t("tree.newFileRoot")}
            onClick={() => newFile(root).catch((e) => onNotify(String(e), "error"))}
          >
            <span aria-hidden className="explorer-plus">+</span><span>{t("tree.newFileShort")}</span>
          </button>
          <button
            className="explorer-create-btn"
            title={t("tree.newFolderRoot")}
            onClick={() => newFolder(root).catch((e) => onNotify(String(e), "error"))}
          >
            <span aria-hidden className="explorer-plus">+</span><span>{t("tree.newFolderShort")}</span>
          </button>
        </div>
        <div className="explorer-view-row" role="toolbar" aria-label={t("tree.filter")}>
          <button className="explorer-view-btn" title={t("tree.expand")} onClick={expandAll}>
            {t("tree.expandShort")}
          </button>
          <button className="explorer-view-btn" title={t("tree.collapse")} onClick={collapseAll}>
            {t("tree.collapseShort")}
          </button>
          <button className="explorer-view-btn explorer-refresh" title={t("tree.refresh")} aria-label={t("tree.refresh")} onClick={() => refresh()}>
            <span aria-hidden className="explorer-refresh-ic">↻</span><span>{t("tree.refreshShort")}</span>
          </button>
        </div>
      </div>
      <div className="tree" ref={treeRef} onClick={() => setMenu(null)}>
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
              <div className="dock-menu-head">{t("topbar.create")}</div>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => newFile(menu.path).catch((e) => onNotify(String(e), "error"))}><FileText size={13} /> {t("tree.newFile")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => newFolder(menu.path).catch((e) => onNotify(String(e), "error"))}><Folder size={13} /> {t("tree.newFolder")}</button>
              <button style={{ width: "100%", textAlign: "start" }} onClick={() => newSizedFile(menu.path)}><Package size={13} /> {t("tree.genSized")}</button>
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
          <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onHistory(menu.path); setMenu(null); }}>
            {t("tree.history")}
          </button>
          <button style={{ width: "100%", textAlign: "start" }} onClick={() => { setDetailsPath(menu.path); setMenu(null); }}>
            {t("tree.details")}
          </button>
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
          {!menu.isDir && menu.path.endsWith(".py") && onNewLocator && (
            <button style={{ width: "100%", textAlign: "start" }} onClick={() => { onNewLocator(menu.path); setMenu(null); }}>
              {t("tree.locatorHere")}
            </button>
          )}
          <button className="danger" style={{ width: "100%", textAlign: "start", color: "var(--red)" }} onClick={() => doDelete(menu.path).catch((e) => onNotify(String(e), "error"))}>
            {t("tree.delete")}
          </button>
        </div>
      )}
      {deleteTarget && (
        <ConfirmDialog
          title={t("tree.delete")}
          body={t("tree.deleteConfirm", { n: deleteTarget.split("/").pop() ?? deleteTarget })}
          confirmLabel={t("tree.delete")}
          danger
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
      {createDlg && (
        <NewFileDialog
          kind={createDlg.kind}
          defaultDir={createDlg.dir}
          root={root}
          tree={tree}
          iconPack={iconPack}
          onClose={() => setCreateDlg(null)}
          onCreated={(p) => void handleCreated(p)}
          onPickSized={(d) => {
            setCreateDlg(null);
            setSizedDlg({ dir: d });
          }}
        />
      )}
      {sizedDlg && (
        <GenerateSizedFileDialog
          defaultDir={sizedDlg.dir}
          root={root}
          tree={tree}
          iconPack={iconPack}
          onClose={() => setSizedDlg(null)}
          onPickRegular={(d) => {
            setSizedDlg(null);
            setCreateDlg({ dir: d, kind: "resource" });
          }}
          onCreated={(paths, b) => {
            void refresh().then(() => {
              if (paths.length === 1) onNotify(t("toast.sizedCreated", { n: paths[0].split("/").pop() ?? paths[0], b }), "success");
              else onNotify(t("toast.sizedCreatedMany", { n: paths.length, b }), "success");
              // Small files open right away: text shows content, binaries
              // land on the placeholder card (never an error toast).
              if (b <= LIMITS.backendMaxBytes && paths[0]) onOpen(paths[0]);
            });
          }}
        />
      )}
      {detailsPath && (
        <FileDetailsDialog path={detailsPath} onClose={() => setDetailsPath(null)} />
      )}
    </div>
  );
}

function TreeInner(props: Parameters<typeof TreeView>[0]) {
  return TreeView(props);
}
const Tree = memo(TreeInner);
export default Tree;
