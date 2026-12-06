// Toast state + message policy (extracted from App.tsx).
// Pure helpers are unit-tested via scripts/toasts-logic.test.mjs.
import { useCallback, useRef, useState } from "react";
import type { NotificationSettings, ToastKind } from "./settings";
import { sanitizeNotifications } from "./settings";
import type { ToastItem } from "./Toasts";

/** Max toast cards kept on screen (older ones are dropped). */
export const MAX_VISIBLE_TOASTS = 5;
/** Error messages longer than this are truncated with an ellipsis. */
export const MAX_TOAST_MESSAGE_LENGTH = 420;

/** Strip noisy `Error:`/`Command failed:` prefixes and truncate. Never empty. */
export function cleanToastMessage(msg: string): string {
  let s = String(msg ?? "").trim();
  // Strip noisy prefixes from Rust/JS errors: "Error: ...", "invalid ...: ...".
  s = s.replace(/^(Error|Internal error|Command failed)\s*:\s*/i, "").trim();
  if (s.length > MAX_TOAST_MESSAGE_LENGTH) {
    s = `${s.slice(0, MAX_TOAST_MESSAGE_LENGTH - 3).trimEnd()}…`;
  }
  return s || "Something went wrong.";
}

/** Auto-dismiss delay: errors linger 1.5× the configured base. */
export function toastTimeoutMs(notif: NotificationSettings, kind: ToastKind): number {
  const base = sanitizeNotifications(notif).durationMs;
  return kind === "error" ? Math.round(base * 1.5) : base;
}

export function useToasts(notifications: NotificationSettings) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const pushToast = useCallback(
    (raw: string, kind: ToastKind = "info") => {
      const message = kind === "error" ? cleanToastMessage(raw) : String(raw ?? "");
      if (!message.trim()) return;
      const id = ++toastId.current;
      setToasts((prev) => [...prev.slice(-(MAX_VISIBLE_TOASTS - 1)), { id, kind, message }]);
      setTimeout(() => dismissToast(id), toastTimeoutMs(notifications, kind));
    },
    [notifications, dismissToast],
  );

  const showToast = useCallback(
    (msg: string, kind: ToastKind = "info") => {
      pushToast(msg, kind);
    },
    [pushToast],
  );

  return { toasts, showToast, pushToast, dismissToast };
}
