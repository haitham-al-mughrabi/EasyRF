import { useState } from "react";
import type { Settings } from "./settings";
import { DEFAULT_SETTINGS } from "./settings";
import { useT } from "./i18n";
import { APP_THEMES, ACCENT_PRESETS, editorThemeOptions, monacoThemeId, normalizeAppThemeId, normalizeAccent } from "./themes";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", fontSize: 13, flexWrap: "wrap" }}>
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
    { id: "kanban", label: t("settings.tab.kanban") },
    { id: "statusbar", label: t("settings.tab.statusbar") },
    { id: "appearance", label: t("settings.tab.appearance") },
    { id: "language", label: t("settings.tab.language") },
  ] as const;
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("editor");
  const [themeQuery, setThemeQuery] = useState("");
  const set = <K extends keyof Settings, F extends keyof Settings[K]>(section: K, field: F, value: Settings[K][F]) =>
    onChange({ ...settings, [section]: { ...settings[section], [field]: value } });

  return (
    <div className="modal-back">
      <div className="modal settings-modal">
        <h3 style={{ margin: "0 0 4px" }}>{t("settings.title")}</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8, display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ flex: 1 }}>{t("settings.sub")}</span>
          <button title={t("settings.resetHint")} onClick={() => { if (confirm(t("settings.confirmReset"))) onChange(structuredClone(DEFAULT_SETTINGS)); }}>{t("settings.reset")}</button>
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
                <Field label={t("settings.spellcheck")}>
                  <input type="checkbox" checked={settings.editor.spellcheck} onChange={(e) => set("editor", "spellcheck", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.spellcheckHint")}</div>
                <Field label={t("settings.completion")}>
                  <input type="checkbox" checked={settings.editor.completion} onChange={(e) => set("editor", "completion", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.completionHint")}</div>
                <Field label={t("settings.completionArgs")}>
                  <input type="checkbox" checked={settings.editor.completionArgs} onChange={(e) => set("editor", "completionArgs", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.completionArgsHint")}</div>
                <Field label={t("settings.autoImport")}>
                  <input type="checkbox" checked={settings.editor.autoImport} onChange={(e) => set("editor", "autoImport", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.autoImportHint")}</div>
                <Field label={t("settings.inlayHints")}>
                  <input type="checkbox" checked={settings.editor.inlayHints} onChange={(e) => set("editor", "inlayHints", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.inlayHintsHint")}</div>
                <Field label={t("settings.customWords")}>
                  <input
                    value={(settings.editor.customWords ?? []).join(", ")}
                    onChange={(e) => {
                      const words = e.target.value.split(/[,\\n]+/).map((w) => w.trim()).filter(Boolean).slice(0, 2000);
                      onChange({ ...settings, editor: { ...settings.editor, customWords: words } });
                    }}
                    placeholder={t("settings.customWordsPh")}
                    style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }}
                  />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.customWordsHint")}</div>
                <Field label={t("settings.trimWhitespace")}>
                  <input type="checkbox" checked={settings.editor.trimTrailingWhitespace} onChange={(e) => set("editor", "trimTrailingWhitespace", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.trimWhitespaceHint")}</div>
                <Field label={t("settings.formatOnSave")}>
                  <input type="checkbox" checked={settings.editor.formatOnSave} onChange={(e) => set("editor", "formatOnSave", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.formatOnSaveHint")}</div>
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
                {(() => {
                  const cur = normalizeAppThemeId((settings as any).appearance?.theme);
                  const curEditor = (settings as any).appearance?.editorTheme ?? "auto";
                  const curAccent = normalizeAccent((settings as any).appearance?.accent);
                  const pick = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, theme: id } });
                  const pickEditor = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, editorTheme: id } });
                  const pickAccent = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, accent: id } });
                  const q = themeQuery.trim().toLowerCase();
                  const matches = (th: (typeof APP_THEMES)[number]) =>
                    !q || th.name.toLowerCase().includes(q) || th.blurb.toLowerCase().includes(q) || th.id.includes(q);
                  const card = (th: (typeof APP_THEMES)[number]) => {
                    const active = cur === th.id;
                    return (
                      <button
                        key={th.id}
                        onClick={() => pick(th.id)}
                        title={`${th.name} — ${th.blurb}`}
                        className={active ? "theme-card active" : "theme-card"}
                        style={{ textAlign: "start" }}
                      >
                        <span className="theme-preview" style={{ background: th.vars["--bg"] }}>
                          <span className="theme-preview-top" style={{ background: th.vars["--panel"] }}>
                            <span style={{ background: th.vars["--accent"] }} />
                            <span style={{ background: th.vars["--green"] }} />
                            <span style={{ background: th.vars["--red"] }} />
                            <span style={{ background: th.vars["--yellow"] }} />
                          </span>
                          <span className="theme-preview-body">
                            <span style={{ color: th.vars["--text"] }}>Aa</span>
                            <span className="theme-preview-code" style={{ background: th.monacoColors["editor.background"], borderColor: th.vars["--border"] }}>
                              <span style={{ color: th.monacoRules.find((r) => r.token === "keyword")?.foreground ? `#${th.monacoRules.find((r) => r.token === "keyword")!.foreground}` : th.vars["--accent"] }}>●</span>
                              <span style={{ color: th.monacoRules.find((r) => r.token === "string")?.foreground ? `#${th.monacoRules.find((r) => r.token === "string")!.foreground}` : th.vars["--green"] }}>●</span>
                              <span style={{ color: th.monacoRules.find((r) => r.token === "variable")?.foreground ? `#${th.monacoRules.find((r) => r.token === "variable")!.foreground}` : th.vars["--purple"] }}>●</span>
                            </span>
                          </span>
                        </span>
                        <span className="theme-card-name">{th.name}{active ? " ✓" : ""}</span>
                        <span className="muted" style={{ fontSize: 11 }}>{th.blurb}</span>
                      </button>
                    );
                  };
                  const darkList = APP_THEMES.filter((x) => x.mode === "dark" && matches(x));
                  const lightList = APP_THEMES.filter((x) => x.mode === "light" && matches(x));
                  return (
                    <>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <input
                          value={themeQuery}
                          onChange={(e) => setThemeQuery(e.target.value)}
                          placeholder={lang === "ar" ? "ابحث عن ثيم… (dracula، أزرق…)" : "Search themes… (dracula, blue…)"}
                          style={{ flex: 1 }}
                        />
                        {themeQuery && <button onClick={() => setThemeQuery("")}>{lang === "ar" ? "مسح" : "Clear"}</button>}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, margin: "2px 0 6px" }}>{t("settings.theme.dark" as any)} · {darkList.length}/{APP_THEMES.filter((x) => x.mode === "dark").length}</div>
                      {darkList.length ? (
                        <div className="theme-grid">
                          {darkList.map(card)}
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج داكنة." : "No dark matches."}</div>
                      )}
                      <div style={{ fontSize: 12, fontWeight: 700, margin: "10px 0 6px" }}>{t("settings.theme.light" as any)} · {lightList.length}/{APP_THEMES.filter((x) => x.mode === "light").length}</div>
                      {lightList.length ? (
                        <div className="theme-grid">
                          {lightList.map(card)}
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج فاتحة." : "No light matches."}</div>
                      )}
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>{t("settings.theme.hint")}</div>
                      <Field label={lang === "ar" ? "لون التمييز" : "Accent color"}>
                        <span className="accent-grid">
                          {ACCENT_PRESETS.map((a) => {
                            const active = curAccent === a.id;
                            if (a.id === "auto") {
                              return (
                                <button
                                  key={a.id}
                                  className={active ? "accent-dot auto active" : "accent-dot auto"}
                                  title={lang === "ar" ? "افتراضي الثيم" : "Theme default"}
                                  onClick={() => pickAccent("auto")}
                                >
                                  ∅
                                </button>
                              );
                            }
                            return (
                              <button
                                key={a.id}
                                className={active ? "accent-dot active" : "accent-dot"}
                                style={{ background: a.color }}
                                title={a.name}
                                onClick={() => pickAccent(a.id)}
                              />
                            );
                          })}
                          <input
                            type="color"
                            value={curAccent === "auto" ? "#6b9bff" : curAccent}
                            onChange={(e) => pickAccent(e.target.value.toLowerCase())}
                            title={lang === "ar" ? "لون مخصص" : "Custom color"}
                            style={{ width: 28, height: 28, padding: 0, borderRadius: 999 }}
                          />
                        </span>
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {lang === "ar"
                          ? "يُطبق على الأزرار والروابط والتحديد في كل الثيمات. ∅ = لون الثيم الأصلي."
                          : "Applies to buttons, links and highlights across every theme. ∅ = theme's own accent."}{" "}
                        <code className="mono-break">{curAccent}</code>
                        {curAccent !== "auto" && (
                          <button style={{ marginInlineStart: 8 }} onClick={() => pickAccent("auto")}>
                            {lang === "ar" ? "إعادة" : "Reset"}
                          </button>
                        )}
                      </div>
                      <Field label={lang === "ar" ? "محرر الأكواد" : "Code editor"}>
                        <select
                          value={curEditor}
                          onChange={(e) => pickEditor(e.target.value)}
                          style={{ flex: 1, minWidth: 0 }}
                        >
                          {editorThemeOptions().map((o) => (
                            <option key={o.id} value={o.id}>{o.name}</option>
                          ))}
                        </select>
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {lang === "ar"
                          ? "تلقائي يتبع ثيم الواجهة. اختر ثيمًا ثابتًا لفصل ألوان المحرر عن الواجهة."
                          : "Auto follows the UI theme. Pick a fixed theme to decouple editor colors from the UI."}
                        {curEditor !== "auto" && (
                          <> {lang === "ar" ? "الحالي:" : "Current:"} <code className="mono-break">{curEditor}</code></>
                        )}
                        {curEditor === "auto" && (
                          <> {lang === "ar" ? "المحسوب:" : "Resolved:"} <code className="mono-break">{monacoThemeId(cur)}</code></>
                        )}
                      </div>
                    </>
                  );
                })()}
              </>
            )}
            {tab === "kanban" && (
              <>
                <Field label={t("settings.kanbanVisible")}>
                  <span className="muted">{t("settings.kanbanVisibleHint")}</span>
                </Field>
                {["backlog", "todo", "onhold", "dev", "review", "ready_test", "qa", "ready_deploy", "done", "cancelled"].map((c) => (
                  <Field key={c} label={t(`kanban.col.${c}` as any)}>
                    <input type="checkbox" checked={!settings.kanban.hidden.includes(c)}
                      onChange={(e) => {
                        const hidden = e.target.checked
                          ? settings.kanban.hidden.filter((x) => x !== c)
                          : [...new Set([...settings.kanban.hidden, c])];
                        onChange({ ...settings, kanban: { hidden } });
                      }} />
                  </Field>
                ))}
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.kanbanHint")}</div>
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
            {tab === "statusbar" && (
              <>
                <Field label={t("settings.sbDate")}>
                  <input type="checkbox" checked={settings.statusbar.showDate} onChange={(e) => set("statusbar", "showDate", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbTime")}>
                  <input type="checkbox" checked={settings.statusbar.showTime} onChange={(e) => set("statusbar", "showTime", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbWeekday")}>
                  <input type="checkbox" checked={settings.statusbar.showWeekday} onChange={(e) => set("statusbar", "showWeekday", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbSeconds")}>
                  <input type="checkbox" checked={settings.statusbar.showSeconds} onChange={(e) => set("statusbar", "showSeconds", e.target.checked)} />
                </Field>
                <Field label={t("settings.sb24h")}>
                  <input type="checkbox" checked={settings.statusbar.use24Hour} onChange={(e) => set("statusbar", "use24Hour", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbTimer")}>
                  <input type="checkbox" checked={settings.statusbar.showTimer} onChange={(e) => set("statusbar", "showTimer", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbStopwatch")}>
                  <input type="checkbox" checked={settings.statusbar.showStopwatch} onChange={(e) => set("statusbar", "showStopwatch", e.target.checked)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.sbHint")}</div>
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
                <Field label={t("settings.numerals")}>
                  <span className="seg">
                    <button className={settings.locale.numerals === "latn" ? "on" : ""} onClick={() => set("locale", "numerals", "latn")}>{t("settings.numLatn")}</button>
                    <button className={settings.locale.numerals === "arab" ? "on" : ""} onClick={() => set("locale", "numerals", "arab")}>{t("settings.numArab")}</button>
                  </span>
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.numeralsHint")}</div>
                <Field label={t("settings.calendar")}>
                  <span className="seg">
                    <button className={settings.locale.calendar === "gregory" ? "on" : ""} onClick={() => set("locale", "calendar", "gregory")}>{t("settings.calGregory")}</button>
                    <button className={settings.locale.calendar === "hijri" ? "on" : ""} onClick={() => set("locale", "calendar", "hijri")}>{t("settings.calHijri")}</button>
                  </span>
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.calendarHint")}</div>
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
