import { useState } from "react";
import type { Settings } from "./settings";
import { useT } from "./i18n";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", fontSize: 13 }}>
      <span style={{ width: 150, color: "var(--muted)" }}>{label}</span>
      {children}
    </label>
  );
}

export default function SettingsModal({ settings, onChange, onClose }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void;
}) {
  const { t, lang } = useT();
  const TABS = [
    { id: "editor", label: t("settings.tab.editor") },
    { id: "autosave", label: t("settings.tab.autosave") },
    { id: "robot", label: t("settings.tab.robot") },
    { id: "ai", label: t("settings.tab.ai") },
    { id: "git", label: t("settings.tab.git") },
    { id: "appearance", label: t("settings.tab.appearance") },
    { id: "language", label: t("settings.tab.language") },
  ] as const;
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("editor");
  const set = <K extends keyof Settings, F extends keyof Settings[K]>(section: K, field: F, value: Settings[K][F]) =>
    onChange({ ...settings, [section]: { ...settings[section], [field]: value } });

  return (
    <div className="modal-back">
      <div className="modal settings-modal">
        <h3 style={{ margin: "0 0 4px" }}>{t("settings.title")}</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          {t("settings.sub")}
        </div>
        <div className="settings-layout">
          <div className="settings-side">
            {TABS.map((tb) => (
              <button key={tb.id} className={tab === tb.id ? "active" : ""} onClick={() => setTab(tb.id)}>{tb.label}</button>
            ))}
          </div>
          <div className="settings-body">
            {tab === "editor" && (
              <>
                <Field label={t("settings.fontSize")}>
                  <input type="number" min={10} max={24} value={settings.editor.fontSize}
                    onChange={(e) => set("editor", "fontSize", Number(e.target.value) || 13)} style={{ width: 70 }} />
                </Field>
                <Field label={t("settings.wordWrap")}>
                  <input type="checkbox" checked={settings.editor.wordWrap} onChange={(e) => set("editor", "wordWrap", e.target.checked)} />
                </Field>
                <Field label={t("settings.minimap")}>
                  <input type="checkbox" checked={settings.editor.minimap} onChange={(e) => set("editor", "minimap", e.target.checked)} />
                </Field>
              </>
            )}
            {tab === "autosave" && (
              <>
                <Field label={t("settings.enabled")}>
                  <input type="checkbox" checked={settings.autosave.enabled} onChange={(e) => set("autosave", "enabled", e.target.checked)} />
                </Field>
                <Field label={t("settings.delay")}>
                  <input type="number" min={300} max={10000} step={100} value={settings.autosave.delayMs}
                    onChange={(e) => set("autosave", "delayMs", Number(e.target.value) || 1500)} style={{ width: 90 }} />
                </Field>
              </>
            )}
            {tab === "robot" && (
              <>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                  {t("settings.fallback")}
                </div>
                <Field label={t("settings.pythonFallback")}>
                  <input value={settings.robot.python} onChange={(e) => set("robot", "python", e.target.value)}
                    placeholder={t("settings.pythonFallbackPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                <Field label={t("settings.logLevel")}>
                  <select value={settings.robot.logLevel} onChange={(e) => set("robot", "logLevel", e.target.value)}>
                    {["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].map((l) => <option key={l}>{l}</option>)}
                  </select>
                </Field>
                <Field label={t("settings.defaultVars")}>
                  <input value={settings.robot.defaultVars} onChange={(e) => set("robot", "defaultVars", e.target.value)}
                    placeholder={t("settings.defaultVarsPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
              </>
            )}
            {tab === "ai" && (
              <>
                <Field label={t("settings.provider")}>
                  <select value={settings.ai.provider} onChange={(e) => set("ai", "provider", e.target.value as Settings["ai"]["provider"])}>
                    <option value="ollama">Ollama (local)</option>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="custom">{t("settings.customProvider")}</option>
                  </select>
                </Field>
                <Field label={t("settings.model")}>
                  <input value={settings.ai.model} onChange={(e) => set("ai", "model", e.target.value)} placeholder="llama3.1 / gpt-4o / …" style={{ flex: 1 }} />
                </Field>
                <Field label={t("settings.endpoint")}>
                  <input value={settings.ai.endpoint} onChange={(e) => set("ai", "endpoint", e.target.value)}
                    placeholder="http://localhost:11434" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
              </>
            )}
            {tab === "appearance" && (
              <>
                <Field label={t("settings.theme")}>
                  <span className="seg">
                    <button className={settings.appearance.theme === "dark" ? "on" : ""} onClick={() => set("appearance", "theme", "dark")}>{t("settings.theme.dark")}</button>
                    <button className={settings.appearance.theme === "light" ? "on" : ""} onClick={() => set("appearance", "theme", "light")}>{t("settings.theme.light")}</button>
                  </span>
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.theme.hint")}</div>
              </>
            )}
            {tab === "git" && (
              <>
                <Field label={t("settings.gitBadges")}>
                  <input type="checkbox" checked={settings.git.showTreeBadges} onChange={(e) => set("git", "showTreeBadges", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.gitBadgesHint")}</div>
              </>
            )}
            {tab === "language" && (
              <>
                <Field label={t("settings.language")}>
                  <span className="seg">
                    <button className={lang === "en" ? "on" : ""} onClick={() => set("locale", "lang", "en")}>{t("settings.language.en")}</button>
                    <button className={lang === "ar" ? "on" : ""} onClick={() => set("locale", "lang", "ar")}>{t("settings.language.ar")}</button>
                  </span>
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.language.hint")}</div>
              </>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <button className="primary" onClick={onClose}>{t("common.done")}</button>
        </div>
      </div>
    </div>
  );
}
