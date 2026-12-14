import { useEffect, useMemo, useState } from "react";
import { api, type ProjectTag } from "./api";
import { joinRoot } from "./paths";
import { Link2 } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

const REQ_RE = /^(REQ|JIRA|XRAY|TC|US|EPIC|STORY|T|BUG)[-_#:]?\d+$/i;

// Traceability: requirement-like tags (REQ-123, JIRA-45, …) mapped to the
// tests that carry them. Custom pattern box for teams with their own
// convention. Export CSV for audits / Xray-style reviews.
export default function TracePanel({ root, onJump }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const [tags, setTags] = useState<ProjectTag[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [pattern, setPattern] = useState("REQ,JIRA,XRAY,TC,US,EPIC,STORY");
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.projectTags(root).then(setTags).catch((e) => setErr(String(e)));
  }, [root]);

  const prefixes = useMemo(
    () => pattern.split(/[,\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean),
    [pattern],
  );
  const isReq = (tag: string) => {
    const t = tag.trim();
    if (REQ_RE.test(t)) return true;
    const up = t.toUpperCase();
    return prefixes.some((p) => up === p || up.startsWith(`${p}-`) || up.startsWith(`${p}_`) || up.startsWith(`${p}#`) || up.startsWith(`${p}:`));
  };

  const reqs = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return tags.filter((x) => isReq(x.tag)).filter((x) => !f || x.tag.toLowerCase().includes(f))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tags, filter, prefixes]);
  const otherCount = tags.filter((x) => !isReq(x.tag)).length;

  function exportCsv() {
    const rows = ["requirement,tests,files"];
    for (const r of reqs) {
      const files = r.files.map((x) => x.file).join("|");
      const tests = r.files.flatMap((x) => x.tests).join("|").replace(/"/g, '""');
      rows.push(`${r.tag},${r.count},"${tests} (${files})"`);
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "traceability.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  if (!root) return <div className="muted">Open a project to build the trace matrix.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Link2 size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter requirement…" style={{ flex: "0 1 150px", minWidth: 0, maxWidth: "100%" }} />
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} title="Requirement prefixes (comma separated)" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%", fontSize: 11 }} dir="ltr" />
        <span className="muted" style={{ fontSize: 12 }}>{reqs.length} req(s) · {otherCount} other tags</span>
        <span style={{ flex: 1 }} />
        <button onClick={exportCsv} disabled={!reqs.length} title="Download requirement → tests CSV">CSV</button>
        <button onClick={() => { if (root) api.projectTags(root).then(setTags).catch((e) => setErr(String(e))); }} title="Refresh">↻</button>
      </div>
      {!reqs.length && <PanelEmpty id="trace" title="No requirement tags found." hint={<span>Tag tests like <span dir="ltr">[Tags]  REQ-123</span> and they appear here.</span>} />}
      {reqs.slice(0, 200).map((r) => (
        <div key={r.tag} className="panel-card">
          <div className="row wrap" style={{ alignItems: "center" }}>
            <button className="pill" dir="ltr" onClick={() => setOpen(open === r.tag ? null : r.tag)} title="Expand tests">
              {open === r.tag ? "▾ " : "▸ "}{r.tag}
            </button>
            <span className="pill ok">{r.count} test(s)</span>
          </div>
          {open === r.tag && (
            <div style={{ marginTop: 6, paddingInlineStart: 8 }}>
              {r.files.map((fl) => (
                <div key={fl.file} style={{ marginBottom: 4 }}>
                  <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 12 }}
                    onClick={() => onJump(joinRoot(root, fl.file), 1)} title={fl.file}>{fl.file}</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
                    {fl.tests.slice(0, 12).map((nm) => <span key={nm} className="pill" dir="auto" style={{ fontSize: 11 }}>{nm}</span>)}
                    {fl.tests.length > 12 && <span className="muted" style={{ fontSize: 11 }}>+{fl.tests.length - 12}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
