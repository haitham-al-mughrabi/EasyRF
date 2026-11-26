import type { Settings } from "./settings";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", fontSize: 13 }}>
      <span style={{ width: 170, color: "var(--muted)" }}>{label}</span>
      {children}
    </label>
  );
}

export default function SettingsModal({ settings, onChange, onClose }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void;
}) {
  const set = <K extends keyof Settings, F extends keyof Settings[K]>(section: K, field: F, value: Settings[K][F]) =>
    onChange({ ...settings, [section]: { ...settings[section], [field]: value } });

  return (
    <div className="modal-back">
      <div className="modal" style={{ width: 560 }}>
        <h3 style={{ margin: "0 0 4px" }}>Settings</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>Stored locally in this app (localStorage). Robot/AI sections feed the Runner and AI panel.</div>

        <h4 style={{ margin: "10px 0 2px" }}>Editor</h4>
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

        <h4 style={{ margin: "10px 0 2px" }}>Auto-save</h4>
        <Field label="Enabled">
          <input type="checkbox" checked={settings.autosave.enabled} onChange={(e) => set("autosave", "enabled", e.target.checked)} />
        </Field>
        <Field label="Delay (ms)">
          <input type="number" min={300} max={10000} step={100} value={settings.autosave.delayMs}
            onChange={(e) => set("autosave", "delayMs", Number(e.target.value) || 1500)} style={{ width: 90 }} />
        </Field>

        <h4 style={{ margin: "10px 0 2px" }}>Robot &amp; Browser</h4>
        <Field label="Python (blank = auto)">
          <input value={settings.robot.python} onChange={(e) => set("robot", "python", e.target.value)}
            placeholder="e.g. /path/to/.venv/bin/python" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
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

        <h4 style={{ margin: "10px 0 2px" }}>AI</h4>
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

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button className="primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
