import { AlertTriangle, Check } from "lucide-react";
import { useT } from "./i18n";

export type LoadStage = { label: string; state: "done" | "active" | "pending" };

export default function LoadingScreen({ title, subtitle, stages, error, onRetry, onClose }: {
  title: string;
  subtitle?: string;
  stages: LoadStage[];
  error?: string | null;
  onRetry?: () => void;
  onClose?: () => void;
}) {
  const { t } = useT();
  const done = stages.filter((s) => s.state === "done").length;
  const activeBump = stages.some((s) => s.state === "active") ? 0.5 : 0;
  const pct = stages.length
    ? Math.min(100, Math.round(((done + activeBump) / stages.length) * 100))
    : 0;
  return (
    <div className="loading-screen">
      <div className="loading-card">
        <div className="loading-head">
          <img className="brand-icon big" src="/app-icon.png" alt="EasyRF" style={{ width: 44, height: 44 }} />
          <div className="loading-head-tx">
            <div className="loading-title">{title}</div>
            {subtitle && <div className="loading-sub" title={subtitle} dir="auto">{subtitle}</div>}
          </div>
        </div>
        {!error ? (
          <>
            <div className="loading-prog-row">
              <span dir="ltr">{done}/{stages.length}</span>
              <b dir="ltr">{pct}%</b>
            </div>
            <div className="loading-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <div className="loading-stages">
              {stages.map((s, i) => (
                <div key={i} className={`stage ${s.state}`}>
                  <span className="stage-ic">
                    {s.state === "done" ? <Check size={14} aria-hidden /> : s.state === "active" ? <span className="spinner" /> : "○"}
                  </span>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="loading-error">
            <span className="empty-ic bad" style={{ width: 40, height: 40, margin: 0 }} aria-hidden>
              <AlertTriangle size={18} />
            </span>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 700 }}>{t("loading.failed")}</div>
              <div className="src">{error}</div>
              <div className="row" style={{ marginTop: 6 }}>
                {onRetry && <button className="primary" onClick={onRetry}>{t("loading.retry")}</button>}
                {onClose && <button onClick={onClose}>{t("common.close")}</button>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
