export type AiProvider = "openai" | "anthropic" | "ollama" | "custom";

export type Theme = "dark" | "light";
export type Lang = "en" | "ar";

export type DockZone = "left" | "right" | "bottom";
export type PanelId =
  | "explorer" | "keywords" | "ai"
  | "run" | "results" | "search" | "terminal" | "git" | "stats" | "problems";

export type DockLayout = {
  zones: Record<DockZone, PanelId[]>;
  active: Record<DockZone, PanelId>;
};

export const ALL_PANELS: PanelId[] = [
  "explorer", "keywords", "ai",
  "run", "results", "search", "terminal", "git", "stats", "problems",
];

export const DEFAULT_DOCK_LAYOUT: DockLayout = {
  zones: {
    left: ["explorer"],
    right: ["keywords", "ai"],
    bottom: ["run", "results", "search", "terminal", "git", "stats", "problems"],
  },
  active: { left: "explorer", right: "keywords", bottom: "run" },
};

export function sanitizeDockLayout(raw: unknown): DockLayout {
  const zones: Record<DockZone, PanelId[]> = { left: [], right: [], bottom: [] };
  const seen = new Set<PanelId>();
  const r = (raw ?? {}) as Partial<DockLayout>;
  for (const z of ["left", "right", "bottom"] as DockZone[]) {
    const list = Array.isArray((r.zones as any)?.[z]) ? (r.zones as any)[z] as unknown[] : [];
    for (const p of list) {
      if (typeof p === "string" && (ALL_PANELS as string[]).includes(p) && !seen.has(p as PanelId)) {
        seen.add(p as PanelId);
        zones[z].push(p as PanelId);
      }
    }
  }
  // Every panel must live in exactly one zone (append missing to their default home).
  for (const p of ALL_PANELS) {
    if (!seen.has(p)) {
      const home = (Object.keys(DEFAULT_DOCK_LAYOUT.zones) as DockZone[])
        .find((z) => DEFAULT_DOCK_LAYOUT.zones[z].includes(p)) ?? "bottom";
      zones[home].push(p);
    }
  }
  const active = { ...DEFAULT_DOCK_LAYOUT.active, ...((r.active ?? {}) as Partial<Record<DockZone, PanelId>>) };
  for (const z of ["left", "right", "bottom"] as DockZone[]) {
    if (!zones[z].includes(active[z])) active[z] = zones[z][0] ?? DEFAULT_DOCK_LAYOUT.active[z];
  }
  return { zones, active };
}

export type Settings = {
  editor: { fontSize: number; wordWrap: boolean; minimap: boolean };
  autosave: { enabled: boolean; delayMs: number };
  robot: { python: string; logLevel: string; defaultVars: string };
  ai: { provider: AiProvider; model: string; endpoint: string };
  git: { showTreeBadges: boolean };
  appearance: { theme: Theme };
  locale: { lang: Lang };
  layout: DockLayout;
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, wordWrap: true, minimap: false },
  autosave: { enabled: true, delayMs: 1500 },
  robot: { python: "", logLevel: "INFO", defaultVars: "DEVELOPMENT_ENVIRONMENT:uat" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434" },
  git: { showTreeBadges: true },
  appearance: { theme: "dark" },
  locale: { lang: "en" },
  layout: DEFAULT_DOCK_LAYOUT,
};

const KEY = "easyrf.settings.v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const p = JSON.parse(raw);
    const theme = p.appearance?.theme === "light" ? "light" : p.theme === "light" ? "light" : "dark";
    const lang = p.locale?.lang === "ar" || p.lang === "ar" ? "ar" : "en";
    return {
      editor: { ...DEFAULT_SETTINGS.editor, ...(p.editor ?? {}) },
      autosave: { ...DEFAULT_SETTINGS.autosave, ...(p.autosave ?? {}) },
      robot: { ...DEFAULT_SETTINGS.robot, ...(p.robot ?? {}) },
      ai: { ...DEFAULT_SETTINGS.ai, ...(p.ai ?? {}) },
      git: { ...DEFAULT_SETTINGS.git, ...((p as any).git ?? {}) },
      appearance: { theme },
      locale: { lang },
      layout: sanitizeDockLayout((p as any).layout),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export type RecentProject = { path: string; name: string; openedAt: number };
const RECENTS_KEY = "easyrf.recents.v1";
const MAX_RECENTS = 12;

export function loadRecents(): RecentProject[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((r) => r && typeof r.path === "string") : [];
  } catch {
    return [];
  }
}

export function recordRecent(path: string): RecentProject[] {
  const name = path.replace(/[/\\]+$/, "").split(/[/\\]/).slice(-1)[0] || path;
  const rest = loadRecents().filter((r) => r.path !== path);
  const next = [{ path, name, openedAt: Date.now() }, ...rest].slice(0, MAX_RECENTS);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  return next;
}

export function removeRecent(path: string): RecentProject[] {
  const next = loadRecents().filter((r) => r.path !== path);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
  return next;
}

export function clearRecents(): RecentProject[] {
  localStorage.removeItem(RECENTS_KEY);
  return [];
}
