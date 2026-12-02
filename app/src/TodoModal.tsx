// TODO panel: grouped by file, jump to line, one-click Kanban convert.
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

type Todo = { file: string; line: number; kind: string; text: string };

export default function TodoModal({ root, onJump, onClose, onToKanban }: {
  root: string;
  onJump: (absFile: string, line: number) => void;
  onClose: () => void;
  onToKanban: (t: Todo) => void;
}) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    setBusy(true);
    void (async () => {
      try {
        const res = await api.scanTodos(root, 300);
        if (alive) { setTodos(res ?? []); setErr(""); }
      } catch (e: any) {
        if (alive) setErr(String(e?.message ?? e).slice(0, 200));
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => { alive = false; };
  }, [root]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const groups = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const m = new Map<string, Todo[]>();
    for (const t of todos) {
      if (f && !`${t.kind} ${t.text} ${t.file}`.toLowerCase().includes(f)) continue;
      const list = m.get(t.file) ?? [];
      list.push(t);
      m.set(t.file, list);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [todos, filter]);

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 680, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 8 }}>
          <strong>TODOs</strong>
          <span className="pill">{busy ? "…" : todos.length}</span>
          <span style={{ flex: 1 }} />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" style={{ width: 160 }} />
          <button onClick={onClose}>Close</button>
        </div>
        {err && <div className="warn-box" style={{ marginBottom: 8 }}>{err}</div>}
        <div style={{ maxHeight: "60vh", overflow: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
          {busy && <div className="muted">Scanning…</div>}
          {!busy && !groups.length && <div className="muted">No TODOs found.</div>}
          {groups.map(([file, list]) => (
            <div key={file}>
              <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, marginBottom: 4 }}>{file} <span className="pill">{list.length}</span></div>
              {list.slice(0, 100).map((t, i) => (
                <div key={`${t.line}-${i}`} className="kwrow" style={{ cursor: "default" }}>
                  <span className="badge">{t.kind}</span>
                  <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{t.text.slice(0, 140) || "(empty)"}</span>
                  <div className="src">:{t.line}</div>
                  <div className="kw-card-actions">
                    <button onClick={() => { onJump(t.file, t.line); onClose(); }}>Jump</button>
                    <button onClick={() => onToKanban(t)} title="Create Kanban task">→ Kanban</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
