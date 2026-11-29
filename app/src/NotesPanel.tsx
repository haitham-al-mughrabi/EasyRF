import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { confirmNative } from "./dialog";
import { formatDateTime } from "./format";

type Note = { id: string; title: string; body: string; updated: number; pinned?: boolean; link?: string };

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Tiny markdown renderer (headings, bold, italic, code, links, lists, quotes).
// No dependency; output is escaped first so raw HTML can never inject.
export function renderMd(src: string): { __html: string } {
  const inline = (s: string) =>
    esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  const out: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`);
      list = [];
    }
  };
  for (const rawLine of src.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flush();
      out.push(`<h${h[1].length + 3} class="md-h">${inline(h[2])}</h${h[1].length + 3}>`);
    } else if (/^\s*>\s?/.test(line)) {
      flush();
      out.push(`<blockquote>${inline(line.replace(/^\s*>\s?/, ""))}</blockquote>`);
    } else if (/^\s*[-*]\s+/.test(line)) {
      list.push(line.replace(/^\s*[-*]\s+/, ""));
    } else if (!line.trim()) {
      flush();
      out.push("");
    } else {
      flush();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  flush();
  return { __html: out.join("\n") };
}
type Todo = { file: string; line: number; kind: string; text: string };

const NOTE_KEY = "easyrf.notes.v1";

function loadNotes(root: string): Note[] {
  try {
    const all = JSON.parse(localStorage.getItem(NOTE_KEY) ?? "[]") as (Note & { root: string })[];
    return all.filter((n) => n.root === root).map(({ id, title, body, updated, pinned, link }) => ({ id, title, body, updated, pinned: !!pinned, link: typeof link === "string" && link ? link : undefined }));
  } catch {
    return [];
  }
}

function storeNotes(root: string, notes: Note[]) {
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
  const [editing, setEditing] = useState<{ id: string | null; title: string; body: string; link: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [filter, setFilter] = useState("");
  const [noteSort, setNoteSort] = useState<"updated" | "title">("updated");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [kindFilter, setKindFilter] = useState("");
  const [todoQuery, setTodoQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setSel(null);
    setFilter("");
    setNotes(loadNotes(root));
    refreshTodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setEditing(n ? { id: n.id, title: n.title, body: n.body, link: n.link ?? "" } : { id: null, title: "", body: template ?? "", link: "" });
    setPreview(false);
  }

  const NOTE_TEMPLATES: { id: string; titleKey: "notes.tplMeeting" | "notes.tplBug" | "notes.tplIdea"; body: string }[] = [
    { id: "meeting", titleKey: "notes.tplMeeting", body: "## Attendees\n- \n\n## Decisions\n- \n\n## Actions\n- [ ] " },
    { id: "bug", titleKey: "notes.tplBug", body: "## Repro\n1. \n\n## Expected\n\n## Actual\n" },
    { id: "idea", titleKey: "notes.tplIdea", body: "## Idea\n\n## Why\n\n## Next step\n" },
  ];

  function saveEditor() {
    if (!editing) return;
    const link = editing.link.trim() || undefined;
    if (editing.id) {
      update(editing.id, { title: editing.title, body: editing.body, link });
    } else if (editing.title.trim() || editing.body.trim()) {
      const n: Note = { id: `${Date.now()}`, title: editing.title.trim(), body: editing.body, updated: Date.now(), link };
      save([n, ...notes]);
      setSel(n.id);
    }
    setEditing(null);
  }

  function update(id: string, patch: Partial<Note>) {
    save(notes.map((n) => (n.id === id ? { ...n, ...patch, updated: Date.now() } : n)));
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
    list.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (noteSort === "title" ? byTitle(a, b) : b.updated - a.updated));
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
    <div className="notes-panel">
      <div className="row" style={{ marginBottom: 6 }}>
        <button className={tab === "notes" ? "active" : ""} onClick={() => setTab("notes")}>{t("notes.tab")}{notes.length ? ` (${notes.length})` : ""}</button>
        <button className={tab === "todos" ? "active" : ""} onClick={() => setTab("todos")}>{t("notes.todosTab")}{todos.length ? ` (${todos.length})` : ""}</button>
        {tab === "notes" && (
          <>
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("notes.filter")} style={{ flex: 1, minWidth: 100 }} />
            <select value={noteSort} onChange={(e) => setNoteSort(e.target.value as "updated" | "title")} title={t("notes.sortHint")}>
              <option value="updated">{t("notes.sortUpdated")}</option>
              <option value="title">{t("notes.sortTitle")}</option>
            </select>
            <button onClick={exportNotes} disabled={!shownNotes.length} title={t("notes.exportHint")}>⤓ .md</button>
            <button className="primary" onClick={() => openEditor(null)}>+ {t("notes.new")}</button>
            <select value="" onChange={(e) => { const tpl = NOTE_TEMPLATES.find((x) => x.id === e.target.value); if (tpl) { openEditor(null, tpl.body); setEditing((s) => s && { ...s, title: t(tpl.titleKey as any) }); } e.target.value = ""; }} title={t("notes.templateHint")} style={{ maxWidth: 130 }}>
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
            <input value={todoQuery} onChange={(e) => setTodoQuery(e.target.value)} placeholder={t("notes.todoFilterPh")} style={{ flex: 1, minWidth: 120 }} />
            <button onClick={refreshTodos} disabled={busy} title={t("common.refresh")}>↻</button>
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
            }} title={t("notes.exportTodosHint")}>⤓ .md</button>
          </>
        )}
      </div>
      {err && <div style={{ color: "var(--red)", fontSize: 12, marginBottom: 6 }}>{err}</div>}

      {tab === "notes" && (
        <>
          {!notes.length && <div className="muted">{t("notes.empty")}</div>}
          <div className="notes-grid">
            {shownNotes.map((n) => (
              <button key={n.id} className={`note-card${sel === n.id ? " active" : ""}`} onClick={() => { setSel(n.id); openEditor(n); }} title={n.body.slice(0, 200)}>
                <b>{n.pinned ? "📌 " : ""}{n.title || t("notes.untitled")}</b>
                <span className="muted">{n.body ? n.body.slice(0, 80) : t("notes.emptyBody")}</span>
                <span className="row" style={{ justifyContent: "space-between" }}>
                  <span className="muted note-date">{formatDateTime(new Date(n.updated), prefs)}</span>
                  <span>
                    <span role="button" tabIndex={0} title={n.pinned ? t("notes.unpin") : t("notes.pin")} style={{ cursor: "pointer", fontSize: 12, opacity: n.pinned ? 1 : 0.45, marginInlineEnd: 6 }}
                      onClick={(e) => { e.stopPropagation(); update(n.id, { pinned: !n.pinned }); }}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); update(n.id, { pinned: !n.pinned }); } }}>📌</span>
                    <span role="button" tabIndex={0} title={t("notes.duplicate")} style={{ cursor: "pointer", fontSize: 12, opacity: 0.7, marginInlineEnd: 6 }}
                      onClick={(e) => { e.stopPropagation(); const c = { ...n, id: `${Date.now()}`, title: n.title ? `${n.title} (copy)` : "", updated: Date.now() }; save([c, ...notes]); setSel(c.id); }}
                      onKeyDown={(e) => { if (e.key === "Enter") e.stopPropagation(); }}>⧉</span>
                    {n.link ? (
                      <span role="button" tabIndex={0} title={`${t("notes.openLink")}: ${n.link}`} style={{ cursor: "pointer", fontSize: 12 }}
                        onClick={(e) => { e.stopPropagation(); onJump(`${root.replace(/\/$/, "")}/${n.link!.replace(/^\/+/, "")}`, 1); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); onJump(`${root.replace(/\/$/, "")}/${(n.link ?? "").replace(/^\/+/, "")}`, 1); } }}>↗</span>
                    ) : null}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {editing && (
            <div className="modal-back" onClick={() => setEditing(null)}>
              <div className="modal" style={{ width: 480 }} onClick={(e) => e.stopPropagation()}>
                <h3 style={{ margin: "0 0 8px" }}>{editing.id ? t("notes.editNote") : t("notes.newNote")}</h3>
                <div className="row" style={{ marginBottom: 6 }}>
                  <button className={!preview ? "active" : ""} onClick={() => setPreview(false)}>{t("notes.editTab")}</button>
                  <button className={preview ? "active" : ""} onClick={() => setPreview(true)}>{t("notes.previewTab")}</button>
                </div>
                <label style={{ fontSize: 12 }}>{t("notes.titlePh")}
                  <input value={editing.title} autoFocus onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder={t("notes.titlePh")} style={{ width: "100%", fontWeight: 600, marginTop: 2 }} />
                </label>
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("notes.linkPh")}
                  <input value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                    placeholder={t("notes.linkHint")} dir="ltr" style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                </label>
                {preview ? (
                  <div className="md-preview" dir="auto" dangerouslySetInnerHTML={renderMd(editing.body || `*${t("notes.emptyBody")}*`)} />
                ) : (
                <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("notes.bodyPh")}
                  <textarea value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    placeholder={t("notes.bodyPh")} rows={8} style={{ width: "100%", marginTop: 2, fontSize: 13, lineHeight: 1.6, resize: "vertical" }} />
                </label>
                )}
                {(() => {
                  const words = editing.body.trim().split(/\s+/).filter(Boolean).length;
                  return words > 0 ? <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("notes.wordCount", { n: words, c: editing.body.length })}</div> : null;
                })()}
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
                  {editing.id && (
                    <button style={{ marginInlineEnd: "auto", color: "var(--red)" }} onClick={() => {
                      void confirmNative(t("notes.confirmDelete")).then((ok) => {
                        if (!ok) return;
                        save(notes.filter((n) => n.id !== editing.id));
                        setSel(null);
                        setEditing(null);
                      });
                    }}>{t("common.delete")}</button>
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
        <div>
          {!shownTodos.length && <div className="muted">{busy ? t("notes.scanning") : t("notes.noTodos")}</div>}
          {groupedTodos.map(([f, items]) => (
            <div key={f} style={{ marginBottom: 6 }}>
              <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11 }}>📄 {f} ({items.length})</div>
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
