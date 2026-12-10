import { useEffect, useMemo, useState } from "react";
import { api, type ReportSuite, type ReportTest, type RunRecord } from "./api";
import {
  AlertTriangle,
  ArrowLeftRight,
  CircleCheck,
  CircleDot,
  CircleMinus,
  CircleX,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  Gauge,
  Hourglass,
  ListChecks,
  Play,
  RotateCw,
  Search,
  Tags,
  Timer,
  X,
} from "lucide-react";

import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { copyFallback } from "./dialog";
import { formatDateTime } from "./format";
import { normalizeFailure, clusterFailures, buildTimeline } from "./qualityLogic";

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
          <span style={{ marginInlineStart: 6, opacity: 0.7, cursor: "pointer", display: "inline-flex", verticalAlign: "-2px" }} title={t("tip.rerunSuite", { n: suite.name })}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRerunSuite(suite.name); }}><RotateCw size={12} /></span>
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

type ResultsTab = "tests" | "summary" | "compare" | "failures" | "timeline";

export default function Results({ root, refreshKey, onRerun, onRerunFailed, onRerunSuite, onRerunTests, onViewFile, onOpenRun, onError }: {
  root: string;
  refreshKey?: number;
  onRerun: (r: RunRecord) => void;
  onRerunFailed: (xml: string, r: RunRecord) => void;
  onRerunTests?: (tests: string[], suites: string[]) => void;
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
  const [tab, setTab] = useState<ResultsTab>("tests");
  const [diff, setDiff] = useState<{
    label: string; newlyFailed: { suite: string; test: ReportTest }[]; fixed: { suite: string; test: ReportTest }[];
    added: { suite: string; test: ReportTest }[]; removed: { suite: string; name: string }[];
  } | null>(null);
  const [err, setErr] = useState("");
  const [quar, setQuar] = useState<string[]>(() => {
    try { const p = JSON.parse(localStorage.getItem("easyrf.quarantine.v1") || "[]"); return Array.isArray(p) ? p.filter((x) => typeof x === "string").slice(0, 500) : []; }
    catch { return []; }
  });
  function toggleQuar(name: string) {
    setQuar((prev) => {
      const next = prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name].slice(0, 500);
      try { localStorage.setItem("easyrf.quarantine.v1", JSON.stringify(next)); } catch { }
      return next;
    });
  }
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
  const failureClusters: { key: string; sample: string; items: { suite: string; test: ReportTest }[] }[] = useMemo(() => clusterFailures(flat as any) as any, [flat]);
  const timeline: { sorted: { suite: string; test: ReportTest }[]; total: number; avg: number; bySuite: [string, { count: number; ms: number; fail: number }][] } = useMemo(() => buildTimeline(flat as any) as any, [flat]);
  const tagStats = useMemo(() => {
    const m = new Map<string, { pass: number; fail: number; skip: number }>();
    for (const x of flat) {
      for (const tag of x.test.tags) {
        let e = m.get(tag);
        if (!e) {
          e = { pass: 0, fail: 0, skip: 0 };
          m.set(tag, e);
        }
        if (x.test.status === "PASS") e.pass++;
        else if (isSkip(x.test)) e.skip++;
        else e.fail++;
      }
    }
    return [...m.entries()].sort((a, b) => (b[1].pass + b[1].fail + b[1].skip) - (a[1].pass + a[1].fail + a[1].skip));
  }, [flat]);
  const visibleCount = useMemo(() => {
    const f = search.toLowerCase();
    return flat.filter(
      (x) =>
        (!failedOnly || isFail(x.test)) &&
        (!hideSkipped || !isSkip(x.test)) &&
        (!tagFilter || x.test.tags.includes(tagFilter)) &&
        (!f || x.test.name.toLowerCase().includes(f) || x.test.message.toLowerCase().includes(f))
    ).length;
  }, [flat, failedOnly, hideSkipped, tagFilter, search]);
  const passPct = flat.length ? Math.round((100 * passed) / flat.length) : 0;
  const runDuration = selectedRun?.elapsed_secs
    ? fmtDur(selectedRun.elapsed_secs)
    : flat.length
      ? fmtMs(flat.reduce((a, x) => a + x.test.elapsed_ms, 0))
      : "—";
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

  // JUnit XML export of the loaded report (CI / Xray / Jenkins friendly).
  function downloadJUnit() {
    if (!tree) return;
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const cases = flat.map((x) => {
      const secs = (x.test.elapsed_ms / 1000).toFixed(3);
      const head = `    <testcase classname="${esc(x.suite)}" name="${esc(x.test.name)}" time="${secs}">`;
      if (isSkip(x.test)) return `${head}<skipped message="${esc(x.test.message.split("\n")[0] ?? "")}" /></testcase>`;
      if (isFail(x.test)) return `${head}<failure message="${esc(x.test.message.split("\n")[0] ?? "failed")}">${esc(x.test.message)}</failure></testcase>`;
      return `${head}</testcase>`;
    });
    const total = flat.length;
    const fails = flat.filter((x) => isFail(x.test)).length;
    const skips = flat.filter((x) => isSkip(x.test)).length;
    const doc = `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="EasyRF" tests="${total}" failures="${fails}" skipped="${skips}">\n${cases.join("\n")}\n</testsuite>`;
    const blob = new Blob([doc], { type: "text/xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-junit-${new Date().toISOString().replace(/[:.]/g, "-")}.xml`;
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
      setTab("compare");
    } catch (e: any) {
      setDiff(null);
      setErr(`${otherXml}: ${e}`);
    }
  }

  function viewTest(suite: string, test: ReportTest) {
    if (!tree) return;
    setPicked({ suite, test, key: findKey(tree, suite, test.name) });
    setTab("tests");
  }

  function clearFilters() {
    setFailedOnly(false);
    setHideSkipped(false);
    setTagFilter("");
    setSearch("");
  }

  const logHtml = xml ? xml.replace(/output\.xml$/, "log.html") : "";
  const reportHtml = xml ? xml.replace(/output\.xml$/, "report.html") : "";
  const runLabel = (r: RunRecord) => formatDateTime(new Date(r.ts * 1000), prefs);
  const diffCount = diff ? diff.newlyFailed.length + diff.fixed.length + diff.added.length + diff.removed.length : 0;

  return (
    <div className="results-layout">
      <div className="runs-col">
        <div className="row res-history-head">
          <strong>{t("results.history")}</strong>
          <button className="icon-btn" onClick={refresh} title={t("tip.reloadHistory")} aria-label={t("tip.reloadHistory")}>
            <RotateCw size={13} />
          </button>
        </div>
        {!runs.length && !busy && <PanelEmpty id="results" title={t("results.empty")} />}
        {busy && !runs.length && <div className="muted">{t("results.loading")}</div>}
        {runs.length > 1 && (
          <div className="trend" title={t("results.trend")}>
            {runs.slice(0, 12).reverse().map((r) => {
              const total = r.passed + r.failed + r.skipped || 1;
              const pct = Math.round((100 * r.passed) / total);
              return (
                <span
                  key={`${r.ts}${r.output_xml}`}
                  role="button"
                  tabIndex={0}
                  className={`trend-bar${r.failed ? " bad" : ""}${xml === r.output_xml ? " sel" : ""}`}
                  style={{ height: `${Math.max(8, pct)}%`, cursor: "pointer" }}
                  title={`${runLabel(r)} — ✓${r.passed} ✗${r.failed} ○${r.skipped} · ${t("results.clickToView")}`}
                  onClick={() => void load(r.output_xml, r)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void load(r.output_xml, r);
                    }
                  }}
                />
              );
            })}
          </div>
        )}
        {runs.map((r) => {
          const total = r.passed + r.failed + r.skipped;
          const pct = (v: number) => (total ? (100 * v) / total : 0);
          const isMissing = runsMissing.includes(r.output_xml);
          return (
            <div
              key={`${r.ts}${r.code}`}
              className={`run-card${xml === r.output_xml ? " picked" : ""}`}
              onClick={() => void load(r.output_xml, r)}
              title={r.output_xml}
            >
              <div className="run-card-top">
                <span className={r.failed ? "dot-fail" : "dot-pass"} />
                <b>{runLabel(r)}</b>
                <span className="run-card-actions">
                  <span
                    title={t("tip.compareRun")}
                    onClick={(e) => { e.stopPropagation(); void compareWith(r.output_xml, runLabel(r)); }}
                  >
                    <ArrowLeftRight size={12} />
                  </span>
                  <span
                    title={t("tip.rerunSuites")}
                    onClick={(e) => { e.stopPropagation(); onRerun(r); }}
                  >
                    <RotateCw size={12} />
                  </span>
                  {r.failed > 0 && (
                    <span
                      title={t("tip.rerunFailed", { n: r.failed })}
                      onClick={(e) => { e.stopPropagation(); onRerunFailed(r.output_xml, r); }}
                    >
                      <Play size={12} />
                    </span>
                  )}
                </span>
              </div>
              <div className="segbar run-card-bar" aria-hidden>
                <i className="seg-pass" style={{ width: `${pct(r.passed)}%` }} />
                <i className="seg-fail" style={{ width: `${pct(r.failed)}%` }} />
                <i className="seg-skip" style={{ width: `${pct(r.skipped)}%` }} />
              </div>
              <div className="src">
                ✓{r.passed} ✗{r.failed}{r.skipped ? ` ○${r.skipped}` : ""}{r.elapsed_secs ? ` · ${fmtDur(r.elapsed_secs)}` : ""} · {r.suites.join(", ") || "suites"} · exit {r.code}
              </div>
              {isMissing && <div className="run-card-warn">⚠ {t("results.noOutputRow")}</div>}
            </div>
          );
        })}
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
            <div className="res-head">
              <span className={failed ? "dot-fail" : "dot-pass"} aria-hidden />
              <div className="res-head-tx">
                <b>{selectedRun ? runLabel(selectedRun) : xml.split("/").slice(-2).join("/")}</b>
                <span className="muted">
                  {(selectedRun?.suites.join(", ") || "")}{(selectedRun?.suites.length ? " · " : "")}{t("results.tests")}: {flat.length}{selectedRun ? ` · exit ${selectedRun.code}` : ""}
                </span>
              </div>
              <span className={`res-pill${failed ? " bad" : " ok"}`}>
                {failed ? `✗ ${failed} ${t("results.failed")}` : `✓ ${passed} ${t("results.passed")}`}
              </span>
              <span className="res-head-actions">
                {filesExist.report && <button onClick={() => onViewFile?.(reportHtml)} title={reportHtml}><Eye size={13} /> {t("results.viewReport")}</button>}
                {filesExist.log && <button onClick={() => onViewFile?.(logHtml)} title={logHtml}><Eye size={13} /> {t("results.viewLog")}</button>}
                <button
                  onClick={() => { void api.openPath(logHtml).catch((e: any) => onError?.(String(e?.message ?? e))); }}
                  disabled={!filesExist.log}
                  title={t("results.openLog")}
                >
                  <ExternalLink size={13} /> {t("results.openLog")}
                </button>
              </span>
            </div>

            <div className="res-tabs" role="tablist">
              <button
                role="tab"
                aria-selected={tab === "tests"}
                className={`res-tab${tab === "tests" ? " active" : ""}`}
                onClick={() => setTab("tests")}
              >
                <ListChecks size={14} /> {t("results.tabTests")} <span className="res-tab-n">{flat.length}</span>
              </button>
              <button
                role="tab"
                aria-selected={tab === "failures"}
                className={`res-tab${tab === "failures" ? " active" : ""}`}
                onClick={() => setTab("failures")}
              >
                <CircleX size={14} /> {t("results.tabFailures")} {failed > 0 && <span className="res-tab-n">{failureClusters.length}</span>}
              </button>
              <button
                role="tab"
                aria-selected={tab === "timeline"}
                className={`res-tab${tab === "timeline" ? " active" : ""}`}
                onClick={() => setTab("timeline")}
              >
                <Hourglass size={14} /> {t("results.tabTimeline")}
              </button>
              <button
                role="tab"
                aria-selected={tab === "summary"}
                className={`res-tab${tab === "summary" ? " active" : ""}`}
                onClick={() => setTab("summary")}
              >
                <Gauge size={14} /> {t("results.tabSummary")}
              </button>
              <button
                role="tab"
                aria-selected={tab === "compare"}
                className={`res-tab${tab === "compare" ? " active" : ""}`}
                onClick={() => setTab("compare")}
              >
                <ArrowLeftRight size={14} /> {t("results.tabCompare")}
                {diff && diffCount > 0 && <span className="res-tab-dot" />}
              </button>
            </div>

            <div className="res-tabbody">
              {tab === "tests" && (
                <>
                  <div className="res-tools">
                    <span className="seg" role="group" aria-label={t("results.filter")}>
                      <button className={!failedOnly ? "on" : ""} onClick={() => setFailedOnly(false)}>{t("results.all")}</button>
                      <button className={failedOnly ? "on" : ""} onClick={() => setFailedOnly(true)}>{t("results.failedOnly")}</button>
                    </span>
                    <button
                      className={hideSkipped ? "active" : ""}
                      onClick={() => setHideSkipped(!hideSkipped)}
                      title={t("results.hideSkipped")}
                    >
                      {t("results.hideSkippedBtn")}
                    </button>
                    {allTags.length > 0 && (
                      <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} title={t("results.tagFilter")}>
                        <option value="">{t("results.tagAll")}</option>
                        {allTags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
                      </select>
                    )}
                    <span className="res-search">
                      <Search size={13} aria-hidden />
                      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("results.filter")} aria-label={t("results.filter")} />
                    </span>
                  </div>
                  {truncated && <div className="muted" style={{ marginBottom: 6 }}>{t("results.truncated")}</div>}
                  {visibleCount === 0 ? (
                    <div className="res-empty">
                      <Search size={18} aria-hidden />
                      <div>{t("results.noTestsMatch")}</div>
                      <button onClick={clearFilters}>{t("results.clearFilters")}</button>
                    </div>
                  ) : (
                    <SuiteNode suite={tree} depth={0} filter="" search={search} failedOnly={failedOnly} showSkipped={!hideSkipped} tag={tagFilter}
                      picked={picked?.key} onPick={(t, s, key) => setPicked({ suite: s, test: t, key })} onRerunSuite={onRerunSuite} />
                  )}
                  {picked && (
                    <div className="res-detail">
                      <div className="res-detail-head">
                        <CircleDot
                          size={14}
                          style={{ color: picked.test.status === "PASS" ? "var(--green)" : isSkip(picked.test) ? "var(--yellow)" : "var(--red)" }}
                        />
                        <b>{picked.test.name}</b>
                        <span className={`res-pill sm${isFail(picked.test) ? " bad" : picked.test.status === "PASS" ? " ok" : " warn"}`}>
                          {picked.test.status}
                        </span>
                        <span style={{ flex: 1 }} />
                        <button className="icon-btn" onClick={() => setPicked(null)} aria-label={t("common.close")}>
                          <X size={13} />
                        </button>
                      </div>
                      <div className="src">
                        {picked.suite} · {fmtMs(picked.test.elapsed_ms)}{picked.test.tags.length ? ` · tags: ${picked.test.tags.join(", ")}` : ""}
                      </div>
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

              {tab === "summary" && (
                <>
                  <div className="res-cards">
                    <div className="res-card ok">
                      <span className="res-card-ic"><CircleCheck size={18} /></span>
                      <span className="res-card-tx"><b>{passed}</b><span>{t("results.passed")}</span></span>
                    </div>
                    <div className="res-card bad">
                      <span className="res-card-ic"><CircleX size={18} /></span>
                      <span className="res-card-tx"><b>{failed}</b><span>{t("results.failed")}</span></span>
                    </div>
                    <div className="res-card warn">
                      <span className="res-card-ic"><CircleMinus size={18} /></span>
                      <span className="res-card-tx"><b>{skipped}</b><span>{t("results.skipped")}</span></span>
                    </div>
                    <div className="res-card info">
                      <span className="res-card-ic"><FlaskConical size={18} /></span>
                      <span className="res-card-tx"><b>{flat.length}</b><span>{t("results.tests")}</span></span>
                    </div>
                  </div>

                  <div className="res-panel">
                    <div className="res-panel-h">
                      <span>{t("results.passRate")}</span>
                      <b className={failed ? "bad" : "ok"}>{passPct}%</b>
                    </div>
                    <div className="res-ratebar" role="progressbar" aria-valuenow={passPct} aria-valuemin={0} aria-valuemax={100}>
                      <i style={{ width: `${passPct}%` }} className={failed ? "bad" : ""} />
                    </div>
                    <div className="res-meta">
                      <span><Timer size={13} /> {t("results.duration")}: <b>{runDuration}</b></span>
                    </div>
                  </div>

                  {slowest.length > 0 && (
                    <div className="res-panel">
                      <div className="res-panel-h">
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Hourglass size={13} /> {t("results.slowest")}
                        </span>
                      </div>
                      {slowest.map((s) => {
                        const max = slowest[0]?.test.elapsed_ms || 1;
                        return (
                          <button
                            key={`${s.suite}${s.test.name}`}
                            className="res-slowrow"
                            title={`${s.suite} — ${t("results.clickToView")}`}
                            onClick={() => viewTest(s.suite, s.test)}
                          >
                            <span className="res-slowname">{s.test.name}</span>
                            <span className="res-slowbar"><i style={{ width: `${Math.max(4, (100 * s.test.elapsed_ms) / max)}%` }} /></span>
                            <span className="res-slowtime">{fmtMs(s.test.elapsed_ms)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {tagStats.length > 0 && (
                    <div className="res-panel">
                      <div className="res-panel-h">
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Tags size={13} /> {t("results.tagsBreakdown")}
                        </span>
                      </div>
                      {tagStats.map(([tag, s]) => {
                        const total = s.pass + s.fail + s.skip;
                        return (
                          <button
                            key={tag}
                            className="res-tagrow"
                            title={`${tag} — ${t("results.clickToView")}`}
                            onClick={() => { setTagFilter(tag); setFailedOnly(false); setTab("tests"); }}
                          >
                            <span className="res-tag">{tag}</span>
                            <span className="segbar res-tagbar" aria-hidden>
                              <i className="seg-pass" style={{ width: `${(100 * s.pass) / total}%` }} />
                              <i className="seg-fail" style={{ width: `${(100 * s.fail) / total}%` }} />
                              <i className="seg-skip" style={{ width: `${(100 * s.skip) / total}%` }} />
                            </span>
                            <span className="muted res-tagcounts">✓{s.pass} ✗{s.fail}{s.skip ? ` ○${s.skip}` : ""}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="row" style={{ marginTop: 4 }}>
                    <button onClick={copySummary} title={t("results.copySummary")}>
                      {copied ? t("results.copied") : t("results.copySummaryBtn")}
                    </button>
                    <button onClick={downloadSummary} title={t("results.downloadSummary")}>
                      <Download size={13} /> .md
                    </button>
                    <button onClick={downloadJUnit} disabled={!tree || !flat.length} title="Download JUnit XML (CI / Xray / Jenkins)">
                      <Download size={13} /> JUnit
                    </button>
                    {root && (
                      <button onClick={() => { api.openPath(`${root}/Results/Reports`).catch((e: any) => onError?.(String(e?.message ?? e))); }} title="Open Results/Reports in file manager">
                        <ExternalLink size={13} /> Reports
                      </button>
                    )}
                  </div>
                </>
              )}

              {tab === "failures" && (
                <>
                  {failureClusters.length === 0 && (
                    <div className="res-empty">
                      <CircleCheck size={18} aria-hidden />
                      <div>{t("results.noFailures")}</div>
                    </div>
                  )}
                  {failureClusters.map((c, i) => (
                    <div key={c.key} className="res-panel">
                      <div className="res-panel-h">
                        <span title={c.sample}>#{i + 1} · {c.key} <span className="muted">×{c.items.length}</span></span>
                        <span className="row" style={{ gap: 4 }}>
                          {onRerunTests && (
                            <button
                              title={t("tip.rerunFailed", { n: c.items.length })}
                              onClick={() => {
                                const tests = [...new Set(c.items.map((x) => x.test.name))];
                                const suites = [...new Set((selectedRun?.suites?.length ? selectedRun.suites : c.items.map((x) => x.suite)))];
                                onRerunTests(tests, suites);
                              }}
                            >
                              <Play size={12} /> {t("results.rerunCluster")}
                            </button>
                          )}
                          <button
                            title={t("results.copyNames")}
                            onClick={() => {
                              const names = [...new Set(c.items.map((x) => x.test.name))].join("\n");
                              try { void navigator.clipboard.writeText(names); } catch { void copyFallback(names); }
                            }}
                          >
                            {t("results.copyNames")}
                          </button>
                        </span>
                      </div>
                      <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>{c.sample || t("results.noFailure")}</div>
                      <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 2 }}>
                        {c.items.slice(0, 12).map((x) => (
                          <div
                            key={`${x.suite}\n${x.test.name}`}
                            className="res-diffrow"
                            onClick={() => tree && viewTest(x.suite, x.test)}
                            title={`${x.suite} — ${x.test.message.split("\n")[0]?.slice(0, 200) ?? ""}`}
                            style={{ display: "flex", alignItems: "center", gap: 6 }}
                          >
                            <span style={{ flex: 1 }}>{x.test.name} <span className="muted">({x.suite} · {fmtMs(x.test.elapsed_ms)})</span></span>
                            <button
                              title={quar.includes(x.test.name) ? "Unquarantine (include in runs)" : "Quarantine (exclude from runs via Runner ⛔)"}
                              onClick={(e) => { e.stopPropagation(); toggleQuar(x.test.name); }}
                              style={{ opacity: quar.includes(x.test.name) ? 1 : 0.6, border: quar.includes(x.test.name) ? "1px solid var(--yellow)" : undefined }}
                            >
                              {quar.includes(x.test.name) ? "⛔" : "○"}
                            </button>
                          </div>
                        ))}
                        {c.items.length > 12 && <div className="muted" style={{ fontSize: 11 }}>+ {c.items.length - 12} {t("results.more")}</div>}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {tab === "timeline" && (
                <>
                  <div className="res-panel">
                    <div className="res-panel-h">
                      <span>{t("results.timelineTitle")}</span>
                      <span className="muted" style={{ fontWeight: 400, fontSize: 11 }}>
                        {t("results.timelineMeta", { n: flat.length, total: fmtMs(timeline.total), avg: fmtMs(Math.round(timeline.avg)) })}
                      </span>
                    </div>
                    {timeline.sorted.map((x) => {
                      const pct = Math.max(2, (100 * Math.max(0, x.test.elapsed_ms)) / timeline.total);
                      return (
                        <button
                          key={`${x.suite}${x.test.name}`}
                          className="res-slowrow"
                          title={`${x.suite} — ${x.test.status} — ${x.test.message.split("\n")[0]?.slice(0, 200) ?? ""}`}
                          onClick={() => viewTest(x.suite, x.test)}
                        >
                          <span className={isFail(x.test) ? "dot-fail" : x.test.status === "PASS" ? "dot-pass" : "dot-skip"} />
                          <span className="res-slowname">{x.test.name} <span className="muted">({x.suite})</span></span>
                          <span className="res-slowbar"><i style={{ width: `${pct}%` }} /></span>
                          <span className="res-slowtime">{fmtMs(x.test.elapsed_ms)}</span>
                        </button>
                      );
                    })}
                  </div>
                  {timeline.bySuite.length > 0 && (
                    <div className="res-panel">
                      <div className="res-panel-h"><span>{t("results.bySuite")}</span></div>
                      {timeline.bySuite.map(([suite, s]) => (
                        <div key={suite} className="res-tagrow" style={{ cursor: "default" }}>
                          <span className="res-tag" title={suite}>{suite}</span>
                          <span className="segbar res-tagbar" aria-hidden>
                            <i className="seg-pass" style={{ width: `${(100 * (s.count - s.fail)) / Math.max(1, s.count)}%` }} />
                            <i className="seg-fail" style={{ width: `${(100 * s.fail) / Math.max(1, s.count)}%` }} />
                          </span>
                          <span className="muted res-tagcounts">{fmtMs(s.ms)} · {s.count} {t("results.tests")}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {tab === "compare" && (
                diff ? (
                  <div className="res-panel">
                    <div className="res-panel-h">
                      <span>{t("results.diffVs", { n: diff.label })}</span>
                      <button className="icon-btn" onClick={() => setDiff(null)} aria-label={t("common.close")}>
                        <X size={13} />
                      </button>
                    </div>
                    {diffCount === 0 && <div className="muted">{t("results.diffClean")}</div>}
                    {diff.newlyFailed.length > 0 && (
                      <div className="res-diffgroup">
                        <div className="res-diffhead bad"><CircleDot size={13} /> {t("results.diffNewFail", { n: diff.newlyFailed.length })}</div>
                        {diff.newlyFailed.map((x) => (
                          <div
                            key={`nf${x.suite}${x.test.name}`}
                            className="res-diffrow"
                            onClick={() => tree && viewTest(x.suite, x.test)}
                          >
                            {x.test.name} <span className="muted">({x.suite})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {diff.fixed.length > 0 && (
                      <div className="res-diffgroup">
                        <div className="res-diffhead ok"><CircleDot size={13} /> {t("results.diffFixed", { n: diff.fixed.length })}</div>
                        {diff.fixed.map((x) => (
                          <div
                            key={`fx${x.suite}${x.test.name}`}
                            className="res-diffrow"
                            onClick={() => tree && viewTest(x.suite, x.test)}
                          >
                            {x.test.name} <span className="muted">({x.suite})</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {(diff.added.length > 0 || diff.removed.length > 0) && (
                      <div className="muted res-diffgroup">
                        {diff.added.length > 0 && <div>+ {t("results.diffAdded", { n: diff.added.length })}: {diff.added.slice(0, 10).map((x) => x.test.name).join(", ")}{diff.added.length > 10 ? "…" : ""}</div>}
                        {diff.removed.length > 0 && <div>− {t("results.diffRemoved", { n: diff.removed.length })}: {diff.removed.slice(0, 10).map((x) => x.name).join(", ")}{diff.removed.length > 10 ? "…" : ""}</div>}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="res-empty">
                    <ArrowLeftRight size={18} aria-hidden />
                    <div>{t("results.compareEmpty")}</div>
                    {runs.length > 1 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          const r = runs.find((x) => x.output_xml === e.target.value);
                          if (r) void compareWith(r.output_xml, runLabel(r));
                        }}
                        aria-label={t("results.compareAgainst")}
                      >
                        <option value="">{t("results.compareAgainst")}</option>
                        {runs.filter((r) => r.output_xml !== xml).map((r) => (
                          <option key={r.output_xml} value={r.output_xml}>{runLabel(r)}</option>
                        ))}
                      </select>
                    )}
                  </div>
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
