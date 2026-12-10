import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { joinRoot } from "./paths";
import { PieChart } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

type Unused = { kind: string; name: string; source: string; line: number; occurrences: number };
type Viol = { file: string; message: string; line: number };

// Coverage / dead code: unused keywords + variables (find_unused) next to
// layer violations (project_stats). Jump to each site or remove the dead
// definition in one click.
export default function CoveragePanel({ root, onJump, onRemove }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onRemove: (kind: string, name: string, relSource: string) => void;
}) {
  const [unused, setUnused] = useState<Unused[]>([]);
  const [viols, setViols] = useState<Viol[]>([]);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"unused" | "violations">("unused");
  const [filter, setFilter] = useState("");

  async function load() {
    if (!root) return;
    setErr("");
    try {
      const [u, s] = await Promise.all([api.findUnused(root), api.projectStats(root)]);
      setUnused(u ?? []);
      setViols((s?.violations ?? []) as Viol[]);
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }
  useEffect(() => { void load(); }, [root]);

  const f = filter.trim().toLowerCase();
  const shownU = useMemo(
    () => unused.filter((x) => !f || `${x.name} ${x.source}`.toLowerCase().includes(f)),
    [unused, f],
  );
  const shownV = useMemo(
    () => viols.filter((x) => !f || `${x.message} ${x.file}`.toLowerCase().includes(f)),
    [viols, f],
  );

  if (!root) return <div className="muted">Open a project to measure coverage.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <PieChart size={13} />
        <button onClick={() => setTab("unused")} style={{ fontWeight: tab === "unused" ? "bold" : undefined }}>Unused ({unused.length})</button>
        <button onClick={() => setTab("violations")} style={{ fontWeight: tab === "violations" ? "bold" : undefined }}>Violations ({viols.length})</button>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" style={{ width: 130 }} />
        <span style={{ flex: 1 }} />
        <button onClick={() => void load()} title="Refresh">↻</button>
      </div>
      {tab === "unused" && (
        <>
          {!shownU.length && <PanelEmpty id="coverage" tone="ok" title="No unused definitions — everything is referenced." />}
          {shownU.slice(0, 300).map((x, i) => (
            <div key={`${x.source}${x.name}${i}`} className="git-row" style={{ alignItems: "center" }}>
              <span className="pill" style={{ flex: "none" }}>{x.kind}</span>
              <span className="git-path" dir="auto" style={{ cursor: "pointer", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                onClick={() => onJump(joinRoot(root, x.source), x.line)} title={`${x.source}:${x.line}`}>
                {x.name}
              </span>
              <button onClick={() => onRemove(x.kind, x.name, x.source)} title="Delete this definition">Remove</button>
            </div>
          ))}
        </>
      )}
      {tab === "violations" && (
        <>
          {!shownV.length && <PanelEmpty id="coverage" tone="ok" title="No layer violations — layers are clean." />}
          {shownV.slice(0, 300).map((x, i) => (
            <div key={`${x.file}${x.line}${i}`} className="git-row" style={{ alignItems: "center" }}>
              <span className="git-path" dir="ltr" style={{ cursor: "pointer", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                onClick={() => onJump(joinRoot(root, x.file), x.line)} title={`${x.file}:${x.line}`}>
                {x.file}:{x.line}
              </span>
              <span dir="auto" style={{ fontSize: 12, flex: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x.message}>{x.message}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
