import { useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import { getActiveEnv } from "./env";
import type { PanelId } from "./settings";

// Widgets: a dashboard of live project cards (run, git, env, health,
// tags, suites). Each card shows one glanceable number plus a jump button
// into the panel that owns the detail. All data loads in parallel and
// every widget degrades independently when its source is unavailable.
export default function WidgetsPanel({ root, onFocus, onOpenEnv, onOpenRun, refreshKey }: {
  root: string;
  onFocus: (id: PanelId) => void;
  onOpenEnv: () => void;
  onOpenRun: () => void;
  refreshKey?: number;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };

  type RunRec = { ts: number; suites: string[]; passed: number; failed: number; skipped: number; elapsed_secs: number };
  type GitSt = { branch: string; ahead: number; behind: number; staged: { path: string }[]; unstaged: { path: string }[]; untracked: string[]; clean: boolean };
  type WData = {
    run?: RunRec | null;
    git?: GitSt | null;
    env?: { name: string; vars: number; suites: number; log: string } | null;
    health?: { violations: number; undocumented: number; dupes: number } | null;
    tags?: { total: number; top: { tag: string; count: number }[] } | null;
    suites?: { total: number; truncated: boolean } | null;
  };
  const [data, setData] = useState<WData>({});
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!root) {
      setData({});
      return;
    }
    setLoading(true);
    let dead = false;
    void (async () => {
      const [runs, git, cfg, stats, docs, dupes, tags, suites] = await Promise.allSettled([
        api.listRuns(root).catch(() => []),
        api.gitStatus(root).catch(() => null),
        api.readProjectConfig(root).catch(() => null),
        api.projectStats(root).catch(() => null),
        api.projectDocs(root).catch(() => null),
        api.projectDuplicates(root).catch(() => null),
        api.projectTags(root).catch(() => []),
        api.listRobotSuites(root).catch(() => null),
      ]);
      if (dead) return;
      const v = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);
      const runList = (v(runs) ?? []) as RunRec[];
      const g = v(git) as GitSt | null;
      const c = v(cfg) as { easyrf: any } | null;
      const st = v(stats) as { violation_total: number } | null;
      const dc = v(docs) as { keywords_missing: unknown[]; tests_missing: unknown[] } | null;
      const dp = (v(dupes) ?? []) as unknown[];
      const tg = (v(tags) ?? []) as { tag: string; count: number }[];
      const sq = v(suites) as { files: string[]; truncated: boolean } | null;
      let env: WData["env"] = null;
      try {
        if (c?.easyrf) {
          const a = getActiveEnv(c.easyrf);
          env = { name: a.name, vars: a.vars.length, suites: a.suites.length, log: a.log_level || "INFO" };
        }
      } catch { /* keep null */ }
      setData({
        run: runList[0] ?? null,
        git: g,
        env,
        health: st && dc ? {
          violations: st.violation_total ?? 0,
          undocumented: (dc.keywords_missing?.length ?? 0) + (dc.tests_missing?.length ?? 0),
          dupes: dp.length,
        } : null,
        tags: { total: tg.length, top: [...tg].sort((a, b) => b.count - a.count).slice(0, 5) },
        suites: sq ? { total: sq.files.length, truncated: !!sq.truncated } : null,
      });
      setLoading(false);
    })();
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, refreshKey]);

  if (!root) return <div className="muted">{t("vars.openProject")}</div>;

  function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
      <div className="panel-card" style={{ minHeight: 118, display: "flex", flexDirection: "column" }}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          <strong style={{ fontSize: 12 }}>{title}</strong>
          {action}
        </div>
        {children}
      </div>
    );
  }

  const r = data.run;
  const g = data.git;
  const dirty = g ? g.staged.length + g.unstaged.length + g.untracked.length : 0;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <span className="muted" style={{ fontSize: 12 }}>{t("health.reportTitle")}</span>
        <span style={{ flex: 1 }} />
        <button onClick={() => setNonce((n) => n + 1)} disabled={loading} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gridAutoRows: "minmax(118px, auto)", gap: 10, overflowY: "auto", paddingBottom: 4, flex: 1, minHeight: 0, alignContent: "start" }}>
        <Card title={t("widgets.lastRun")} action={<button onClick={() => onFocus("results")}>{t("tabs.results")}</button>}>
          {!r ? (
            <span className="muted" style={{ fontSize: 12 }}>{t("widgets.noRuns")}</span>
          ) : (
            <>
              <div dir="ltr" style={{ fontSize: 20, fontWeight: 700 }}>
                <span style={{ color: "var(--green)" }}>✓{r.passed}</span>{" "}
                <span style={{ color: r.failed ? "var(--red)" : "var(--muted)" }}>✗{r.failed}</span>{" "}
                {r.skipped > 0 && <span className="muted">○{r.skipped}</span>}
              </div>
              <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>
                {r.suites.join(", ") || "—"}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>{formatDateTime(new Date(r.ts * 1000), prefs)}</div>
            </>
          )}
        </Card>
        <Card title="⎇ Git" action={<button onClick={() => onFocus("git")}>{t("tabs.git")}</button>}>
          {!g ? (
            <span className="muted" style={{ fontSize: 12 }}>{loading ? "…" : t("git.notRepo")}</span>
          ) : (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{g.branch || "…"}</div>
              <div className="muted" style={{ fontSize: 12 }}>
                {g.clean ? t("git.clean") : t("git.dirty", { n: dirty })}
                {(g.ahead > 0 || g.behind > 0) && <span dir="ltr"> · ↑{g.ahead} ↓{g.behind}</span>}
              </div>
            </>
          )}
        </Card>
        <Card title={`🧪 ${data.env?.name ?? "…"}`} action={<button onClick={onOpenEnv}>{t("topbar.env")}</button>}>
          {data.env ? (
            <>
              <div dir="ltr" style={{ fontSize: 16, fontWeight: 700 }}>{data.env.vars} <span className="muted" style={{ fontSize: 11, fontWeight: 400 }}>{t("widgets.variables")}</span></div>
              <div className="muted" style={{ fontSize: 12 }}>{data.env.suites} {t("widgets.suites")} · {data.env.log}</div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
        <Card title={t("health.reportTitle")} action={<button onClick={() => onFocus("health")}>{t("tabs.health")}</button>}>
          {data.health ? (
            <div dir="ltr" style={{ fontSize: 13, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <span title={t("health.layersHint")}>🚦 <b>{data.health.violations}</b></span>
              <span title={t("health.docsHint")}>📝 <b>{data.health.undocumented}</b></span>
              <span title={t("health.dupesHint")}>👯 <b>{data.health.dupes}</b></span>
            </div>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
          {data.health && (
            <div className="muted" style={{ fontSize: 11 }}>{t("widgets.violations")} · {t("widgets.undocumented")} · {t("widgets.duplicates")}</div>
          )}
        </Card>
        <Card title={t("tabs.tags")} action={<button onClick={() => onFocus("tags")}>{t("tabs.tags")}</button>}>
          {data.tags ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{data.tags.total}</div>
              <div className="muted" dir="ltr" style={{ fontSize: 11, overflowWrap: "anywhere" }}>
                {data.tags.top.map((x) => `${x.tag}×${x.count}`).join(" · ") || "—"}
              </div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
        <Card title={t("widgets.suites")} action={<button className="primary" onClick={onOpenRun}>{t("runner.run")}</button>}>
          {data.suites ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{data.suites.total}{data.suites.truncated ? "+" : ""}</div>
              <div className="muted" style={{ fontSize: 11 }}>{t("widgets.suitesHint")}</div>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>…</span>
          )}
        </Card>
      </div>
    </div>
  );
}
