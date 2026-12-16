import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, ChevronRight, ClipboardCopy, Copy, Database, ExternalLink, FilePlus2, FileText,
  Files, Folder, FolderPlus, FolderSymlink, Hash, Home, Info, LayoutGrid, List, Pencil, Plus,
  RefreshCw, Search, Table2, Trash2, X,
} from "lucide-react";
import { stripRootPrefix } from "./paths";
import type { FolderViewSettings } from "./settings";
import { api, type DirEntry } from "./api";
import { FileIcon } from "./icons";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import PanelEmpty from "./PanelEmpty";
import HoverPreview from "./HoverPreview";

export function fmtSize(n: number): string {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}

type RowMenuItem = { icon?: ReactNode; label: string; danger?: boolean; onClick: () => void };

/** Labeled menu for row actions (icon + name per item). Opens on hover
    (click still toggles for touch/keyboard) and renders in a portal so it
    never clips inside the scrolling list or a hovered card. The popup
    prefers the inline-end side per language (extends left in RTL, right in
    LTR) and flips when space is tight. */
function RowMenu({ label, title, icon, items }: {
  label: string; title?: string; icon: ReactNode; items: RowMenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLSpanElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimers() {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }

  function computePos() {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const W = 216;
    const H = items.length * 36 + 12;
    const top = r.bottom + 6 + H > window.innerHeight ? Math.max(8, r.top - 6 - H) : r.bottom + 6;
    // Inline-end side per language, flipped when tight, then clamped.
    const rtl = document.documentElement.dir === "rtl";
    const endSide = rtl ? r.right - W : r.left;
    const startSide = rtl ? r.left : r.right - W;
    const fitsEnd = endSide >= 8 && endSide + W <= window.innerWidth - 8;
    const raw = fitsEnd ? endSide : startSide;
    const left = Math.min(Math.max(8, raw), Math.max(8, window.innerWidth - W - 8));
    setPos({ top, left });
  }

  function openNow() {
    clearTimers();
    computePos();
    setOpen(true);
  }

  function cancelClose() {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }

  function scheduleOpen() {
    cancelClose();
    if (open || openTimer.current) return;
    openTimer.current = setTimeout(() => { openTimer.current = null; openNow(); }, 180);
  }

  function scheduleClose() {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    if (closeTimer.current) return;
    closeTimer.current = setTimeout(() => { closeTimer.current = null; setOpen(false); }, 220);
  }

  function toggle(e: RMouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    clearTimers();
    if (open) { setOpen(false); return; }
    computePos();
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (ev: PointerEvent) => {
      const t = ev.target as Node | null;
      if (t && (btnRef.current?.contains(t) || popRef.current?.contains(t))) return;
      setOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      clearTimers();
    };
  }, [open ]);

  // Pending hover timers must never fire after unmount.
  useEffect(() => () => { clearTimers(); }, []);

  return (
    <span className={`rowmenu${open ? " open" : ""}`}
      onMouseEnter={scheduleOpen} onMouseLeave={scheduleClose}>
      <button ref={btnRef} type="button" className="rowmenu-btn" title={open ? undefined : (title ?? label)}
        aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        {icon}
        <span className="rowmenu-label">{label}</span>
      </button>
      {open && createPortal(
        <span ref={popRef} className="rowmenu-pop" role="menu"
          style={{ top: pos.top, left: pos.left }} onClick={(e) => e.stopPropagation()}
          onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
          {items.map((it, i) => (
            <button key={i} type="button" role="menuitem"
              className={`rowmenu-item${it.danger ? " danger" : ""}`}
              onClick={() => { clearTimers(); it.onClick(); setOpen(false); }}>
              {it.icon}
              <span>{it.label}</span>
            </button>
          ))}
        </span>,
        document.body
      )}
    </span>
  );
}

/** Hover-expand picker shell: shows the current selection as a compact pill,
    expands to a floating menu on hover / focus / tap. CSS :hover handles the
    desktop hover case (no JS timers, no layout shift since the popup is
    absolute); `open` state covers touch + keyboard + chevron clicks. */
function FvPicker({ align = "start", label, title, current, pop, open, setOpen }: {
  align?: "start" | "end";
  label: string;
  title?: string;
  current: ReactNode;
  pop: ReactNode;
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return (
    <span ref={ref} className={`fv-picker align-${align}${open ? " open" : ""}`}>
      <span className="fv-picker-current" role="button" tabIndex={0}
        aria-label={label} title={title ?? label} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } }}>
        {current}
        <ChevronDown size={13} aria-hidden className="fv-chev" />
      </span>
      <span className="fv-picker-pop" role="listbox" aria-label={label}
        onClick={(e) => e.stopPropagation()}>
        {pop}
      </span>
    </span>
  );
}

function SortPicker({ sortKey, sortDesc, ar, onPick }: {
  sortKey: SortKey; sortDesc: boolean; ar: boolean;
  onPick: (k: SortKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const opts: { k: SortKey; label: string }[] = [
    { k: "name", label: ar ? "الاسم" : "Name" },
    { k: "size", label: ar ? "الحجم" : "Size" },
    { k: "modified", label: ar ? "التاريخ" : "Date" },
  ];
  const cur = opts.find((o) => o.k === sortKey) ?? opts[0];
  return (
    <FvPicker align="start" label={ar ? "الترتيب" : "Sort"}
      title={ar ? `الترتيب: ${cur.label} — مرر للاختيار` : `Sort: ${cur.label} — hover to change`}
      open={open} setOpen={setOpen}
      current={
        <>
          <span className="fv-current-label">{cur.label}</span>
          <span className="fv-dir" aria-hidden>
            {sortDesc ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
          </span>
        </>
      }
      pop={opts.map((o) => {
        const active = o.k === sortKey;
        return (
          <button key={o.k} type="button" role="option" aria-selected={active}
            className={`fv-picker-option${active ? " on" : ""}`}
            title={active ? (sortDesc ? (ar ? "تنازلي — انقر للتبديل لتصاعدي" : "Descending — click for ascending") : (ar ? "تصاعدي — انقر للتبديل لتنازلي" : "Ascending — click for descending")) : o.label}
            onClick={() => { onPick(o.k); setOpen(false); }}>
            <span className="fv-opt-label">{o.label}</span>
            {active
              ? <span className="fv-opt-dir" aria-hidden>{sortDesc ? <ArrowDown size={13} /> : <ArrowUp size={13} />}</span>
              : <span className="fv-opt-check" aria-hidden />}
            {active && <Check size={13} aria-hidden className="fv-opt-tick" />}
          </button>
        );
      })}
    />
  );
}

function ViewPicker({ view, ar, onPick }: {
  view: ViewMode; ar: boolean; onPick: (v: ViewMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const opts: { v: ViewMode; label: string; icon: ReactNode }[] = [
    { v: "list", label: ar ? "قائمة" : "List", icon: <List size={14} aria-hidden /> },
    { v: "grid", label: ar ? "شبكي" : "Grid", icon: <LayoutGrid size={14} aria-hidden /> },
    { v: "details", label: ar ? "تفاصيل" : "Details", icon: <Table2 size={14} aria-hidden /> },
  ];
  const cur = opts.find((o) => o.v === view) ?? opts[0];
  return (
    <FvPicker align="end" label={ar ? "العرض" : "Layout"}
      title={ar ? `العرض: ${cur.label} — مرر للاختيار` : `${cur.label} view — hover to change`}
      open={open} setOpen={setOpen}
      current={<span className="fv-current-ic" aria-hidden>{cur.icon}</span>}
      pop={opts.map((o) => {
        const active = o.v === view;
        return (
          <button key={o.v} type="button" role="option" aria-selected={active}
            className={`fv-picker-option${active ? " on" : ""}`}
            title={o.label}
            onClick={() => { onPick(o.v); setOpen(false); }}>
            {o.icon}
            <span className="fv-opt-label">{o.label}</span>
            {active && <Check size={13} aria-hidden className="fv-opt-tick" />}
          </button>
        );
      })}
    />
  );
}

/** Accent tone for well-known project folders (icon tile). */
export function folderTone(name: string): string {
  switch (String(name || "").toLowerCase()) {
    case "pom": return "tone-purple";
    case "tests": return "tone-green";
    case "resources": return "tone-yellow";
    case "libraries":
    case "keywords": return "tone-blue";
    case "locators":
    case "variables": return "tone-green";
    case "results":
    case "reports": return "tone-yellow";
    case "extension": return "tone-red";
    default: return "";
  }
}

const MAX_INLINE_KIDS = 60;

type SortKey = "name" | "size" | "modified";
/** Layout modes: classic rows, cards, or a sortable-feel details table. */
type ViewMode = "list" | "grid" | "details";

// Folder manager view: opened by double-clicking a folder in the explorer.
// Lists one level (dirs first), with breadcrumb navigation, filter, sorting,
// list/grid layouts, multi-select bulk actions, fast hover previews, and
// per-entry file operations (open, rename, duplicate, delete, reveal, copy).
export default function FolderView({ dir, root, iconPack, options, onClose, onOpenFile, onNavigate, onRefreshTree, onRename, onDelete, onBulkDelete, onDuplicate, onNewFile, onNewFolder, onRevealExplorer, onRevealManager, onOpenSystem, onDetails, onCopy, notify, hoverPreviewDelayMs = 200 }: {
  dir: string;
  root: string;
  iconPack: unknown;
  options: FolderViewSettings;
  onClose: () => void;
  onOpenFile: (path: string) => void;
  onNavigate: (dir: string) => void;
  onRefreshTree: () => void;
  onRename: (path: string) => void;
  onDelete: (path: string) => void;
  onBulkDelete: (paths: string[]) => void;
  onDuplicate: (path: string) => void;
  onNewFile: (dir: string) => void;
  onNewFolder: (dir: string) => void;
  onRevealExplorer: (path: string) => void;
  onRevealManager: (path: string) => void;
  onOpenSystem: (path: string) => void;
  onDetails: (path: string) => void;
  onCopy: (text: string) => void;
  notify: (msg: string, kind?: "success" | "error" | "info" | "warning") => void;
  /** Card show delay in ms (Settings → UI). */
  hoverPreviewDelayMs?: number;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
  const ar = lang === "ar";
  const [entries, setEntries] = useState<DirEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>(options.sortKey);
  const [sortDesc, setSortDesc] = useState(options.sortDesc);
  const [view, setView] = useState<ViewMode>(options.allowGrid ? (options.defaultView as ViewMode) || "list" : "list");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<{ path: string; x: number; y: number; anchorLeft: number } | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setEntries(await api.listDir(dir));
    } catch (e: any) {
      setError(String(e?.message ?? e));
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [dir]);

  useEffect(() => { void load(); }, [load]);
  // Reload whenever the explorer tree refreshes (rename/delete/create).
  useEffect(() => {
    const onTree = () => { void load(); };
    window.addEventListener("easyrf:tree", onTree);
    return () => window.removeEventListener("easyrf:tree", onTree);
  }, [load]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // Selection never survives navigation or filtering confusion.
  useEffect(() => { setSel(new Set()); }, [dir]);
  useEffect(() => {
    return () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); };
  }, []);

  function scheduleHover(path: string, rect: DOMRect) {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    const delay = Math.max(0, Math.min(2000, Math.round(hoverPreviewDelayMs)));
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      setHover({ path, x: rect.right + 10, y: rect.top, anchorLeft: rect.left });
    }, delay);
  }
  function clearHover() {
    if (hoverTimer.current) { clearTimeout(hoverTimer.current); hoverTimer.current = null; }
    setHover(null);
  }

  const q = filter.trim().toLowerCase();
  const shown = useMemo(() => {
    const visible = options.showHidden ? entries : entries.filter((e) => !e.name.startsWith("."));
    const list = q ? visible.filter((e) => e.name.toLowerCase().includes(q)) : visible;
    if (!options.sorting) return list;
    const cmp = (a: DirEntry, b: DirEntry) => {
      if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
      let r = 0;
      if (sortKey === "name") r = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      else if (sortKey === "size") r = a.size - b.size;
      else r = (a.modified ?? -1) - (b.modified ?? -1);
      return sortDesc ? -r : r;
    };
    return [...list].sort(cmp);
  }, [entries, q, sortKey, sortDesc, options.showHidden, options.sorting]);
  const dirCount = entries.filter((e) => e.is_dir).length;
  const fileCount = entries.length - dirCount;
  const totalSize = useMemo(() => entries.reduce((a, e) => a + (e.is_dir ? 0 : e.size), 0), [entries]);
  const hovered = hover ? entries.find((e) => e.path === hover.path) ?? null : null;

  const normRoot = root.replace(/[/\\]+$/, "");
  const rel = dir === normRoot ? "" : dir.startsWith(normRoot + "/") ? dir.slice(normRoot.length + 1) : dir;
  const crumbs = rel ? rel.split("/").filter(Boolean) : [];
  const parent = dir === normRoot ? null : dir.split("/").slice(0, -1).join("/") || normRoot;
  const relOf = (p: string) => (p === normRoot ? "." : stripRootPrefix(normRoot, p) || p);
  const copyRel = (p: string) => { onCopy(relOf(p)); notify(ar ? "تم نسخ المسار النسبي" : "Relative path copied", "success"); };
  const copyAbs = (p: string) => { onCopy(p); notify(ar ? "تم النسخ" : "Copied", "success"); };

  function toggleSel(path: string) {
    setSel((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  // Inline folder expansion (browse one level without navigating away).
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set());
  const [kids, setKids] = useState<Record<string, DirEntry[]>>({});
  const [expanding, setExpanding] = useState<Set<string>>(new Set());

  async function toggleExpandDir(path: string) {
    if (expandedDirs.has(path)) {
      setExpandedDirs((prev) => {
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
      return;
    }
    setExpandedDirs((prev) => new Set(prev).add(path));
    if (kids[path] || expanding.has(path)) return;
    setExpanding((prev) => new Set(prev).add(path));
    try {
      const list = await api.listDir(path);
      setKids((prev) => ({ ...prev, [path]: list }));
    } catch (e: any) {
      notify(String(e?.message ?? e), "error");
      setExpandedDirs((prev) => {
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
    } finally {
      setExpanding((prev) => {
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
    }
  }

  // New-file-dialog convention: every layer folder carries a marker.
  async function addInitMarker(dirPath: string, name: string) {
    const marker = `${dirPath.replace(/\/$/, "")}/__init__.robot`;
    try {
      const [exists] = await api.pathsExist([marker]);
      if (exists) {
        notify(ar ? "يوجد __init__.robot مسبقًا" : "Already has __init__.robot", "info");
        return;
      }
      await api.createFile(marker, null, `# Init for ${name.replace(/_/g, " ")}\n`);
      notify(ar ? "تم إنشاء __init__.robot" : "__init__.robot created", "success");
      void load();
      onRefreshTree();
    } catch (e: any) {
      notify(String(e?.message ?? e), "error");
    }
  }

  return (
    <div className={`folderview view-${view}${options.multiSelect ? " multiselect" : ""}${options.showPaths ? " paths" : ""}`}>
      <div className="folderview-head">
        <button className="cta-ghost sm folderview-back" onClick={onClose} title={ar ? "رجوع للمحرر (Esc)" : "Back to editor (Esc)"}>
          <ArrowLeft size={15} aria-hidden />
        </button>
        <span className="folderview-title">
          <span className="folderview-ic" aria-hidden="true"><Folder size={17} /></span>
          <span className="folderview-name" dir="auto">{dir.split("/").pop() || dir}</span>
          <span className="count-badge">{entries.length}</span>
        </span>
        <span className="folderview-tools">
          <label className="mini-search">
            <Search size={13} aria-hidden />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={ar ? "تصفية…" : "Filter…"} aria-label={ar ? "تصفية" : "Filter"} />
            {filter && <button onClick={() => setFilter("")} aria-label={ar ? "مسح" : "Clear"}><X size={12} /></button>}
          </label>
          {options.sorting && (
          <SortPicker sortKey={sortKey} sortDesc={sortDesc} ar={ar}
            onPick={(k) => { if (k === sortKey) setSortDesc((d) => !d); else { setSortKey(k); setSortDesc(false); } }} />
          )}
          {options.allowGrid && (
          <ViewPicker view={view} ar={ar} onPick={(v) => setView(v)} />
          )}
          {parent && (
            <button className="icon-btn folderview-btn" title={ar ? "مجلد أب" : "Parent folder"} onClick={() => onNavigate(parent)}>
              <ArrowUp size={15} aria-hidden />
            </button>
          )}
          <button className="icon-btn folderview-btn" title={t("common.refresh")} onClick={() => { void load(); onRefreshTree(); }}>
            <RefreshCw size={15} aria-hidden />
          </button>
          <button className="icon-btn folderview-btn" title={t("tab.reveal")} onClick={() => onRevealManager(dir)}>
            <FolderSymlink size={15} aria-hidden />
          </button>
          {options.quickCreate && (
          <>
          <button className="cta-secondary sm" onClick={() => onNewFile(dir)}>
            <FilePlus2 size={14} aria-hidden /> {ar ? "ملف" : "File"}
          </button>
          <button className="cta-secondary sm" onClick={() => onNewFolder(dir)}>
            <FolderPlus size={14} aria-hidden /> {ar ? "مجلد" : "Folder"}
          </button>
          </>
          )}
        </span>
      </div>

      {crumbs.length > 0 && (
        <div className="folderview-crumbs fv-crumbs" dir="ltr">
          <button className="fv-crumb fv-crumb-root" onClick={() => onNavigate(normRoot)} title={normRoot}>
            <Home size={12} aria-hidden />{root.split("/").slice(-1)[0] || root}
          </button>
          {crumbs.map((c, i) => {
            const abs = `${normRoot}/${crumbs.slice(0, i + 1).join("/")}`;
            const last = i === crumbs.length - 1;
            return (
              <span key={abs} className="crumb-seg">
                <ChevronRight size={12} aria-hidden className="fv-crumb-sep" />
                {last ? <b className="fv-crumb-current">{c}</b> : <button className="fv-crumb" onClick={() => onNavigate(abs)}>{c}</button>}
              </span>
            );
          })}
        </div>
      )}

      <div className="folderview-sub fv-stats muted">
        {loading
          ? (<span className="fv-loading"><span className="fv-spinner" aria-hidden />{ar ? "جارٍ التحميل…" : "Loading…"}</span>)
          : (
            <>
              {options.multiSelect && (
              <label className="folderview-selectall fv-selectall" title={ar ? "تحديد الكل" : "Select all"}>
                <input
                  type="checkbox"
                  checked={shown.length > 0 && shown.every((e) => sel.has(e.path))}
                  onChange={() => {
                    if (shown.every((e) => sel.has(e.path))) setSel(new Set());
                    else setSel(new Set(shown.map((e) => e.path)));
                  }}
                />
              </label>
              )}
              {options.showCounts ? (
              <span className="fv-stat-chips">
                <span className="fv-chip fv-chip-folder"><Folder size={12} aria-hidden /><b>{dirCount}</b>&nbsp;{ar ? "مجلد" : dirCount === 1 ? "folder" : "folders"}</span>
                <span className="fv-chip fv-chip-file"><FileText size={12} aria-hidden /><b>{fileCount}</b>&nbsp;{ar ? "ملف" : fileCount === 1 ? "file" : "files"}</span>
                {totalSize > 0 && <span className="fv-chip fv-chip-size"><Database size={12} aria-hidden />{fmtSize(totalSize)}</span>}
              </span>
              ) : (
              <span className="fv-chip"><b>{entries.length}</b>&nbsp;{ar ? "عنصر" : entries.length === 1 ? "item" : "items"}</span>
              )}
              {options.multiSelect && sel.size > 0 && (
                <span className="folderview-bulk">
                  <b>{sel.size} {ar ? "محدد" : "selected"}</b>
                  <button className="link-btn danger" onClick={() => { onBulkDelete([...sel]); setSel(new Set()); }}>
                    <Trash2 size={13} aria-hidden /> {ar ? "حذف" : "Delete"}
                  </button>
                  <button className="link-btn" onClick={() => setSel(new Set())}>{ar ? "مسح" : "Clear"}</button>
                </span>
              )}
            </>
          )}
      </div>

      {/* Body wrapper: carries the responsive --fv-cols for the details view.
          Container queries cannot style the container (.folderview) itself,
          so the tier overrides must live on a descendant. */}
      <div className="folderview-body">
      {view === "details" && !loading && !error && shown.length > 0 && (
        <div className="folderview-cols muted" aria-hidden="true">
          {options.multiSelect && <span className="folderview-cols-check" />}
          <span className="folderview-cols-ic" />
          <span className="folderview-cols-name">{ar ? "الاسم" : "Name"}</span>
          {options.showPaths && <span className="folderview-cols-path">{ar ? "المسار" : "Path"}</span>}
          <span className="folderview-cols-size">{ar ? "الحجم" : "Size"}</span>
          <span className="folderview-cols-mod">{ar ? "آخر تعديل" : "Modified"}</span>
          <span className="folderview-cols-actions" />
        </div>
      )}
      {view === "list" && !loading && !error && shown.length > 0 && (
        <div className="folderview-cols list fv-cols-head muted" aria-hidden="true">
          {options.multiSelect && <span className="folderview-cols-check" />}
          <span className="folderview-cols-ic" />
          <span className="folderview-cols-name fv-col">{ar ? "الاسم" : "Name"}</span>
          {options.showPaths && <span className="folderview-cols-path fv-col">{ar ? "المسار" : "Path"}</span>}
          {options.showCounts && <span className="folderview-cols-count fv-col fv-col-items">{ar ? "العناصر" : "Items"}</span>}
        </div>
      )}

      <div
        className={`folderview-list view-${view}`}
        onScrollCapture={clearHover}
      >
        {error && <div className="folderview-error" dir="auto">{error}</div>}
        {!loading && !error && !shown.length && (
          <PanelEmpty
            id="explorer"
            title={q ? (ar ? "لا نتائج مطابقة." : "No matching entries.") : (ar ? "مجلد فارغ" : "Empty folder")}
            hint={q ? undefined : (ar ? "أنشئ ملفًا أو مجلدًا من الأزرار أعلاه." : "Create a file or folder from the buttons above.")}
            action={!q && options.quickCreate ? (
              <span style={{ display: "inline-flex", gap: 8 }}>
                <button className="cta-secondary sm" onClick={() => onNewFile(dir)}>
                  <FilePlus2 size={14} aria-hidden /> {ar ? "ملف جديد" : "New file"}
                </button>
                <button className="cta-ghost sm" onClick={() => onNewFolder(dir)}>
                  <FolderPlus size={14} aria-hidden /> {ar ? "مجلد جديد" : "New folder"}
                </button>
              </span>
            ) : undefined}
          />
        )}
        {shown.map((e) => {
          const isOpen = expandedDirs.has(e.path);
          const kidList = kids[e.path];
          return (
          <Fragment key={e.path}>
          <div
            className={`folderview-row${sel.has(e.path) ? " selected" : ""}${e.is_dir ? " is-dir" : ""}`}
            role={e.is_dir ? "button" : undefined}
            tabIndex={e.is_dir ? 0 : undefined}
            onClick={() => { if (e.is_dir) onNavigate(e.path); else onOpenFile(e.path); }}
            onKeyDown={(ev) => { if (e.is_dir && ev.key === "Enter") onNavigate(e.path); }}
            onDoubleClick={() => { if (e.is_dir) onNavigate(e.path); else onOpenFile(e.path); }}
            onMouseEnter={(ev) => { if (options.hoverPreview) scheduleHover(e.path, (ev.currentTarget as HTMLElement).getBoundingClientRect()); }}
            onMouseLeave={clearHover}
            title={options.hoverPreview ? undefined : e.path}
          >
            {options.multiSelect && (
            <label className="folderview-check" onClick={(ev) => ev.stopPropagation()} onDoubleClick={(ev) => ev.stopPropagation()}>
              <input type="checkbox" checked={sel.has(e.path)} onChange={() => toggleSel(e.path)} aria-label={e.name} />
            </label>
            )}
            <span className={`folderview-row-ic${e.is_dir ? ` ${folderTone(e.name)}` : ""}`} aria-hidden="true">
              {e.is_dir ? <Folder size={16} /> : <FileIcon packId={iconPack} path={e.path} size={16} />}
            </span>
            <span className="folderview-row-tx">
              <span className="folderview-row-name" dir="auto">{e.name}</span>
              <span className="folderview-row-meta">
                {e.is_dir
                  ? (options.showCounts ? `${e.child_count} ${ar ? "عنصر" : e.child_count === 1 ? "item" : "items"}` : (ar ? "مجلد" : "folder"))
                  : <>{fmtSize(e.size)}{e.modified ? ` · ${formatDateTime(new Date(e.modified * 1000), prefs)}` : ""}</>}
                {e.is_dir && e.modified ? ` · ${formatDateTime(new Date(e.modified * 1000), prefs)}` : ""}
              </span>
              {options.showSubfolders && e.is_dir && e.subfolders.length > 0 && (
                <span className="folderview-chips" onClick={(ev) => ev.stopPropagation()} onDoubleClick={(ev) => ev.stopPropagation()}>
                  {e.subfolders.slice(0, 4).map((s) => (
                    <button key={s} title={s} onClick={() => onNavigate(`${e.path}/${s}`)}>{s}</button>
                  ))}
                </span>
              )}
            </span>
            {options.showPaths && <span className="folderview-row-path" dir="ltr" title={e.path}>{relOf(e.path)}</span>}
            <span className="folderview-row-size" title={ar ? "الحجم" : "Size"}>{e.is_dir ? "—" : fmtSize(e.size)}</span>
            <span className="folderview-row-mod" title={ar ? "آخر تعديل" : "Modified"}>{e.modified ? formatDateTime(new Date(e.modified * 1000), prefs) : "—"}</span>
            {options.showCounts && e.is_dir && (
              <span className="count-badge" title={ar ? "العناصر بالداخل" : "Items inside"}>{e.child_count}</span>
            )}
            <span className="folderview-row-actions" onClick={(ev) => ev.stopPropagation()} onDoubleClick={(ev) => ev.stopPropagation()}>
              {options.quickCreate && e.is_dir && (
                <RowMenu label={ar ? "جديد" : "New"} title={ar ? "إنشاء هنا" : "Create here"}
                  icon={<Plus size={13} aria-hidden />}
                  items={[
                    { icon: <FilePlus2 size={14} aria-hidden />, label: ar ? "ملف جديد هنا" : "New file here", onClick: () => onNewFile(e.path) },
                    { icon: <FolderPlus size={14} aria-hidden />, label: ar ? "مجلد جديد هنا" : "New folder here", onClick: () => onNewFolder(e.path) },
                    { icon: <Hash size={14} aria-hidden />, label: ar ? "إضافة __init__.robot" : "Add __init__.robot marker", onClick: () => void addInitMarker(e.path, e.name) },
                  ]} />
              )}
              <RowMenu label={ar ? "تحرير" : "Edit"} title={ar ? "تحرير" : "Edit"}
                icon={<Pencil size={13} aria-hidden />}
                items={[
                  { icon: <Pencil size={14} aria-hidden />, label: ar ? "إعادة تسمية" : "Rename", onClick: () => onRename(e.path) },
                  ...(!e.is_dir ? [{
                    icon: <Files size={14} aria-hidden />, label: ar ? "تكرار" : "Duplicate",
                    onClick: () => onDuplicate(e.path),
                  }] : []),
                  ...(e.is_dir ? [{
                    icon: isOpen ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />,
                    label: isOpen ? (ar ? "طي" : "Collapse inline") : (ar ? "توسيع" : "Expand inline"),
                    onClick: () => void toggleExpandDir(e.path),
                  }] : []),
                ]} />
              <RowMenu label={ar ? "نسخ" : "Copy"} title={ar ? "نسخ المسار" : "Copy path"}
                icon={<ClipboardCopy size={13} aria-hidden />}
                items={[
                  { icon: <Copy size={14} aria-hidden />, label: ar ? "نسخ المسار الكامل" : "Copy full path", onClick: () => copyAbs(e.path) },
                  { icon: <ClipboardCopy size={14} aria-hidden />, label: ar ? "نسخ المسار من الجذر" : "Copy path from root", onClick: () => copyRel(e.path) },
                ]} />
              <RowMenu label={ar ? "فتح" : "Open"} title={ar ? "فتح" : "Open"}
                icon={<ExternalLink size={13} aria-hidden />}
                items={[
                  ...(options.systemOpen ? [{
                    icon: <ExternalLink size={14} aria-hidden />, label: ar ? "فتح بتطبيق النظام" : "Open with system app",
                    onClick: () => onOpenSystem(e.path),
                  }] : []),
                  { icon: <Search size={14} aria-hidden />, label: t("tab.revealExplorer"), onClick: () => onRevealExplorer(e.path) },
                  ...(options.details ? [{
                    icon: <Info size={14} aria-hidden />, label: ar ? "التفاصيل" : "Details",
                    onClick: () => onDetails(e.path),
                  }] : []),
                ]} />
              <button className="danger act-delete" title={ar ? "حذف" : "Delete"} onClick={() => onDelete(e.path)}>
                <Trash2 size={14} aria-hidden />
              </button>
            </span>
          </div>
          {e.is_dir && isOpen && (
            <div className="folderview-kids" dir="ltr">
              {expanding.has(e.path) && !kidList && (
                <div className="muted folderview-kid-loading">{ar ? "جارٍ التحميل…" : "Loading…"}</div>
              )}
              {(kidList ?? []).slice(0, MAX_INLINE_KIDS).map((k) => (
                <div
                  key={k.path}
                  className="folderview-kid"
                  title={k.path}
                  onClick={() => { if (k.is_dir) onNavigate(k.path); else onOpenFile(k.path); }}
                >
                  <span className="folderview-kid-ic" aria-hidden="true">
                    {k.is_dir ? <Folder size={13} /> : <FileIcon packId={iconPack} path={k.path} size={13} />}
                  </span>
                  <span className="folderview-kid-name" dir="auto">{k.name}</span>
                  <span className="muted folderview-kid-meta">
                    {k.is_dir ? `${k.child_count} ${ar ? "عنصر" : k.child_count === 1 ? "item" : "items"}` : fmtSize(k.size)}
                  </span>
                </div>
              ))}
              {(kidList ?? []).length > MAX_INLINE_KIDS && (
                <button className="link-btn folderview-kids-more" onClick={() => onNavigate(e.path)}>
                  +{(kidList ?? []).length - MAX_INLINE_KIDS} {ar ? "المزيد — فتح المجلد" : "more — open folder"}
                </button>
              )}
              {kidList && kidList.length === 0 && (
                <div className="muted folderview-kid-loading">{ar ? "مجلد فارغ" : "Empty folder"}</div>
              )}
            </div>
          )}
          </Fragment>
          );
        })}
      </div>
      </div>

      {hovered && hover && options.hoverPreview && (
        <HoverPreview
          x={hover.x}
          y={hover.y}
          anchorLeft={hover.anchorLeft}
          icon={hovered.is_dir
            ? <Folder size={20} aria-hidden />
            : <FileIcon packId={iconPack} path={hovered.path} size={20} />}
          title={hovered.name}
          lines={[
            hovered.path,
            hovered.is_dir
              ? (options.showCounts
                  ? `${hovered.child_count} ${ar ? "عنصر" : hovered.child_count === 1 ? "item" : "items"}${options.showSubfolders && hovered.subfolders.length ? ` · ${hovered.subfolders.join(" · ")}` : ""}`
                  : (ar ? "مجلد" : "Folder"))
              : `${fmtSize(hovered.size)}${hovered.modified ? ` · ${formatDateTime(new Date(hovered.modified * 1000), prefs)}` : ""}`,
          ]}
          hint={hovered.is_dir
            ? (ar ? "نقرة مزدوجة للإدارة" : "Double-click to manage")
            : (ar ? "انقر للفتح" : "Click to open")}
        />
      )}
    </div>
  );
}
