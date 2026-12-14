import { useEffect, useMemo, useState } from "react";
import { api, type RunRecord } from "./api";
import { History, RotateCw } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

function fmtDur(s: number) {
  if (!s || s < 0) return "—";
  if (s < 60) return `${s.toFixed(s < 10 ? 1 : 0)}s`;
  return `${Math.floor(s / 60)}m${Math.round(s % 60)}s`;
}

// History: every recorded run (list_runs), newest first. Rerun it, open
// its output.xml, or tick two runs to diff pass/fail counts.
export default function HistoryPanel({ root, onRerun, onView }: {
  root: string;
  onRerun: (rec: RunRecord) => void;
  onView: (outputXml: string) => void;
}) {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [pick, setPick] = useState<number[]>([]);

  async function load() {
    if (!root) return;
    setErr("");
    try {
      setRuns(await api.listRuns(root));
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }
  useEffect(() => { void load(); }, [root]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? runs.filter((r) => `${r.suites.join(" ")} ${r.vars.join(" ")}`.toLowerCase().includes(f)) : runs;
  }, [runs, filter]);

  const cmp = pick.length === 2 ? pick.map((i) => runs[i]).filter(Boolean) : [];
  const delta = cmp.length === 2 && cmp[0] && cmp[1]
    ? { passed: cmp[0].passed - cmp[1].passed, failed: cmp[0].failed - cmp[1].failed }
    : null;

  if (!root) return <div className="muted">Open a project to see run history.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <History size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter suites / vars…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <span className="muted" style={{ fontSize: 12 }}>{runs.length} run(s)</span>
        <span style={{ flex: 1 }} />
        <button onClick={() => void load()} title="Reload history"><RotateCw size={12} /></button>
      </div>
      {delta && cmp[0] && cmp[1] && (
        <div className="panel-card" style={{ fontSize: 12 }}>
          Δ new − old: passed <b style={{ color: delta.passed >= 0 ? "var(--green)" : "var(--red)" }}>{delta.passed >= 0 ? "+" : ""}{delta.passed}</b>
          {" · "}failed <b style={{ color: delta.failed <= 0 ? "var(--green)" : "var(--red)" }}>{delta.failed >= 0 ? "+" : ""}{delta.failed}</b>
          <button style={{ marginInlineStart: 8 }} onClick={() => setPick([])}>clear</button>
        </div>
      )}
      {!shown.length && <PanelEmpty id="history" title="No recorded runs yet — run a suite and it lands here." />}
      {shown.slice(0, 100).map((r, i) => {
        const ok = r.failed === 0 && r.code === 0;
        return (
          <div key={`${r.ts}-${i}`} className="panel-card" style={{ minWidth: 0, maxWidth: "100%" }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              <input type="checkbox" checked={pick.includes(i)} title="Tick two runs to compare"
                onChange={() => setPick((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(-2)))} />
              <span className="pill" style={ok ? { background: "var(--green-soft)", color: "var(--green)" } : { background: "var(--red-soft)", color: "var(--red)" }}>
                {ok ? "✓" : "✗"} {r.passed}/{r.failed}{r.skipped ? `/${r.skipped}` : ""}
              </span>
              <b dir="ltr" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: "1 1 auto", minWidth: 0 }} title={(r.suites ?? []).join(", ")}>
                {(r.suites ?? []).join(", ") || "suites"}
              </b>
              <span className="muted" style={{ fontSize: 11, flex: "none" }}>{fmtDur(r.elapsed_secs)}</span>
            </div>
            <div className="muted" style={{ fontSize: 11, overflowWrap: "break-word" }}>{new Date(r.ts * 1000).toLocaleString()} · exit {r.code} · {r.log_level}</div>
            <div className="row wrap" style={{ marginTop: 4 }}>
              <button onClick={() => onRerun(r)} title="Re-run these suites with the same variables">▶ Rerun</button>
              <button onClick={() => onView(r.output_xml)} title={r.output_xml}>View output.xml</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
