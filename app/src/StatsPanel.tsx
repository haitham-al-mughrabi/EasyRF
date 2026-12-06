import { useEffect, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { CircleDot, FlaskConical, Package, Trash2, Wrench } from "lucide-react";

type Stats = {
  files: Record<string, number>;
  keywords_by_layer: Record<string, number>;
  variables: number;
  violation_total: number;
  violations: { file: string; message: string; line: number }[];
  unused?: { kind: string; name: string; source: string; line: number }[];
};

const LAYER_ORDER = ["UI · Generic", "UI · Pages", "UI · Modules", "API · Calls", "API · Actions", "DB", "Libraries", "Tests", "Other"];

export default function StatsPanel({ root, onJump, onRemove }: {
  root: string;
  onJump: (file: string, line: number) => void;
  onRemove: (kind: string, name: string, relSource: string) => void;
}) {
  const { t } = useT();
  const [stats, setStats] = useState<Stats | null>(null);
  const [unused, setUnused] = useState<{ kind: string; name: string; source: string; line: number }[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!root) return;
    api.projectStats(root).then(setStats).catch((e) => setErr(String(e)));
    api.findUnused(root).then(setUnused).catch(() => setUnused([]));
  }, [root]);

  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;
  if (!stats) return <div className="muted">{t("stats.computing")}</div>;

  const kwTotal = Object.values(stats.keywords_by_layer).reduce((a, b) => a + b, 0);
  const fileTotal = Object.values(stats.files).reduce((a, b) => a + b, 0);
  const maxKw = Math.max(1, ...Object.values(stats.keywords_by_layer));
  const abs = (rel: string) => `${root.replace(/\/$/, "")}/${rel}`;

  return (
    <div className="panel">
      <div className="cards" style={{ maxWidth: 760 }}>
        <div className="card"><b>{fileTotal}</b>{t("stats.files")}</div>
        <div className="card"><b>{kwTotal}</b>{t("stats.keywords")}</div>
        <div className="card"><b>{stats.variables}</b>{t("stats.variables")}</div>
        <div className="card"><b style={{ color: stats.violation_total ? "var(--red)" : "var(--green)" }}>{stats.violation_total}</b>{t("stats.violations")}</div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <div className="panel-card" style={{ flex: 1, minWidth: 240 }}>
          <div className="muted git-group-title">{t("stats.byLayer")}</div>
          {LAYER_ORDER.filter((l) => stats.keywords_by_layer[l]).map((l) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, margin: "3px 0", fontSize: 12 }}>
              <span style={{ width: 110 }}>{l}</span>
              <div style={{ flex: 1, background: "var(--panel2)", borderRadius: 4, height: 10 }}>
                <div style={{ width: `${(stats.keywords_by_layer[l] / maxKw) * 100}%`, background: "var(--accent)", height: "100%", borderRadius: 4 }} />
              </div>
              <span className="src">{stats.keywords_by_layer[l]}</span>
            </div>
          ))}
          <div className="muted" style={{ marginTop: 6 }}>Files: {Object.entries(stats.files).map(([k, v]) => `.${k}×${v}`).join(" · ")}</div>
        </div>
        <div className="panel-card" style={{ flex: 1, minWidth: 240 }}>
          <div className="muted git-group-title">{t("stats.violationsTitle")} ({stats.violation_total})</div>
          {!stats.violations.length && <div className="muted">{t("stats.clean")}</div>}
          {stats.violations.slice(0, 50).map((v, i) => (
            <div key={`${v.file}${v.line}${i}`} className="kwrow" onClick={() => onJump(abs(v.file), v.line)} title={t("tip.statsOpenLine", { n: v.line })}>
              <CircleDot size={12} style={{ color: "var(--red)", verticalAlign: "-2px" }} /> <span style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{v.message}</span>
              <div className="src">{v.file}</div>
            </div>
          ))}
          {stats.violation_total > stats.violations.length && (
            <div className="muted">{t("stats.andMore", { n: stats.violation_total - stats.violations.length })}</div>
          )}
        </div>
        <div className="panel-card" style={{ flex: 1, minWidth: 240 }}>
          <div className="muted git-group-title">{t("stats.unused")} ({unused === null ? "…" : unused.length})</div>
          <div className="muted">{t("stats.unusedHint")}</div>
          {(unused ?? []).slice(0, 60).map((u, i) => (
            <div key={`${u.source}${u.name}${i}`} className="kwrow" onClick={() => onJump(abs(u.source), u.line)} title={t("tip.statsJump")}>
              {u.kind === "keyword" ? <Wrench size={12} style={{ verticalAlign: "-2px" }} /> : u.kind === "test" ? <FlaskConical size={12} style={{ verticalAlign: "-2px" }} /> : <Package size={12} style={{ verticalAlign: "-2px" }} />} {u.name}
              {u.kind !== "variable" && (
                <span title={t("tip.statsDelete", { kind: u.kind })} style={{ marginInlineStart: 6, opacity: 0.7 }}
                  onClick={(e) => { e.stopPropagation(); onRemove(u.kind, u.name, u.source); }}><Trash2 size={12} /></span>
              )}
              <div className="src">{u.source}:{u.line}</div>
            </div>
          ))}
          {unused !== null && !unused.length && <div className="muted">{t("stats.noDead")}</div>}
        </div>
      </div>
    </div>
  );
}
