import { useEffect, useMemo, useState } from "react";
import { useT } from "./i18n";
import { CalendarDays, Eye, Timer } from "lucide-react";
import { confirmNative } from "./dialog";
import { renderMd } from "./NotesPanel";
import type { TemplateId } from "./ProjectWizard";

type Task = { id: string; title: string; desc: string; column: string; updated: number; priority: "none" | "low" | "medium" | "high"; due?: string; checklist?: { id: string; text: string; done: boolean }[] ; color?: string };

const PRIORITY_COLORS: Record<Task["priority"], string | null> = {
  none: null, low: "#3fb950", medium: "#d29922", high: "#f85149",
};
type Board = { tasks: Task[]; columns: string[]; wip: Record<string, number> };

const LS_KEY = "easyrf.kanban.v1";

const DEFAULT_COLUMNS = [
  "backlog", "todo", "onhold", "dev", "review", "ready_test", "qa", "ready_deploy", "done", "cancelled",
];

const DEFAULT_TITLES: Record<string, string> = {
  backlog: "kanban.col.backlog", todo: "kanban.col.todo", onhold: "kanban.col.onhold",
  dev: "kanban.col.dev", review: "kanban.col.review", ready_test: "kanban.col.ready_test",
  qa: "kanban.col.qa", ready_deploy: "kanban.col.ready_deploy", done: "kanban.col.done",
  cancelled: "kanban.col.cancelled",
};

// Column accent colors. Used ONLY for accents (header dot, card edge,
// header underline) — card and column bodies keep theme surfaces so text
// stays readable in both themes.
const COLUMN_COLORS: Record<string, string> = {
  backlog: "#8b9bb4",
  todo: "#58a6ff",
  onhold: "#d29922",
  dev: "#a371f7",
  review: "#f778ba",
  ready_test: "#39c5cf",
  qa: "#3fb950",
  ready_deploy: "#e3b341",
  done: "#2ea043",
  cancelled: "#f85149",
};
const CUSTOM_PALETTE = ["#58a6ff", "#3fb950", "#d29922", "#f778ba", "#39c5cf", "#a371f7", "#e3b341", "#f85149"];

function colorFor(col: string, customIndex: (c: string) => number) {
  return COLUMN_COLORS[col] ?? CUSTOM_PALETTE[customIndex(col) % CUSTOM_PALETTE.length];
}

function loadBoard(root: string): Board {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, Board>;
    const b = all[root];
    if (b && Array.isArray(b.columns) && b.columns.length) {
      const tasks = (Array.isArray(b.tasks) ? b.tasks : []).map((x: any) => ({
        id: String(x.id ?? Date.now()),
        title: String(x.title ?? ""),
        desc: String(x.desc ?? ""),
        column: String(x.column ?? "backlog"),
        updated: Number(x.updated ?? Date.now()),
        color: typeof x.color === "string" && x.color ? x.color : undefined,
        priority: (["none", "low", "medium", "high"] as const).includes(x.priority) ? x.priority : ("none" as const),
        due: typeof x.due === "string" && x.due ? x.due : undefined,
        checklist: Array.isArray(x.checklist)
          ? x.checklist.filter((c: any) => c && typeof c.text === "string").map((c: any, i: number) => ({ id: String(c.id ?? `${Date.now()}-${i}`), text: String(c.text), done: !!c.done }))
          : [],
      }));
      const wip: Record<string, number> = {};
      const rawWip = (b as any).wip;
      if (rawWip && typeof rawWip === "object") {
        for (const [k, v] of Object.entries(rawWip)) {
          const n = Math.floor(Number(v));
          if (k && Number.isFinite(n) && n > 0) wip[k] = n;
        }
      }
      return { tasks, columns: b.columns, wip };
    }
  } catch { /* ignore */ }
  return { tasks: [], columns: [...DEFAULT_COLUMNS], wip: {} };
}

function colTitle(t: (k: any) => string, col: string) {
  return DEFAULT_TITLES[col] ? t(DEFAULT_TITLES[col] as any) : col;
}

// Kanban board: per-project tasks across customizable, color-coded columns.
// Column visibility lives in Settings (global); cards are created/edited in
// a popup so the board itself stays a clean overview.
export default function KanbanPanel({ root, hidden, onHiddenChange }: {
  root: string;
  hidden: string[];
  onHiddenChange: (hidden: string[]) => void;
}) {
  const { t } = useT();
  const [board, setBoard] = useState<Board>({ tasks: [], columns: [...DEFAULT_COLUMNS], wip: {} });
  const [newCol, setNewCol] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [filter, setFilter] = useState("");
  const [sortBy, setSortBy] = useState<"updated" | "priority" | "due">("updated");
  const [prioFilter, setPrioFilter] = useState<"all" | Task["priority"]>("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [editing, setEditing] = useState<{ id: string | null; title: string; desc: string; column: string; priority: Task["priority"]; due: string; color?: string; checklist: { id: string; text: string; done: boolean }[]; preview: boolean } | null>(null);
  const [wipEdit, setWipEdit] = useState<string | null>(null);
  const [wipVal, setWipVal] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  useEffect(() => {
    setBoard(loadBoard(root));
    setEditing(null);
  }, [root]);

  function save(next: Board) {
    setBoard(next);
    try {
      const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, Board>;
      all[root] = next;
      localStorage.setItem(LS_KEY, JSON.stringify(all));
    } catch { /* ignore */ }
  }

  function saveTask() {
    if (!editing) return;
    if (editing.id) {
      save({ ...board, tasks: board.tasks.map((x) => (x.id === editing.id ? { ...x, title: editing.title, desc: editing.desc, column: editing.column, priority: editing.priority, due: editing.due || undefined, checklist: editing.checklist, color: editing.color, updated: Date.now() } : x)) });
    } else if (editing.title.trim() || editing.desc.trim()) {
      const task: Task = { id: `${Date.now()}`, title: editing.title.trim(), desc: editing.desc, column: editing.column, priority: editing.priority, due: editing.due || undefined, checklist: editing.checklist, color: editing.color, updated: Date.now() };
      save({ ...board, tasks: [task, ...board.tasks] });
    }
    setEditing(null);
  }

  function move(id: string, dir: -1 | 1) {
    const vis = board.columns.filter((c) => !hidden.includes(c));
    const task = board.tasks.find((x) => x.id === id);
    if (!task) return;
    const next = vis[vis.indexOf(task.column) + dir];
    if (next) save({ ...board, tasks: board.tasks.map((x) => (x.id === id ? { ...x, column: next, updated: Date.now() } : x)) });
  }

  function dropOn(column: string, e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const id = e.dataTransfer.getData("text/easyrf-task") || dragId;
    setDragId(null);
    setOverCol(null);
    if (!id) return;
    const task = board.tasks.find((x) => x.id === id);
    if (!task || task.column === column) return;
    save({ ...board, tasks: board.tasks.map((x) => (x.id === id ? { ...x, column, updated: Date.now() } : x)) });
  }

  function onCardDragStart(id: string, e: React.DragEvent) {
    e.dataTransfer.setData("text/easyrf-task", id);
    e.dataTransfer.effectAllowed = "move";
    try { e.dataTransfer.setData("text/plain", id); } catch { /* some browsers need a second type */ }
    setDragId(id);
  }

  function onCardDragEnd() {
    setDragId(null);
    setOverCol(null);
  }

  function addColumn() {
    const name = newCol.trim();
    if (!name || board.columns.includes(name)) return;
    save({ ...board, columns: [...board.columns, name] });
    setNewCol("");
  }

  function removeColumn(col: string) {
    if (board.tasks.some((x) => x.column === col)) return;
    save({ ...board, columns: board.columns.filter((c) => c !== col) });
    onHiddenChange(hidden.filter((c) => c !== col));
  }

  function exportBoard() {
    const lines = [`# ${t("kanban.title")} — ${new Date().toISOString().slice(0, 10)}`, ""];
    for (const col of visible) {
      lines.push(`## ${colTitle(t, col)}`);
      const list = byCol.get(col) ?? [];
      if (!list.length) lines.push(`- ${t("kanban.emptyCol")}`);
      for (const x of list) {
        const bits = [`- [${x.id === "done" ? "x" : " "}] ${x.title || t("kanban.untitled")}`];
        if (x.priority && x.priority !== "none") bits.push(`(priority: ${x.priority})`);
        if (x.due) bits.push(`(due: ${x.due})`);
        lines.push(bits.join(" "));
        if (x.desc.trim()) lines.push(`  ${x.desc.trim().split("\n")[0].slice(0, 200)}`);
        for (const c of x.checklist ?? []) lines.push(`  - [${c.done ? "x" : " "}] ${c.text}`);
      }
      lines.push("");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-board-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const customIndex = useMemo(() => {
    const customs = board.columns.filter((c) => !DEFAULT_TITLES[c]);
    return (c: string) => Math.max(0, customs.indexOf(c));
  }, [board.columns]);

  const visible = board.columns.filter((c) => !hidden.includes(c));
  const hiddenCols = board.columns.filter((c) => hidden.includes(c));
  const f = filter.trim().toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = (t: Task) => !!t.due && t.due < today && t.column !== "done" && t.column !== "cancelled";
  const PRIORITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2, none: 3 };
  const byCol = useMemo(() => {
    const m = new Map<string, Task[]>();
    for (const task of board.tasks) {
      if (f && !`${task.title}\n${task.desc}`.toLowerCase().includes(f)) continue;
      if (prioFilter !== "all" && (task.priority ?? "none") !== prioFilter) continue;
      if (overdueOnly && !isOverdue(task)) continue;
      if (!m.has(task.column)) m.set(task.column, []);
      m.get(task.column)!.push(task);
    }
    for (const list of m.values()) {
      if (sortBy === "priority") list.sort((a, b) => (PRIORITY_RANK[a.priority ?? "none"] - PRIORITY_RANK[b.priority ?? "none"]) || b.updated - a.updated);
      else if (sortBy === "due") list.sort((a, b) => (a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : b.updated - a.updated);
      else list.sort((a, b) => b.updated - a.updated);
    }
    return m;
  }, [board.tasks, f, sortBy, prioFilter, overdueOnly, today]);

  if (!root) return <div className="muted">{t("kanban.openProject")}</div>;

  return (
    <div className="kanban panel">
      <div className="panel-card panel-toolbar">
        <strong>{t("kanban.title")}</strong>
        <span className="muted">{t("kanban.count", { n: board.tasks.length })}</span>
        <span style={{ flex: 1 }} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("kanban.filterPh")} style={{ flex: "0 1 150px", minWidth: 0, maxWidth: "100%" }} />
        <button className={overdueOnly ? "active" : ""} onClick={() => setOverdueOnly(!overdueOnly)} title={t("kanban.overdueOnlyHint")}>{t("kanban.overdueOnly")}</button>
        <button onClick={exportBoard} disabled={!board.tasks.length} title={t("kanban.exportHint")}>⤓ .md</button>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} title={t("kanban.sortHint")} style={{ fontSize: 12 }}>
          <option value="updated">{t("kanban.sortUpdated")}</option>
          <option value="priority">{t("kanban.sortPriority")}</option>
          <option value="due">{t("kanban.sortDue")}</option>
        </select>
        <select value={prioFilter} onChange={(e) => setPrioFilter(e.target.value as typeof prioFilter)} title={t("kanban.filterPrioHint")} style={{ fontSize: 12 }}>
          <option value="all">{t("kanban.filterPrioAll")}</option>
          <option value="high">{t("kanban.prio.high")}</option>
          <option value="medium">{t("kanban.prio.medium")}</option>
          <option value="low">{t("kanban.prio.low")}</option>
          <option value="none">{t("kanban.prio.none")}</option>
        </select>
        <input value={newCol} onChange={(e) => setNewCol(e.target.value)} placeholder={t("kanban.newColPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }}
          onKeyDown={(e) => { if (e.key === "Enter") addColumn(); }} />
        <button onClick={addColumn} disabled={!newCol.trim() || board.columns.includes(newCol.trim())}>+ {t("kanban.addCol")}</button>
        {(byCol.get("done") ?? []).length > 0 && !hidden.includes("done") && (
          <button onClick={() => {
            void confirmNative(t("kanban.confirmClearDone", { n: (byCol.get("done") ?? []).length })).then((ok) => { if (!ok) return; save({ ...board, tasks: board.tasks.filter((x) => x.column !== "done") }); });
          }} title={t("kanban.clearDoneHint")}>{t("kanban.clearDone")}</button>
        )}
        {(hiddenCols.length > 0 || showHidden) && (
          <button className={showHidden ? "active" : ""} onClick={() => setShowHidden(!showHidden)} title={t("kanban.hiddenHint")}>
            {t("kanban.hidden", { n: hiddenCols.length })}
          </button>
        )}
      </div>
      {showHidden && hiddenCols.length > 0 && (
        <div className="row" style={{ marginBottom: 6, flexWrap: "wrap" }}>
          <span className="muted">{t("kanban.hiddenCols")}:</span>
          {hiddenCols.map((c) => (
            <button key={c} className="pill" style={{ cursor: "pointer" }} title={t("kanban.unhide")}
              onClick={() => onHiddenChange(hidden.filter((x) => x !== c))}>
              <span className="git-dot" style={{ background: colorFor(c, customIndex), boxShadow: "none" }} /> {colTitle(t, c)} +
            </button>
          ))}
        </div>
      )}

      <div className="kanban-cols">
        {visible.map((col) => {
          const color = colorFor(col, customIndex);
          const list = byCol.get(col) ?? [];
          const isOver = overCol === col;
          return (
            <div
              key={col}
              className={`kanban-col${isOver ? " dragover" : ""}`}
              style={{ borderTop: `2px solid ${color}` }}
              onDragEnter={(e) => { e.preventDefault(); setOverCol(col); }}
              onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (overCol !== col) setOverCol(col); }}
              onDragLeave={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setOverCol((c) => (c === col ? null : c)); }}
              onDrop={(e) => dropOn(col, e)}
            >
              <div className="kanban-col-head">
                <span className="git-dot" style={{ background: color, boxShadow: `0 0 5px ${color}` }} />
                <b title={colTitle(t, col)}>{colTitle(t, col)}</b>
                <span className="muted" style={(board.wip[col] ?? 0) > 0 && list.length > (board.wip[col] ?? 0) ? { color: "var(--red)", fontWeight: 700 } : undefined}
                  title={board.wip[col] ? t("kanban.wipHint", { n: board.wip[col] }) : t("kanban.countHint")}>
                  ({list.length}{board.wip[col] ? `/${board.wip[col]}` : ""})
                </span>
                <span style={{ flex: 1 }} />
                <button className="kanban-icon-btn" title={t("kanban.wipSet")} aria-label={t("kanban.wipSet")} onClick={() => { setWipVal(board.wip[col] ? String(board.wip[col]) : ""); setWipEdit(wipEdit === col ? null : col); }} style={{ opacity: board.wip[col] || wipEdit === col ? 1 : 0.55, display: "inline-flex", alignItems: "center" }}><Timer size={12} /></button>
                <button className="kanban-icon-btn" title={t("kanban.hideCol")} aria-label={t("kanban.hideCol")} onClick={() => onHiddenChange([...hidden, col])} style={{ display: "inline-flex", alignItems: "center" }}><Eye size={12} /></button>
                {list.length === 0 && !DEFAULT_COLUMNS.includes(col) && (
                  <button className="kanban-icon-btn" title={t("kanban.deleteCol")} aria-label={t("kanban.deleteCol")} onClick={() => removeColumn(col)}>✕</button>
                )}
              </div>
              {wipEdit === col && (
                <div className="row" style={{ padding: "6px 8px", flex: "none" }}>
                  <input value={wipVal} onChange={(e) => setWipVal(e.target.value)} placeholder="WIP…" style={{ width: 70 }} autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const n = wipVal.trim() === "" ? 0 : Math.floor(Number(wipVal));
                        const wip = { ...board.wip };
                        if (!wipVal.trim() || !Number.isFinite(n) || n <= 0) delete wip[col];
                        else wip[col] = n;
                        save({ ...board, wip });
                        setWipEdit(null);
                      }
                      if (e.key === "Escape") setWipEdit(null);
                    }} />
                  <button onClick={() => {
                    const n = wipVal.trim() === "" ? 0 : Math.floor(Number(wipVal));
                    const wip = { ...board.wip };
                    if (!wipVal.trim() || !Number.isFinite(n) || n <= 0) delete wip[col];
                    else wip[col] = n;
                    save({ ...board, wip });
                    setWipEdit(null);
                  }}>{t("common.save")}</button>
                </div>
              )}
              <div
                className="kanban-cards"
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
                onDrop={(e) => dropOn(col, e)}
              >
                {!list.length && (
                  <div className="kanban-drop-hint">{isOver ? t("kanban.dropHere") : t("kanban.emptyCol")}</div>
                )}
              {list.map((task) => (
                <div key={task.id} className={`kanban-card${dragId === task.id ? " dragging" : ""}`} style={{ borderInlineStart: `3px solid ${task.color || color}` }}
                  draggable onDragStart={(e) => onCardDragStart(task.id, e)} onDragEnd={onCardDragEnd}
                  onClick={() => setEditing({ id: task.id, title: task.title, desc: task.desc, column: task.column, priority: task.priority ?? "none", due: task.due ?? "", color: task.color, checklist: (task.checklist ?? []).map((c) => ({ ...c })), preview: false })}>
                  <div className="row" style={{ gap: 4 }}>
                    {task.priority !== "none" && PRIORITY_COLORS[task.priority] && (
                      <span className="git-dot" style={{ background: PRIORITY_COLORS[task.priority]!, marginInlineEnd: 0 }} title={{ none: "", low: t("kanban.prio.low"), medium: t("kanban.prio.medium"), high: t("kanban.prio.high") }[task.priority]} />
                    )}
                    <button title="←" onClick={(e) => { e.stopPropagation(); move(task.id, -1); }} style={{ padding: "0 4px" }}><span className="flip-rtl">‹</span></button>
                    <b style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{task.title || <span className="muted">{t("kanban.untitled")}</span>}</b>
                    <button title="→" onClick={(e) => { e.stopPropagation(); move(task.id, 1); }} style={{ padding: "0 4px" }}><span className="flip-rtl">›</span></button>
                  </div>
                  {!!task.desc && <div className="muted kanban-desc">{task.desc.slice(0, 120)}</div>}
                  {!!(task.checklist?.length) && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "var(--border)" }}>
                        <div style={{
                          height: "100%", borderRadius: 2, background: "var(--accent)",
                          width: `${Math.round(100 * task.checklist!.filter((c) => c.done).length / task.checklist!.length)}%`,
                        }} />
                      </div>
                      <span className="muted" style={{ fontSize: 10 }}>{task.checklist!.filter((c) => c.done).length}/{task.checklist!.length}</span>
                    </div>
                  )}
                  {!!task.due && (
                    <div className="muted" style={{ fontSize: 11, color: task.column !== "done" && task.column !== "cancelled" && task.due < new Date().toISOString().slice(0, 10) ? "var(--red)" : undefined }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><CalendarDays size={11} /> {task.due}</span>
                    </div>
                  )}
                </div>
              ))}
              </div>
              <div className="kanban-col-foot">
                <button title={t("kanban.addTask", { n: colTitle(t, col) })} onClick={() => setEditing({ id: null, title: "", desc: "", column: col, priority: "none", due: "", checklist: [], preview: false, color: undefined })}>+ {t("kanban.addTaskShort")}</button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="modal-back" onClick={() => setEditing(null)}>
          <div className="modal" style={{ width: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px" }}>{editing.id ? t("kanban.editTask") : t("kanban.newTask")}</h3>
            <div className="row" style={{ marginBottom: 6 }}>
              <button className={!editing.preview ? "active" : ""} onClick={() => setEditing({ ...editing, preview: false })}>{t("notes.editTab")}</button>
              <button className={editing.preview ? "active" : ""} onClick={() => setEditing({ ...editing, preview: true })}>{t("notes.previewTab")}</button>
            </div>
            {editing.preview ? (
              <div className="md-preview" dir="auto" dangerouslySetInnerHTML={renderMd(`# ${editing.title || t("kanban.untitled")}\n\n${editing.desc || `*${t("notes.emptyBody")}*`}`)} />
            ) : (
              <>
                <label style={{ fontSize: 12 }}>{t("kanban.titlePh")}
                  <input value={editing.title} autoFocus={!editing.id} onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder={t("kanban.titlePh")} style={{ width: "100%", fontWeight: 600, marginTop: 2 }} />
                </label>
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("kanban.descPh")}
                  <textarea value={editing.desc} onChange={(e) => setEditing({ ...editing, desc: e.target.value })}
                    placeholder={t("kanban.descPh")} rows={4} style={{ width: "100%", marginTop: 2, fontSize: 13, lineHeight: 1.6, resize: "vertical" }} />
                </label>
                <div style={{ fontSize: 12, marginTop: 8 }}>
                  <div className="muted" style={{ marginBottom: 4 }}>{t("kanban.checklist")} ({editing.checklist.filter((c) => c.done).length}/{editing.checklist.length})</div>
                  {editing.checklist.map((c) => (
                    <div key={c.id} className="row" style={{ gap: 4, marginBottom: 2 }}>
                      <input type="checkbox" checked={c.done} onChange={() => setEditing({ ...editing, checklist: editing.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })} />
                      <input value={c.text} onChange={(e) => setEditing({ ...editing, checklist: editing.checklist.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)) })} placeholder={t("kanban.checkItemPh")} style={{ flex: 1, minWidth: 0, fontSize: 12 }} />
                      <button onClick={() => setEditing({ ...editing, checklist: editing.checklist.filter((x) => x.id !== c.id) })} title={t("common.delete")}>✕</button>
                    </div>
                  ))}
                  <button onClick={() => setEditing({ ...editing, checklist: [...editing.checklist, { id: `${Date.now()}`, text: "", done: false }] })}>+ {t("kanban.addCheckItem")}</button>
                </div>
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("kanban.column")}
                  <select value={editing.column} onChange={(e) => setEditing({ ...editing, column: e.target.value })} style={{ width: "100%", marginTop: 2 }}>
                    {visible.map((c) => <option key={c} value={c}>{colTitle(t, c)}</option>)}
                  </select>
                </label>
                <div className="row" style={{ marginTop: 8, gap: 8 }}>
                  <label style={{ fontSize: 12, flex: 1 }}>{t("kanban.priority")}
                    <select value={editing.priority} onChange={(e) => setEditing({ ...editing, priority: e.target.value as Task["priority"] })} style={{ width: "100%", marginTop: 2 }}>
                      <option value="none">{t("kanban.prio.none")}</option>
                      <option value="low">{t("kanban.prio.low")}</option>
                      <option value="medium">{t("kanban.prio.medium")}</option>
                      <option value="high">{t("kanban.prio.high")}</option>
                    </select>
                  </label>
                  <label style={{ fontSize: 12, flex: 1 }}>{t("kanban.due")}
                    <input type="date" value={editing.due} onChange={(e) => setEditing({ ...editing, due: e.target.value })} style={{ width: "100%", marginTop: 2 }} />
                  </label>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 8 }}>
                  <span className="muted" style={{ fontSize: 12 }}>{t("kanban.color")}:</span>
                  <button title={t("kanban.noColor")} onClick={() => setEditing({ ...editing, color: undefined })}
                    style={{ width: 22, height: 22, borderRadius: "50%", border: editing.color ? "1px solid var(--border)" : "2px solid var(--accent)", background: "transparent", color: "var(--muted)", fontSize: 12 }}>✕</button>
                  {["#f85149", "#d29922", "#e3b341", "#3fb950", "#39c5cf", "#58a6ff", "#a371f7", "#f778ba"].map((c) => (
                    <button key={c} title={c} onClick={() => setEditing({ ...editing, color: c })}
                      style={{ width: 22, height: 22, borderRadius: "50%", background: c, border: editing.color === c ? "2px solid var(--text)" : "1px solid transparent", cursor: "pointer" }} />
                  ))}
                </div>
              </>
            )}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              {editing.id && (
                <button style={{ marginInlineEnd: "auto", color: "var(--red)" }} onClick={() => {
                  void confirmNative(t("kanban.confirmDelete")).then((ok) => {
                    if (!ok) return;
                    save({ ...board, tasks: board.tasks.filter((x) => x.id !== editing.id) });
                    setEditing(null);
                  });
                }}>{t("common.delete")}</button>
              )}
              {editing.id && (
                <button onClick={() => {
                  const src = board.tasks.find((x) => x.id === editing.id);
                  if (!src) return;
                  const copy: Task = { ...JSON.parse(JSON.stringify(src)), id: `${Date.now()}`, title: src.title ? `${src.title} (copy)` : "", updated: Date.now() };
                  save({ ...board, tasks: [copy, ...board.tasks] });
                  setEditing({ id: copy.id, title: copy.title, desc: copy.desc, column: copy.column, priority: copy.priority ?? "none", due: copy.due ?? "", checklist: copy.checklist ?? [], preview: false });
                }} title={t("kanban.duplicate")}>⧉</button>
              )}
              <button onClick={() => setEditing(null)}>{t("common.cancel")}</button>
              <button className="primary" onClick={saveTask}>{t("common.save")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
