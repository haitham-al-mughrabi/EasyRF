import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ClipboardCopy, Download, ExternalLink, Files, FileText, Link2, ListTodo, Paperclip, Pin, Plus, RotateCw, Search, StickyNote, Trash2 } from "lucide-react";
import { api } from "./api";
import { useT } from "./i18n";
import { confirmNative } from "./dialog";
import { formatDateTime } from "./format";

type NoteColor = "" | "yellow" | "green" | "blue" | "purple" | "red";
export type Note = { id: string; title: string; body: string; updated: number; created: number; pinned?: boolean; link?: string; color?: NoteColor };

const NOTE_COLORS: { id: NoteColor; swatch: string }[] = [
  { id: "", swatch: "transparent" },
  { id: "yellow", swatch: "#fbbf24" },
  { id: "green", swatch: "#34d399" },
  { id: "blue", swatch: "#6b9bff" },
  { id: "purple", swatch: "#c084fc" },
  { id: "red", swatch: "#f87171" },
];

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Tiny markdown renderer (headings, bold, italic, strike, code, links,
// images, tables, task lists, quotes). No dependency; output is escaped
// first so raw HTML can never inject.
export function renderMd(src: string): { __html: string } {
  const inline = (s: string) =>
    esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" />')
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/~~([^~]+)~~/g, "<del>$1</del>")
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  const out: string[] = [];
  let list: string[] = [];
  let tasks: { done: boolean; text: string }[] = [];
  let table: string[][] = [];
  let fence: string[] | null = null;
  const isSepRow = (cells: string[]) =>
    cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c.trim()));
  const flushTable = () => {
    if (!table.length) return;
    let head: string[] = [];
    let rows = table;
    if (table.length > 1 && isSepRow(table[1])) {
      head = table[0];
      rows = table.slice(2);
    }
    const td = (c: string) => `<td>${inline(c.trim())}</td>`;
    out.push(
      `<table><thead><tr>${(head.length ? head : rows[0] ?? []).map((c) => `<th>${inline(c.trim())}</th>`).join("")}</tr></thead>` +
      `<tbody>${(head.length ? rows : rows.slice(1)).map((r) => `<tr>${r.map(td).join("")}</tr>`).join("")}</tbody></table>`,
    );
    table = [];
  };
  const flush = () => {
    flushTable();
    if (tasks.length) {
      out.push(`<ul class="task-list">${tasks.map((x) => `<li><input type="checkbox" disabled${x.done ? " checked" : ""} /> <span>${inline(x.text)}</span></li>`).join("")}</ul>`);
      tasks = [];
    }
    if (list.length) {
      out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`);
      list = [];
    }
  };
  for (const rawLine of src.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    if (/^\s*```/.test(line)) {
      if (fence) {
        out.push(`<pre><code>${esc(fence.join("\n"))}</code></pre>`);
        fence = null;
      } else {
        flush();
        fence = [];
      }
      continue;
    }
    if (fence) {
      fence.push(rawLine.replace(/\r$/, ""));
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const task = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
    const pipe = line.match(/^\s*\|(.*)\|\s*$/);
    if (pipe) {
      if (list.length || tasks.length) flush();
      table.push(pipe[1].split("|"));
    } else if (/^\s*---+\s*$/.test(line)) {
      flush();
      out.push("<hr />");
    } else if (h) {
      flush();
      const lvl = h[1].length;
      out.push(`<h${lvl + 1} class="md-h md-h${lvl}">${inline(h[2])}</h${lvl + 1}>`);
    } else if (/^\s*>\s?/.test(line)) {
      flush();
      out.push(`<blockquote>${inline(line.replace(/^\s*>\s?/, ""))}</blockquote>`);
    } else if (task) {
      if (list.length) flush();
      if (table.length) flushTable();
      tasks.push({ done: task[1].toLowerCase() === "x", text: task[2] });
    } else if (/^\s*[-*]\s+/.test(line)) {
      if (tasks.length) flush();
      if (table.length) flushTable();
      list.push(line.replace(/^\s*[-*]\s+/, ""));
    } else if (!line.trim()) {
      flush();
      out.push("");
    } else {
      flush();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  if (fence) out.push(`<pre><code>${esc(fence.join("\n"))}</code></pre>`);
  flush();
  return { __html: out.join("\n") };
}
type Todo = { file: string; line: number; kind: string; text: string };

const NOTE_KEY = "easyrf.notes.v1";

export function loadNotes(root: string): Note[] {
  try {
    const all = JSON.parse(localStorage.getItem(NOTE_KEY) ?? "[]") as (Note & { root: string })[];
    return all
      .filter((n) => n.root === root)
      .map(({ id, title, body, updated, created, pinned, link, color }) => ({
        id,
        title,
        body,
        updated,
        created: typeof created === "number" ? created : updated,
        pinned: !!pinned,
        link: typeof link === "string" && link ? link : undefined,
        color: (typeof color === "string" && ["yellow", "green", "blue", "purple", "red"].includes(color) ? color : "") as NoteColor,
      }));
  } catch {
    return [];
  }
}

export function storeNotes(root: string, notes: Note[]) {
  try {
    const all = JSON.parse(localStorage.getItem(NOTE_KEY) ?? "[]") as (Note & { root: string })[];
    localStorage.setItem(NOTE_KEY, JSON.stringify([...notes.map((n) => ({ ...n, root })), ...all.filter((n) => n.root !== root)].slice(0, 200)));
  } catch { /* ignore */ }
}

// Notes section: free-form per-project notes (each its own card) plus
// tracked # TODO / FIXME / NOTE markers found in the code.
export default function NotesPanel({ root, onJump }: { root: string; onJump: (absPath: string, line: number) => void }) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
  const [tab, setTab] = useState<"notes" | "todos">("notes");
  const [notes, setNotes] = useState<Note[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string | null; title: string; body: string; link: string; color: NoteColor } | null>(null);
  const [preview, setPreview] = useState(false);
  const [filter, setFilter] = useState("");
  const [noteSort, setNoteSort] = useState<"updated" | "oldest" | "title">("updated");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [kindFilter, setKindFilter] = useState("");
  const [todoQuery, setTodoQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setSel(null);
    setFilter("");
    setNotes(loadNotes(root));
    refreshTodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  // Live refresh when notes change elsewhere (e.g. the `note` terminal builtin).
  useEffect(() => {
    const onExternal = (e: Event) => {
      try {
        const r = (e as CustomEvent<{ root?: string }>).detail?.root;
        if (!r || r === root) setNotes(loadNotes(root));
      } catch { /* ignore */ }
    };
    window.addEventListener("easyrf:notes-changed", onExternal as EventListener);
    return () => window.removeEventListener("easyrf:notes-changed", onExternal as EventListener);
  }, [root]);

  async function refreshTodos() {
    if (!root || busy) return;
    setBusy(true);
    setErr("");
    try {
      setTodos(await api.scanTodos(root));
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  function save(next: Note[]) {
    setNotes(next);
    storeNotes(root, next);
  }

  function exportNotes() {
    const lines = [`# Notes — ${root.split("/").slice(-1)[0]}`, ""];
    for (const n of shownNotes) {
      lines.push(`## ${n.title || t("notes.untitled")}`, "", n.body, "");
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-notes-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function openEditor(n: Note | null, template?: string) {
    setEditing(
      n
        ? { id: n.id, title: n.title, body: n.body, link: n.link ?? "", color: n.color ?? "" }
        : { id: null, title: "", body: template ?? "", link: "", color: "" },
    );
    setPreview(false);
  }

  const NOTE_TEMPLATES: { id: string; titleKey: "notes.tplMeeting" | "notes.tplBug" | "notes.tplIdea" | "notes.tplDaily" | "notes.tplTest"; body: string }[] = [
    { id: "meeting", titleKey: "notes.tplMeeting", body: "## Attendees\n- \n\n## Decisions\n- \n\n## Actions\n- [ ] " },
    { id: "bug", titleKey: "notes.tplBug", body: "## Repro\n1. \n\n## Expected\n\n## Actual\n" },
    { id: "idea", titleKey: "notes.tplIdea", body: "## Idea\n\n## Why\n\n## Next step\n" },
    { id: "daily", titleKey: "notes.tplDaily", body: "## Today\n- [ ] \n\n## Blocked\n- \n\n## Tomorrow\n- [ ] " },
    { id: "test", titleKey: "notes.tplTest", body: "## Scope\n- [ ] Smoke\n- [ ] Regression\n\n## Results\n- \n" },
  ];

  function saveEditor() {
    if (!editing) return;
    const link = editing.link.trim() || undefined;
    const color = editing.color || undefined;
    // Auto-title from the first line when the title is empty.
    const autoTitle = editing.title.trim() || editing.body.split("\n").map((s) => s.replace(/^#+\s*/, "").trim()).find(Boolean)?.slice(0, 80) || "";
    if (editing.id) {
      update(editing.id, { title: autoTitle, body: editing.body, link, color });
    } else if (autoTitle || editing.body.trim()) {
      const now = Date.now();
      const n: Note = { id: `${now}`, title: autoTitle, body: editing.body, updated: now, created: now, link, color };
      save([n, ...notes]);
      setSel(n.id);
    }
    setEditing(null);
  }

  function update(id: string, patch: Partial<Note>) {
    save(notes.map((n) => (n.id === id ? { ...n, ...patch, updated: Date.now() } : n)));
  }

  function cardDate(n: Note): { short: string; full: string } {
    const full = formatDateTime(new Date(n.updated), prefs);
    const mins = Math.max(0, Math.floor((Date.now() - n.updated) / 60000));
    let short: string;
    if (mins < 1) short = t("notes.justNow");
    else if (mins < 60) short = t("notes.minAgo", { n: mins } as any);
    else if (mins < 24 * 60) short = t("notes.hourAgo", { n: Math.floor(mins / 60) } as any);
    else if (mins < 7 * 24 * 60) short = t("notes.dayAgo", { n: Math.floor(mins / (24 * 60)) } as any);
    else short = full;
    return { short, full };
  }

  function copyNote(n: Note) {
    const text = `${n.title}\n\n${n.body}`.trim();
    const done = () => {
      setCopiedId(n.id);
      setTimeout(() => setCopiedId((c) => (c === n.id ? null : c)), 1200);
    };
    try {
      void navigator.clipboard.writeText(text).then(done).catch(done);
    } catch {
      done();
    }
  }

  function exportOne(n: Note) {
    const lines = [`# ${n.title || t("notes.untitled")}`, "", n.body, ""];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(n.title || "note").replace(/[\\/:*?"<>|]/g, "-").slice(0, 60) || "note"}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function deleteNote(id: string) {
    void confirmNative(t("notes.confirmDelete")).then((ok) => {
      if (!ok) return;
      save(notes.filter((n) => n.id !== id));
      setSel((s) => (s === id ? null : s));
      if (editing?.id === id) setEditing(null);
    });
  }

  /** Insert a markdown snippet at the body cursor (toolbar). */
  function insertSnippet(before: string, after = "", placeholder = "") {
    const el = bodyRef.current;
    setEditing((s) => {
      if (!s) return s;
      if (!el) return { ...s, body: `${s.body}${before}${placeholder}${after}` };
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const selText = el.value.slice(start, end) || placeholder;
      const next = el.value.slice(0, start) + before + selText + after + el.value.slice(end);
      requestAnimationFrame(() => {
        try {
          el.focus();
          const pos = start + before.length + selText.length + after.length;
          el.setSelectionRange(selText === placeholder && !el.value.slice(start, end) ? start + before.length : pos, selText === placeholder && !el.value.slice(start, end) ? start + before.length + selText.length : pos);
        } catch { /* ignore */ }
      });
      return { ...s, body: next };
    });
  }

  const abs = (rel: string) => `${root.replace(/\/$/, "")}/${rel}`;
  const kinds = useMemo(() => [...new Set(todos.map((x) => x.kind))].sort(), [todos]);
  const shownTodos = todos.filter((x) => {
    if (kindFilter && x.kind !== kindFilter) return false;
    const q = todoQuery.trim().toLowerCase();
    if (q && !`${x.text}\n${x.file}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const shownNotes = useMemo(() => {
    const f = filter.toLowerCase();
    const list = f ? notes.filter((n) => `${n.title}\n${n.body}`.toLowerCase().includes(f)) : [...notes];
    const byTitle = (a: (typeof list)[number], b: (typeof list)[number]) =>
      (a.title || t("notes.untitled")).localeCompare(b.title || t("notes.untitled"));
    list.sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (noteSort === "title" ? byTitle(a, b) : noteSort === "oldest" ? a.updated - b.updated : b.updated - a.updated),
    );
    return list;
  }, [notes, filter, noteSort, t]);
  const groupedTodos = useMemo(() => {
    const sev = (k: string) => (k === "FIXME" || k === "BUG" || k === "XXX" ? 0 : k === "TODO" || k === "HACK" ? 1 : 2);
    const m = new Map<string, Todo[]>();
    for (const x of shownTodos) {
      if (!m.has(x.file)) m.set(x.file, []);
      m.get(x.file)!.push(x);
    }
    for (const list of m.values()) list.sort((a, b) => sev(a.kind) - sev(b.kind) || a.line - b.line);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [shownTodos]);

  if (!root) return <div className="muted">{t("notes.openProject")}</div>;

  return (
    <div className="notes-panel panel">
      <div className="row notes-toolbar panel-card panel-toolbar">
        <span className="seg" role="tablist" aria-label="Notes">
          <button role="tab" aria-selected={tab === "notes"} className={tab === "notes" ? "on" : ""} onClick={() => setTab("notes")}>{t("notes.tab")}{notes.length ? ` (${notes.length})` : ""}</button>
          <button role="tab" aria-selected={tab === "todos"} className={tab === "todos" ? "on" : ""} onClick={() => setTab("todos")}>{t("notes.todosTab")}{todos.length ? ` (${todos.length})` : ""}</button>
        </span>
        {tab === "notes" && (
          <>
            <span className="res-search notes-search">
              <Search size={13} aria-hidden />
              <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("notes.filter")} aria-label={t("notes.filter")} />
            </span>
            {!!filter && (
              <button onClick={() => setFilter("")} title={t("notes.clearFilter")} aria-label={t("notes.clearFilter")}>✕</button>
            )}
            <select value={noteSort} onChange={(e) => setNoteSort(e.target.value as "updated" | "oldest" | "title")} title={t("notes.sortHint")}>
              <option value="updated">{t("notes.sortUpdated")}</option>
              <option value="oldest">{t("notes.sortOldest")}</option>
              <option value="title">{t("notes.sortTitle")}</option>
            </select>
            <button className="icon-btn sm" onClick={exportNotes} disabled={!shownNotes.length} title={t("notes.exportHint")} aria-label={t("notes.exportHint")}><Download size={14} aria-hidden /></button>
            <button className="primary" onClick={() => openEditor(null)}><Plus size={13} aria-hidden /> {t("notes.new")}</button>
            <select value="" onChange={(e) => { const tpl = NOTE_TEMPLATES.find((x) => x.id === e.target.value); if (tpl) { openEditor(null, tpl.body); setEditing((s) => s && { ...s, title: t(tpl.titleKey as any) }); } e.target.value = ""; }} title={t("notes.templateHint")} style={{ maxWidth: 150 }}>
              <option value="">{t("notes.templatePh")}</option>
              {NOTE_TEMPLATES.map((x) => <option key={x.id} value={x.id}>{t(x.titleKey as any)}</option>)}
            </select>
          </>
        )}
        {tab === "todos" && (
          <>
            <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} title={t("notes.kindFilter")}>
              <option value="">{t("notes.allKinds")}</option>
              {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <span className="res-search notes-search">
              <Search size={13} aria-hidden />
              <input value={todoQuery} onChange={(e) => setTodoQuery(e.target.value)} placeholder={t("notes.todoFilterPh")} aria-label={t("notes.todoFilterPh")} />
            </span>
            <button className="icon-btn sm" onClick={refreshTodos} disabled={busy} title={t("common.refresh")} aria-label={t("common.refresh")}><RotateCw size={14} aria-hidden /></button>
            <button disabled={!shownTodos.length} onClick={() => {
              const lines = [`# TODOs — ${new Date().toISOString().slice(0, 10)}`, ""];
              for (const [f, items] of groupedTodos) {
                lines.push(`## \`${f}\``);
                for (const x of items) lines.push(`- **${x.kind}** (L${x.line}): ${x.text}`);
                lines.push("");
              }
              const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `easyrf-todos-${new Date().toISOString().slice(0, 10)}.md`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 5000);
            }} title={t("notes.exportTodosHint")}><Download size={13} aria-hidden /> .md</button>
          </>
        )}
      </div>
      {err && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 6 }}>{err}</div>}

      {tab === "notes" && (
        <>
          <div className="panel-card notes-body">
          {!notes.length && (
            <div className="notes-empty">
              <StickyNote size={20} aria-hidden />
              <div>{t("notes.empty")}</div>
              <button className="primary" onClick={() => openEditor(null)}><Plus size={13} aria-hidden /> {t("notes.new")}</button>
            </div>
          )}
          {!!notes.length && (
            <div className="notes-count">
              {t("notes.showing", { n: shownNotes.length, m: notes.length } as any)}
            </div>
          )}
          {!!notes.length && !shownNotes.length && (
            <div className="notes-empty">
              <Search size={18} aria-hidden />
              <div>{t("notes.noMatch")}</div>
              <button onClick={() => setFilter("")}>
                {t("notes.clearFilter")}
              </button>
            </div>
          )}
          <div className="notes-grid">
            {shownNotes.map((n) => {
              const d = cardDate(n);
              const taskMarks = n.body.match(/^\s*[-*]\s+\[([ xX])\]/gm) ?? [];
              const taskDone = taskMarks.filter((x) => /\[[xX]\]/.test(x)).length;
              return (
              <button key={n.id} className={`note-card${sel === n.id ? " active" : ""}${n.color ? ` note-${n.color}` : ""}${n.pinned ? " pinned" : ""}`} onClick={() => { setSel(n.id); openEditor(n); }} title={n.body.slice(0, 200)}>
                <b>{n.pinned ? <Pin size={12} aria-hidden className="note-pin" /> : ""}{n.title || t("notes.untitled")}</b>
                <span className="note-preview">{n.body ? n.body.slice(0, 120) : t("notes.emptyBody")}</span>
                {taskMarks.length > 0 && (
                  <span className="note-progress" title={`${taskDone}/${taskMarks.length}`}>
                    <i style={{ width: `${(100 * taskDone) / taskMarks.length}%` }} />
                  </span>
                )}
                {(taskMarks.length > 0 || n.link) && (
                  <span className="note-meta">
                    {taskMarks.length > 0 && <span title={`${taskDone}/${taskMarks.length}`}>☑ {taskDone}/{taskMarks.length}</span>}
                    {n.link && <span title={`${t("notes.openLink")}: ${n.link}`} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}><Link2 size={12} /> {(n.link.split("/").slice(-1)[0] || n.link).slice(0, 24)}</span>}
                  </span>
                )}
                <span className="note-foot">
                  <span className="muted note-date" title={d.full}>{d.short}</span>
                  <span className="note-actions">
                    <span role="button" tabIndex={0} title={n.pinned ? t("notes.unpin") : t("notes.pin")} className={`note-ic${n.pinned ? " on" : ""}`}
                      onClick={(e) => { e.stopPropagation(); update(n.id, { pinned: !n.pinned }); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); update(n.id, { pinned: !n.pinned }); } }}><Pin size={12} /></span>
                    <span role="button" tabIndex={0} title={t("notes.copyBody")} className={`note-ic${copiedId === n.id ? " on" : ""}`}
                      onClick={(e) => { e.stopPropagation(); copyNote(n); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); copyNote(n); } }}>{copiedId === n.id ? <Check size={12} /> : <ClipboardCopy size={12} />}</span>
                    <span role="button" tabIndex={0} title={t("notes.duplicate")} className="note-ic"
                      onClick={(e) => { e.stopPropagation(); const now = Date.now(); const c = { ...n, id: `${now}`, title: n.title ? `${n.title} (copy)` : "", updated: now, created: now }; save([c, ...notes]); setSel(c.id); }}
                      onKeyDown={(e) => { if (e.key === "Enter") e.stopPropagation(); }}><Files size={12} /></span>
                    <span role="button" tabIndex={0} title={t("notes.exportOne")} className="note-ic"
                      onClick={(e) => { e.stopPropagation(); exportOne(n); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); exportOne(n); } }}><Download size={12} /></span>
                    <span role="button" tabIndex={0} title={t("notes.delete")} className="note-ic danger"
                      onClick={(e) => { e.stopPropagation(); deleteNote(n.id); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); deleteNote(n.id); } }}><Trash2 size={12} /></span>
                    {n.link ? (
                      <span role="button" tabIndex={0} title={`${t("notes.openLink")}: ${n.link}`} className="note-ic"
                        onClick={(e) => { e.stopPropagation(); onJump(`${root.replace(/\/$/, "")}/${n.link!.replace(/^\/+/, "")}`, 1); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); onJump(`${root.replace(/\/$/, "")}/${(n.link ?? "").replace(/^\/+/, "")}`, 1); } }}><ExternalLink size={12} /></span>
                    ) : null}
                  </span>
                </span>
              </button>
              );
            })}
          </div>
          </div>
          {editing && (
            <div className="modal-back" onClick={() => setEditing(null)}>
              <div className="modal note-modal" style={{ width: 640, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
                <h3 style={{ margin: "0 0 8px" }}>{editing.id ? t("notes.editNote") : t("notes.newNote")}</h3>
                <div className="row" style={{ marginBottom: 6 }}>
                  <button className={!preview ? "active" : ""} onClick={() => setPreview(false)}>{t("notes.editTab")}</button>
                  <button className={preview ? "active" : ""} onClick={() => setPreview(true)}>{t("notes.previewTab")}</button>
                  <span style={{ flex: 1 }} />
                  <div className="note-color-pick" role="group" aria-label={t("notes.color")}>
                    {NOTE_COLORS.map((c) => (
                      <span
                        key={c.id || "none"}
                        role="button"
                        tabIndex={0}
                        title={c.id ? c.id : t("notes.noColor")}
                        className={`note-dot${editing.color === c.id ? " on" : ""}`}
                        style={{ background: c.swatch || "transparent" }}
                        onClick={() => setEditing({ ...editing, color: c.id })}
                        onKeyDown={(e) => { if (e.key === "Enter") setEditing({ ...editing, color: c.id }); }}
                      />
                    ))}
                  </div>
                </div>
                <label style={{ fontSize: 12 }}>{t("notes.titlePh")}
                  <input value={editing.title} autoFocus onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEditor(); if (e.key === "Escape") setEditing(null); }}
                    placeholder={t("notes.titlePh")} style={{ width: "100%", fontWeight: 600, marginTop: 2 }} />
                </label>
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("notes.linkPh")}
                  <input value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEditor(); if (e.key === "Escape") setEditing(null); }}
                    placeholder={t("notes.linkHint")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                </label>
                {!preview && (
                  <div className="note-mdbar" role="toolbar" aria-label="markdown">
                    <button title={t("notes.bold")} onClick={() => insertSnippet("**", "**", "bold")}><b>B</b></button>
                    <button title={t("notes.italic")} onClick={() => insertSnippet("*", "*", "italic")}><i>I</i></button>
                    <button title={t("notes.strike")} onClick={() => insertSnippet("~~", "~~", "strike")}>S</button>
                    <button title={t("notes.code")} onClick={() => insertSnippet("`", "`", "code")}><code>&lt;/&gt;</code></button>
                    <button title={t("notes.codeBlock")} onClick={() => insertSnippet("```\n", "\n```", "code")}>{"{ }"}</button>
                    <button title={t("notes.h1")} onClick={() => insertSnippet("# ", "", "Heading 1")}><b>H1</b></button>
                    <button title={t("notes.h2")} onClick={() => insertSnippet("## ", "", "Heading 2")}><b>H2</b></button>
                    <button title={t("notes.h3")} onClick={() => insertSnippet("### ", "", "Heading 3")}><b>H3</b></button>
                    <button title={t("notes.bullet")} onClick={() => insertSnippet("- ", "", "item")}>•</button>
                    <button title={t("notes.task")} onClick={() => insertSnippet("- [ ] ", "", "task")}>☑</button>
                    <button title={t("notes.quote")} onClick={() => insertSnippet("> ", "", "quote")}>❝</button>
                    <button title={t("notes.table")} onClick={() => insertSnippet("| Col A | Col B |\n| --- | --- |\n| ", " |", "a | b")}>▦</button>
                    <button title={t("notes.image")} onClick={() => insertSnippet("![", "](https://)", "alt")}><FileText size={13} /></button>
                    <button title={t("notes.link")} onClick={() => insertSnippet("[", "](https://)", "text")}><Link2 size={13} /></button>
                    <button title={t("notes.divider")} onClick={() => insertSnippet("\n---\n", "", "")}>―</button>
                  </div>
                )}
                {preview ? (
                  <div className="md-preview" dir="auto" dangerouslySetInnerHTML={renderMd(editing.body || `*${t("notes.emptyBody")}*`)} />
                ) : (
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("notes.bodyPh")}
                  <textarea ref={bodyRef} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEditor(); if (e.key === "Escape") setEditing(null); }}
                    placeholder={t("notes.bodyPh")} rows={10} style={{ width: "100%", marginTop: 2, fontSize: 13, lineHeight: 1.6, resize: "vertical" }} />
                </label>
                )}
                {(() => {
                  const words = editing.body.trim().split(/\s+/).filter(Boolean).length;
                  return words > 0 ? <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("notes.wordCount", { n: words, c: editing.body.length })}</div> : null;
                })()}
                <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>⌘/Ctrl + Enter {t("common.save")}</div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
                  {editing.id && (
                    <button style={{ marginInlineEnd: "auto", color: "var(--red)" }} onClick={() => deleteNote(editing.id!)}>{t("common.delete")}</button>
                  )}
                  <button onClick={() => setEditing(null)}>{t("common.cancel")}</button>
                  <button className="primary" onClick={saveEditor}>{t("common.save")}</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "todos" && (
        <div className="panel-card todos-body">
          {!shownTodos.length && (
            <div className="notes-empty">
              {busy ? <RotateCw size={18} aria-hidden className="spin" /> : <ListTodo size={20} aria-hidden />}
              <div>{busy ? t("notes.scanning") : t("notes.noTodos")}</div>
              {!busy && (
                <button onClick={refreshTodos}><RotateCw size={13} aria-hidden /> {t("common.refresh")}</button>
              )}
            </div>
          )}
          {groupedTodos.map(([f, items]) => (
            <div key={f} className="todos-filegroup">
              <div className="todos-filehead"><FileText size={11} aria-hidden /> <span>{f}</span> <span className="res-tab-n">{items.length}</span></div>
              {items.map((x, i) => (
                <div key={`${x.line}${i}`} className="git-row" onClick={() => onJump(abs(x.file), x.line)}
                  title={`${x.file}:${x.line} — ${t("notes.jumpHint")}`} style={{ cursor: "pointer", marginInlineStart: 12 }}>
                  <span className={`pill${x.kind === "FIXME" || x.kind === "BUG" || x.kind === "XXX" ? " bad" : x.kind === "TODO" || x.kind === "HACK" ? "" : " ok"}`}>{x.kind}</span>
                  <span className="git-path">{x.text}</span>
                  <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }}>:{x.line}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
