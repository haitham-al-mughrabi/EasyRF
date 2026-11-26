export type AiProvider = "openai" | "anthropic" | "ollama" | "custom";

export type Settings = {
  editor: { fontSize: number; wordWrap: boolean; minimap: boolean };
  autosave: { enabled: boolean; delayMs: number };
  robot: { python: string; logLevel: string; defaultVars: string };
  ai: { provider: AiProvider; model: string; endpoint: string };
};

export const DEFAULT_SETTINGS: Settings = {
  editor: { fontSize: 13, wordWrap: true, minimap: false },
  autosave: { enabled: true, delayMs: 1500 },
  robot: { python: "", logLevel: "INFO", defaultVars: "DEVELOPMENT_ENVIRONMENT:uat" },
  ai: { provider: "ollama", model: "llama3.1", endpoint: "http://localhost:11434" },
};

const KEY = "easyrf.settings.v1";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const p = JSON.parse(raw);
    return {
      editor: { ...DEFAULT_SETTINGS.editor, ...(p.editor ?? {}) },
      autosave: { ...DEFAULT_SETTINGS.autosave, ...(p.autosave ?? {}) },
      robot: { ...DEFAULT_SETTINGS.robot, ...(p.robot ?? {}) },
      ai: { ...DEFAULT_SETTINGS.ai, ...(p.ai ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
