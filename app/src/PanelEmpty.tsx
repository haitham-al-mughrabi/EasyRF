import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { PANEL_ICONS } from "./panelIcons";
import type { PanelId } from "./settings";

// Designed empty state shared by all dock panels: icon tile (defaults to
// the panel's own icon), a short title, an optional hint, and an optional
// action button. `tone="ok"` paints the tile green for "all clean" states.
export default function PanelEmpty({ id, icon, title, hint, action, tone }: {
  id?: PanelId;
  icon?: LucideIcon;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  tone?: "ok";
}) {
  const Icon = icon ?? (id ? PANEL_ICONS[id] : undefined) ?? Inbox;
  return (
    <div className={`panel-empty${tone === "ok" ? " ok" : ""}`}>
      <span className="panel-empty-ic" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>
      <b className="panel-empty-title">{title}</b>
      {hint ? <span className="panel-empty-hint muted">{hint}</span> : null}
      {action ? <span className="panel-empty-action">{action}</span> : null}
    </div>
  );
}
