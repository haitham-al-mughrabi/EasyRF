import { useEffect, useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-shell";
import { api, type ReportSuite, type ReportTest, type RunRecord } from "./api";

function fmtMs(ms: number) {
  if (ms < 0) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function walk(suite: ReportSuite, out: { suite: string; test: ReportTest }[]) {
  for (const t of suite.tests) out.push({ suite: suite.name, test: t });
  for (const s of suite.suites) walk(s, out);
}

function subtreeHasFail(suite: ReportSuite): boolean {
  return suite.tests.some((t) => t.status !== "PASS") || suite.suites.some(subtreeHasFail);
}

function SuiteNode({ suite, depth, filter, search, failedOnly, onPick, picked }: {
  suite: ReportSuite; depth: number; filter: string; search: string; failedOnly: boolean;
  onPick: (t: ReportTest, suite: string) => void; picked?: string;
}) {
  const f = search.toLowerCase();
  const tests = suite.tests.filter(
    (t) =>
      (!failedOnly || t.status !== "PASS") &&
      (!f || t.name.toLowerCase().includes(f) || t.message.toLowerCase().includes(f))
  );
  const sub = suite.suites.map((s) => (
    <SuiteNode key={s.name} suite={s} depth={depth + 1} filter={filter} search={search} failedOnly={failedOnly} onPick={onPick} picked={picked} />
  ));
  const hasFail = subtreeHasFail(suite);
  if (!tests.length && !sub.some(Boolean)) return null;
  return (
    <details open={depth === 0 || hasFail} style={{ marginLeft: depth ? 10 : 0 }}>
      <summary className="tnode" title={suite.name}>
        📁 {suite.name || "(root)"} <span style={{ color: "var(--muted)" }}>({suite.tests.length})</span>
      </summary>
      <div style={{ borderLeft: "1px solid var(--border)", paddingLeft: 4 }}>
        {tests.map((t) => (
          <div key={`${t.name}`} className={`kwrow${picked === t.name ? " picked" : ""}`} onClick={() => onPick(t, suite.name)} title={`${t.status} · ${fmtMs(t.elapsed_ms)} — click for details`}>
            <span className={t.status === "PASS" ? "dot-pass" : "dot-fail"} />
            {" "}{t.name}
            <div className="src">{fmtMs(t.elapsed_ms)}{t.tags.length ? ` · ${t.tags.join(", ")}` : ""}</div>
          </div>
        ))}
        {sub}
      </div>
    </details>
  );
}

export default function Results({ root, onRerun, onRerunFailed }: {
  root: string;
  onRerun: (r: RunRecord) => void;
  onRerunFailed: (xml: string, r: RunRecord) => void;
}) {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [xml, setXml] = useState("");
  const [tree, setTree] = useState<ReportSuite | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [failedOnly, setFailedOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<{ suite: string; test: ReportTest } | null>(null);
  const [err, setErr] = useState("");

  async function refresh() {
    setErr("");
    try {
      const r = await api.listRuns(root);
      setRuns(r);
      const latest = r[0]?.output_xml || `${root}/Results/Reports/output.xml`;
      load(latest);
    } catch (e: any) {
      setErr(String(e));
    }
  }

  async function load(path: string) {
    setErr("");
    setPicked(null);
    setXml(path);
    try {
      const t = await api.reportTree(path);
      setTree(t.root);
      setTruncated(t.truncated);
    } catch (e: any) {
      setTree(null);
      setErr(`${path}: ${e}`);
    }
  }

  useEffect(() => {
    if (root) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const flat = useMemo(() => {
    const out: { suite: string; test: ReportTest }[] = [];
    if (tree) walk(tree, out);
    return out;
  }, [tree]);
  const passed = flat.filter((x) => x.test.status === "PASS").length;
  const failed = flat.filter((x) => x.test.status !== "PASS").length;
  const [copied, setCopied] = useState(false);

  async function copySummary() {
    if (!tree) return;
    const failedList = flat.filter((x) => x.test.status !== "PASS");
    const lines = [
      `# Test run — ${new Date().toLocaleString()}`,
      ``,
      `- Passed: ${passed}`,
      `- Failed: ${failed}`,
      `- Total: ${flat.length}`,
    ];
    if (failedList.length) {
      lines.push("", "## Failed");
      for (const f of failedList.slice(0, 50)) lines.push(`- ${f.test.name} (${f.suite})`);
      if (failedList.length > 50) lines.push(`- …and ${failedList.length - 50} more`);
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e: any) {
      prompt("Run summary:", lines.join("\n"));
    }
  }

  const logHtml = xml.replace(/output\.xml$/, "log.html");

  return (
    <div className="results-layout">
      <div className="runs-col">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong>Run history</strong>
          <button onClick={refresh} title="Reload history">↻</button>
        </div>
        {!runs.length && <div className="muted">No recorded runs yet — run a suite and it lands here.</div>}
        {runs.map((r) => (
          <div key={`${r.ts}${r.code}`} className={`kwrow${xml === r.output_xml ? " picked" : ""}`} onClick={() => load(r.output_xml)} title={r.output_xml}>
            <span className={r.failed ? "dot-fail" : "dot-pass"} /> {new Date(r.ts * 1000).toLocaleString()}
            <span style={{ marginLeft: 6, display: "inline-flex", gap: 4, opacity: 0.85 }}>
              <span title="Re-run these suites with the same variables" style={{ cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); onRerun(r); }}>↻</span>
              {r.failed > 0 && (
                <span title={`Re-run only the ${r.failed} failed test(s)`} style={{ cursor: "pointer" }}
                  onClick={(e) => { e.stopPropagation(); onRerunFailed(r.output_xml, r); }}>▶✗</span>
              )}
            </span>
            <div className="src">✓{r.passed} ✗{r.failed} · {r.suites.join(", ") || "suites"} · exit {r.code}</div>
          </div>
        ))}
      </div>

      <div className="results-main">
        {!tree && !err && <div className="muted">Loading report…</div>}
        {err && <div style={{ color: "var(--red)" }}>{err}<div className="muted">Run a suite to produce Results/Reports/output.xml.</div></div>}
        {tree && (
          <>
            <div className="cards">
              <div className="card"><b style={{ color: "var(--green)" }}>{passed}</b>passed</div>
              <div className="card"><b style={{ color: failed ? "var(--red)" : "var(--muted)" }}>{failed}</b>failed</div>
              <div className="card"><b>{flat.length}</b>tests</div>
            </div>
            <div className="row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
              <button className={!failedOnly ? "active" : ""} onClick={() => setFailedOnly(false)}>All</button>
              <button className={failedOnly ? "active" : ""} onClick={() => setFailedOnly(true)}>Failed only</button>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="filter tests/messages…" style={{ flex: 1, minWidth: 140 }} />
              <button onClick={() => open(logHtml)} title="Open Robot log.html in browser">Open log.html</button>
                <button onClick={copySummary} title="Copy a markdown summary of this run">{copied ? "\u2713 copied" : "\u29c9 Copy summary"}</button>
            </div>
            {truncated && <div className="muted">Large report — showing first tests only.</div>}
            <SuiteNode suite={tree} depth={0} filter="" search={search} failedOnly={failedOnly}
              picked={picked?.test.name} onPick={(t, s) => setPicked({ suite: s, test: t })} />
            {picked && (
              <div className="detail-pane">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong>{picked.test.status === "PASS" ? "🟢" : "🔴"} {picked.test.name}</strong>
                  <button onClick={() => setPicked(null)}>✕</button>
                </div>
                <div className="src">{picked.suite} · {fmtMs(picked.test.elapsed_ms)}{picked.test.tags.length ? ` · tags: ${picked.test.tags.join(", ")}` : ""}</div>
                {picked.test.doc && <div style={{ marginTop: 4 }}>{picked.test.doc}</div>}
                {picked.test.message ? (
                  <pre className="log" style={{ marginTop: 6 }}>{picked.test.message}</pre>
                ) : (
                  <div className="muted">No failure message.</div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
