import { useMemo, useState } from "react";
import { AlertTriangle, Bell, BellOff, CheckCheck, CheckCircle2, Info, Trash2, X, XCircle } from "lucide-react";
import type { ToastKind } from "./settings";
import type { NotificationItem } from "./useToasts";
import { useT } from "./i18n";

const ICONS: Record<ToastKind, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

function timeLabel(at: number, lang: string): string {
  try {
    const d = new Date(at);
    const now = Date.now();
    const diff = Math.max(0, now - at);
    if (diff < 60_000) return lang === "ar" ? "الآن" : "now";
    if (diff < 3_600_000) {
      const m = Math.floor(diff / 60_000);
      return lang === "ar" ? `منذ ${m} د` : `${m}m ago`;
    }
    if (diff < 86_400_000) {
      const h = Math.floor(diff / 3_600_000);
      return lang === "ar" ? `منذ ${h} س` : `${h}h ago`;
    }
    return d.toLocaleString(lang === "ar" ? "ar" : "en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function NotificationsCenter({ notifications, unread, quiet, onToggleQuiet, onMarkAllRead, onClear, onRemove, onMarkRead, onClose, onJump, onOpenSettings }: {
  notifications: NotificationItem[];
  unread: number;
  quiet: boolean;
  onToggleQuiet: () => void;
  onMarkAllRead: () => void;
  onClear: () => void;
  onRemove: (id: number) => void;
  onMarkRead: (id: number) => void;
  onClose: () => void;
  onJump?: (item: NotificationItem) => void;
  onOpenSettings?: () => void;
}) {
  const { t, lang } = useT();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [kind, setKind] = useState<"all" | ToastKind>("all");

  const list = useMemo(() => {
    const sorted = [...notifications].sort((a, b) => b.at - a.at);
    return sorted.filter((n) => {
      if (filter === "unread" && n.read) return false;
      if (kind !== "all" && n.kind !== kind) return false;
      return true;
    });
  }, [notifications, filter, kind]);

  return (
    <div className="notif-veil" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }}>
      <div
        className="notif-center"
        role="dialog"
        aria-label={String(t("notif.center" as any) ?? "Notifications")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="notif-head">
          <span className="notif-title">
            <Bell size={14} aria-hidden />
            <b>{String(t("notif.center" as any) ?? "Notifications")}</b>
            {unread > 0 && <span className="notif-badge" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</span>}
          </span>
          <span className="notif-actions">
            <button
              className={quiet ? "on" : ""}
              onClick={onToggleQuiet}
              title={String(t(quiet ? "notif.quietOffHint" as any : "notif.quietOnHint" as any) ?? (quiet ? "Turn quiet off" : "Turn quiet on"))}
              aria-pressed={quiet}
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              {quiet ? <BellOff size={13} aria-hidden /> : <Bell size={13} aria-hidden />}
              {String(t(quiet ? "notif.quietOn" as any : "notif.quietOff" as any) ?? (quiet ? "Quiet on" : "Quiet"))}
            </button>
            <button onClick={onMarkAllRead} disabled={!unread} title={String(t("notif.markAll" as any) ?? "Mark all read")}>
              <CheckCheck size={13} aria-hidden />
            </button>
            <button onClick={onClear} disabled={!notifications.length} title={String(t("notif.clear" as any) ?? "Clear all")}>
              <Trash2 size={13} aria-hidden />
            </button>
            <button onClick={onClose} title={String(t("common.close" as any) ?? "Close")} aria-label="Close">
              <X size={13} aria-hidden />
            </button>
          </span>
        </div>

        <div className="notif-filters">
          <span className="seg" role="group" aria-label="filter">
            <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>{String(t("notif.filterAll" as any) ?? "All")}</button>
            <button className={filter === "unread" ? "on" : ""} onClick={() => setFilter("unread")}>{String(t("notif.filterUnread" as any) ?? `Unread${unread ? ` (${unread})` : ""}`)}</button>
          </span>
          <select value={kind} onChange={(e) => setKind(e.target.value as any)} aria-label="kind">
            <option value="all">{String(t("notif.kindAll" as any) ?? "All kinds")}</option>
            <option value="success">{String(t("toast.success" as any) ?? "Success")}</option>
            <option value="error">{String(t("toast.error" as any) ?? "Error")}</option>
            <option value="warning">{String(t("toast.warning" as any) ?? "Warning")}</option>
            <option value="info">{String(t("toast.info" as any) ?? "Notice")}</option>
          </select>
        </div>

        {quiet && (
          <div className="notif-quiet-note" role="status">
            <BellOff size={12} aria-hidden />
            <span>{String(t("notif.quietNote" as any) ?? "Quiet mode: popups are silenced, everything is still logged here.")}</span>
          </div>
        )}

        <div className="notif-list">
          {!list.length && (
            <div className="notif-empty">
              <Bell size={18} aria-hidden style={{ opacity: 0.5 }} />
              <div>{String(t("notif.empty" as any) ?? "No notifications yet.")}</div>
              <div className="muted" style={{ fontSize: 12 }}>{String(t("notif.emptyHint" as any) ?? "Run tests, validate, or save — results land here.")}</div>
            </div>
          )}
          {list.map((n) => {
            const Icon = ICONS[n.kind] ?? Info;
            return (
              <div key={n.id} className={`notif-row toast-${n.kind}${n.read ? " read" : ""}`}>
                <span className="toast-icon" aria-hidden="true"><Icon size={15} strokeWidth={2.1} /></span>
                <button
                  className="notif-main"
                  onClick={() => { onMarkRead(n.id); onJump?.(n); }}
                  title={n.source ? `${n.source} — ${timeLabel(n.at, lang)}` : timeLabel(n.at, lang)}
                >
                  <span className="notif-msg">{n.title ? <><b>{n.title}</b> — </> : null}{n.message}</span>
                  <span className="notif-meta">
                    {!n.read && <i className="notif-dot" aria-label="unread" />}
                    <span className="notif-src">{n.source}</span>
                    <span className="muted">·</span>
                    <span className="muted">{timeLabel(n.at, lang)}</span>
                  </span>
                </button>
                <button className="toast-close" onClick={() => onRemove(n.id)} aria-label={String(t("toast.dismiss" as any) ?? "Dismiss")}>
                  <X size={12} strokeWidth={2.4} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="notif-foot">
          <span className="muted" style={{ fontSize: 11 }}>
            {notifications.length
              ? String(t("notif.countHint" as any) ?? `${notifications.length} kept`).replace("{n}", String(notifications.length))
              : ""}
          </span>
          <span style={{ flex: 1 }} />
          {onOpenSettings && (
            <button onClick={onOpenSettings}>{String(t("notif.openSettings" as any) ?? "Notification settings")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
