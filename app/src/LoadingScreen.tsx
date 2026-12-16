import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, FolderOpen, RefreshCw, X } from "lucide-react";
import { useT } from "./i18n";

export type LoadStage = { label: string; state: "done" | "active" | "pending" };

const RING_BOX = 64;
const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

export default function LoadingScreen({ eyebrow, projectName, projectPath, headline, meta, note, steps, progress, startedAt, error, failedLabel, errorHint, onRetry, onPickAnother, onClose, closeLabel }: {
  /** Small line above the project name, e.g. "Opening project…". */
  eyebrow: string;
  /** Project folder name — the hero of the card. */
  projectName?: string | null;
  /** Full path, truncated mono, selectable for copy. */
  projectPath?: string | null;
  /** Single live status line (current step + dynamic detail). */
  headline?: string | null;
  /** Static facts, e.g. "1,234 files". Elapsed time is appended automatically. */
  meta?: string | null;
  /** Quiet footnote, e.g. what keeps loading in the background. */
  note?: string | null;
  steps: LoadStage[];
  /** Explicit 0-100 target, tweened so fast phases sweep instead of jumping.
   *  `null` renders an indeterminate ring (used before a project is known). */
  progress: number | null;
  startedAt?: number;
  error?: string | null;
  failedLabel?: string | null;
  errorHint?: string | null;
  onRetry?: () => void;
  onPickAnother?: () => void;
  /** Dismisses an error, or cancels a load still in progress. */
  onClose?: () => void;
  closeLabel?: string;
}) {
  const { t } = useT();
  const failed = !!error;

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

  // The displayed value eases toward the target: with only a few coarse
  // phases, raw step math would jump (e.g. 17% straight to 100% when the fast
  // phases finish between frames). Tweening turns that into a visible sweep.
  const target = progress == null || failed
    ? null
    : Math.max(0, Math.min(100, Math.round(progress)));
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (target == null || display === target) return;
    const id = setInterval(() => {
      setDisplay((d) => {
        if (d === target) return d;
        const diff = target - d;
        if (Math.abs(diff) < 1) return target;
        // Hurry toward 100 so the ring lands before the loader dismisses.
        const rate = target === 100 ? 0.4 : 0.25;
        const minStep = target === 100 ? 3 : 1;
        const step = Math.max(minStep, Math.abs(diff) * rate);
        return d + Math.sign(diff) * Math.min(step, Math.abs(diff));
      });
    }, 50);
    return () => clearInterval(id);
  }, [target, display]);
  const pct = Math.round(display);

  const activeIdx = steps.findIndex((s) => s.state === "active");
  const subline = [meta, elapsedLabel].filter(Boolean).join(" · ");

  return (
    <div className="loading-screen">
      <div className="loading-card">
        <div className="loading-top">
          <div className="loading-mark" aria-hidden="true">
            {failed ? (
              <span className="loading-mark-error">
                <AlertTriangle size={26} />
              </span>
            ) : (
              <>
                <svg
                  className={`loading-ring${target == null ? " is-indeterminate" : ""}`}
                  viewBox={`0 0 ${RING_BOX} ${RING_BOX}`}
                  width={RING_BOX}
                  height={RING_BOX}
                >
                  {target == null ? (
                    <circle
                      className="loading-ring-arc"
                      cx={RING_BOX / 2}
                      cy={RING_BOX / 2}
                      r={RING_R}
                    />
                  ) : (
                    <>
                      <circle
                        className="loading-ring-track"
                        cx={RING_BOX / 2}
                        cy={RING_BOX / 2}
                        r={RING_R}
                      />
                      <circle
                        className="loading-ring-value"
                        cx={RING_BOX / 2}
                        cy={RING_BOX / 2}
                        r={RING_R}
                        strokeDasharray={RING_C}
                        strokeDashoffset={RING_C * (1 - pct / 100)}
                      />
                    </>
                  )}
                </svg>
                <img className="brand-icon loading-mark-icon" src="/app-icon.png" alt="" />
              </>
            )}
          </div>
          <div className="loading-head-tx">
            <div className="loading-eyebrow">{eyebrow}</div>
            {projectName && <div className="loading-title" dir="auto">{projectName}</div>}
            {projectPath && (
              <div className="loading-path" title={projectPath} dir="auto">{projectPath}</div>
            )}
          </div>
        </div>

        {!failed ? (
          <>
            <div className="loading-status" role="status">
              <span className="loading-headline" dir="auto">{headline}</span>
              {target != null && <span className="loading-pct" dir="ltr">{pct}%</span>}
            </div>
            {subline && <div className="loading-subline" dir="auto">{subline}</div>}
            <ol className="loading-steps">
              {steps.map((s, i) => (
                <li
                  key={i}
                  className={`step ${s.state}`}
                  aria-current={i === activeIdx ? "step" : undefined}
                >
                  <span className="step-ic">
                    {s.state === "done"
                      ? <Check size={13} aria-hidden />
                      : s.state === "active"
                        ? <span className="spinner spinner-sm" />
                        : <span className="step-dot" />}
                  </span>
                  <span className="step-label">{s.label}</span>
                </li>
              ))}
            </ol>
            {note && <p className="loading-note">{note}</p>}
            {onClose && (
              <button type="button" className="loading-cancel" onClick={onClose}>
                <X size={14} aria-hidden />
                <span>{closeLabel ?? t("loading.cancel")}</span>
              </button>
            )}
          </>
        ) : (
          <>
            <ol className="loading-steps">
              {steps.map((s, i) => (
                <li
                  key={i}
                  className={`step ${s.state}${i === activeIdx ? " is-failed" : ""}`}
                >
                  <span className="step-ic">
                    {s.state === "done"
                      ? <Check size={13} aria-hidden />
                      : i === activeIdx
                        ? <AlertTriangle size={13} aria-hidden />
                        : <span className="step-dot" />}
                  </span>
                  <span className="step-label">{s.label}</span>
                </li>
              ))}
            </ol>
            {failedLabel && <div className="loading-failed-label" dir="auto">{failedLabel}</div>}
            <div className="loading-error" role="alert">
              <p className="loading-error-msg" dir="auto">{error}</p>
              {errorHint && <p className="loading-error-hint">{errorHint}</p>}
              <div className="loading-error-actions">
                {onRetry && (
                  <button type="button" className="primary" onClick={onRetry}>
                    <RefreshCw size={14} aria-hidden />
                    <span>{t("loading.retry")}</span>
                  </button>
                )}
                {onPickAnother && (
                  <button type="button" onClick={onPickAnother}>
                    <FolderOpen size={14} aria-hidden />
                    <span>{t("loading.chooseAnother")}</span>
                  </button>
                )}
                {onClose && (
                  <button type="button" onClick={onClose}>
                    <span>{closeLabel ?? t("common.close")}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
