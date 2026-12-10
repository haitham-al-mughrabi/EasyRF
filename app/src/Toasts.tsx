import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { ToastDesign, ToastKind, ToastPosition } from "./settings";

export type ToastItem = {
  id: number;
  kind: ToastKind;
  message: string;
  title?: string;
};

const ICONS: Record<ToastKind, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const KIND_LABEL: Record<ToastKind, string> = {
  success: "Success",
  error: "Error",
  warning: "Warning",
  info: "Notice",
};

/** Designs that always show a bold title row (kind label when no custom title). */
const TITLED_DESIGNS: ReadonlySet<ToastDesign> = new Set(["titled", "center", "panel"]);

export default function Toasts({ toasts, position, design, onDismiss }: {
  toasts: ToastItem[];
  position: ToastPosition;
  design: ToastDesign;
  onDismiss: (id: number) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className={`toasts toasts-${position} toasts-${design}`} role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = ICONS[t.kind] ?? Info;
        return (
          <div key={t.id} className={`toast-card toast-${t.kind}`} onClick={() => onDismiss(t.id)}>
            <span className="toast-icon" aria-hidden="true">
              <Icon size={17} strokeWidth={2.1} />
            </span>
            <span className="toast-body">
              {t.title ? (
                <span className="toast-title">{t.title}</span>
              ) : TITLED_DESIGNS.has(design) ? (
                <span className="toast-title">{KIND_LABEL[t.kind] ?? t.kind}</span>
              ) : null}
              <span className="toast-text">{t.message}</span>
            </span>
            <button
              className="toast-close"
              aria-label="Dismiss notification"
              onClick={(e) => { e.stopPropagation(); onDismiss(t.id); }}
            >
              <X size={13} strokeWidth={2.4} />
            </button>
            <span className="toast-bar" aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}
