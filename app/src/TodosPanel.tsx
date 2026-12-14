import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { joinRoot } from "./paths";
import { ListTodo } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

type Todo = { file: string; line: number; kind: string; text: string };

// TODOs: persistent view over scan_todos — the same data as the TODO modal,
// but dockable, filterable and grouped by file. Click to jump.
export default function TodosPanel({ root, onJump }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState("all");

  async function load() {
    if (!root) return;
    setErr("");
    try {
      setTodos(await api.scanTodos(root));
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }
  useEffect(() => { void load(); }, [root]);

  const kinds = useMemo(() => [...new Set(todos.map((x) => x.kind))].sort(), [todos]);
  const f = filter.trim().toLowerCase();
  const shown = todos
    .filter((x) => kind === "all" || x.kind === kind)
    .filter((x) => !f || `${x.text} ${x.file}`.toLowerCase().includes(f));

  function exportMd() {
    const lines = [`# TODOs (${shown.length})`, ""];
    for (const x of shown.slice(0, 500)) lines.push(`- [ ] **${x.kind}** \`${x.file}:${x.line}\` — ${x.text}`);
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "todos.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  if (!root) return <div className="muted">Open a project to collect TODOs.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <ListTodo size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter text / file…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ fontSize: 12 }}>
          <option value="all">All ({todos.length})</option>
          {kinds.map((k) => <option key={k} value={k}>{k} ({todos.filter((x) => x.kind === k).length})</option>)}
        </select>
        <span style={{ flex: 1 }} />
        <button onClick={exportMd} disabled={!shown.length} title="Download as markdown">MD</button>
        <button onClick={() => void load()} title="Refresh">↻</button>
      </div>
      {!shown.length && <PanelEmpty id="todos" tone="ok" title="No TODOs match — clean tree." />}
      {shown.slice(0, 400).map((x, i) => (
        <div key={`${x.file}${x.line}${i}`} className="git-row" style={{ alignItems: "center" }}>
          <span className="pill" style={{ flex: "none" }}>{x.kind}</span>
          <span dir="auto" style={{ flex: 1, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x.text}>{x.text}</span>
          <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 11, flex: "none" }}
            onClick={() => onJump(joinRoot(root, x.file), x.line)} title={`${x.file}:${x.line}`}>
            {x.file.split("/").slice(-1)[0]}:{x.line}
          </span>
        </div>
      ))}
    </div>
  );
}
