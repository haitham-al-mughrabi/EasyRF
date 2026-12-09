import { useEffect, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import type { LucideIcon } from "lucide-react";
import { Eraser, FileText, Puzzle, TriangleAlert, Users } from "lucide-react";
import { copyFallback } from "./dialog";
import type { PanelId } from "./settings";

type Row = {
  id: PanelId;
  icon: LucideIcon;
  titleKey: string;
  descKey: string;
  count: number | null;
  detail: string;
  healthy: boolean;
};

// Health: one quality overview aggregating docs coverage, duplicates,
// broken imports, layer violations and unused code. Each row links to the
// panel that can fix it. All five checks run in parallel; a single slow
// or failed check never blocks the others.
export default function HealthPanel({ root, onFocus, refreshKey }: {
  root: string;
  onFocus: (id: PanelId) => void;
  refreshKey?: number;
}) {
  const { t } = useT();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);
  const [tools, setTools] = useState<{ robot: string | null; robocop: string | null; robotidy: string | null; pabot: string | null } | null>(null);
  const [lint, setLint] = useState<{ count: number; sample: string } | null>(null);

  function copySummary() {
    if (!rows.length) return;
    const body = [`# ${t("health.reportTitle")}`, ""]
      .concat(rows.map((r) => `- [${r.healthy ? "x" : " "}] **${t(r.titleKey as any)}**: ${r.count ?? "?"} — ${t(r.descKey as any)}`))
      .concat(["", `${t("health.issues")}: ${rows.reduce((a, r) => a + (r.count ?? 0), 0)}`])
      .join("\n");
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };
    try {
      void navigator.clipboard.writeText(body).then(done, () => { void copyFallback(body).then(done); });
    } catch {
      void copyFallback(body).then(done);
    }
  }

  useEffect(() => {
    if (!root) {
      setRows([]);
      return;
    }
    setLoading(true);
    try { api.toolVersions(undefined).then(setTools).catch(() => setTools(null)); } catch { }
    try {
      api.robocopLint(root, undefined, undefined).then((out) => {
        if (out.includes("clean")) { setLint({ count: 0, sample: "clean" }); return; }
        if (out.includes("not installed")) { setLint(null); return; }
        const lines = out.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 200);
        setLint({ count: lines.length, sample: lines[0]?.slice(0, 160) ?? "" });
      }).catch(() => setLint(null));
    } catch { }
    Promise.allSettled([
      api.projectDocs(root),
      api.projectDuplicates(root),
      api.projectImports(root),
      api.projectStats(root),
      api.findUnused(root),
    ]).then(([docs, dupes, imports, stats, unused]) => {
      const next: Row[] = [];
      if (docs.status === "fulfilled") {
        const d = docs.value;
        const missing = d.keywords_missing.length + d.tests_missing.length;
        const first = d.keywords_missing[0] ?? d.tests_missing[0];
        next.push({
          id: "docs", icon: FileText, titleKey: "health.docs", descKey: "health.docsHint",
          count: missing,
          detail: missing && first ? `${first.file}:${first.line}` : t("health.clean"),
          healthy: missing === 0,
        });
      }
      if (dupes.status === "fulfilled") {
        const g = dupes.value;
        next.push({
          id: "dupes", icon: Users, titleKey: "health.dupes", descKey: "health.dupesHint",
          count: g.length,
          detail: g.length ? g[0].name : t("health.clean"),
          healthy: g.length === 0,
        });
      }
      if (imports.status === "fulfilled") {
        const broken = imports.value.flatMap((f) => f.imports.map((i) => ({ ...i, file: f.file }))).filter((i) => i.broken);
        next.push({
          id: "imports", icon: Puzzle, titleKey: "health.imports", descKey: "health.importsHint",
          count: broken.length,
          detail: broken.length ? `${broken[0].path}` : t("health.clean"),
          healthy: broken.length === 0,
        });
      }
      if (stats.status === "fulfilled") {
        const v = stats.value.violation_total;
        const first = stats.value.violations[0];
        next.push({
          id: "problems", icon: TriangleAlert, titleKey: "health.layers", descKey: "health.layersHint",
          count: v,
          detail: v && first ? `${first.file}:${first.line}` : t("health.clean"),
          healthy: v === 0,
        });
      }
      if (unused.status === "fulfilled") {
        const u = unused.value;
        next.push({
          id: "stats", icon: Eraser, titleKey: "health.unused", descKey: "health.unusedHint",
          count: u.length,
          detail: u.length ? u[0].name : t("health.clean"),
          healthy: u.length === 0,
        });
      }
      setRows(next);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, nonce, refreshKey]);

  if (!root) return <div className="muted">{t("health.openProject")}</div>;

  const total = rows.reduce((a, r) => a + (r.count ?? 0), 0);
  const worst = rows.filter((r) => !r.healthy).length;

  return (
    <div className="panel">
      <div className="cards" style={{ maxWidth: 760 }}>
        <div className="card">
          <b style={{ color: total ? "var(--yellow)" : "var(--green)" }}>{total}</b>
          {t("health.issues")}
        </div>
        <div className="card">
          <b style={{ color: worst ? "var(--red)" : "var(--green)" }}>{worst}/5</b>
          {t("health.areas")}
        </div>
        <div className="card" style={{ cursor: "pointer" }} onClick={() => setNonce((n) => n + 1)} title={t("common.refresh")}>
          <b>↻</b>
          {t("common.refresh")}
        </div>
        <div className="card" style={{ cursor: copied ? "default" : "pointer" }} onClick={() => { if (!copied) copySummary(); }}
          title={t("health.copyHint")}>
          <b>{copied ? "✓" : "⧉"}</b>
          {copied ? t("health.copied") : t("health.copy")}
        </div>
      </div>
      {!!tools && (
        <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", marginBottom: 6 }}>
          {tools.robot ? `robot ${tools.robot.split(" ").pop() ?? ""}` : "robot ?"} · {tools.robocop ? `robocop ✓` : "robocop — pip install robotframework-robocop"} · {tools.robotidy ? `robotidy ✓` : "robotidy — pip install robotidy"} · {tools.pabot ? `pabot ✓` : "pabot — pip install robotframework-pabot"}
        </div>
      )}
      {loading && !rows.length && <div className="muted">{t("health.checking")}</div>}
      {!!rows.length && (
      <div className="panel-card">
      {rows.map((r) => (
        <div key={r.id} className="git-row">
          <span style={{ fontSize: 15, display: "inline-flex" }}>{(() => { const RI = r.icon; return <RI size={15} />; })()}</span>
          <span style={{ color: r.healthy ? "var(--green)" : "var(--red)", fontWeight: 700 }} dir="ltr">
            {r.count ?? "…"}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b dir="auto">{t(r.titleKey as any)}</b>
            <span className="muted" style={{ fontSize: 11, marginInlineStart: 8 }} dir="auto">{t(r.descKey as any)}</span>
            <div className="muted" dir="ltr" style={{
              fontSize: 11, fontFamily: "var(--mono)",
              overflowWrap: "anywhere", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }} title={r.detail}>
              {r.detail}
            </div>
          </div>
          <button className="primary" onClick={() => onFocus(r.id)} title={t("health.openHint", { n: t(r.titleKey as any) as string })}>
            {t("health.open")}
          </button>
        </div>
      ))}
      </div>
      )}
      {!loading && !rows.length && <div className="muted">{t("health.noData")}</div>}
      {!!lint && (
        <div className="panel-card" style={{ marginTop: 6 }}>
          <div className="git-row">
            <span style={{ color: lint.count ? "var(--yellow)" : "var(--green)", fontWeight: 700 }} dir="ltr">{lint.count}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>Robocop</b>
              <span className="muted" style={{ fontSize: 11, marginInlineStart: 8 }}>lint — run via palette: Lint project with Robocop</span>
              <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={lint.sample}>
                {lint.sample || "clean"}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="muted" style={{ fontSize: 11, marginTop: 6 }} dir="auto">{t("health.hint")}</div>
    </div>
  );
}
