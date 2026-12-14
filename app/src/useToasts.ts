// Toast state + persistent notification center (extracted from App.tsx).
// Pure helpers are unit-tested via scripts/toasts-logic.test.mjs.
import { useCallback, useEffect, useRef, useState } from "react";
import type { NotificationSettings, ToastKind } from "./settings";
import { sanitizeNotifications } from "./settings";
import type { ToastItem } from "./Toasts";

/** Max toast cards kept on screen (older ones are dropped). */
export const MAX_VISIBLE_TOASTS = 5;
/** Error messages longer than this are truncated with an ellipsis. */
export const MAX_TOAST_MESSAGE_LENGTH = 420;
/** localStorage key for the persistent notification history. */
export const NOTIFICATION_STORAGE_KEY = "easyrf.notifications.v1";
/** Hard cap even if settings ask for more (cheap DOM + storage). */
export const MAX_NOTIFICATION_HISTORY = 200;

export type NotificationItem = {
  id: number;
  kind: ToastKind;
  message: string;
  title?: string;
  /** Producer id: "run" | "health" | "session" | "git" | "app" | ... */
  source: string;
  at: number;
  read: boolean;
};

export type ToastOptions = { title?: string; source?: string };

function normalizeToastOptions(opts?: ToastOptions | string): ToastOptions {
  if (!opts) return {};
  if (typeof opts === "string") return { source: opts };
  return opts;
}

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

/** Quiet mode: suppress the popup. Errors can still break through. */
export function isPopupSuppressed(notif: NotificationSettings, kind: ToastKind): boolean {
  const s = sanitizeNotifications(notif);
  if (!s.quiet) return false;
  if (kind === "error" && s.quietAllowErrors) return false;
  return true;
}

/** Cap for the persisted center (settings-driven, hard-clamped). */
export function notificationHistoryLimit(notif: NotificationSettings): number {
  return sanitizeNotifications(notif).historyLimit;
}

function loadStoredNotifications(limit: number): NotificationItem[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((n) => n && typeof n.message === "string")
      .map((n) => ({
        id: typeof n.id === "number" ? n.id : Date.now() + Math.random(),
        kind: (["success", "error", "warning", "info"] as ToastKind[]).includes(n.kind) ? (n.kind as ToastKind) : ("info" as ToastKind),
        message: String(n.message).slice(0, MAX_TOAST_MESSAGE_LENGTH),
        title: typeof n.title === "string" ? n.title.slice(0, 120) : undefined,
        source: typeof n.source === "string" && n.source ? n.source.slice(0, 40) : "app",
        at: typeof n.at === "number" ? n.at : Date.now(),
        read: n.read !== false,
      }))
      .slice(-limit);
  } catch {
    return [];
  }
}

function persistNotifications(items: NotificationItem[]) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(items.slice(-MAX_NOTIFICATION_HISTORY)));
  } catch {
    /* storage optional */
  }
}

export function useToasts(notifications: NotificationSettings) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const sane = sanitizeNotifications(notifications);
  const [items, setItems] = useState<NotificationItem[]>(() => loadStoredNotifications(sane.historyLimit));
  const toastId = useRef(0);
  const notifId = useRef(0);

  // Seed the id counter past any restored entries so ids stay unique.
  useEffect(() => {
    try {
      const max = items.reduce((a, n) => Math.max(a, n.id), 0);
      if (Number.isFinite(max)) notifId.current = Math.max(notifId.current, Math.floor(max));
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the stored history within the configured limit when settings change.
  useEffect(() => {
    setItems((prev) => {
      if (prev.length <= sane.historyLimit) return prev;
      const next = prev.slice(-sane.historyLimit);
      persistNotifications(next);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sane.historyLimit]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const pushNotification = useCallback(
    (raw: string, kind: ToastKind = "info", opts?: ToastOptions | string) => {
      const o = normalizeToastOptions(opts);
      const message = kind === "error" ? cleanToastMessage(raw) : String(raw ?? "");
      if (!message.trim()) return;
      const id = ++notifId.current || (notifId.current = Date.now());
      const entry: NotificationItem = {
        id,
        kind,
        message: message.trim(),
        title: o.title?.trim()?.slice(0, 120) || undefined,
        source: (o.source?.trim() || "app").slice(0, 40),
        at: Date.now(),
        read: false,
      };
      const limit = notificationHistoryLimit(notifications);
      setItems((prev) => {
        const next = [...prev, entry].slice(-limit);
        persistNotifications(next);
        return next;
      });
      return id;
    },
    [notifications],
  );

  const pushToast = useCallback(
    (raw: string, kind: ToastKind = "info", opts?: ToastOptions | string) => {
      const o = normalizeToastOptions(opts);
      const id = pushNotification(raw, kind, o);
      if (isPopupSuppressed(notifications, kind)) return;
      const message = kind === "error" ? cleanToastMessage(raw) : String(raw ?? "");
      if (!message.trim()) return;
      const tid = ++toastId.current;
      setToasts((prev) => [...prev.slice(-(MAX_VISIBLE_TOASTS - 1)), { id: tid, kind, message, title: o.title }]);
      setTimeout(() => dismissToast(tid), toastTimeoutMs(notifications, kind));
      return id;
    },
    [notifications, dismissToast, pushNotification],
  );

  const showToast = useCallback(
    (msg: string, kind: ToastKind = "info", opts?: ToastOptions | string) => {
      pushToast(msg, kind, opts);
    },
    [pushToast],
  );

  const markRead = useCallback((id: number) => {
    setItems((prev) => {
      if (!prev.some((n) => n.id === id && !n.read)) return prev;
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      persistNotifications(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setItems((prev) => {
      if (!prev.some((n) => !n.read)) return prev;
      const next = prev.map((n) => ({ ...n, read: true }));
      persistNotifications(next);
      return next;
    });
  }, []);

  const removeNotification = useCallback((id: number) => {
    setItems((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (next.length === prev.length) return prev;
      persistNotifications(next);
      return next;
    });
  }, []);

  const clearNotifications = useCallback(() => {
    setItems(() => {
      persistNotifications([]);
      return [];
    });
  }, []);

  const unread = items.reduce((a, n) => a + (n.read ? 0 : 1), 0);
  const quiet = sane.quiet;

  return {
    toasts,
    showToast,
    pushToast,
    dismissToast,
    notifications: items,
    unread,
    quiet,
    pushNotification,
    markRead,
    markAllRead,
    removeNotification,
    clearNotifications,
  };
}
