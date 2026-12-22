import { memo, useEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode } from "./api";
import { useT } from "./i18n";
import {
  ChevronRight,
  Columns2,
  Copy,
  Crosshair,
  Expand,
  ExternalLink,
  Eye,
  FilePlus,
  Files,
  FileText,
  FlaskConical,
  FolderPlus,
  History,
  Info,
  Link2,
  Maximize2,
  Minimize2,
  Package,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Pencil,
  Plus,
  Puzzle,
  Shrink,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { FileIcon, FolderIcon } from "./icons";
import HoverPreview from "./HoverPreview";
import NewFileDialog, { ConfirmDialog, GenerateSizedFileDialog, type NewFileKind } from "./FileDialogs";
import FileDetailsDialog from "./FileDetails";
import { suggestTemplate } from "./fileTemplates";
import { stripRootPrefix } from "./paths";
import { MenuShell } from "./menu";
import { LIMITS } from "./limits";
import type { SplitSide } from "./splitLayout";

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
  onOpenFolder,
  splitTargets = [],
  onOpenInSplit,
  onOpenInPane,
  hoverPreview = true,
  hoverPreviewDelayMs = 200,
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
  onOpenFolder?: (dir: string) => void;
  /** Existing editor panes for the "open in existing split" menu. */
  splitTargets?: { id: string; index: number; file: string }[];
  /** Open a file in a brand-new split next to `anchorId` (focused pane by default). */
  onOpenInSplit?: (path: string, side: SplitSide, anchorId?: string) => void;
  /** Open a file as a tab in an existing pane. */
  onOpenInPane?: (path: string, paneId: string) => void;
  /** Master switch for the row hover-preview cards (Settings → UI). */
  hoverPreview?: boolean;
  /** Card show delay in ms (Settings → UI). */
  hoverPreviewDelayMs?: number;
}) {
  const [filter, setFilter] = useState("");
  const [menu, setMenu] = useState<Menu | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const [subAnchor, setSubAnchor] = useState<{ top: number; left: number; right: number; bottom: number; width: number; height: number } | null>(null);
  const { t, lang } = useT();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  // Large-folder guard: cap rendered children per dir (filter bypasses).
  // 10k-file dirs previously built 10k React nodes on every keystroke.
  const [uncapped, setUncapped] = useState<Set<string>>(() => new Set());
  const DIR_KID_CAP = 300;
  // Dialog state replaces window.prompt/confirm (blocked in Tauri webviews,
  // which is why New file/folder appeared to do nothing).
  const [createDlg, setCreateDlg] = useState<{ dir: string; kind: NewFileKind } | null>(null);
  const [sizedDlg, setSizedDlg] = useState<{ dir: string } | null>(null);
  const [detailsPath, setDetailsPath] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const treeRef = useRef<HTMLDivElement | null>(null);
  // Fast hover preview (replaces the slow native title tooltips).
  const [hover, setHover] = useState<{ path: string; isDir: boolean; x: number; y: number; anchorLeft: number } | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function scheduleHover(path: string, isDir: boolean, rect: DOMRect) {
    if (!hoverPreview) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    const delay = Math.max(0, Math.min(2000, Math.round(hoverPreviewDelayMs)));
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      setHover({ path, isDir, x: rect.right + 10, y: rect.top, anchorLeft: rect.left });
    }, delay);
  }
  function clearHover() {
    if (hoverTimer.current) { clearTimeout(hoverTimer.current); hoverTimer.current = null; }
    setHover(null);
  }
  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }, []);

  // Submenu state resets whenever a different node is right-clicked.
  useEffect(() => {
    setSub(null);
    setSubAnchor(null);
  }, [menu?.path, menu?.x, menu?.y]);

  // Esc closes the context menu (and any open submenu first).
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (sub) setSub(null);
        else setMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, sub]);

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
    const rawKids = n.children ?? [];
    // Cap BEFORE recursing so a 10k-file folder only builds 300 subtrees.
    // uncapped dirs + active filter render everything (filter already narrows).
    const capped = !f && !uncapped.has(n.path) && rawKids.length > DIR_KID_CAP;
    const shownKids = capped ? rawKids.slice(0, DIR_KID_CAP) : rawKids;
    const kids = shownKids.map((c) => renderNode(c, depth + 1)).filter(Boolean);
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
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const src = e.dataTransfer.getData("text/easyrf-move");
              if (src && src !== n.path) void moveWithImports(src, n.path);
            }}
            onClick={() => { clearHover(); toggle(n.path); }}
            onDoubleClick={() => { clearHover(); onOpenFolder?.(n.path); }}
            onMouseEnter={(e) => scheduleHover(n.path, true, (e.currentTarget as HTMLElement).getBoundingClientRect())}
            onMouseLeave={clearHover}
            onContextMenu={(e) => {
              e.preventDefault();
              clearHover();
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
          {open && <div className="tree-children">{kids}
            {capped && (
              <button
                className="tnode file"
                style={{ paddingInlineStart: 20, color: "var(--accent)", cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); setUncapped((s) => new Set(s).add(n.path)); }}
                title={`Show all ${rawKids.length} items (rendering ${DIR_KID_CAP} for speed)`}
              >
                … {rawKids.length - DIR_KID_CAP} more (click to show all)
              </button>
            )}
          </div>}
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
        onClick={() => { clearHover(); onOpen(n.path); }}
        onMouseEnter={(e) => scheduleHover(n.path, false, (e.currentTarget as HTMLElement).getBoundingClientRect())}
        onMouseLeave={clearHover}
        draggable
        onDragStart={(e) => e.dataTransfer.setData("text/easyrf-move", n.path)}
        onContextMenu={(e) => {
          e.preventDefault();
          clearHover();
          setMenu({ x: e.clientX, y: e.clientY, path: n.path, isDir: false });
        }}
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
      <div className="tree" ref={treeRef} onClick={() => { setMenu(null); setSub(null); }} onScrollCapture={clearHover}>
        {renderNode(tree)}
      </div>
      {menu && (() => {
        const m = menu;
        const node = findNode(tree, m.path);
        const under = m.isDir && node ? filesUnder(node) : [];
        const fileCount = under.length;
        const name = m.path.split("/").slice(-1)[0] ?? m.path;
        const relative = rel(m.path);
        const ext = !m.isDir && name.includes(".") ? name.slice(name.lastIndexOf(".")).toLowerCase() : "";
        const kindLabel = m.isDir
          ? `${t("tree.kindFolder")}${fileCount > 0 ? ` · ${fileCount}` : ""}`
          : ext === ".robot"
            ? "Robot"
            : ext === ".resource"
              ? "Resource"
              : ext === ".py"
                ? "Python"
                : ext
                  ? ext.replace(".", "").toUpperCase()
                  : t("tree.kindFile");
        const canKw = !m.isDir && m.path.endsWith(".resource");
        const canTest = !m.isDir && m.path.endsWith(".robot");
        const canLoc = !m.isDir && m.path.endsWith(".py") && !!onNewLocator;
        const hasCreate = canKw || canTest || canLoc;
        const mx = Math.min(m.x, window.innerWidth - 290);
        const my = Math.min(m.y, window.innerHeight - 480);
        const close = () => {
          setMenu(null);
          setSub(null);
          setSubAnchor(null);
        };
        const subOpen = (id: string) => sub === id;
        const openSub = (id: string, el?: Element | null) => {
          setSub(id);
          if (el) {
            const r = el.getBoundingClientRect();
            setSubAnchor({ top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height });
          }
        };
        // Floating submenu geometry (rendered as a fixed sibling so it can
        // never be clipped by the menu's scroll container). Only one submenu
        // is open at a time.
        const SUB_W = sub === "existing" ? 258 : 232;
        const anchorRight = subAnchor?.right ?? mx + 264;
        const anchorLeft = subAnchor?.left ?? mx;
        const anchorTop = subAnchor?.top ?? my;
        const opensRight = anchorRight + SUB_W + 8 <= window.innerWidth;
        const subX = opensRight
          ? Math.min(anchorRight + 4, window.innerWidth - SUB_W - 8)
          : Math.max(8, anchorLeft - SUB_W - 4);
        const subY = Math.max(8, Math.min(anchorTop - 6, window.innerHeight - 300));
        return (
          <>
            <div
              className="ctx-veil"
              onClick={close}
              onContextMenu={(e) => {
                e.preventDefault();
                close();
              }}
            />
            <MenuShell
              className="ctx-menu"
              aria-label={name}
              style={{ left: mx, top: my }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="ctx-head" title={m.path}>
                <span className="ctx-head-ic" aria-hidden>
                  {m.isDir ? (
                    <FolderIcon packId={iconPack} path={m.path} open size={16} />
                  ) : (
                    <FileIcon packId={iconPack} path={m.path} size={16} />
                  )}
                </span>
                <span className="ctx-head-tx">
                  <b>{name}</b>
                  <span className="ctx-head-sub" title={relative}>
                    {kindLabel} · <span className="mono">{relative}</span>
                  </span>
                </span>
              </div>
              <div className="ctx-sep" />

              {/* New — only meaningful on folders */}
              {m.isDir && (
                <div className="ctx-row">
                  <button
                    className={`ctx-item${subOpen("new") ? " open" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={subOpen("new")}
                    onMouseEnter={(e) => openSub("new", e.currentTarget)}
                    onFocus={(e) => openSub("new", e.currentTarget)}
                    onClick={(e) => (subOpen("new") ? (setSub(null), setSubAnchor(null)) : openSub("new", e.currentTarget))}
                  >
                    <span className="ctx-ic"><Plus size={14} /></span>
                    <span className="ctx-label">{t("tree.newSub")}</span>
                    <span className="ctx-arrow"><ChevronRight size={14} /></span>
                  </button>
                </div>
              )}

              {/* View — folder tree controls */}
              {m.isDir && (
                <div className="ctx-row">
                  <button
                    className={`ctx-item${subOpen("view") ? " open" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={subOpen("view")}
                    onMouseEnter={(e) => openSub("view", e.currentTarget)}
                    onFocus={(e) => openSub("view", e.currentTarget)}
                    onClick={(e) => (subOpen("view") ? (setSub(null), setSubAnchor(null)) : openSub("view", e.currentTarget))}
                  >
                    <span className="ctx-ic"><Eye size={14} /></span>
                    <span className="ctx-label">{t("tree.viewSub")}</span>
                    <span className="ctx-arrow"><ChevronRight size={14} /></span>
                  </button>
                </div>
              )}

              {/* Copy — grouped to shrink the top-level list */}
              <div className="ctx-row">
                <button
                  className={`ctx-item${subOpen("copy") ? " open" : ""}`}
                  aria-haspopup="true"
                  aria-expanded={subOpen("copy")}
                  onMouseEnter={(e) => openSub("copy", e.currentTarget)}
                  onFocus={(e) => openSub("copy", e.currentTarget)}
                  onClick={(e) => (subOpen("copy") ? (setSub(null), setSubAnchor(null)) : openSub("copy", e.currentTarget))}
                >
                  <span className="ctx-ic"><Copy size={14} /></span>
                  <span className="ctx-label">{t("tree.copySub")}</span>
                  <span className="ctx-arrow"><ChevronRight size={14} /></span>
                </button>
              </div>

              {/* Create RF content — only when the file type supports it */}
              {hasCreate && (
                <div className="ctx-row">
                  <button
                    className={`ctx-item${subOpen("create") ? " open" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={subOpen("create")}
                    onMouseEnter={(e) => openSub("create", e.currentTarget)}
                    onFocus={(e) => openSub("create", e.currentTarget)}
                    onClick={(e) => (subOpen("create") ? (setSub(null), setSubAnchor(null)) : openSub("create", e.currentTarget))}
                  >
                    <span className="ctx-ic"><Sparkles size={14} /></span>
                    <span className="ctx-label">{t("tree.createSub")}</span>
                    <span className="ctx-arrow"><ChevronRight size={14} /></span>
                  </button>
                </div>
              )}

              <div className="ctx-sep" />

              {!m.isDir && (
                <button className="ctx-item" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { onOpen(m.path); close(); }}>
                  <span className="ctx-ic"><FileText size={14} /></span>
                  <span className="ctx-label">{t("tree.open")}</span>
                </button>
              )}
              {!m.isDir && onOpenInSplit && (
                <div className="ctx-row">
                  <button
                    className={`ctx-item${subOpen("split") ? " open" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={subOpen("split")}
                    onMouseEnter={(e) => openSub("split", e.currentTarget)}
                    onFocus={(e) => openSub("split", e.currentTarget)}
                    onClick={(e) => (subOpen("split") ? (setSub(null), setSubAnchor(null)) : openSub("split", e.currentTarget))}
                  >
                    <span className="ctx-ic"><Columns2 size={14} /></span>
                    <span className="ctx-label">{t("tree.openInNewSplit")}</span>
                    <span className="ctx-arrow"><ChevronRight size={14} /></span>
                  </button>
                </div>
              )}
              {!m.isDir && onOpenInSplit && onOpenInPane && splitTargets.length > 0 && (
                <div className="ctx-row">
                  <button
                    className={`ctx-item${subOpen("existing") ? " open" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={subOpen("existing")}
                    onMouseEnter={(e) => openSub("existing", e.currentTarget)}
                    onFocus={(e) => openSub("existing", e.currentTarget)}
                    onClick={(e) => (subOpen("existing") ? (setSub(null), setSubAnchor(null)) : openSub("existing", e.currentTarget))}
                  >
                    <span className="ctx-ic"><PanelLeft size={14} /></span>
                    <span className="ctx-label">{t("tree.openInExistingSplit")}</span>
                    <span className="ctx-arrow"><ChevronRight size={14} /></span>
                  </button>
                </div>
              )}
              <button className="ctx-item" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { onReveal(m.path); close(); }}>
                <span className="ctx-ic"><ExternalLink size={14} /></span>
                <span className="ctx-label">{t("tree.reveal")}</span>
              </button>
              <button className="ctx-item" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { onHistory(m.path); close(); }}>
                <span className="ctx-ic"><History size={14} /></span>
                <span className="ctx-label">{t("tree.history")}</span>
              </button>
              <button className="ctx-item" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { setDetailsPath(m.path); close(); }}>
                <span className="ctx-ic"><Info size={14} /></span>
                <span className="ctx-label">{t("tree.details")}</span>
              </button>
              {!m.isDir && (
                <button className="ctx-item" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { onDuplicate(m.path); close(); }}>
                  <span className="ctx-ic"><Files size={14} /></span>
                  <span className="ctx-label">{t("tree.duplicate")}</span>
                </button>
              )}

              <div className="ctx-sep" />

              <button
                className="ctx-item"
                onMouseEnter={() => { setSub(null); setSubAnchor(null); }}
                onClick={() => {
                  setRenameVal(name);
                  setRenaming(m.path);
                  close();
                }}
              >
                <span className="ctx-ic"><Pencil size={14} /></span>
                <span className="ctx-label">{t("tree.rename")}</span>
              </button>
              <button className="ctx-item danger" onMouseEnter={() => { setSub(null); setSubAnchor(null); }} onClick={() => { const p = m.path; close(); void doDelete(p).catch((e) => onNotify(String(e), "error")); }}>
                <span className="ctx-ic"><Trash2 size={14} /></span>
                <span className="ctx-label">{t("tree.delete")}</span>
              </button>
            </MenuShell>
            {/* Floating submenu: rendered as a fixed sibling (never nested
                inside the scrollable menu) so it can't be clipped. */}
            {sub && subAnchor && (
              <MenuShell
                className="ctx-sub-floating"
                style={{ left: subX, top: subY, width: SUB_W }}
                onContextMenu={(e) => e.preventDefault()}
              >
                {sub === "new" && m.isDir && (
                  <>
                    <button className="ctx-item" onClick={() => { close(); void newFile(m.path).catch((e) => onNotify(String(e), "error")); }}>
                      <span className="ctx-ic"><FilePlus size={14} /></span>
                      <span className="ctx-label">{t("tree.newFile")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { close(); void newFolder(m.path).catch((e) => onNotify(String(e), "error")); }}>
                      <span className="ctx-ic"><FolderPlus size={14} /></span>
                      <span className="ctx-label">{t("tree.newFolder")}</span>
                    </button>
                    <div className="ctx-sep" />
                    <button className="ctx-item" onClick={() => { const p = m.path; close(); newSizedFile(p); }}>
                      <span className="ctx-ic"><Package size={14} /></span>
                      <span className="ctx-label">{t("tree.genSized")}</span>
                    </button>
                  </>
                )}
                {sub === "view" && m.isDir && (
                  <>
                    <button className="ctx-item" onClick={() => { setSubtree(m.path, true); close(); }}>
                      <span className="ctx-ic"><Expand size={14} /></span>
                      <span className="ctx-label">{t("tree.expandSub")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { setSubtree(m.path, false); close(); }}>
                      <span className="ctx-ic"><Shrink size={14} /></span>
                      <span className="ctx-label">{t("tree.collapseSub")}</span>
                    </button>
                    <div className="ctx-sep" />
                    <button className="ctx-item" onClick={() => { expandAll(); close(); }}>
                      <span className="ctx-ic"><Maximize2 size={14} /></span>
                      <span className="ctx-label">{t("tree.expand")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { collapseAll(); close(); }}>
                      <span className="ctx-ic"><Minimize2 size={14} /></span>
                      <span className="ctx-label">{t("tree.collapse")}</span>
                    </button>
                  </>
                )}
                {sub === "split" && !m.isDir && onOpenInSplit && (
                  <>
                    <button className="ctx-item" onClick={() => { onOpenInSplit(m.path, "left"); close(); }}>
                      <span className="ctx-ic"><PanelLeft size={14} /></span>
                      <span className="ctx-label">{t("split.sideLeft")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { onOpenInSplit(m.path, "right"); close(); }}>
                      <span className="ctx-ic"><PanelRight size={14} /></span>
                      <span className="ctx-label">{t("split.sideRight")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { onOpenInSplit(m.path, "bottom"); close(); }}>
                      <span className="ctx-ic"><PanelBottom size={14} /></span>
                      <span className="ctx-label">{t("split.sideBottom")}</span>
                    </button>
                  </>
                )}
                {sub === "existing" && !m.isDir && onOpenInSplit && onOpenInPane && splitTargets.map((target) => {
                  const sideLabel = (side: SplitSide) => t(
                    side === "left" ? "split.sideLeft" : side === "right" ? "split.sideRight" : "split.sideBottom",
                  );
                  const fileLabel = target.file ? target.file.split("/").slice(-1)[0] : t("split.empty");
                  return (
                    <div className="split-target" key={target.id}>
                      <div className="split-target-head">
                        <span className="split-target-name">{t("split.pane", { n: String(target.index) })}</span>
                        <span className="split-target-file mono" title={target.file || undefined}>{fileLabel}</span>
                      </div>
                      <div className="split-target-actions">
                        <button
                          title={t("split.openAsTabTitle", { n: String(target.index) })}
                          onClick={() => { onOpenInPane(m.path, target.id); close(); }}
                        >
                          <FileText size={12} /><span>{t("split.openAsTab")}</span>
                        </button>
                        {(["left", "right", "bottom"] as SplitSide[]).map((side) => (
                          <button
                            key={side}
                            title={t("split.openSideTitle", { side: sideLabel(side), n: String(target.index) })}
                            onClick={() => { onOpenInSplit(m.path, side, target.id); close(); }}
                          >
                            {side === "left" ? <PanelLeft size={12} /> : side === "right" ? <PanelRight size={12} /> : <PanelBottom size={12} />}
                            <span>{sideLabel(side)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {sub === "copy" && (
                  <>
                    <button className="ctx-item" onClick={() => { onCopy(m.path); close(); }}>
                      <span className="ctx-ic"><Copy size={14} /></span>
                      <span className="ctx-label">{t("tree.copyPath")}</span>
                    </button>
                    <button className="ctx-item" onClick={() => { onCopy(rel(m.path)); close(); }}>
                      <span className="ctx-ic"><Link2 size={14} /></span>
                      <span className="ctx-label">{t("tree.copyRel")}</span>
                    </button>
                    {m.isDir ? (
                      <button className="ctx-item" onClick={() => { onCopy(name); close(); }}>
                        <span className="ctx-ic"><FileText size={14} /></span>
                        <span className="ctx-label">{t("tree.copyFolderName")}</span>
                      </button>
                    ) : (
                      <button className="ctx-item" onClick={() => { onCopy(name); close(); }}>
                        <span className="ctx-ic"><FileText size={14} /></span>
                        <span className="ctx-label">{t("tree.copyName")}</span>
                      </button>
                    )}
                    {m.isDir && (
                      <>
                        <div className="ctx-sep" />
                        <button
                          className="ctx-item"
                          disabled={fileCount === 0}
                          title={fileCount === 0 ? t("tree.emptyFolder") : undefined}
                          onClick={() => {
                            onCopy(under.map((p) => rel(p)).join("\n"));
                            close();
                          }}
                        >
                          <span className="ctx-ic"><Files size={14} /></span>
                          <span className="ctx-label">{t("tree.copyRecursive")}</span>
                          <span className="ctx-count">{fileCount}</span>
                        </button>
                      </>
                    )}
                  </>
                )}
                {sub === "create" && hasCreate && (
                  <>
                    {canKw && (
                      <button className="ctx-item" onClick={() => { onNewKeyword(m.path); close(); }}>
                        <span className="ctx-ic"><Puzzle size={14} /></span>
                        <span className="ctx-label">{t("tree.kwHere")}</span>
                      </button>
                    )}
                    {canTest && (
                      <button className="ctx-item" onClick={() => { onNewTest(m.path); close(); }}>
                        <span className="ctx-ic"><FlaskConical size={14} /></span>
                        <span className="ctx-label">{t("tree.testHere")}</span>
                      </button>
                    )}
                    {canLoc && (
                      <button className="ctx-item" onClick={() => { onNewLocator?.(m.path); close(); }}>
                        <span className="ctx-ic"><Crosshair size={14} /></span>
                        <span className="ctx-label">{t("tree.locatorHere")}</span>
                      </button>
                    )}
                  </>
                )}
              </MenuShell>
            )}
          </>
        );
      })()}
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
      {hover && (
        <HoverPreview
          x={hover.x}
          y={hover.y}
          anchorLeft={hover.anchorLeft}
          icon={hover.isDir
            ? <FolderIcon packId={iconPack} path={hover.path} open={false} />
            : <FileIcon packId={iconPack} path={hover.path} />}
          title={hover.path.split("/").slice(-1)[0] || hover.path}
          lines={[hover.path]}
          hint={hover.isDir
            ? (lang === "ar" ? "نقرة مزدوجة للإدارة" : "Double-click to manage")
            : (lang === "ar" ? "انقر للفتح" : "Click to open")}
        />
      )}
    </div>
  );
}

function TreeInner(props: Parameters<typeof TreeView>[0]) {
  return TreeView(props);
}
const Tree = memo(TreeInner);
export default Tree;
