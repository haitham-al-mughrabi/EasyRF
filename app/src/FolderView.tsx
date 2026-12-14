import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUp, ClipboardCopy, Copy, ExternalLink, FilePlus2,
  Files, Folder, FolderPlus, FolderSymlink, Info, LayoutGrid, List, Pencil,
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

  const sortLabel = sortKey === "name" ? (ar ? "الاسم" : "Name") : sortKey === "size" ? (ar ? "الحجم" : "Size") : (ar ? "التاريخ" : "Date");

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
          <span className="seg seg-sm" role="group" aria-label={ar ? "الترتيب" : "Sort"}>
            {(["name", "size", "modified"] as SortKey[]).map((k) => (
              <button
                key={k}
                className={sortKey === k ? "on" : ""}
                title={`${sortLabel} · ${k === "name" ? (ar ? "الاسم" : "Name") : k === "size" ? (ar ? "الحجم" : "Size") : (ar ? "التاريخ" : "Date")}`}
                onClick={() => { if (sortKey === k) setSortDesc((d) => !d); else { setSortKey(k); setSortDesc(false); } }}
              >
                {k === "name" ? (ar ? "الاسم" : "Name") : k === "size" ? (ar ? "الحجم" : "Size") : (ar ? "التاريخ" : "Date")}
                {sortKey === k && (sortDesc ? " ↓" : " ↑")}
              </button>
            ))}
          </span>
          )}
          {options.allowGrid && (
          <span className="seg seg-sm folderview-viewseg" role="group" aria-label={ar ? "العرض" : "Layout"}>
            <button
              className={view === "list" ? "on" : ""}
              title={ar ? "عرض قائمة" : "List view"}
              onClick={() => setView("list")}
            ><List size={14} aria-hidden /></button>
            <button
              className={view === "grid" ? "on" : ""}
              title={ar ? "عرض شبكي" : "Grid view"}
              onClick={() => setView("grid")}
            ><LayoutGrid size={14} aria-hidden /></button>
            <button
              className={view === "details" ? "on" : ""}
              title={ar ? "عرض التفاصيل" : "Details view"}
              onClick={() => setView("details")}
            ><Table2 size={14} aria-hidden /></button>
          </span>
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
        <div className="folderview-crumbs" dir="ltr">
          <button onClick={() => onNavigate(normRoot)} title={normRoot}>{root.split("/").slice(-1)[0] || root}</button>
          {crumbs.map((c, i) => {
            const abs = `${normRoot}/${crumbs.slice(0, i + 1).join("/")}`;
            const last = i === crumbs.length - 1;
            return (
              <span key={abs} className="crumb-seg">
                <span aria-hidden="true">/</span>
                {last ? <b>{c}</b> : <button onClick={() => onNavigate(abs)}>{c}</button>}
              </span>
            );
          })}
        </div>
      )}

      <div className="folderview-sub muted">
        {loading
          ? (ar ? "جارٍ التحميل…" : "Loading…")
          : (
            <>
              {options.multiSelect && (
              <label className="folderview-selectall" title={ar ? "تحديد الكل" : "Select all"}>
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
              <span>{dirCount} {ar ? "مجلد" : dirCount === 1 ? "folder" : "folders"} · {fileCount} {ar ? "ملف" : fileCount === 1 ? "file" : "files"}{totalSize > 0 && ` · ${fmtSize(totalSize)}`}</span>
              ) : (
              <span>{entries.length} {ar ? "عنصر" : entries.length === 1 ? "item" : "items"}</span>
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
        {shown.map((e) => (
          <div
            key={e.path}
            className={`folderview-row${sel.has(e.path) ? " selected" : ""}`}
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
            <span className="folderview-row-ic" aria-hidden="true">
              {e.is_dir ? <Folder size={16} /> : <FileIcon packId={iconPack} path={e.path} size={16} />}
            </span>
            <span className="folderview-row-tx">
              <span className="folderview-row-name" dir="auto">{e.name}</span>
              <span className="folderview-row-meta">
                {e.is_dir
                  ? (options.showCounts ? `${e.child_count} ${ar ? "عنصر" : e.child_count === 1 ? "item" : "items"}` : (ar ? "مجلد" : "folder"))
                  : <>{fmtSize(e.size)}{e.modified ? ` · ${formatDateTime(new Date(e.modified * 1000), prefs)}` : ""}</>}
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
                <>
                  <button className="act-create" title={ar ? "ملف جديد هنا" : "New file here"} onClick={() => onNewFile(e.path)}>
                    <FilePlus2 size={14} aria-hidden />
                  </button>
                  <button className="act-create" title={ar ? "مجلد جديد هنا" : "New folder here"} onClick={() => onNewFolder(e.path)}>
                    <FolderPlus size={14} aria-hidden />
                  </button>
                </>
              )}
              <button className="act-rename" title={ar ? "إعادة تسمية" : "Rename"} onClick={() => onRename(e.path)}>
                <Pencil size={14} aria-hidden />
              </button>
              {!e.is_dir && (
                <button className="act-dup" title={ar ? "تكرار" : "Duplicate"} onClick={() => onDuplicate(e.path)}>
                  <Files size={14} aria-hidden />
                </button>
              )}
              <button className="act-copyabs" title={ar ? "نسخ المسار الكامل" : "Copy full path"} onClick={() => copyAbs(e.path)}>
                <Copy size={14} aria-hidden />
              </button>
              <button className="act-copyrel" title={ar ? "نسخ المسار من الجذر" : "Copy path from root"} onClick={() => copyRel(e.path)}>
                <ClipboardCopy size={14} aria-hidden />
              </button>
              {options.systemOpen && (
                <button className="act-system" title={ar ? "فتح بتطبيق النظام" : "Open with system app"} onClick={() => onOpenSystem(e.path)}>
                  <ExternalLink size={14} aria-hidden />
                </button>
              )}
              {options.details && (
                <button className="act-details" title={ar ? "التفاصيل" : "Details"} onClick={() => onDetails(e.path)}>
                  <Info size={14} aria-hidden />
                </button>
              )}
              <button className="act-reveal" title={t("tab.revealExplorer")} onClick={() => onRevealExplorer(e.path)}>
                <Search size={14} aria-hidden />
              </button>
              <button className="danger act-delete" title={ar ? "حذف" : "Delete"} onClick={() => onDelete(e.path)}>
                <Trash2 size={14} aria-hidden />
              </button>
            </span>
          </div>
        ))}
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
