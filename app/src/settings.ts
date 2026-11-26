export type AiProvider = "openai" | "anthropic" | "ollama" | "custom";

export type Theme = "dark" | "light";
export type Lang = "en" | "ar";

export type Settings = {
  editor: { fontSize: number; wordWrap: boolean; minimap: boolean };
  autosave: { enabled: boolean; delayMs: number };
  robot: { python: string; logLevel: string; defaultVars: string };
  ai: { provider: AiProvider; model: string; endpoint: string };
  appearance: { theme: Theme };
  locale: { lang: Lang };
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, wordWrap: true, minimap: false },
  autosave: { enabled: true, delayMs: 1500 },
  robot: { python: "", logLevel: "INFO", defaultVars: "DEVELOPMENT_ENVIRONMENT:uat" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434" },
  appearance: { theme: "dark" },
  locale: { lang: "en" },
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
      appearance: { theme },
      locale: { lang },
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
