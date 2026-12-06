import { useEffect, useMemo, useState } from "react";
import { api, type ReportSuite, type ReportTest, type RunRecord } from "./api";
import { AlertTriangle, CircleDot, Eye, FileText, X } from "lucide-react";

import { useT } from "./i18n";
import { copyFallback } from "./dialog";
import { formatDateTime } from "./format";

function fmtMs(ms: number) {
  if (ms < 0) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function fmtDur(secs: number) {
  if (!secs || secs < 0) return "";
  if (secs < 60) return `${secs.toFixed(secs < 10 ? 1 : 0)}s`;
  const m = Math.floor(secs / 60);
  const s = Math.round(secs % 60);
  return `${m}m${s}s`;
}

const isSkip = (t: ReportTest) => t.status === "SKIP";
const isFailStatus = (s: string) => s !== "PASS" && s !== "SKIP";
const isFail = (t: ReportTest) => isFailStatus(t.status);
const dotClass = (t: ReportTest) => (t.status === "PASS" ? "dot-pass" : isSkip(t) ? "dot-skip" : "dot-fail");

// Rebuild the SuiteNode row key for a test (suite name + index within suite).
function findKey(root: ReportSuite, suiteName: string, testName: string): string {
  const visit = (s: ReportSuite): string | null => {
    if (s.name === suiteName) {
      const i = s.tests.findIndex((t) => t.name === testName);
      if (i >= 0) return `${s.name}\n${testName}\n${i}`;
    }
    for (const sub of s.suites) {
      const k = visit(sub);
      if (k) return k;
    }
    return null;
  };
  return visit(root) ?? `${suiteName}\n${testName}\n0`;
}

function subtreeCounts(suite: ReportSuite): { pass: number; fail: number; skip: number } {
  const c = { pass: 0, fail: 0, skip: 0 };
  for (const t of suite.tests) {
    if (t.status === "PASS") c.pass++;
    else if (isSkip(t)) c.skip++;
    else c.fail++;
  }
  for (const s of suite.suites) {
    const k = subtreeCounts(s);
    c.pass += k.pass;
    c.fail += k.fail;
    c.skip += k.skip;
  }
  return c;
}

function walk(suite: ReportSuite, out: { suite: string; test: ReportTest }[]) {
  for (const t of suite.tests) out.push({ suite: suite.name, test: t });
  for (const s of suite.suites) walk(s, out);
}

function subtreeHasFail(suite: ReportSuite): boolean {
  return suite.tests.some(isFail) || suite.suites.some(subtreeHasFail);
}

function SuiteNode({ suite, depth, filter, search, failedOnly, showSkipped, tag, onPick, picked, onRerunSuite }: {
  suite: ReportSuite; depth: number; filter: string; search: string; failedOnly: boolean; showSkipped: boolean; tag: string;
  onPick: (t: ReportTest, suite: string, key: string) => void; picked?: string;
  onRerunSuite: (suite: string) => void;
}) {
  const { t } = useT();
  const f = search.toLowerCase();
  const tests = suite.tests.filter(
    (t) =>
      (!failedOnly || isFail(t)) &&
      (showSkipped || !isSkip(t)) &&
      (!tag || t.tags.includes(tag)) &&
      (!f || t.name.toLowerCase().includes(f) || t.message.toLowerCase().includes(f))
  );
  const sub = suite.suites.map((s) => (
    <SuiteNode key={s.name} suite={s} depth={depth + 1} filter={filter} search={search} failedOnly={failedOnly} showSkipped={showSkipped} tag={tag} onPick={onPick} picked={picked} onRerunSuite={onRerunSuite} />
  ));
  const hasFail = subtreeHasFail(suite);
  if (!tests.length && !sub.some(Boolean)) return null;
  const counts = subtreeCounts(suite);
  const parts: string[] = [];
  if (counts.pass) parts.push(`✓${counts.pass}`);
  if (counts.fail) parts.push(`✗${counts.fail}`);
  if (counts.skip) parts.push(`○${counts.skip}`);
  const countStr = parts.join(" ");
  return (
    <details open={depth === 0 || hasFail} style={{ marginInlineStart: depth ? 10 : 0 }}>
      <summary className="tnode" title={suite.name}>
        <FileText size={13} style={{ verticalAlign: "-2px" }} /> {suite.name || "(root)"} <span style={{ color: "var(--muted)" }}>({suite.tests.length}{countStr ? ` · ${countStr}` : ""})</span>
        {!!suite.name && (
          <span style={{ marginInlineStart: 6, opacity: 0.7, cursor: "pointer" }} title={t("tip.rerunSuite", { n: suite.name })}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRerunSuite(suite.name); }}>↻</span>
        )}
      </summary>
      <div style={{ borderInlineStart: "1px solid var(--border)", paddingInlineStart: 4 }}>
        {tests.map((t) => {
          // Index within the full suite (not the filtered view) so keys are
          // stable and match findKey.
          const key = `${suite.name}\n${t.name}\n${suite.tests.indexOf(t)}`;
          return (
            <div key={key} className={`kwrow${picked === key ? " picked" : ""}`} onClick={() => onPick(t, suite.name, key)} title={`${t.status} · ${fmtMs(t.elapsed_ms)} — click for details`}>
              <span className={dotClass(t)} />
              {" "}{t.name}
              <div className="src">{fmtMs(t.elapsed_ms)}{t.tags.length ? ` · ${t.tags.join(", ")}` : ""}</div>
            </div>
          );
        })}
        {sub}
      </div>
    </details>
  );
}

export default function Results({ root, refreshKey, onRerun, onRerunFailed, onRerunSuite, onViewFile, onOpenRun, onError }: {
  root: string;
  refreshKey?: number;
  onRerun: (r: RunRecord) => void;
  onRerunFailed: (xml: string, r: RunRecord) => void;
  onRerunSuite: (suite: string) => void;
  onViewFile?: (path: string) => void;
  onOpenRun?: () => void;
  onError?: (msg: string) => void;
}) {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [xml, setXml] = useState("");
  const [selectedRun, setSelectedRun] = useState<RunRecord | null>(null);
  // A recorded run whose output.xml is gone (e.g. the run crashed with a
  // non-zero exit before Robot wrote anything) — shown as info, not an I/O dump.
  const [missing, setMissing] = useState<{ xml: string; code?: number } | null>(null);
  const [runsMissing, setRunsMissing] = useState<string[]>([]);
  const [filesExist, setFilesExist] = useState<{ log: boolean; report: boolean }>({ log: false, report: false });
  const [busy, setBusy] = useState(false);
  const [tree, setTree] = useState<ReportSuite | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [failedOnly, setFailedOnly] = useState(false);
  const [hideSkipped, setHideSkipped] = useState(false);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<{ suite: string; test: ReportTest; key: string } | null>(null);
  const [tagFilter, setTagFilter] = useState("");
  const [diff, setDiff] = useState<{
    label: string; newlyFailed: { suite: string; test: ReportTest }[]; fixed: { suite: string; test: ReportTest }[];
    added: { suite: string; test: ReportTest }[]; removed: { suite: string; name: string }[];
  } | null>(null);
  const [err, setErr] = useState("");
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };

  async function refresh() {
    setErr("");
    setMissing(null);
    setBusy(true);
    try {
      const r = await api.listRuns(root);
      setRuns(r);
      if (!r.length) {
        setXml("");
        setTree(null);
        setSelectedRun(null);
        setFilesExist({ log: false, report: false });
        setRunsMissing([]);
        return;
      }
      // Prefer the newest run that actually produced an output file. A crashed
      // run (e.g. exit 252 on a bad suite path) is recorded without output.
      let exists: boolean[] = [];
      try {
        exists = await api.pathsExist(r.map((x) => x.output_xml));
      } catch {
        exists = r.map(() => true);
      }
      setRunsMissing(r.filter((_, i) => !exists[i]).map((x) => x.output_xml));
      const idx = exists.findIndex(Boolean);
      if (idx === -1) loadMissing(r[0]);
      else await load(r[idx].output_xml, r[idx]);
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  function loadMissing(run: RunRecord) {
    setPicked(null);
    setDiff(null);
    setTree(null);
    setTruncated(false);
    setXml(run.output_xml);
    setSelectedRun(run);
    setFilesExist({ log: false, report: false });
    setMissing({ xml: run.output_xml, code: run.code });
  }

  async function load(path: string, run?: RunRecord) {
    setErr("");
    setMissing(null);
    setPicked(null);
    setDiff(null);
    setXml(path);
    const rec = run ?? runs.find((x) => x.output_xml === path) ?? selectedRun;
    setSelectedRun(rec ?? null);
    const log = path.replace(/output\.xml$/, "log.html");
    const rep = path.replace(/output\.xml$/, "report.html");
    try {
      const [ex, exLog, exRep] = await api.pathsExist([path, log, rep]);
      setFilesExist({ log: !!exLog, report: !!exRep });
      if (!ex) {
        setTree(null);
        setMissing({ xml: path, code: rec?.code });
        setRunsMissing((m) => (m.includes(path) ? m : [...m, path]));
        return;
      }
      setRunsMissing((m) => m.filter((x) => x !== path));
    } catch {
      // Existence check unavailable — reportTree below surfaces real errors.
    }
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
  }, [root, refreshKey]);

  const flat = useMemo(() => {
    const out: { suite: string; test: ReportTest }[] = [];
    if (tree) walk(tree, out);
    return out;
  }, [tree]);
  const passed = flat.filter((x) => x.test.status === "PASS").length;
  const failed = flat.filter((x) => isFail(x.test)).length;
  const skipped = flat.filter((x) => isSkip(x.test)).length;
  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const x of flat) for (const tag of x.test.tags) s.add(tag);
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [flat]);
  const slowest = useMemo(() => [...flat].sort((a, b) => b.test.elapsed_ms - a.test.elapsed_ms).slice(0, 5), [flat]);
  const [copied, setCopied] = useState(false);

  function summaryLines() {
    if (!tree) return [];
    const failedList = flat.filter((x) => isFail(x.test));
    const lines = [
      `# Test run — ${formatDateTime(new Date(), prefs)}`,
      ``,
      `- Passed: ${passed}`,
      `- Failed: ${failed}`,
      `- Skipped: ${skipped}`,
      `- Total: ${flat.length}`,
    ];
    if (failedList.length) {
      lines.push("", "## Failed");
      for (const f of failedList.slice(0, 50)) lines.push(`- ${f.test.name} (${f.suite})`);
      if (failedList.length > 50) lines.push(`- …and ${failedList.length - 50} more`);
    }
    if (slowest.length) {
      lines.push("", "## Slowest");
      for (const s of slowest) lines.push(`- ${s.test.name} (${s.suite}) — ${fmtMs(s.test.elapsed_ms)}`);
    }
    return lines;
  }

  async function copySummary() {
    const lines = summaryLines();
    if (!lines.length) return;
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e: any) {
      void copyFallback(lines.join("\n"));
    }
  }

  function downloadSummary() {
    const lines = summaryLines();
    if (!lines.length) return;
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-summary-${new Date().toISOString().replace(/[:.]/g, "-")}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function compareWith(otherXml: string, label: string) {
    if (!tree) return;
    try {
      const other = await api.reportTree(otherXml);
      const curMap = new Map(flat.map((x) => [`${x.suite}\n${x.test.name}`, x]));
      const otherFlat: { suite: string; test: ReportTest }[] = [];
      walk(other.root, otherFlat);
      const otherMap = new Map(otherFlat.map((x) => [`${x.suite}\n${x.test.name}`, x.test.status]));
      const newlyFailed: typeof flat = [];
      const fixed: typeof flat = [];
      const added: typeof flat = [];
      const removed: { suite: string; name: string }[] = [];
      for (const x of flat) {
        const prev = otherMap.get(`${x.suite}\n${x.test.name}`);
        if (prev === undefined) added.push(x);
        else if (isFail(x.test) && !isFailStatus(prev)) newlyFailed.push(x);
        else if (!isFail(x.test) && isFailStatus(prev)) fixed.push(x);
      }
      for (const o of otherFlat) {
        if (!curMap.has(`${o.suite}\n${o.test.name}`)) removed.push({ suite: o.suite, name: o.test.name });
      }
      setDiff({ label, newlyFailed, fixed, added, removed });
    } catch (e: any) {
      setDiff(null);
      setErr(`${otherXml}: ${e}`);
    }
  }

  const logHtml = xml ? xml.replace(/output\.xml$/, "log.html") : "";
  const reportHtml = xml ? xml.replace(/output\.xml$/, "report.html") : "";

  return (
    <div className="results-layout">
      <div className="runs-col">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong>{t("results.history")}</strong>
          <button onClick={refresh} title={t("tip.reloadHistory")}>↻</button>
        </div>
        {!runs.length && <div className="muted">{t("results.empty")}</div>}
        {runs.length > 1 && (
          <div className="trend" title={t("results.trend")}>
            {runs.slice(0, 12).reverse().map((r) => {
              const total = r.passed + r.failed + r.skipped || 1;
              const pct = Math.round((100 * r.passed) / total);
              return (
                <span key={`${r.ts}${r.output_xml}`} className={`trend-bar${r.failed ? " bad" : ""}`}
                  style={{ height: `${Math.max(8, pct)}%` }}
                  title={`${formatDateTime(new Date(r.ts * 1000), prefs)} — ✓${r.passed} ✗${r.failed} ○${r.skipped}`} />
              );
            })}
          </div>
        )}
        {runs.map((r) => (
          <div key={`${r.ts}${r.code}`} className={`kwrow${xml === r.output_xml ? " picked" : ""}`} onClick={() => load(r.output_xml, r)} title={r.output_xml}>
            <span className={r.failed ? "dot-fail" : "dot-pass"} /> {runsMissing.includes(r.output_xml) && <span title={t("results.noOutputRow")}>⚠ </span>}{formatDateTime(new Date(r.ts * 1000), prefs)}
            <span style={{ marginInlineStart: 6, display: "inline-flex", gap: 4, opacity: 0.85 }}>
              <span title={t("tip.compareRun")} style={{ cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); compareWith(r.output_xml, formatDateTime(new Date(r.ts * 1000), prefs)); }}>⇄</span>
              <span title={t("tip.rerunSuites")} style={{ cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); onRerun(r); }}>↻</span>
              {r.failed > 0 && (
                <span title={t("tip.rerunFailed", { n: r.failed })} style={{ cursor: "pointer" }}
                  onClick={(e) => { e.stopPropagation(); onRerunFailed(r.output_xml, r); }}>▶✗</span>
              )}
            </span>
            <div className="src">✓{r.passed} ✗{r.failed}{r.skipped ? ` ○${r.skipped}` : ""}{r.elapsed_secs ? ` · ${fmtDur(r.elapsed_secs)}` : ""} · {r.suites.join(", ") || "suites"} · exit {r.code}</div>
          </div>
        ))}
      </div>

      <div className="results-main">
        {!tree && !err && !missing && busy && <div className="muted">{t("results.loading")}</div>}
        {!tree && !err && !missing && !busy && !runs.length && <div className="muted">{t("results.runToProduce")}</div>}
        {err && <div style={{ color: "var(--red)" }}>{err}<div className="muted">{t("results.runToProduce")}</div></div>}
        {missing && !tree && !err && (
          <div className="results-missing">
            <div><strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><AlertTriangle size={13} /> {t("results.noOutput")}</strong></div>
            <div className="muted">{t("results.noOutputHint", { code: missing.code ?? "?" })}</div>
            <div className="src" dir="ltr">{missing.xml}</div>
            {onOpenRun && (
              <div className="row" style={{ marginTop: 8 }}>
                <button className="primary" onClick={onOpenRun}>{t("results.openRunTab")}</button>
              </div>
            )}
          </div>
        )}
        {tree && (
          <>
            <div className="cards">
              <div className="card"><b style={{ color: "var(--green)" }}>{passed}</b>{t("results.passed")}</div>
              <div className="card"><b style={{ color: failed ? "var(--red)" : "var(--muted)" }}>{failed}</b>{t("results.failed")}</div>
              <div className="card"><b style={{ color: skipped ? "var(--yellow)" : "var(--muted)" }}>{skipped}</b>{t("results.skipped")}</div>
              <div className="card"><b>{flat.length}</b>{t("results.tests")}</div>
            </div>
            <div className="row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
              <button className={!failedOnly ? "active" : ""} onClick={() => setFailedOnly(false)}>{t("results.all")}</button>
              <button className={failedOnly ? "active" : ""} onClick={() => setFailedOnly(true)}>{t("results.failedOnly")}</button>
              <button className={hideSkipped ? "active" : ""} onClick={() => setHideSkipped(!hideSkipped)} title={t("results.hideSkipped")}>{t("results.hideSkippedBtn")}</button>
              {allTags.length > 0 && (
                <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} title={t("results.tagFilter")}>
                  <option value="">{t("results.tagAll")}</option>
                  {allTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                </select>
              )}
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("results.filter")} style={{ flex: 1, minWidth: 140 }} />
              {filesExist.report && <button onClick={() => onViewFile?.(reportHtml)} title={reportHtml}><Eye size={13} /> {t("results.viewReport")}</button>}
              {filesExist.log && <button onClick={() => onViewFile?.(logHtml)} title={logHtml}><Eye size={13} /> {t("results.viewLog")}</button>}
              <button onClick={() => { void api.openPath(logHtml).catch((e: any) => onError?.(String(e?.message ?? e))); }} disabled={!filesExist.log} title={t("results.openLog")}>{t("results.openLog")}</button>
                <button onClick={copySummary} title={t("results.copySummary")}>{copied ? t("results.copied") : t("results.copySummaryBtn")}</button>
              <button onClick={downloadSummary} title={t("results.downloadSummary")}>⤓ .md</button>
            </div>
            {truncated && <div className="muted">{t("results.truncated")}</div>}
            {diff && (
              <div className="diff-pane">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong>{t("results.diffVs", { n: diff.label })}</strong>
                  <button onClick={() => setDiff(null)}><X size={13} /></button>
                </div>
                {!diff.newlyFailed.length && !diff.fixed.length && !diff.added.length && !diff.removed.length && (
                  <div className="muted">{t("results.diffClean")}</div>
                )}
                {diff.newlyFailed.length > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}><CircleDot size={13} style={{ color: "var(--red)" }} /> {t("results.diffNewFail", { n: diff.newlyFailed.length })}
                    {diff.newlyFailed.map((x) => (
                      <div key={`nf${x.suite}${x.test.name}`} className="tnode" style={{ cursor: "pointer" }}
                        onClick={() => tree && setPicked({ suite: x.suite, test: x.test, key: findKey(tree, x.suite, x.test.name) })}>
                        {x.test.name} <span className="muted">({x.suite})</span>
                      </div>
                    ))}
                  </div>
                )}
                {diff.fixed.length > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}><CircleDot size={13} style={{ color: "var(--green)" }} /> {t("results.diffFixed", { n: diff.fixed.length })}
                    {diff.fixed.map((x) => (
                      <div key={`fx${x.suite}${x.test.name}`} className="tnode" style={{ cursor: "pointer" }}
                        onClick={() => tree && setPicked({ suite: x.suite, test: x.test, key: findKey(tree, x.suite, x.test.name) })}>
                        {x.test.name} <span className="muted">({x.suite})</span>
                      </div>
                    ))}
                  </div>
                )}
                {(diff.added.length > 0 || diff.removed.length > 0) && (
                  <div className="muted">
                    {diff.added.length > 0 && <div>+ {t("results.diffAdded", { n: diff.added.length })}: {diff.added.slice(0, 10).map((x) => x.test.name).join(", ")}{diff.added.length > 10 ? "…" : ""}</div>}
                    {diff.removed.length > 0 && <div>− {t("results.diffRemoved", { n: diff.removed.length })}: {diff.removed.slice(0, 10).map((x) => x.name).join(", ")}{diff.removed.length > 10 ? "…" : ""}</div>}
                  </div>
                )}
              </div>
            )}
            {slowest.length > 0 && !failedOnly && !search && !tagFilter && (
              <div className="slowest">
                <span className="muted">{t("results.slowest")}:</span>{" "}
                {slowest.map((s) => (
                  <button key={`${s.suite}${s.test.name}`} className="pill" style={{ cursor: "pointer" }}
                    title={`${s.suite} — ${t("results.clickToView")}`}
                    onClick={() => tree && setPicked({ suite: s.suite, test: s.test, key: findKey(tree, s.suite, s.test.name) })}>
                    {s.test.name} · {fmtMs(s.test.elapsed_ms)}
                  </button>
                ))}
              </div>
            )}
            <SuiteNode suite={tree} depth={0} filter="" search={search} failedOnly={failedOnly} showSkipped={!hideSkipped} tag={tagFilter}
              picked={picked?.key} onPick={(t, s, key) => setPicked({ suite: s, test: t, key })} onRerunSuite={onRerunSuite} />
            {picked && (
              <div className="detail-pane">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><CircleDot size={14} style={{ color: picked.test.status === "PASS" ? "var(--green)" : isSkip(picked.test) ? "var(--yellow)" : "var(--red)" }} /> {picked.test.name}</strong>
                  <button onClick={() => setPicked(null)}><X size={13} /></button>
                </div>
                <div className="src">{picked.suite} · {picked.test.status} · {fmtMs(picked.test.elapsed_ms)}{picked.test.tags.length ? ` · tags: ${picked.test.tags.join(", ")}` : ""}</div>
                {picked.test.doc && <div style={{ marginTop: 4 }}>{picked.test.doc}</div>}
                {picked.test.message ? (
                  <pre className="log" style={{ marginTop: 6 }}>{picked.test.message}</pre>
                ) : isSkip(picked.test) ? (
                  <div className="muted">{t("results.skipNoReason")}</div>
                ) : (
                  <div className="muted">{t("results.noFailure")}</div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
