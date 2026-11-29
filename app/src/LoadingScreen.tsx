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
  return (
    <div className="loading-screen">
      <div className="loading-card">
        <img className="brand-icon big" src="/app-icon.png" alt="EasyRF" />
        <div className="loading-title">{title}</div>
        {subtitle && <div className="src">{subtitle}</div>}
        {!error ? (
          <div className="loading-stages">
            {stages.map((s, i) => (
              <div key={i} className={`stage ${s.state}`}>
                <span className="stage-ic">
                  {s.state === "done" ? "✓" : s.state === "active" ? <span className="spinner" /> : "○"}
                </span>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="loading-error">
            <div style={{ color: "var(--red)", fontSize: 13 }}>{t("loading.failed")}</div>
            <div className="src">{error}</div>
            <div className="row" style={{ justifyContent: "center", marginTop: 10 }}>
              {onRetry && <button className="primary" onClick={onRetry}>{t("loading.retry")}</button>}
              {onClose && <button onClick={onClose}>{t("common.close")}</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
