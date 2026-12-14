import { useMemo, useState } from "react";
import { AlertTriangle, Bell, BellOff, BellRing, CheckCheck, CheckCircle2, ChevronDown, Info, Trash2, X, XCircle } from "lucide-react";
import type { ToastDesign, ToastKind } from "./settings";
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

export default function NotificationsCenter({ notifications, unread, quiet, design, onToggleQuiet, onMarkAllRead, onClear, onRemove, onMarkRead, onClose, onJump, onOpenSettings }: {
  notifications: NotificationItem[];
  unread: number;
  quiet: boolean;
  design?: ToastDesign;
  onToggleQuiet: () => void;
  onMarkAllRead: () => void;
  onClear: () => void;
  onRemove: (id: number) => void;
  onMarkRead: (id: number) => void;
  onClose: () => void;
  onJump?: (item: NotificationItem) => void;
  onOpenSettings?: () => void;
}) {
  void design;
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
          <span className="seg notif-seg" role="group" aria-label="filter">
            <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>{String(t("notif.filterAll" as any) ?? "All")}</button>
            <button className={filter === "unread" ? "on" : ""} onClick={() => setFilter("unread")}>{String(t("notif.filterUnread" as any) ?? `Unread${unread ? ` (${unread})` : ""}`)}</button>
          </span>
          <span className="notif-ddl">
            <select value={kind} onChange={(e) => setKind(e.target.value as any)} aria-label="kind">
              <option value="all">{String(t("notif.kindAll" as any) ?? "All kinds")}</option>
              <option value="success">{String(t("toast.success" as any) ?? "Success")}</option>
              <option value="error">{String(t("toast.error" as any) ?? "Error")}</option>
              <option value="warning">{String(t("toast.warning" as any) ?? "Warning")}</option>
              <option value="info">{String(t("toast.info" as any) ?? "Notice")}</option>
            </select>
            <ChevronDown size={13} aria-hidden />
          </span>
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
              <span className="notif-empty-ic" aria-hidden="true">
                {filter === "unread" || kind !== "all" ? <BellRing size={20} /> : <Bell size={20} />}
              </span>
              <div className="notif-empty-title">
                {filter === "unread"
                  ? String(t("notif.emptyUnread" as any) ?? "You're all caught up.")
                  : String(t("notif.empty" as any) ?? "No notifications yet.")}
              </div>
              <div className="notif-empty-hint">
                {filter === "unread" || kind !== "all"
                  ? String(t("notif.emptyFilteredHint" as any) ?? "Nothing matches these filters — try All.")
                  : String(t("notif.emptyHint" as any) ?? "Run tests, validate, or save — results land here.")}
              </div>
              {(filter !== "all" || kind !== "all") && (
                <button
                  className="notif-empty-btn"
                  onClick={() => { setFilter("all"); setKind("all"); }}
                >
                  {String(t("notif.showAll" as any) ?? "Show all")}
                </button>
              )}
            </div>
          )}
          {list.map((n) => {
            const Icon = ICONS[n.kind] ?? Info;
            return (
              <div
                key={n.id}
                className={`notif-row notif-${n.kind}${n.read ? " is-read" : " is-unread"}`}
                onClick={() => { onMarkRead(n.id); onJump?.(n); }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") { onMarkRead(n.id); onJump?.(n); } }}
                title={n.source ? `${n.source} — ${timeLabel(n.at, lang)}` : timeLabel(n.at, lang)}
              >
                {!n.read && <span className="notif-dot" aria-hidden />}
                <span className="notif-row-ic" aria-hidden="true"><Icon size={15} strokeWidth={2.2} /></span>
                <div className="notif-row-body">
                  <div className="notif-row-text">
                    {n.title?.trim() ? <strong>{n.title.trim()}</strong> : null}
                    {n.title?.trim() ? " — " : null}
                    {n.message}
                  </div>
                  <div className="notif-row-meta">
                    {n.source && <span>{n.source}</span>}
                    {n.source && <span aria-hidden>·</span>}
                    <span>{timeLabel(n.at, lang)}</span>
                  </div>
                </div>
                <button
                  className="notif-row-x"
                  onClick={(e) => { e.stopPropagation(); onRemove(n.id); }}
                  aria-label={String(t("toast.dismiss" as any) ?? "Dismiss")}
                  title={String(t("toast.dismiss" as any) ?? "Dismiss")}
                >
                  <X size={13} strokeWidth={2.4} />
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
