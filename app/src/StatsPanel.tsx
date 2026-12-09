import { useEffect, useMemo, useState } from "react";
import useProjectStats from "./useProjectStats";
import { useT } from "./i18n";
import {
  AlertTriangle,
  ArrowRight,
  CircleCheck,
  CircleDot,
  FileStack,
  FlaskConical,
  Gauge,
  ListChecks,
  Package,
  Search,
  Tags,
  Trash2,
  Variable,
  Wrench,
} from "lucide-react";


const LAYER_ORDER = ["UI · Generic", "UI · Pages", "UI · Modules", "API · Calls", "API · Actions", "DB", "Libraries", "Tests", "Other"];

const LAYER_COLORS: Record<string, string> = {
  "UI · Generic": "var(--accent)",
  "UI · Pages": "var(--green)",
  "UI · Modules": "var(--yellow)",
  "API · Calls": "var(--purple)",
  "API · Actions": "#ff8fb3",
  DB: "#38bdf8",
  Libraries: "#fb923c",
  Tests: "#2dd4bf",
  Other: "var(--faint)",
};

type StatsTab = "overview" | "violations" | "unused" | "coverage";


export default function StatsPanel({ root, onJump, onRemove }: {
  root: string;
  onJump: (file: string, line: number) => void;
  onRemove: (kind: string, name: string, relSource: string) => void;
}) {
  const { t } = useT();
  const { stats, unused, err, cov, quar, toggleQuar, loadCoverage } = useProjectStats(root);
  const [tab, setTab] = useState<StatsTab>("overview");
  const [vSearch, setVSearch] = useState("");
  const [uSearch, setUSearch] = useState("");
  const [uKind, setUKind] = useState<string>("all");
  const [vAll, setVAll] = useState(false);
  const [uAll, setUAll] = useState(false);

  useEffect(() => {
    if (tab === "coverage" && !cov) void loadCoverage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const violations = useMemo(() => stats?.violations ?? [], [stats]);
  const unusedList = useMemo(() => unused ?? [], [unused]);
  const uKinds = useMemo(() => {
    const s = new Set<string>();
    for (const u of unusedList) s.add(u.kind);
    return ["all", ...[...s].sort((a, b) => a.localeCompare(b))];
  }, [unusedList]);

  const filteredViolations = useMemo(() => {
    const f = vSearch.toLowerCase();
    if (!f) return violations;
    return violations.filter(
      (v) => v.message.toLowerCase().includes(f) || v.file.toLowerCase().includes(f)
    );
  }, [violations, vSearch]);

  const filteredUnused = useMemo(() => {
    const f = uSearch.toLowerCase();
    return unusedList.filter(
      (u) =>
        (uKind === "all" || u.kind === uKind) &&
        (!f || u.name.toLowerCase().includes(f) || u.source.toLowerCase().includes(f))
    );
  }, [unusedList, uKind, uSearch]);

  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;
  if (!stats) return <div className="muted">{t("stats.computing")}</div>;

  const kwTotal = Object.values(stats.keywords_by_layer).reduce((a, b) => a + b, 0);
  const fileTotal = Object.values(stats.files).reduce((a, b) => a + b, 0);
  const maxKw = Math.max(1, ...Object.values(stats.keywords_by_layer));
  const fileEntries = Object.entries(stats.files).sort((a, b) => b[1] - a[1]);
  const maxFiles = Math.max(1, ...fileEntries.map(([, v]) => v));
  const unusedCount = unused === null ? 0 : unusedList.length;
  const abs = (rel: string) => `${root.replace(/\/$/, "")}/${rel}`;
  const kindIcon = (kind: string) => (
    kind === "keyword" ? <Wrench size={12} /> : kind === "test" ? <FlaskConical size={12} /> : <Package size={12} />
  );

  return (
    <div className="panel">
      <div className="res-cards">
        <div className="res-card info">
          <span className="res-card-ic"><FileStack size={18} /></span>
          <span className="res-card-tx"><b>{fileTotal}</b><span>{t("stats.files")}</span></span>
        </div>
        <div className="res-card info">
          <span className="res-card-ic"><ListChecks size={18} /></span>
          <span className="res-card-tx"><b>{kwTotal}</b><span>{t("stats.keywords")}</span></span>
        </div>
        <div className="res-card info">
          <span className="res-card-ic"><Variable size={18} /></span>
          <span className="res-card-tx"><b>{stats.variables}</b><span>{t("stats.variables")}</span></span>
        </div>
        <div className={`res-card ${stats.violation_total ? "bad" : "ok"}`}>
          <span className="res-card-ic"><AlertTriangle size={18} /></span>
          <span className="res-card-tx"><b>{stats.violation_total}</b><span>{t("stats.violations")}</span></span>
        </div>
      </div>

      <div className="res-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === "overview"}
          className={`res-tab${tab === "overview" ? " active" : ""}`}
          onClick={() => setTab("overview")}
        >
          <Gauge size={14} /> {t("stats.tabOverview")}
        </button>
        <button
          role="tab"
          aria-selected={tab === "coverage"}
          className={`res-tab${tab === "coverage" ? " active" : ""}`}
          onClick={() => setTab("coverage")}
        >
          <CircleCheck size={14} /> {t("stats.tabCoverage")} {cov && !cov.loading ? <span className="res-tab-n">{cov.ran}</span> : null}
        </button>
        <button
          role="tab"
          aria-selected={tab === "violations"}
          className={`res-tab${tab === "violations" ? " active" : ""}`}
          onClick={() => setTab("violations")}
        >
          <AlertTriangle size={14} /> {t("stats.tabViolations")} <span className="res-tab-n">{stats.violation_total}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "unused"}
          className={`res-tab${tab === "unused" ? " active" : ""}`}
          onClick={() => setTab("unused")}
        >
          <Tags size={14} /> {t("stats.tabUnused")} <span className="res-tab-n">{unused === null ? "…" : unusedCount}</span>
        </button>
      </div>

      <div className="res-tabbody">
        {tab === "overview" && (
          <>
            <div className="res-panel">
              <div className="res-panel-h">
                <span>{t("stats.byLayer")}</span>
                <span className="muted" style={{ fontWeight: 400 }}>{t("stats.keywords")}: {kwTotal}</span>
              </div>
              {LAYER_ORDER.filter((l) => stats.keywords_by_layer[l]).map((l) => (
                <div key={l} className="st-row">
                  <span className="st-name">{l}</span>
                  <span className="st-bar"><i style={{ width: `${(stats.keywords_by_layer[l] / maxKw) * 100}%`, background: LAYER_COLORS[l] ?? "var(--accent)" }} /></span>
                  <span className="st-val">{stats.keywords_by_layer[l]}</span>
                </div>
              ))}
            </div>

            <div className="res-panel">
              <div className="res-panel-h">
                <span>{t("stats.byFile")}</span>
                <span className="muted" style={{ fontWeight: 400 }}>{t("stats.files")}: {fileTotal}</span>
              </div>
              {fileEntries.map(([ext, n]) => (
                <div key={ext} className="st-row">
                  <span className="st-name mono">.{ext}</span>
                  <span className="st-bar"><i style={{ width: `${(n / maxFiles) * 100}%` }} /></span>
                  <span className="st-val">×{n}</span>
                </div>
              ))}
            </div>

            <div className="res-panel">
              <div className="res-panel-h"><span>{t("stats.issuesTitle")}</span></div>
              <button className="st-issue" onClick={() => setTab("violations")}>
                <span className={`st-issue-ic ${stats.violation_total ? "bad" : "ok"}`}>
                  {stats.violation_total ? <AlertTriangle size={15} /> : <CircleCheck size={15} />}
                </span>
                <span className="st-issue-tx">
                  <b>{t("stats.violationsTitle")} · {stats.violation_total}</b>
                  <span className="muted">{stats.violation_total ? t("stats.issuesHint") : t("stats.clean")}</span>
                </span>
                <ArrowRight size={14} aria-hidden className="flip-rtl" />
              </button>
              <button className="st-issue" onClick={() => setTab("unused")}>
                <span className={`st-issue-ic ${unusedCount ? "warn" : "ok"}`}>
                  {unusedCount ? <Tags size={15} /> : <CircleCheck size={15} />}
                </span>
                <span className="st-issue-tx">
                  <b>{t("stats.unused")} · {unused === null ? "…" : unusedCount}</b>
                  <span className="muted">{unusedCount ? t("stats.unusedHint") : t("stats.noDead")}</span>
                </span>
                <ArrowRight size={14} aria-hidden className="flip-rtl" />
              </button>
            </div>
          </>
        )}

        {tab === "coverage" && (
          <>
            <div className="row" style={{ marginBottom: 6 }}>
              <button onClick={() => void loadCoverage()} disabled={cov?.loading} title={t("common.refresh")}>↻ {t("stats.coverageRefresh")}</button>
              <span className="muted" style={{ fontSize: 11 }}>
                {cov?.loading ? t("stats.coverageLoading") : cov?.lastRun ? cov.lastRun.split("/").slice(-3).join("/") : t("stats.coverageEmpty")}
              </span>
            </div>
            {!cov || (cov.loading && !cov.bySuite.length && !cov.unrun.length) ? (
              <div className="muted">{t("stats.coverageLoading")}</div>
            ) : (
              <>
                <div className="res-cards">
                  <div className="res-card info"><span className="res-card-tx"><b>{cov.ran}</b><span>{t("stats.coverageRan")}</span></span></div>
                  <div className="res-card ok"><span className="res-card-tx"><b>{cov.passed}</b><span>{t("results.passed")}</span></span></div>
                  <div className={`res-card ${cov.failed ? "bad" : "ok"}`}><span className="res-card-tx"><b>{cov.failed}</b><span>{t("results.failed")}</span></span></div>
                  <div className="res-card warn"><span className="res-card-tx"><b>{cov.unrun.length}</b><span>{t("stats.coverageUnrun")}</span></span></div>
                </div>
                {cov.bySuite.length > 0 && (
                  <div className="res-panel">
                    <div className="res-panel-h"><span>{t("stats.coverageBySuite")}</span></div>
                    {cov.bySuite.slice(0, 30).map((s) => {
                      const total = s.pass + s.fail + s.skip;
                      return (
                        <div key={s.suite} className="res-tagrow" style={{ cursor: "default" }}>
                          <span className="res-tag" title={s.suite}>{s.suite || "(root)"}</span>
                          <span className="segbar res-tagbar" aria-hidden>
                            <i className="seg-pass" style={{ width: `${(100 * s.pass) / Math.max(1, total)}%` }} />
                            <i className="seg-fail" style={{ width: `${(100 * s.fail) / Math.max(1, total)}%` }} />
                            <i className="seg-skip" style={{ width: `${(100 * s.skip) / Math.max(1, total)}%` }} />
                          </span>
                          <span className="muted res-tagcounts">✓{s.pass} ✗{s.fail}{s.skip ? ` ○${s.skip}` : ""}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {cov.unrun.length > 0 && (
                  <div className="res-panel">
                    <div className="res-panel-h"><span>{t("stats.coverageUnrunTitle", { n: cov.unrun.length })}</span></div>
                    <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>{t("stats.coverageUnrunHint")}</div>
                    {cov.unrun.slice(0, 30).map((f) => (
                      <div key={f} className="kwrow" onClick={() => onJump(abs(f), 1)} title={f}>
                        <CircleDot size={12} style={{ color: "var(--yellow)", verticalAlign: "-2px" }} /> <span style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{f}</span>
                      </div>
                    ))}
                  </div>
                )}
                {quar.length > 0 && (
                  <div className="res-panel">
                    <div className="res-panel-h"><span>{t("stats.quarantineTitle", { n: quar.length })}</span></div>
                    {quar.slice(0, 30).map((q) => (
                      <div key={q} className="git-row">
                        <span style={{ flex: 1, overflowWrap: "anywhere", fontFamily: "var(--mono)", fontSize: 12 }}>{q}</span>
                        <button onClick={() => toggleQuar(q)} title={t("stats.quarantineRemove")}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {tab === "violations" && (
          <>
            <div className="res-tools">
              <span className="res-search">
                <Search size={13} aria-hidden />
                <input value={vSearch} onChange={(e) => setVSearch(e.target.value)} placeholder={t("stats.searchViolations")} aria-label={t("stats.searchViolations")} />
              </span>
            </div>
            {!filteredViolations.length ? (
              <div className="res-empty">
                {violations.length ? (
                  <>
                    <Search size={18} aria-hidden />
                    <div>{t("stats.noMatch")}</div>
                    <button onClick={() => setVSearch("")}>{t("stats.clearFilters")}</button>
                  </>
                ) : (
                  <>
                    <CircleCheck size={18} aria-hidden style={{ color: "var(--green)" }} />
                    <div>{t("stats.clean")}</div>
                  </>
                )}
              </div>
            ) : (
              <>
                {(vAll ? filteredViolations : filteredViolations.slice(0, 50)).map((v, i) => (
                  <div key={`${v.file}${v.line}${i}`} className="kwrow" onClick={() => onJump(abs(v.file), v.line)} title={t("tip.statsOpenLine", { n: v.line })}>
                    <CircleDot size={12} style={{ color: "var(--red)", verticalAlign: "-2px" }} /> <span style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{v.message}</span>
                    <div className="src">{v.file}</div>
                  </div>
                ))}
                {filteredViolations.length > 50 && (
                  <button onClick={() => setVAll((v) => !v)}>
                    {vAll ? t("stats.showLess") : t("stats.showAll", { n: filteredViolations.length })}
                  </button>
                )}
              </>
            )}
          </>
        )}

        {tab === "unused" && (
          <>
            <div className="res-tools">
              <span className="seg" role="group" aria-label={t("stats.unused")}>
                {uKinds.map((k) => (
                  <button key={k} className={uKind === k ? "on" : ""} onClick={() => setUKind(k)}>
                    {k === "all" ? t("results.all") : k}
                  </button>
                ))}
              </span>
              <span className="res-search">
                <Search size={13} aria-hidden />
                <input value={uSearch} onChange={(e) => setUSearch(e.target.value)} placeholder={t("stats.searchUnused")} aria-label={t("stats.searchUnused")} />
              </span>
            </div>
            <div className="muted">{t("stats.unusedHint")}</div>
            {!filteredUnused.length ? (
              <div className="res-empty">
                {unusedList.length ? (
                  <>
                    <Search size={18} aria-hidden />
                    <div>{t("stats.noMatch")}</div>
                    <button onClick={() => { setUSearch(""); setUKind("all"); }}>{t("stats.clearFilters")}</button>
                  </>
                ) : (
                  <>
                    <CircleCheck size={18} aria-hidden style={{ color: "var(--green)" }} />
                    <div>{t("stats.noDead")}</div>
                  </>
                )}
              </div>
            ) : (
              <>
                {(uAll ? filteredUnused : filteredUnused.slice(0, 60)).map((u, i) => (
                  <div key={`${u.source}${u.name}${i}`} className="kwrow" onClick={() => onJump(abs(u.source), u.line)} title={t("tip.statsJump")}>
                    {kindIcon(u.kind)} {u.name}
                    {u.kind !== "variable" && (
                      <span title={t("tip.statsDelete", { kind: u.kind })} style={{ marginInlineStart: 6, opacity: 0.7 }}
                        onClick={(e) => { e.stopPropagation(); onRemove(u.kind, u.name, u.source); }}><Trash2 size={12} /></span>
                    )}
                    <div className="src">{u.source}:{u.line}</div>
                  </div>
                ))}
                {filteredUnused.length > 60 && (
                  <button onClick={() => setUAll((v) => !v)}>
                    {uAll ? t("stats.showLess") : t("stats.showAll", { n: filteredUnused.length })}
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
