import { useState } from "react";
import type { Settings } from "./settings";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", fontSize: 13 }}>
      <span style={{ width: 150, color: "var(--muted)" }}>{label}</span>
      {children}
    </label>
  );
}

const TABS = [
  { id: "editor", label: "✏️ Editor" },
  { id: "autosave", label: "💾 Auto-save" },
  { id: "robot", label: "🤖 Robot defaults" },
  { id: "ai", label: "✨ AI" },
] as const;

export default function SettingsModal({ settings, onChange, onClose }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("editor");
  const set = <K extends keyof Settings, F extends keyof Settings[K]>(section: K, field: F, value: Settings[K][F]) =>
    onChange({ ...settings, [section]: { ...settings[section], [field]: value } });

  return (
    <div className="modal-back">
      <div className="modal settings-modal">
        <h3 style={{ margin: "0 0 4px" }}>Settings</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          App preferences (this machine). Per-project Python / variables / Robot config live in the Env panel.
        </div>
        <div className="settings-layout">
          <div className="settings-side">
            {TABS.map((t) => (
              <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>
          <div className="settings-body">
            {tab === "editor" && (
              <>
                <Field label="Font size">
                  <input type="number" min={10} max={24} value={settings.editor.fontSize}
                    onChange={(e) => set("editor", "fontSize", Number(e.target.value) || 13)} style={{ width: 70 }} />
                </Field>
                <Field label="Word wrap">
                  <input type="checkbox" checked={settings.editor.wordWrap} onChange={(e) => set("editor", "wordWrap", e.target.checked)} />
                </Field>
                <Field label="Minimap">
                  <input type="checkbox" checked={settings.editor.minimap} onChange={(e) => set("editor", "minimap", e.target.checked)} />
                </Field>
              </>
            )}
            {tab === "autosave" && (
              <>
                <Field label="Enabled">
                  <input type="checkbox" checked={settings.autosave.enabled} onChange={(e) => set("autosave", "enabled", e.target.checked)} />
                </Field>
                <Field label="Delay (ms)">
                  <input type="number" min={300} max={10000} step={100} value={settings.autosave.delayMs}
                    onChange={(e) => set("autosave", "delayMs", Number(e.target.value) || 1500)} style={{ width: 90 }} />
                </Field>
              </>
            )}
            {tab === "robot" && (
              <>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                  Fallbacks when a project has no easyrf.toml yet. Projects with one use their own values.
                </div>
                <Field label="Python fallback">
                  <input value={settings.robot.python} onChange={(e) => set("robot", "python", e.target.value)}
                    placeholder="blank = auto-detect" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                <Field label="Log level">
                  <select value={settings.robot.logLevel} onChange={(e) => set("robot", "logLevel", e.target.value)}>
                    {["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].map((l) => <option key={l}>{l}</option>)}
                  </select>
                </Field>
                <Field label="Default variables">
                  <input value={settings.robot.defaultVars} onChange={(e) => set("robot", "defaultVars", e.target.value)}
                    placeholder="VAR:value, one per line" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
              </>
            )}
            {tab === "ai" && (
              <>
                <Field label="Provider">
                  <select value={settings.ai.provider} onChange={(e) => set("ai", "provider", e.target.value as Settings["ai"]["provider"])}>
                    <option value="ollama">Ollama (local)</option>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="custom">Custom OpenAI-compatible</option>
                  </select>
                </Field>
                <Field label="Model">
                  <input value={settings.ai.model} onChange={(e) => set("ai", "model", e.target.value)} placeholder="llama3.1 / gpt-4o / …" style={{ flex: 1 }} />
                </Field>
                <Field label="Endpoint">
                  <input value={settings.ai.endpoint} onChange={(e) => set("ai", "endpoint", e.target.value)}
                    placeholder="http://localhost:11434" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
              </>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button className="primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
