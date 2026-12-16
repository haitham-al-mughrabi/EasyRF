// Dock layout (left/right/bottom panels) extracted from App.tsx.
// Owns layout state, visibility, drag-drop, resizing, auto-hide, menus.
// Pure move — behavior identical. Owner passes settings/updateSettings +
// showToast/t/setTabMenu; render code in App is untouched (flat destructure).
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { DEFAULT_DOCK_LAYOUT, sanitizeDockLayout, type DockLayout, type DockZone, type PanelId, type Settings } from "./settings";

export default function useDockLayout(opts: {
  settings: Settings;
  updateSettings: (s: Settings) => void;
  showToast: (msg: string, kind: "success" | "error" | "warning" | "info") => void;
  t: (key: any, params?: any) => string;
  setTabMenu: (m: null) => void;
}) {
  const { settings, updateSettings, showToast, t, setTabMenu } = opts;
  const [dockMenu, setDockMenu] = useState<{ id: PanelId; x: number; y: number } | null>(null);
  // Global right-click menu (anywhere without its own menu): show/hide panels per dock.
  const [anyMenu, setAnyMenu] = useState<{ x: number; y: number } | null>(null);
  // Panels-menu state: filter text + collapsed categories (reset per open).
  const [panelFilter, setPanelFilter] = useState("");
  const [openCats, setOpenCats] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (anyMenu) {
      setPanelFilter("");
      setOpenCats({});
    }
  }, [anyMenu]);
  const [dragOverZone, setDragOverZone] = useState<DockZone | null>(null);
  const [draggingId, setDraggingId] = useState<PanelId | null>(null);
  const layout: DockLayout = useMemo(() => sanitizeDockLayout(settings.layout), [settings.layout]);
  const hiddenPanels = useMemo(
    () => new Set<string>(Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : []),
    [settings],
  );
  const visibleTabs = useCallback(
    (zone: DockZone): PanelId[] => layout.zones[zone].filter((p) => !hiddenPanels.has(p)),
    [layout, hiddenPanels],
  );

  function setLayout(next: DockLayout) {
    updateSettings({ ...settings, layout: sanitizeDockLayout(next) });
  }

  function panelZone(id: PanelId): DockZone {
    return (["left", "right", "bottom"] as DockZone[]).find((z) => layout.zones[z].includes(id)) ?? "bottom";
  }

  function focusPanel(id: PanelId) {
    // A hidden panel is revealed first so palette / health links keep working.
    const curHidden: string[] = Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : [];
    const panels = curHidden.includes(id)
      ? { hidden: curHidden.filter((p) => p !== id) as PanelId[] }
      : settings.panels;
    const zone = panelZone(id);
    if (layout.hidden[zone]) {
      updateSettings({
        ...settings,
        panels,
        layout: sanitizeDockLayout({ ...layout, hidden: { ...layout.hidden, [zone]: false }, active: { ...layout.active, [zone]: id } }),
      });
      return;
    }
    if (layout.active[zone] === id && !curHidden.includes(id)) return;
    updateSettings({
      ...settings,
      panels,
      layout: sanitizeDockLayout({ ...layout, active: { ...layout.active, [zone]: id } }),
    });
  }

  function panelTitle(id: PanelId): string {
    switch (id) {
      case "explorer": return t("dock.explorer");
      case "keywords": return t("side.keywordsVars");
      case "ai": return t("side.ai");
      case "results": return t("tabs.results");
      case "search": return t("tabs.search");
      case "kanban": return t("tabs.kanban");
      case "notes": return t("tabs.notes");
      case "terminal": return t("tabs.terminal");
      case "git": return t("tabs.git");
      case "filehistory": return (t as any)("tabs.filehistory") ?? "File history";
      case "stats": return t("tabs.stats");
      case "problems": return t("tabs.problems");
      case "tags": return t("tabs.tags");
      case "bookmarks": return t("tabs.bookmarks");
      case "snippets": return t("tabs.snippets");
      case "profiles": return t("tabs.profiles");
      case "imports": return t("tabs.imports");
      case "vars": return t("tabs.vars");
      case "docs": return t("tabs.docs");
      case "dupes": return t("tabs.dupes");
      case "health": return t("tabs.health");
      case "libs": return t("tabs.libs");
      case "widgets": return t("tabs.widgets");
      case "datagen": return t("tabs.datagen");
      case "performance": return (t as any)("tabs.performance") ?? "Performance";
      case "outline": return (t as any)("tabs.outline") ?? "Outline";
      case "suites": return (t as any)("tabs.suites") ?? "Suites";
      case "debug": return (t as any)("tabs.debug") ?? "Debug";
      case "history": return (t as any)("tabs.history") ?? "History";
      case "coverage": return (t as any)("tabs.coverage") ?? "Coverage";
      case "env": return (t as any)("tabs.env") ?? "Environments";
      case "db": return (t as any)("tabs.db") ?? "Database";
      case "trace": return (t as any)("tabs.trace") ?? "Traceability";
      case "evidence": return (t as any)("tabs.evidence") ?? "Evidence";
      case "todos": return (t as any)("tabs.todos") ?? "TODOs";
      case "clipboard": return (t as any)("tabs.clipboard") ?? "Clipboard";
      case "codeeditor": return (t as any)("tabs.codeeditor") ?? "Code editor";
      default: return id;
    }
  }

  // Hide a single panel via the dock menu (same as unchecking it in
  // Settings → Panels). A toast says how to bring it back; restorable via
  // palette (focusPanel unhides), Settings → Panels → Show all, or move.
  // (Double-clicking a tab no longer does this — it collapses the dock.)
  function hidePanel(id: PanelId) {
    const curHidden: string[] = Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : [];
    if (curHidden.includes(id)) return;
    updateSettings({ ...settings, panels: { hidden: [...curHidden, id] as PanelId[] } });
    showToast(t("dock.hiddenHint", { name: panelTitle(id) }), "info");
  }

  // Toggle a single panel's visibility (same store as Settings → Panels).
  function togglePanelHidden(id: PanelId) {
    const curHidden: string[] = Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : [];
    const next = curHidden.includes(id) ? curHidden.filter((p) => p !== id) : [...curHidden, id];
    updateSettings({ ...settings, panels: { hidden: next as PanelId[] } });
  }

  // Right-click anywhere without its own menu → panel show/hide menu.
  // Skips events already handled (dock tabs, tree, editor tabs, veils) and
  // native-menu surfaces (inputs, monaco, modals, palette, toasts).
  // Work area (center editor) is excluded — right-click there must never
  // pop the Panels menu over the work area.
  useEffect(() => {
    const onMenu = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (!t || typeof t.closest !== "function") return;
      if (t.closest("input, textarea, select, [contenteditable], .monaco-editor, .monaco-menu, .modal, .palette, .dock-menu, .dock-menu-veil, .toast-card, .ctx-menu, .ctx-veil, .ctx-sub-floating")) return;
      if (t.closest(".center, .split-container, .split-pane, .empty-editor, .folderview-wrap, .folderview")) return;
      e.preventDefault();
      setDockMenu(null);
      setTabMenu(null);
      setAnyMenu({ x: e.clientX, y: e.clientY });
    };
    document.addEventListener("contextmenu", onMenu);
    return () => document.removeEventListener("contextmenu", onMenu);
  }, [setTabMenu]);

  function movePanel(id: PanelId, to: DockZone, index?: number) {
    const zones: Record<DockZone, PanelId[]> = {
      left: layout.zones.left.filter((p) => p !== id),
      right: layout.zones.right.filter((p) => p !== id),
      bottom: layout.zones.bottom.filter((p) => p !== id),
    };
    const fromZone = (Object.keys(layout.zones) as DockZone[]).find((z) => layout.zones[z].includes(id));
    const fromIdx = fromZone ? layout.zones[fromZone].indexOf(id) : -1;
    let idx = index ?? zones[to].length;
    if (fromZone === to && fromIdx >= 0 && fromIdx < idx) idx -= 1;
    idx = Math.max(0, Math.min(idx, zones[to].length));
    zones[to].splice(idx, 0, id);
    const active = { ...layout.active };
    for (const z of ["left", "right", "bottom"] as DockZone[]) {
      if (zones[z].length && !zones[z].includes(active[z])) active[z] = zones[z][zones[z].length - 1];
    }
    if (zones[to].length) active[to] = id;
    setLayout({ zones, active, sizes: layout.sizes, hidden: layout.hidden, autoHide: layout.autoHide, orient: layout.orient, iconsOnly: layout.iconsOnly });
    setDockMenu(null);
    setDragOverZone(null);
  }

  function resetLayout() {
    setLayout(DEFAULT_DOCK_LAYOUT);
  }

  function toggleDock(zone: DockZone) {
    setLayout({ ...layout, hidden: { ...layout.hidden, [zone]: !layout.hidden[zone] } });
  }

  function setAutoHide(zone: DockZone, v: boolean) {
    // Turning auto-hide off restores a dock it collapsed — otherwise `hidden`
    // stays stuck and the dock keeps behaving as if auto-hide were still on.
    if (!v) cancelAutoCollapse(zone);
    setLayout(sanitizeDockLayout({
      ...layout,
      autoHide: { ...layout.autoHide, [zone]: v },
      hidden: { ...layout.hidden, [zone]: v ? layout.hidden[zone] : false },
    }));
  }

  // Mouse-away auto-collapse: an expanded dock with auto-hide ON collapses
  // once the pointer rests outside it (grace delay, cancelled on re-enter).
  // Skipped while interacting: open menus, panel drags, dock resizing.
  // Uses refs so the delayed check sees the latest state at fire time.
  const dockMenuRef = useRef(dockMenu);
  dockMenuRef.current = dockMenu;
  const anyMenuRef = useRef(anyMenu);
  anyMenuRef.current = anyMenu;
  const draggingRef = useRef(draggingId);
  draggingRef.current = draggingId;
  const autoCollapseTimers = useRef<Partial<Record<DockZone, ReturnType<typeof setTimeout>>>>({});
  const AUTO_COLLAPSE_MS = 800;
  function cancelAutoCollapse(zone?: DockZone) {
    if (zone) {
      const t = autoCollapseTimers.current[zone];
      if (t) { clearTimeout(t); delete autoCollapseTimers.current[zone]; }
      return;
    }
    for (const z of ["left", "right", "bottom"] as DockZone[]) cancelAutoCollapse(z);
  }
  function scheduleAutoCollapse(zone: DockZone) {
    cancelAutoCollapse(zone);
    if (!layout.autoHide[zone] || layout.hidden[zone]) return;
    autoCollapseTimers.current[zone] = setTimeout(() => {
      delete autoCollapseTimers.current[zone];
      const cur = layoutRef.current;
      if (!cur.autoHide[zone] || cur.hidden[zone]) return;
      if (sizeDrag.current) return;
      if (draggingRef.current) return;
      if (anyMenuRef.current) return;
      const m = dockMenuRef.current;
      if (m) {
        const mz = (["left", "right", "bottom"] as DockZone[]).find((z) => cur.zones[z].includes(m.id)) ?? "bottom";
        if (mz === zone) return;
      }
      setLayoutRef.current({ ...cur, hidden: { ...cur.hidden, [zone]: true } });
    }, AUTO_COLLAPSE_MS);
  }

  function dockShowTitle(zone: DockZone): string {
    return zone === "left" ? t("dock.showLeft") : zone === "right" ? t("dock.showRight") : t("dock.showBottom");
  }

  function dockHideTitle(zone: DockZone): string {
    return zone === "left" ? t("dock.hideLeft") : zone === "right" ? t("dock.hideRight") : t("dock.hideBottom");
  }

  const sizeDrag = useRef<null | { zone: DockZone; base: DockLayout; parentLeft: number; parentRight: number; parentBottom: number; el: HTMLElement }>(null);
  const sizeRaf = useRef(0);

  function clampDockSize(zone: DockZone, v: number): number {
    if (zone === "bottom") return Math.min(640, Math.max(120, Math.round(v)));
    return Math.min(720, Math.max(180, Math.round(v)));
  }

  function onResizerDown(e: RPointerEvent, zone: DockZone) {
    const col = (e.currentTarget as HTMLElement).parentElement;
    const wb = col?.closest(".workbench");
    const r = wb?.getBoundingClientRect();
    if (!col || !r) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    sizeDrag.current = { zone, base: layout, parentLeft: r.left, parentRight: r.right, parentBottom: r.bottom, el: e.currentTarget as HTMLElement };
    (e.currentTarget as HTMLElement).classList.add("dragging");
    document.body.classList.add(zone === "bottom" ? "docking-h" : "docking-v");
    const move = (ev: PointerEvent) => {
      const d = sizeDrag.current;
      if (!d) return;
      const rect = col.getBoundingClientRect();
      // Physical side: compare dock edges to workbench edges (direction-agnostic).
      const onLeftEdge = Math.abs(rect.left - d.parentLeft) < Math.abs(rect.right - d.parentRight);
      const raw = d.zone === "bottom" ? d.parentBottom - ev.clientY : onLeftEdge ? ev.clientX - d.parentLeft : d.parentRight - ev.clientX;
      const size = clampDockSize(d.zone, raw);
      cancelAnimationFrame(sizeRaf.current);
      sizeRaf.current = requestAnimationFrame(() => {
        const cur = sizeDrag.current;
        if (!cur) return;
        const l = sanitizeDockLayout({ ...cur.base, sizes: { ...cur.base.sizes, [cur.zone]: size } });
        updateSettings({ ...settings, layout: l });
      });
    };
    const up = () => {
      sizeDrag.current?.el.classList.remove("dragging");
      sizeDrag.current = null;
      document.body.classList.remove("docking-v", "docking-h");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function activeOf(zone: DockZone): PanelId | undefined {
    const tabs = visibleTabs(zone);
    if (!tabs.length) return undefined;
    return tabs.includes(layout.active[zone]) ? layout.active[zone] : tabs[0];
  }

  // Keep the active tab visible: dock strips scroll horizontally with a hidden
  // scrollbar, so without this the active tab can sit off-screen (e.g. Data Gen
  // at the far right of a crowded bottom dock). Runs post-paint and verifies
  // with rect math, so it holds even when scrollIntoView no-ops in the webview.
  useEffect(() => {
    const follow = () => {
      for (const z of ["left", "right", "bottom"] as DockZone[]) {
        try {
          const bar = document.querySelector(`.docktabbar[data-zone="${z}"]`) as HTMLElement | null;
          const id = activeOf(z);
          if (!bar || !id) continue;
          const el = bar.querySelector(`[data-panel-tab="${id}"]`) as HTMLElement | null;
          if (!el) continue;
          el.scrollIntoView({ block: "nearest", inline: "nearest" });
          // Fallback: rect-delta math is direction-agnostic (holds in LTR and
          // in RTL, where scrollLeft goes negative in Chromium/WKWebView).
          // Tabs live in the inner .docktab-scroll so the hide/show chevron
          // stays pinned — measure and scroll that container, not the bar.
          const view = (bar.querySelector(".docktab-scroll") as HTMLElement | null) ?? bar;
          const barRect = view.getBoundingClientRect();
          const elRect = el.getBoundingClientRect();
          if (elRect.left < barRect.left) view.scrollLeft += elRect.left - barRect.left - 8;
          else if (elRect.right > barRect.right) view.scrollLeft += elRect.right - barRect.right + 8;
        } catch { /* ignore */ }
      }
    };
    const raf = requestAnimationFrame(follow);
    // Window/dock resizes can also push the active tab out of view.
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => follow()) : null;
    try {
      document.querySelectorAll(".docktabbar").forEach((b) => ro?.observe(b));
    } catch { /* ignore */ }
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
    // Re-run when tab order, visibility or the active tab in any zone changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.zones, layout.active, hiddenPanels]);

  // Auto-hide: when enabled for a dock, a primary click/tap outside that dock
  // collapses the whole dock (all panels on that side together — never a
  // single panel). Right-clicks never trigger (so the dock menu stays usable),
  // clicks inside menus/modals/palette never trigger, and the dock you're
  // interacting with stays open. Restore via rails, shortcuts or palette.
  // Uses refs so the outside-click handler always sees the latest layout and
  // settings (avoids stale-closure clobbering zones/active/sizes).
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const setLayoutRef = useRef(setLayout);
  setLayoutRef.current = setLayout;
  useEffect(() => {
    const anyOn = (["left", "right", "bottom"] as DockZone[]).some((z) => layout.autoHide[z] && !layout.hidden[z]);
    if (!anyOn) return;
    const onDown = (e: PointerEvent) => {
      const cur = layoutRef.current;
      if (e.button === 2) return;
      const t = e.target as HTMLElement | null;
      if (!t || !(t as HTMLElement).closest) return;
      if (t.closest(".dock-menu, .dock-menu-veil, .modal, .palette, .toast, .toasts")) return;
      const inside = t.closest("[data-dock]");
      const keep = inside?.getAttribute("data-dock") as DockZone | null;
      const next = { ...cur.hidden };
      let changed = false;
      for (const z of ["left", "right", "bottom"] as DockZone[]) {
        if (cur.autoHide[z] && !cur.hidden[z] && z !== keep) {
          next[z] = true;
          changed = true;
        }
      }
      if (changed) setLayoutRef.current({ ...cur, hidden: next });
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.autoHide, layout.hidden]);

  return {
    layout, hiddenPanels, visibleTabs, setLayout, panelZone,
    focusPanel, hidePanel, togglePanelHidden, movePanel, resetLayout,
    toggleDock, setAutoHide, dockShowTitle, dockHideTitle,
    scheduleAutoCollapse, cancelAutoCollapse,
    onResizerDown, clampDockSize, activeOf, panelTitle,
    dockMenu, setDockMenu, anyMenu, setAnyMenu, panelFilter, setPanelFilter,
    openCats, setOpenCats, dragOverZone, setDragOverZone, draggingId, setDraggingId,
  };
}
