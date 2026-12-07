import { useState } from "react";
import type { PanelId, Settings, ToastDesign, ToastKind, ToastPosition } from "./settings";
import { DEFAULT_SETTINGS, AI_PRESETS } from "./settings";
import { WIDGET_DEFS } from "./WidgetsPanel";

const PRAYER_METHODS = [
  { id: 3, label: "Muslim World League" },
  { id: 2, label: "Islamic Society of North America (ISNA)" },
  { id: 5, label: "Egyptian General Authority of Survey" },
  { id: 4, label: "Umm Al-Qura University, Makkah" },
  { id: 1, label: "University of Islamic Sciences, Karachi" },
  { id: 6, label: "Institute of Geophysics, Tehran" },
  { id: 7, label: "Gulf Region" },
  { id: 8, label: "Kuwait" },
  { id: 9, label: "Qatar" },
  { id: 12, label: "Diyanet, Turkey" },
];
import { useT } from "./i18n";
import ShortcutsEditor from "./ShortcutsModal";
import { sanitizeShortcutMap } from "./shortcuts";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Bot,
  Code2,
  GitBranch,
  KanbanSquare,
  Languages,
  LayoutDashboard,
  LayoutGrid,
  Palette,
  Pencil,
  Keyboard,
  Save,
  Gauge,
  Sparkles,
  Pin,
} from "lucide-react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import { APP_THEMES, ACCENT_PRESETS, CUSTOM_COLOR_FIELDS, buildCustomVars, customDefaultsFor, editorThemeOptions, isCustomThemeId, monacoThemeId, normalizeAppThemeId, normalizeAccent, sanitizeCustomColors } from "./themes";
import { ICON_PACKS, normalizeIconPack, packPreview } from "./icons";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", fontSize: 13, flexWrap: "wrap" }}>
      <span style={{ width: 150, color: "var(--muted)" }}>{label}</span>
      {children}
    </label>
  );
}

export default function SettingsModal({ settings, onChange, onClose, onTestToast, initialTab }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void; onTestToast?: (msg: string, kind: ToastKind) => void; initialTab?: string;
}) {
  const { t, lang } = useT();
  const TABS: { id: string; label: string; Icon: LucideIcon }[] = [
    { id: "editor", label: t("settings.tab.editor"), Icon: Pencil },
    { id: "codeEditor", label: lang === "ar" ? "محرر الأكواد" : "Code editor", Icon: Code2 },
    { id: "shortcuts", label: t("settings.tab.shortcuts"), Icon: Keyboard },
    { id: "autosave", label: t("settings.tab.autosave"), Icon: Save },
    { id: "robot", label: t("settings.tab.robot"), Icon: Bot },
    { id: "ai", label: t("settings.tab.ai"), Icon: Sparkles },
    { id: "git", label: t("settings.tab.git"), Icon: GitBranch },
    { id: "kanban", label: t("settings.tab.kanban"), Icon: KanbanSquare },
    { id: "widgets", label: t("settings.tab.widgets"), Icon: LayoutGrid },
    { id: "panels", label: t("settings.tab.panels"), Icon: LayoutDashboard },
    { id: "statusbar", label: t("settings.tab.statusbar"), Icon: Gauge },
    { id: "notifications", label: t("settings.tab.notifications"), Icon: Bell },
    { id: "appearance", label: t("settings.tab.appearance"), Icon: Palette },
    { id: "language", label: t("settings.tab.language"), Icon: Languages },
  ];
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(
    ((initialTab as (typeof TABS)[number]["id"]) ?? "editor"),
  );
  const [themeQuery, setThemeQuery] = useState("");
  const [darkOpen, setDarkOpen] = useState(false);
  const [lightOpen, setLightOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [packsOpen, setPacksOpen] = useState(false);
  const [codeGroup, setCodeGroup] = useState(CODE_EDITOR_GROUPS[0]?.id ?? "completions");
  const [codeQuery, setCodeQuery] = useState("");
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
              <button key={tb.id} className={tab === tb.id ? "active" : ""} onClick={() => setTab(tb.id)}>
                <tb.Icon size={15} strokeWidth={2} aria-hidden="true" style={{ flex: "none" }} />
                <span>{tb.label}</span>
              </button>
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
                <Field label="Font family">
                  <input value={settings.editor.fontFamily ?? ""} onChange={(e) => set("editor", "fontFamily" as any, e.target.value as any)}
                    placeholder="JetBrains Mono, Fira Code, monospace" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                <Field label="Line height">
                  <input type="number" min={14} max={40} value={settings.editor.lineHeight ?? 20}
                    onChange={(e) => set("editor", "lineHeight" as any, (Number(e.target.value) || 20) as any)} style={{ width: 70 }} />
                </Field>
                <Field label="Cursor style">
                  <select value={settings.editor.cursorStyle ?? "line"} onChange={(e) => set("editor", "cursorStyle" as any, e.target.value as any)}>
                    {["line", "block", "underline", "line-thin", "block-outline", "underline-thin"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Render whitespace">
                  <select value={settings.editor.renderWhitespace ?? "selection"} onChange={(e) => set("editor", "renderWhitespace" as any, e.target.value as any)}>
                    {["none", "boundary", "selection", "trailing", "all"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Line numbers">
                  <select value={settings.editor.lineNumbers ?? "on"} onChange={(e) => set("editor", "lineNumbers" as any, e.target.value as any)}>
                    {["on", "off", "relative", "interval"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Tab size (RF = 4)">
                  <input type="number" min={2} max={8} value={settings.editor.tabSize ?? 4}
                    onChange={(e) => set("editor", "tabSize" as any, (Number(e.target.value) || 4) as any)} style={{ width: 70 }} />
                </Field>
                <Field label="Rulers (comma, e.g. 100,120)">
                  <input value={(settings.editor.rulers ?? []).join(",")} onChange={(e) => {
                    const rulers = e.target.value.split(",").map((x) => Number(x.trim())).filter((n) => Number.isFinite(n) && n > 0 && n < 300).slice(0, 5);
                    onChange({ ...settings, editor: { ...settings.editor, rulers } });
                  }} placeholder="100" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                <Field label="Mouse wheel zoom">
                  <input type="checkbox" checked={settings.editor.mouseWheelZoom !== false} onChange={(e) => set("editor", "mouseWheelZoom" as any, e.target.checked as any)} />
                </Field>
                <Field label="Gutter icons (▶/✓/✗)">
                  <input type="checkbox" checked={settings.editor.glyphMargin !== false} onChange={(e) => set("editor", "glyphMargin" as any, e.target.checked as any)} />
                </Field>
                <Field label="CodeLens (Run/refs above tests)">
                  <input type="checkbox" checked={settings.editor.codeLens !== false} onChange={(e) => set("editor", "codeLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="ErrorLens (inline messages)">
                  <input type="checkbox" checked={settings.editor.errorLens !== false} onChange={(e) => set("editor", "errorLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="Font ligatures">
                  <input type="checkbox" checked={settings.editor.fontLigatures !== false} onChange={(e) => set("editor", "fontLigatures" as any, e.target.checked as any)} />
                </Field>
                <Field label="Sticky scroll">
                  <input type="checkbox" checked={settings.editor.stickyScroll !== false} onChange={(e) => set("editor", "stickyScroll" as any, e.target.checked as any)} />
                </Field>
                <Field label="Bracket colorization">
                  <input type="checkbox" checked={settings.editor.bracketColorization !== false} onChange={(e) => set("editor", "bracketColorization" as any, e.target.checked as any)} />
                </Field>
                <Field label="Indent guides">
                  <input type="checkbox" checked={settings.editor.indentGuides !== false} onChange={(e) => set("editor", "indentGuides" as any, e.target.checked as any)} />
                </Field>
                <Field label="Ghost completions">
                  <input type="checkbox" checked={settings.editor.inlineCompletions !== false} onChange={(e) => set("editor", "inlineCompletions" as any, e.target.checked as any)} />
                </Field>
                <Field label="Color preview">
                  <input type="checkbox" checked={settings.editor.colorPreview !== false} onChange={(e) => set("editor", "colorPreview" as any, e.target.checked as any)} />
                </Field>
                <Field label="Auto-close END on Enter">
                  <input type="checkbox" checked={settings.editor.autoCloseEnd !== false} onChange={(e) => set("editor", "autoCloseEnd" as any, e.target.checked as any)} />
                </Field>
                <Field label="Align cells on save">
                  <input type="checkbox" checked={!!settings.editor.alignOnSave} onChange={(e) => set("editor", "alignOnSave" as any, e.target.checked as any)} />
                </Field>
                <Field label="Tab jumps between cells">
                  <input type="checkbox" checked={settings.editor.cellNavOnTab !== false} onChange={(e) => set("editor", "cellNavOnTab" as any, e.target.checked as any)} />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Off = Tab always inserts spaces at the cursor.</div>
                <Field label="Formatter">
                  <select value={settings.editor.formatter ?? "builtin"} onChange={(e) => set("editor", "formatter" as any, e.target.value as any)}>
                    <option value="builtin">Built-in (safe)</option>
                    <option value="robotidy">robotidy (external)</option>
                    <option value="robocop">robocop (external)</option>
                  </select>
                </Field>
                <Field label="Semantic highlight">
                  <input type="checkbox" checked={settings.editor.semanticHighlight !== false} onChange={(e) => set("editor", "semanticHighlight" as any, e.target.checked as any)} />
                </Field>
                <Field label="Vim mode (h/j/k/l)">
                  <input type="checkbox" checked={!!settings.editor.vimMode} onChange={(e) => set("editor", "vimMode" as any, e.target.checked as any)} />
                </Field>
                <Field label="Trusted workspace (AI/ghost)">
                  <input type="checkbox" checked={settings.editor.trustedWorkspace !== false} onChange={(e) => set("editor", "trustedWorkspace" as any, e.target.checked as any)} />
                </Field>
                <Field label="Per-language tab size (RF 4, YAML 2)">
                  <input type="checkbox" checked={settings.editor.perLangTabSize !== false} onChange={(e) => set("editor", "perLangTabSize" as any, e.target.checked as any)} />
                </Field>
                <Field label="EditorConfig support">
                  <input type="checkbox" checked={settings.editor.useEditorconfig !== false} onChange={(e) => set("editor", "useEditorconfig" as any, e.target.checked as any)} />
                </Field>
                <Field label="Unicode highlight">
                  <input type="checkbox" checked={settings.editor.unicodeHighlight !== false} onChange={(e) => set("editor", "unicodeHighlight" as any, e.target.checked as any)} />
                </Field>
                <Field label="Git blame lens">
                  <input type="checkbox" checked={!!settings.editor.blameLens} onChange={(e) => set("editor", "blameLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="Coverage lens (unused)">
                  <input type="checkbox" checked={settings.editor.coverageLens !== false} onChange={(e) => set("editor", "coverageLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="Flaky badge in CodeLens">
                  <input type="checkbox" checked={settings.editor.flakyLens !== false} onChange={(e) => set("editor", "flakyLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="Dry-run lint">
                  <input type="checkbox" checked={settings.editor.dryRunLint !== false} onChange={(e) => set("editor", "dryRunLint" as any, e.target.checked as any)} />
                </Field>
                <Field label="Drop .resource + paste TSV">
                  <input type="checkbox" checked={settings.editor.dropPaste !== false} onChange={(e) => set("editor", "dropPaste" as any, e.target.checked as any)} />
                </Field>
                <Field label="Per-keyword timing">
                  <input type="checkbox" checked={settings.editor.keywordTiming !== false} onChange={(e) => set("editor", "keywordTiming" as any, e.target.checked as any)} />
                </Field>
                <Field label="Doc preview markdown">
                  <input type="checkbox" checked={settings.editor.docPreview !== false} onChange={(e) => set("editor", "docPreview" as any, e.target.checked as any)} />
                </Field>
                <Field label="Tag lens">
                  <input type="checkbox" checked={settings.editor.tagLens !== false} onChange={(e) => set("editor", "tagLens" as any, e.target.checked as any)} />
                </Field>
                <Field label="Locator lens">
                  <input type="checkbox" checked={settings.editor.locatorLens !== false} onChange={(e) => set("editor", "locatorLens" as any, e.target.checked as any)} />
                </Field>
              </>
            )}
            {tab === "codeEditor" && (
              <>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
                  {lang === "ar"
                    ? "كل ميزة في المحرر لها مفتاح تشغيل/إيقاف. عطّل ما لا تريده لتسريع المحرر وتبسيط الواجهة. المتطلبات مذكورة تحت كل خيار."
                    : "Every code-editor feature has its own on/off switch. Turn off what you don't use to speed up the editor and declutter the UI. Dependencies are noted under each option."}{" "}
                  <span style={{ opacity: 0.8 }}>
                    {(() => {
                      const keys = CODE_EDITOR_GROUPS.flatMap((g) => g.items.map((i) => i.key as string));
                      const on = keys.filter((k) => (settings.editor as any)[k] !== false).length;
                      return lang === "ar" ? `${on}/${keys.length} مفعّل` : `${on}/${keys.length} on`;
                    })()}
                  </span>
                </div>
                <div className="row" style={{ marginBottom: 8 }}>
                  <button
                    onClick={() => {
                      const next: any = { ...settings.editor };
                      for (const g of CODE_EDITOR_GROUPS) for (const it of g.items) next[it.key as string] = true;
                      onChange({ ...settings, editor: next });
                    }}
                  >
                    {lang === "ar" ? "تفعيل الكل" : "Enable all"}
                  </button>
                  <button
                    onClick={() => {
                      const next: any = { ...settings.editor };
                      for (const g of CODE_EDITOR_GROUPS) for (const it of g.items) next[it.key as string] = false;
                      onChange({ ...settings, editor: next });
                    }}
                  >
                    {lang === "ar" ? "تعطيل الكل" : "Disable all"}
                  </button>
                  <button
                    onClick={() => {
                      if (!confirm(lang === "ar" ? "إعادة ضبط محرر الأكواد للافتراضي؟" : "Reset code editor to defaults?")) return;
                      const defEd = (DEFAULT_SETTINGS as any).editor;
                      const keep = Object.fromEntries(Object.entries(defEd).filter(([k]) => CODE_EDITOR_GROUPS.some((g) => g.items.some((i) => (i.key as string) === k))));
                      onChange(structuredClone({ ...settings, editor: { ...settings.editor, ...keep } }));
                    }}
                  >
                    {lang === "ar" ? "افتراضي" : "Defaults"}
                  </button>
                  <span style={{ flex: 1 }} />
                  <input
                    value={codeQuery}
                    onChange={(e) => setCodeQuery(e.target.value)}
                    placeholder={lang === "ar" ? "بحث…" : "Search…"}
                    style={{ width: 130, fontSize: 12 }}
                  />
                </div>
                {/* Sub-tabs: one group at a time so the list never gets tall */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }} role="tablist" aria-label="Code editor groups">
                  {CODE_EDITOR_GROUPS.map((g) => {
                    const keys = g.items.map((i) => i.key as string);
                    const onCount = keys.filter((k) => (settings.editor as any)[k] !== false).length;
                    const active = g.id === codeGroup;
                    return (
                      <button
                        key={g.id}
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCodeGroup(g.id)}
                        title={`${g.title} · ${onCount}/${keys.length} on\n${g.blurb}`}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          fontSize: 12,
                          border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
                          background: active ? "var(--accent-soft, var(--panel))" : "transparent",
                          fontWeight: active ? 700 : 400,
                          opacity: onCount === 0 ? 0.55 : 1,
                        }}
                      >
                        {g.title} · {onCount}/{keys.length}
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const g = CODE_EDITOR_GROUPS.find((x) => x.id === codeGroup) ?? CODE_EDITOR_GROUPS[0];
                  if (!g) return null;
                  const q = codeQuery.trim().toLowerCase();
                  const items = q
                    ? g.items.filter((it) => `${it.label} ${it.doc} ${it.key}`.toLowerCase().includes(q))
                    : g.items;
                  const keys = g.items.map((i) => i.key as string);
                  const onCount = keys.filter((k) => (settings.editor as any)[k] !== false).length;
                  const allOn = onCount === keys.length;
                  const allOff = onCount === 0;
                  return (
                    <div key={g.id} className="theme-group" style={{ marginBottom: 10 }} role="tabpanel">
                      <div className="theme-group-head" style={{ cursor: "default" }}>
                        <span style={{ fontWeight: 700 }}>{g.title}</span>
                        <span className="muted">· {onCount}/{keys.length}</span>
                        <span style={{ flex: 1 }} />
                        <button
                          onClick={() => {
                            const next: any = { ...settings.editor };
                            const target = allOn ? false : true;
                            for (const it of g.items) next[it.key as string] = target;
                            onChange({ ...settings, editor: next });
                          }}
                          title={allOn ? (lang === "ar" ? "تعطيل المجموعة" : "Disable group") : (lang === "ar" ? "تفعيل المجموعة" : "Enable group")}
                        >
                          {allOn ? (lang === "ar" ? "تعطيل" : "Disable") : allOff ? (lang === "ar" ? "تفعيل" : "Enable") : (lang === "ar" ? "تفعيل الكل" : "Enable all")}
                        </button>
                      </div>
                      <div className="muted" style={{ fontSize: 12, margin: "2px 0 6px" }}>{g.blurb}</div>
                      {q && items.length === 0 && (
                        <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج في هذه المجموعة." : "No matches in this group."}</div>
                      )}
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {items.map((it) => {
                          const checked = (settings.editor as any)[it.key] !== false;
                          return (
                            <label key={it.key as string} className="checkline" style={{ alignItems: "flex-start", gap: 8, padding: "5px 6px", border: "1px solid var(--border)", borderRadius: 8 }} title={it.doc}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => onChange({ ...settings, editor: { ...settings.editor, [it.key]: e.target.checked } as any })}
                                style={{ marginTop: 3 }}
                              />
                              <span style={{ flex: 1, minWidth: 0 }}>
                                <span style={{ display: "block", fontWeight: 600, fontSize: 13 }}>{it.label}</span>
                                <span className="muted" style={{ display: "block", fontSize: 12, lineHeight: 1.5 }}>{it.doc}</span>
                                {it.requires && (
                                  <span style={{ display: "block", fontSize: 11, marginTop: 2, color: "var(--yellow)" }}>⚠ {it.requires}</span>
                                )}
                                {!checked && (
                                  <span className="muted" style={{ display: "block", fontSize: 11 }}>OFF</span>
                                )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
                  {lang === "ar"
                    ? "ملاحظة: إيقاف Master مثل Completion أو Diagnostics أو CodeLens أو Glyph margin يعطّل كل ما يعتمد عليه حتى لو كانت مفاتيحها الفرعية ON."
                    : "Note: turning OFF a master like Completion, Diagnostics, CodeLens or Glyph margin disables everything that depends on it even if sub-switches are ON."}
                </div>
              </>
            )}
            {tab === "shortcuts" && (
              <ShortcutsEditor
                value={sanitizeShortcutMap(settings.shortcuts)}
                onChange={(next) => onChange({ ...settings, shortcuts: sanitizeShortcutMap(next) })}
              />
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
              </>
            )}
            {tab === "ai" && (
              <>
                <Field label={t("settings.provider")}>
                  <select value={settings.ai.provider} onChange={(e) => {
                    const p = e.target.value as Settings["ai"]["provider"];
                    if (p === "custom") {
                      onChange({ ...settings, ai: { ...settings.ai, provider: p } });
                    } else {
                      const preset = AI_PRESETS[p];
                      onChange({ ...settings, ai: { ...settings.ai, provider: p, endpoint: preset.endpoint, model: preset.model } });
                    }
                  }}>
                    <option value="ollama">Ollama (local)</option>
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="deepseek">DeepSeek</option>
                    <option value="groq">Groq</option>
                    <option value="openrouter">OpenRouter</option>
                    <option value="mistral">Mistral</option>
                    <option value="lmstudio">LM Studio (local)</option>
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
                  const cur = normalizeAppThemeId(settings.appearance?.theme);
                  const curEditor = settings.appearance?.editorTheme ?? "auto";
                  const curAccent = normalizeAccent(settings.appearance?.accent);
                  const customDark = sanitizeCustomColors(settings.appearance?.customDark ?? {});
                  const customLight = sanitizeCustomColors(settings.appearance?.customLight ?? {});
                  const pick = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, theme: id } });
                  const pickEditor = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, editorTheme: id } });
                  const pickAccent = (id: string) =>
                    onChange({ ...settings, appearance: { ...settings.appearance, accent: id } });
                  const setCustom = (themeId: string, key: string, value: string) => {
                    const field = themeId === "custom-light" ? "customLight" : "customDark";
                    const prev = sanitizeCustomColors(settings.appearance?.[field] ?? {});
                    const next = { ...prev, [key]: value.toLowerCase() };
                    onChange({ ...settings, appearance: { ...settings.appearance, [field]: next } });
                  };
                  const resetCustom = (themeId: string) => {
                    const field = themeId === "custom-light" ? "customLight" : "customDark";
                    onChange({ ...settings, appearance: { ...settings.appearance, [field]: {} } });
                  };
                  const q = themeQuery.trim().toLowerCase();
                  const matches = (th: (typeof APP_THEMES)[number]) =>
                    !q || th.name.toLowerCase().includes(q) || th.blurb.toLowerCase().includes(q) || th.id.includes(q);
                  // Custom themes preview with live user colors when active.
                  const previewVarsFor = (th: (typeof APP_THEMES)[number]): Record<string, string> => {
                    if (th.id === "custom-dark") return buildCustomVars("custom-dark", customDark);
                    if (th.id === "custom-light") return buildCustomVars("custom-light", customLight);
                    return th.vars;
                  };
                  const card = (th: (typeof APP_THEMES)[number]) => {
                    const active = cur === th.id;
                    const pv = previewVarsFor(th);
                    const editorBg = isCustomThemeId(th.id)
                      ? (th.id === "custom-light" ? buildCustomVars("custom-light", customLight)["--bg"] : buildCustomVars("custom-dark", customDark)["--bg"])
                      : th.monacoColors["editor.background"];
                    return (
                      <button
                        key={th.id}
                        onClick={() => pick(th.id)}
                        title={`${th.name} — ${th.blurb}`}
                        className={active ? "theme-card active" : "theme-card"}
                        style={th.custom ? { borderStyle: "dashed" } : { textAlign: "start" }}
                      >
                        <span className="theme-preview" style={{ background: pv["--bg"] }}>
                          <span className="theme-preview-top" style={{ background: pv["--panel"] }}>
                            <span style={{ background: pv["--accent"] }} />
                            <span style={{ background: pv["--green"] }} />
                            <span style={{ background: pv["--red"] }} />
                            <span style={{ background: pv["--yellow"] }} />
                          </span>
                          <span className="theme-preview-body">
                            <span style={{ color: pv["--text"] }}>Aa</span>
                            <span className="theme-preview-code" style={{ background: editorBg, borderColor: pv["--border"] }}>
                              <span style={{ color: pv["--accent"] }}>●</span>
                              <span style={{ color: pv["--green"] }}>●</span>
                              <span style={{ color: pv["--purple"] }}>●</span>
                            </span>
                          </span>
                        </span>
                        <span className="theme-card-name">{th.name}{active ? " ✓" : ""}{th.custom ? (lang === "ar" ? " · مخصص" : " · custom") : ""}</span>
                        <span className="muted" style={{ fontSize: 11 }}>{th.blurb}</span>
                      </button>
                    );
                  };
                  const darkList = APP_THEMES.filter((x) => x.mode === "dark" && matches(x));
                  const lightList = APP_THEMES.filter((x) => x.mode === "light" && matches(x));
                  const isCustom = isCustomThemeId(cur);
                  const customVals = cur === "custom-light" ? customLight : customDark;
                  const customDef = customDefaultsFor(cur);
                  const searching = q.length > 0;
                  const showDark = searching || darkOpen;
                  const showLight = searching || lightOpen;
                  const darkActive = APP_THEMES.find((x) => x.id === cur && x.mode === "dark")?.name;
                  const lightActive = APP_THEMES.find((x) => x.id === cur && x.mode === "light")?.name;
                  const editorOpts = editorThemeOptions();
                  const editorList = editorOpts.filter((o) =>
                    !q || o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q));
                  const showEditor = searching || editorOpen;
                  const editorActiveName = curEditor === "auto"
                    ? (lang === "ar" ? "تلقائي" : "Auto")
                    : (APP_THEMES.find((t) => monacoThemeId(t.id) === curEditor)?.name ?? curEditor);
                  const packsList = ICON_PACKS.filter((p) =>
                    !q || p.name.toLowerCase().includes(q) || p.nameAr.includes(themeQuery.trim())
                    || p.blurb.toLowerCase().includes(q) || p.blurbAr.includes(themeQuery.trim())
                    || p.id.includes(q));
                  const showPacks = searching || packsOpen;
                  const packsActiveName = (() => {
                    const ap = ICON_PACKS.find((p) => p.id === normalizeIconPack(settings.appearance?.iconPack));
                    return ap ? (lang === "ar" ? ap.nameAr : ap.name) : undefined;
                  })();
                  const midnightBg = APP_THEMES.find((t) => t.id === "midnight")?.monacoColors["editor.background"] ?? "#0a0e14";
                  const daybreakBg = APP_THEMES.find((t) => t.id === "daybreak")?.monacoColors["editor.background"] ?? "#f4f6fb";
                  const VS_PREVIEWS: Record<string, { bg: string; fg: string; kw: string; str: string }> = {
                    "vs-dark": { bg: "#1E1E1E", fg: "#D4D4D4", kw: "#569CD6", str: "#CE9178" },
                    "vs": { bg: "#FFFFFF", fg: "#000000", kw: "#0000FF", str: "#A31515" },
                    "hc-black": { bg: "#000000", fg: "#FFFFFF", kw: "#FFFF00", str: "#CE9178" },
                    "hc-light": { bg: "#FFFFFF", fg: "#000000", kw: "#0000FF", str: "#A31515" },
                  };
                  const ruleColor = (th: (typeof APP_THEMES)[number], token: string, fb: string) => {
                    const r = th.monacoRules.find((x) => x.token === token);
                    return r ? `#${r.foreground}` : fb;
                  };
                  const editorCard = (o: (typeof editorOpts)[number]) => {
                    const active = curEditor === o.id;
                    const th = APP_THEMES.find((t) => monacoThemeId(t.id) === o.id);
                    const vsPrev = !th ? VS_PREVIEWS[o.id] : undefined;
                    const label = o.id === "auto" ? (lang === "ar" ? "تلقائي" : "Auto") : o.name;
                    const sub = o.id === "auto"
                      ? (lang === "ar" ? "يتبع ثيم الواجهة" : "Follows the UI theme")
                      : vsPrev
                        ? (lang === "ar" ? "الافتراضي المدمج في المحرر" : "Built-in Monaco default")
                        : (th?.blurb ?? o.id);
                    const codeLines = (bg: string, fg: string, kw: string, str: string) => (
                      <span dir="ltr" style={{ borderRadius: 8, border: "1px solid var(--border)", background: bg, padding: "6px 8px", fontFamily: "var(--mono)", fontSize: 10, lineHeight: 1.6, display: "flex", flexDirection: "column", minHeight: 56 }}>
                        <span style={{ color: kw, fontWeight: 700 }}>*** Keywords ***</span>
                        <span style={{ color: fg }}>My Keyword</span>
                        <span style={{ color: fg }}>
                          {"    "}<span style={{ color: kw }}>Log</span>
                          {"    "}<span style={{ color: str }}>"hello"</span>
                        </span>
                      </span>
                    );
                    const preview = th ? (
                      codeLines(th.monacoColors["editor.background"], th.monacoColors["editor.foreground"], ruleColor(th, "keyword", th.monacoColors["editor.foreground"]), ruleColor(th, "string", th.monacoColors["editor.foreground"]))
                    ) : vsPrev ? (
                      codeLines(vsPrev.bg, vsPrev.fg, vsPrev.kw, vsPrev.str)
                    ) : (
                      <span dir="ltr" style={{ borderRadius: 8, border: "1px solid var(--border)", background: `linear-gradient(135deg, ${midnightBg} 50%, ${daybreakBg} 50%)`, padding: "6px 8px", fontFamily: "var(--mono)", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 56, color: "#fff", fontWeight: 800, textShadow: "0 1px 4px rgba(0,0,0,0.6)" }}>
                        A ⇄ ا
                      </span>
                    );
                    return (
                      <button
                        key={o.id}
                        onClick={() => pickEditor(o.id)}
                        title={`${label} — ${sub}`}
                        className={active ? "theme-card active" : "theme-card"}
                        style={{ textAlign: "start" }}
                      >
                        {preview}
                        <span className="theme-card-name">{label}{active ? " ✓" : ""}</span>
                        <span className="muted" style={{ fontSize: 11 }}>{sub}</span>
                      </button>
                    );
                  };
                  const groupHead = (
                    mode: "dark" | "light",
                    open: boolean,
                    onToggle: () => void,
                    count: number,
                    total: number,
                    activeName: string | undefined,
                  ) => (
                    <button
                      type="button"
                      className="theme-group-head"
                      onClick={onToggle}
                      aria-expanded={open}
                      title={open ? (lang === "ar" ? "طي" : "Collapse") : (lang === "ar" ? "فتح" : "Expand")}
                    >
                      <span className={`theme-chev${open ? " open" : ""}`}>▸</span>
                      <span>{mode === "dark" ? t("settings.theme.dark" as any) : t("settings.theme.light" as any)}</span>
                      <span className="muted">· {count}/{total}</span>
                      {activeName && !searching && (
                        <span className="pill ok" style={{ marginInlineStart: 6 }}>{activeName} ✓</span>
                      )}
                      <span style={{ flex: 1 }} />
                      <span className="muted" style={{ fontSize: 11 }}>{open ? (lang === "ar" ? "طي" : "Hide") : (lang === "ar" ? "عرض" : "Show")}</span>
                    </button>
                  );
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
                      <div className="theme-group">
                        {groupHead("dark", showDark, () => setDarkOpen((v) => !v), darkList.length, APP_THEMES.filter((x) => x.mode === "dark").length, darkActive)}
                        {showDark && (
                          darkList.length ? (
                            <div className="theme-grid">
                              {darkList.map(card)}
                            </div>
                          ) : (
                            <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج داكنة." : "No dark matches."}</div>
                          )
                        )}
                      </div>
                      <div className="theme-group">
                        {groupHead("light", showLight, () => setLightOpen((v) => !v), lightList.length, APP_THEMES.filter((x) => x.mode === "light").length, lightActive)}
                        {showLight && (
                          lightList.length ? (
                            <div className="theme-grid">
                              {lightList.map(card)}
                            </div>
                          ) : (
                            <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج فاتحة." : "No light matches."}</div>
                          )
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>{t("settings.theme.hint")}</div>
                      {isCustom && (
                        <div className="custom-colors">
                          <div className="row" style={{ margin: "10px 0 6px", alignItems: "center" }}>
                            <span style={{ fontSize: 12, fontWeight: 700, flex: 1 }}>
                              {lang === "ar"
                                ? cur === "custom-light" ? "خصص الفاتح — يبقى فاتحًا" : "خصص الداكن — يبقى داكنًا"
                                : cur === "custom-light" ? "Customize Light — stays light" : "Customize Dark — stays dark"}
                            </span>
                            <button onClick={() => resetCustom(cur)}>{lang === "ar" ? "إعادة" : "Reset"}</button>
                          </div>
                          <div className="custom-grid">
                            {CUSTOM_COLOR_FIELDS.map((f) => {
                              const val = (customVals[f.key] ?? customDef[f.key] ?? "#000000").toLowerCase();
                              return (
                                <label key={f.key} className="custom-row" title={lang === "ar" ? f.labelAr : f.label}>
                                  <input
                                    type="color"
                                    value={/^#[0-9a-f]{6}$/.test(val) ? val : "#000000"}
                                    onChange={(e) => setCustom(cur, f.key, e.target.value)}
                                  />
                                  <span className="custom-label">{lang === "ar" ? f.labelAr : f.label}</span>
                                  <code className="mono-break custom-hex">{val}</code>
                                </label>
                              );
                            })}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                            {lang === "ar"
                              ? "المحرر يتبع نفس الألوان تلقائيًا (الخلفية/النص/التمييز). الأساس الفاتح/الداكن لا يتغير."
                              : "The code editor follows the same colors automatically (bg/text/accent). The light/dark base never flips."}
                          </div>
                        </div>
                      )}
                      {!isCustom && (
                        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
                          {lang === "ar"
                            ? "تلميح: اختر Custom Dark أو Custom Light للتحكم الكامل بالألوان مع بقاء الطابع داكنًا أو فاتحًا."
                            : "Tip: pick Custom Dark or Custom Light for full color control while keeping the dark/light base."}
                        </div>
                      )}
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
                      <div className="theme-group" style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="theme-group-head"
                          onClick={() => setEditorOpen((v) => !v)}
                          aria-expanded={showEditor}
                          title={showEditor ? (lang === "ar" ? "طي" : "Collapse") : (lang === "ar" ? "فتح" : "Expand")}
                        >
                          <span className={`theme-chev${showEditor ? " open" : ""}`}>▸</span>
                          <span>{lang === "ar" ? "محرر الأكواد" : "Code editor"}</span>
                          <span className="muted">· {editorList.length}/{editorOpts.length}</span>
                          {editorActiveName && !searching && (
                            <span className="pill ok" style={{ marginInlineStart: 6 }}>{editorActiveName} ✓</span>
                          )}
                          <span style={{ flex: 1 }} />
                          <span className="muted" style={{ fontSize: 11 }}>{showEditor ? (lang === "ar" ? "طي" : "Hide") : (lang === "ar" ? "عرض" : "Show")}</span>
                        </button>
                        {showEditor && (
                          editorList.length ? (
                            <div className="theme-grid">
                              {editorList.map(editorCard)}
                            </div>
                          ) : (
                            <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج." : "No matches."}</div>
                          )
                        )}
                      </div>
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
                      <div className="theme-group" style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="theme-group-head"
                          onClick={() => setPacksOpen((v) => !v)}
                          aria-expanded={showPacks}
                          title={showPacks ? (lang === "ar" ? "طي" : "Collapse") : (lang === "ar" ? "فتح" : "Expand")}
                        >
                          <span className={`theme-chev${showPacks ? " open" : ""}`}>▸</span>
                          <span>{lang === "ar" ? "حزم الأيقونات" : "Icon packs"}</span>
                          <span className="muted">· {packsList.length}/{ICON_PACKS.length}</span>
                          {packsActiveName && !searching && (
                            <span className="pill ok" style={{ marginInlineStart: 6 }}>{packsActiveName} ✓</span>
                          )}
                          <span style={{ flex: 1 }} />
                          <span className="muted" style={{ fontSize: 11 }}>{showPacks ? (lang === "ar" ? "طي" : "Hide") : (lang === "ar" ? "عرض" : "Show")}</span>
                        </button>
                        {showPacks && (
                          <>
                            <div style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 6px" }}>
                              {t("settings.iconsHint" as any)}
                            </div>
                            {packsList.length ? (
                              <div className="iconpack-grid">
                                {packsList.map((p) => {
                            const active = normalizeIconPack(settings.appearance?.iconPack) === p.id;
                            const prev = packPreview(p);
                            return (
                              <button
                                key={p.id}
                                onClick={() => onChange({ ...settings, appearance: { ...settings.appearance, iconPack: p.id } })}
                                title={`${p.name} — ${lang === "ar" ? p.blurbAr : p.blurb}`}
                                className={active ? "iconpack-card active" : "iconpack-card"}
                              >
                                <span className="iconpack-preview" dir="ltr">
                                  {prev.length ? prev.map((s, i) => (
                                    <s.Icon key={i} size={17} strokeWidth={p.stroke ?? 1.9} style={s.color ? { color: s.color } : undefined} />
                                  )) : <span className="muted">∅</span>}
                                </span>
                                <span className="theme-card-name">{lang === "ar" ? p.nameAr : p.name}{active ? " ✓" : ""}</span>
                                <span className="muted" style={{ fontSize: 11 }}>{lang === "ar" ? p.blurbAr : p.blurb}</span>
                              </button>
                            );
                          })}
                              </div>
                            ) : (
                              <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج." : "No matches."}</div>
                            )}
                          </>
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
            {tab === "panels" && (
              <>
                {(() => {
                  const hidden: string[] = Array.isArray(settings.panels?.hidden) ? settings.panels.hidden : [];
                  const isHidden = (id: string) => hidden.includes(id);
                  const toggle = (id: string, show: boolean) => {
                    const next = show ? hidden.filter((p) => p !== id) : [...new Set([...hidden, id])];
                    onChange({ ...settings, panels: { hidden: next as PanelId[] } });
                  };
                  const titleFor = (id: string): string => {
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
                      case "widgets": return t("tabs.widgets");
                      case "datagen": return t("tabs.datagen");
                      default: return id;
                    }
                  };
                  const zones = settings.layout?.zones as Record<string, string[]> | undefined;
                  const groups: { key: string; label: string; ids: string[] }[] = [
                    { key: "left", label: t("dock.left"), ids: zones?.left ?? ["explorer"] },
                    { key: "right", label: t("dock.right"), ids: zones?.right ?? ["keywords", "ai"] },
                    { key: "bottom", label: t("dock.bottom"), ids: zones?.bottom ?? ["results", "search", "notes", "kanban", "terminal", "git", "stats", "problems", "tags", "bookmarks", "snippets", "profiles", "imports", "vars", "docs", "dupes", "health", "widgets", "datagen"] },
                  ];
                  const visibleCount = groups.reduce((a, g) => a + g.ids.filter((id) => !isHidden(id)).length, 0);
                  const totalCount = groups.reduce((a, g) => a + g.ids.length, 0);
                  return (
                    <>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                        {t("settings.panelsHint")} · {visibleCount}/{totalCount} {t("settings.panelsVisible")}
                      </div>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <button onClick={() => onChange({ ...settings, panels: { hidden: [] as PanelId[] } })}>{t("settings.panelsShowAll")}</button>
                        <button
                          onClick={() => {
                            const bottomIds = groups.find((g) => g.key === "bottom")?.ids ?? [];
                            onChange({ ...settings, panels: { hidden: bottomIds as PanelId[] } });
                          }}
                          title={t("settings.panelsHideBottomHint")}
                        >
                          {t("settings.panelsHideBottom")}
                        </button>
                      </div>
                      {groups.map((g) => {
                        const vis = g.ids.filter((id) => !isHidden(id)).length;
                        return (
                          <div key={g.key} className="theme-group">
                            <div className="theme-group-head" style={{ cursor: "default" }}>
                              <span>{g.label}</span>
                              <span className="muted">· {vis}/{g.ids.length}</span>
                              <span style={{ flex: 1 }} />
                              <button
                                onClick={() => {
                                  const allHidden = g.ids.every((id) => isHidden(id));
                                  const next = allHidden ? hidden.filter((p) => !g.ids.includes(p)) : [...new Set([...hidden, ...g.ids])];
                                  onChange({ ...settings, panels: { hidden: next as PanelId[] } });
                                }}
                              >
                                {g.ids.every((id) => isHidden(id)) ? t("settings.panelsShowAll") : t("settings.panelsHideAll")}
                              </button>
                            </div>
                            <div className="panels-grid">
                              {g.ids.map((id) => (
                                <label key={id} className="checkline">
                                  <input type="checkbox" checked={!isHidden(id)} onChange={(e) => toggle(id, e.target.checked)} />
                                  <span>{titleFor(id)}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>{t("settings.panelsNote")}</div>
                    </>
                  );
                })()}
              </>
            )}
            {tab === "widgets" && (
              <>
                {(() => {
                  const hidden: string[] = Array.isArray(settings.widgets?.hidden) ? settings.widgets.hidden : [];
                  const pinned: string[] = Array.isArray((settings.widgets as any)?.pinned) ? (settings.widgets as any).pinned : [];
                  const isHidden = (id: string) => hidden.includes(id);
                  const isPinned = (id: string) => pinned.includes(id);
                  const toggle = (id: string, show: boolean) => {
                    const next = show ? hidden.filter((w) => w !== id) : [...new Set([...hidden, id])];
                    onChange({ ...settings, widgets: { ...settings.widgets, hidden: next } });
                  };
                  const togglePin = (id: string) => {
                    const next = isPinned(id) ? pinned.filter((w) => w !== id) : [...pinned, id].slice(0, 20);
                    onChange({ ...settings, widgets: { ...settings.widgets, pinned: next } });
                  };
                  const visCount = WIDGET_DEFS.filter((w) => !isHidden(w.id)).length;
                  return (
                    <>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                        {t("settings.widgetsHint")} · {visCount}/{WIDGET_DEFS.length}
                      </div>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <button onClick={() => onChange({ ...settings, widgets: { ...settings.widgets, hidden: [] } })}>{t("settings.widgetsShowAll")}</button>
                      </div>
                      <div className="panels-grid">
                        {WIDGET_DEFS.map((w) => (
                          <div key={w.id} className="row" style={{ gap: 2, minWidth: 0 }}>
                            <label className="checkline" style={{ flex: 1, minWidth: 0 }}>
                              <input type="checkbox" checked={!isHidden(w.id)} onChange={(e) => toggle(w.id, e.target.checked)} />
                              <span>{t(w.titleKey as any)}</span>
                            </label>
                            <button
                              onClick={() => togglePin(w.id)}
                              title={isPinned(w.id) ? t("widgets.unpin") : t("widgets.pin")}
                              aria-label={isPinned(w.id) ? t("widgets.unpin") : t("widgets.pin")}
                              aria-pressed={isPinned(w.id)}
                              className={isPinned(w.id) ? "widget-pin-btn on" : "widget-pin-btn"}
                              style={{ flex: "none", display: "inline-flex", opacity: isPinned(w.id) ? 1 : 0.45 }}
                            >
                              <Pin size={13} fill={isPinned(w.id) ? "currentColor" : "none"} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="form-section">
                        <h4>{t("settings.prayerTitle")}</h4>
                        <Field label={t("settings.prayerCity")}>
                          <input value={settings.widgets.prayerCity} onChange={(e) => onChange({ ...settings, widgets: { ...settings.widgets, prayerCity: e.target.value } })} style={{ flex: 1 }} dir="auto" />
                        </Field>
                        <Field label={t("settings.prayerCountry")}>
                          <input value={settings.widgets.prayerCountry} onChange={(e) => onChange({ ...settings, widgets: { ...settings.widgets, prayerCountry: e.target.value } })} style={{ flex: 1 }} dir="auto" />
                        </Field>
                        <Field label={t("settings.prayerMethod")}>
                          <select value={settings.widgets.prayerMethod} onChange={(e) => onChange({ ...settings, widgets: { ...settings.widgets, prayerMethod: Number(e.target.value) } })} style={{ flex: 1 }}>
                            {PRAYER_METHODS.map((m) => (
                              <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </>
                  );
                })()}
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
            {tab === "notifications" && (
              <>
                {(() => {
                  const notif = settings.notifications ?? DEFAULT_SETTINGS.notifications;
                  const setNotif = (patch: Partial<typeof notif>) =>
                    onChange({ ...settings, notifications: { ...notif, ...patch } });
                  const positions: ToastPosition[] = [
                    "top-left", "top-center", "top-right",
                    "bottom-left", "bottom-center", "bottom-right",
                  ];
                  const hlFor = (p: ToastPosition): number => {
                    switch (p) {
                      case "top-left": return 0;
                      case "top-center": return 1;
                      case "top-right": return 2;
                      case "bottom-left": return 3;
                      case "bottom-center": return 4;
                      case "bottom-right": return 5;
                    }
                  };
                  const designs: ToastDesign[] = ["glass", "solid", "outline"];
                  return (
                    <>
                      <Field label={t("settings.notifPosition")}>
                        <span className="muted" style={{ fontSize: 12 }}>{t("settings.notifPositionHint")}</span>
                      </Field>
                      <div className="notif-pos-grid" role="radiogroup" aria-label={t("settings.notifPosition")}>
                        {positions.map((p) => {
                          const active = notif.position === p;
                          const hl = hlFor(p);
                          return (
                            <button
                              key={p}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              title={t(`settings.notifPos.${p}` as any)}
                              className={active ? "notif-pos on" : "notif-pos"}
                              onClick={() => setNotif({ position: p })}
                            >
                              <span className="np-dots" aria-hidden="true">
                                {[0, 1, 2, 3, 4, 5].map((i) => (
                                  <i key={i} className={i === hl ? "hl" : ""} />
                                ))}
                              </span>
                              <span>{t(`settings.notifPos.${p}` as any)}</span>
                            </button>
                          );
                        })}
                      </div>
                      <Field label={t("settings.notifDuration")}>
                        <input
                          type="number" min={1500} max={10000} step={500}
                          value={notif.durationMs}
                          onChange={(e) => setNotif({ durationMs: Number(e.target.value) || DEFAULT_SETTINGS.notifications.durationMs })}
                          style={{ width: 90 }}
                        />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.notifDurationHint")}</div>
                      <Field label={t("settings.notifDesign")}>
                        <span className="seg">
                          {designs.map((d) => (
                            <button key={d} className={notif.design === d ? "on" : ""} onClick={() => setNotif({ design: d })}>
                              {t(`settings.notifDesign.${d}` as any)}
                            </button>
                          ))}
                        </span>
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.notifDesignHint")}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, marginTop: 10 }}>{t("settings.notifPreview")}</div>
                      <div className={`notif-demo toasts-${notif.design}`}>
                        <div className="toast-card toast-success">
                          <span className="toast-icon">✓</span>
                          <span className="toast-body"><span className="toast-text">{t("toast.demoSuccess")}</span></span>
                        </div>
                        <div className="toast-card toast-error">
                          <span className="toast-icon">✕</span>
                          <span className="toast-body"><span className="toast-text">{t("toast.demoError")}</span></span>
                        </div>
                        <div className="toast-card toast-info">
                          <span className="toast-icon">i</span>
                          <span className="toast-body"><span className="toast-text">{t("toast.demoInfo")}</span></span>
                        </div>
                      </div>
                      {onTestToast && (
                        <div className="row" style={{ marginTop: 8 }}>
                          <button
                            onClick={() => {
                              onTestToast(t("toast.demoSuccess"), "success");
                              setTimeout(() => onTestToast(t("toast.demoInfo"), "info"), 250);
                              setTimeout(() => onTestToast(t("toast.demoError"), "error"), 500);
                            }}
                          >
                            {t("settings.notifSendTest")}
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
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
