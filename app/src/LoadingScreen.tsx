import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { useT } from "./i18n";

export type LoadStage = { label: string; state: "done" | "active" | "pending"; detail?: string | null };

export default function LoadingScreen({ title, subtitle, fullPath, stages, detail, stats, footerNote, error, failedLabel, errorHint, startedAt, progress, onRetry, onPickAnother, onClose, closeLabel }: {
  title: string;
  subtitle?: string;
  fullPath?: string;
  stages: LoadStage[];
  /** Live line for the active stage, e.g. the file currently being restored. */
  detail?: string | null;
  /** Short facts line, e.g. "1,234 files · 2/5 tabs". Elapsed time is appended automatically. */
  stats?: string | null;
  /** Non-blocking work that continues after the workspace opens. */
  footerNote?: string | null;
  error?: string | null;
  failedLabel?: string | null;
  errorHint?: string | null;
  startedAt?: number;
  /** Explicit 0-100 target. When omitted, falls back to equal step weighting.
   *  The displayed value tweens toward the target so phases that finish in
   *  milliseconds still sweep visibly instead of jumping. */
  progress?: number | null;
  onRetry?: () => void;
  onPickAnother?: () => void;
  /** Dismisses an error, or cancels a load still in progress. */
  onClose?: () => void;
  closeLabel?: string;
}) {
  const { t } = useT();
  const t0 = useMemo(() => startedAt ?? Date.now(), [startedAt]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.max(0, (now - t0) / 1000);
  const elapsedLabel = elapsed < 60
    ? t("loading.elapsedSec", { n: elapsed.toFixed(0) })
    : t("loading.elapsedMin", { n: (elapsed / 60).toFixed(1) });

  const done = stages.filter((s) => s.state === "done").length;
  const activeBump = !error && stages.some((s) => s.state === "active") ? 0.5 : 0;
  const stepPct = stages.length
    ? Math.min(100, Math.round(((done + activeBump) / stages.length) * 100))
    : 0;
  const failed = !!error;
  // Displayed value eases toward the target: with only a few coarse stages,
  // raw step math would jump (e.g. 17% straight to 100% when the fast phases
  // finish between frames). Tweening turns that into a visible sweep.
  const target = !failed && progress != null
    ? Math.max(0, Math.min(100, Math.round(progress)))
    : stepPct;
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (display === target) return;
    const id = setInterval(() => {
      setDisplay((d) => {
        if (d === target) return d;
        const diff = target - d;
        if (Math.abs(diff) < 1) return target;
        // Hurry toward 100 so the bar lands before the loader dismisses.
        const rate = target === 100 ? 0.4 : 0.25;
        const minStep = target === 100 ? 3 : 1;
        const step = Math.max(minStep, Math.abs(diff) * rate);
        return d + Math.sign(diff) * Math.min(step, Math.abs(diff));
      });
    }, 50);
    return () => clearInterval(id);
  }, [target, display]);
  const pct = Math.round(display);
  const activeIdx = stages.findIndex((s) => s.state === "active");

  return (
    <div className="loading-screen">
      <div className="loading-card">
        <div className="loading-head">
          <img className="brand-icon big" src="/app-icon.png" alt="" aria-hidden style={{ width: 44, height: 44 }} />
          <div className="loading-head-tx">
            <div className="loading-title">{title}</div>
            {subtitle && <div className="loading-sub" title={fullPath ?? subtitle} dir="auto">{subtitle}</div>}
            {fullPath && fullPath !== subtitle && (
              <div className="loading-path" title={fullPath} dir="auto">{fullPath}</div>
            )}
          </div>
        </div>
        {!failed ? (
          <>
            <div className="loading-prog-row">
              <span dir="ltr">{done}/{stages.length}</span>
              <span className="loading-prog-right" dir="ltr"><b>{pct}%</b> · {elapsedLabel}</span>
            </div>
            <div className="loading-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={title}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <div className="loading-stages" aria-live="polite">
              {stages.map((s, i) => (
                <div key={i} className={`stage ${s.state}`}>
                  <span className="stage-ic">
                    {s.state === "done" ? <Check size={14} aria-hidden /> : s.state === "active" ? <span className="spinner" /> : "○"}
                  </span>
                  <span className="stage-tx">
                    <span>{s.label}</span>
                    {i === activeIdx && (detail || s.detail) && (
                      <span className="loading-detail" dir="auto">{detail ?? s.detail}</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
            {stats && <div className="loading-meta" dir="auto">{stats}</div>}
            {footerNote && <div className="loading-foot">{footerNote}</div>}
            {onClose && (
              <div className="loading-actions">
                <button onClick={onClose}>{closeLabel ?? t("loading.cancel")}</button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="loading-stages" aria-hidden={false}>
              {stages.map((s, i) => (
                <div key={i} className={`stage ${s.state}${i === activeIdx ? " failed" : ""}`}>
                  <span className="stage-ic">
                    {s.state === "done" ? <Check size={14} aria-hidden /> : i === activeIdx ? <AlertTriangle size={14} aria-hidden /> : "○"}
                  </span>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            {failedLabel && <div className="loading-meta" dir="auto">{failedLabel}</div>}
            <div className="loading-error" role="alert">
              <span className="empty-ic bad" style={{ width: 40, height: 40, margin: 0 }} aria-hidden>
                <AlertTriangle size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ color: "var(--text)", fontSize: 13, fontWeight: 700 }}>{title}</div>
                <div className="src" dir="auto">{error}</div>
                {errorHint && <div className="loading-error-hint">{errorHint}</div>}
                <div className="row" style={{ marginTop: 6 }}>
                  {onRetry && <button className="primary" onClick={onRetry}>{t("loading.retry")}</button>}
                  {onPickAnother && <button onClick={onPickAnother}>{t("loading.chooseAnother")}</button>}
                  {onClose && <button onClick={onClose}>{closeLabel ?? t("common.close")}</button>}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
