import { useState } from "react";
import { ArrowLeftRight, GripVertical, X } from "lucide-react";
import type { DockZone, PanelId } from "./settings";
import { PANEL_ICONS, panelIconForPack } from "./panelIcons";
import { useT } from "./i18n";

// Visible panel header: grip (drag to move the panel to another dock),
// title, and quick actions. Rendered for every dock — the wide bottom
// dock gets the same full-width bar so the space is used, not blank.
export default function DockPanelHeader({ id, zone, label, packId, onMove, onHide, draggingId, setDraggingId, setDragOverZone }: {
  id: PanelId;
  zone: DockZone;
  label: string;
  packId?: unknown;
  onMove: (id: PanelId, to: DockZone) => void;
  onHide: (id: PanelId) => void;
  draggingId: PanelId | null;
  setDraggingId: (id: PanelId | null) => void;
  setDragOverZone: (z: DockZone | null) => void;
}) {
  const { t } = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const Icon = panelIconForPack(id, packId);
  const zones: DockZone[] = ["left", "right", "bottom"];
  const zoneLabel = (z: DockZone) =>
    z === "left" ? t("dock.left") : z === "right" ? t("dock.right") : t("dock.bottom");

  return (
    <div
      className={`dockpanel-head${draggingId === id ? " dragging" : ""}`}
      data-zone={zone}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/x-easyrf-panel", id);
        e.dataTransfer.effectAllowed = "move";
        setDraggingId(id);
      }}
      onDragEnd={() => { setDragOverZone(null); setDraggingId(null); }}
      title={label}
    >
      <span className="dockpanel-grip" aria-hidden="true" title={t("dock.moveTo")}><GripVertical size={14} /></span>
      <span className="dockpanel-title">
        {Icon ? <span className="dockpanel-ic" aria-hidden="true"><Icon size={14} strokeWidth={2} /></span> : null}
        <span className="dockpanel-label">{label}</span>
      </span>
      <span className="dockpanel-actions">
        <button
          className="icon-btn dockpanel-btn"
          title={t("dock.moveTo")}
          aria-label={t("dock.moveTo")}
          aria-expanded={menuOpen}
          onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
        >
          <ArrowLeftRight size={14} aria-hidden="true" />
        </button>
        <button
          className="icon-btn dockpanel-btn"
          title={t("dock.hidePanel")}
          aria-label={t("dock.hidePanel")}
          onClick={(e) => { e.stopPropagation(); onHide(id); }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </span>
      {menuOpen && (
        <>
          <div
            className="dockpanel-veil"
            onClick={() => setMenuOpen(false)}
            onContextMenu={(e) => { e.preventDefault(); setMenuOpen(false); }}
          />
          <div className="dockpanel-move-menu" role="menu" aria-label={t("dock.moveTo")}>
            <div className="dock-menu-head">{t("dock.moveTo")}</div>
            {zones.filter((z) => z !== zone).map((z) => (
              <button key={z} role="menuitem" onClick={() => { onMove(id, z); setMenuOpen(false); }}>
                {zoneLabel(z)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
