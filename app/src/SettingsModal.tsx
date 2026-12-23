import { useEffect, useMemo, useRef, useState } from "react";
import type { DockZone, PanelId, Settings, SettingsSection, ToastDesign, ToastKind, ToastPosition } from "./settings";
import { DEFAULT_SETTINGS, AI_PRESETS, AI_MAX_TOKENS_CHOICES, LAYOUT_PRESETS, factorySettings, sectionDefaults, EDITOR_BASICS_KEYS, sanitizeDockLayout, sanitizeTerminalSettings, sanitizeAiSettings, sanitizeNotifications, sanitizePerformance, sanitizeClipboard, sanitizeFolderView } from "./settings";
import { sanitizeShortcutMap } from "./shortcuts";
import { PANEL_ICONS } from "./panelIcons";
import { EDITOR_FONT_CHOICES } from "./editorFonts";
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
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Blocks,
  Braces,
  ClipboardCopy,
  ClipboardList,
  Cpu,
  Download,
  Folder,
  GitCommitHorizontal,
  Languages,
  LayoutDashboard,
  MousePointer2,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelTop,
  Pencil,
  Plug,
  Keyboard,
  RotateCcw,
  Save,
  Settings2,
  Sparkles,
  Pin,
  Terminal,
  Upload,
} from "lucide-react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import { CodeEditorPreview } from "./codeEditorPreview";
import {
  CodeCategorySelect,
  CodeFeatureCard,
  countOn,
  groupCounts,
  missingRequires,
} from "./codeEditorUI";
import { APP_THEMES, ACCENT_PRESETS, CUSTOM_COLOR_FIELDS, buildCustomVars, customDefaultsFor, editorThemeOptions, isCustomThemeId, monacoThemeId, normalizeAppThemeId, normalizeAccent, sanitizeCustomColors } from "./themes";
import { ICON_PACKS, normalizeIconPack, packPreview } from "./icons";
import TerminalSettingsTab from "./TerminalSettingsTab";
import { BRAND } from "./branding";
import type { AppUpdater } from "./useUpdater";
import { api, type IntegrationStatus } from "./api";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <>
      <label className="setting-field">
        <span>{label}</span>
        <span style={{ minWidth: 0, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{children}</span>
      </label>
      {hint ? <div className="setting-hint">{hint}</div> : null}
    </>
  );
}

function SubTabs<T extends string>({ items, active, onPick }: {
  items: { id: T; label: string; hint?: string; count?: string }[];
  active: T;
  onPick: (id: T) => void;
}) {
  return (
    <div className="sc-groups" style={{ marginBottom: 12 }} role="tablist">
      {items.map((it) => {
        const isActive = it.id === active;
        return (
          <button
            key={it.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onPick(it.id)}
            title={it.hint ?? it.label}
          >
            {it.label}{it.count ? <span className="sc-count"> · {it.count}</span> : ""}
          </button>
        );
      })}
    </div>
  );
}

function SHead({ icon: Icon, title, sub, count, onReset, resetHint, resetLabel, extra }: {
  icon?: any; title: string; sub?: React.ReactNode; count?: string; onReset?: () => void; resetHint?: string; resetLabel?: string; extra?: React.ReactNode;
}) {
  const { t } = useT();
  return (
    <div className="s-head">
      {Icon ? <span className="s-head-ic" aria-hidden><Icon size={17} strokeWidth={2} /></span> : null}
      <div className="tx">
        <div className="ttl">{title}{count ? <span className="s-count">{count}</span> : null}</div>
        {sub ? <div className="sub">{sub}</div> : null}
      </div>
      <div className="acts">
        {extra}
        {onReset ? (
          <button className="s-reset" title={resetHint ?? (t as any)("settings.resetSectionHint")} onClick={onReset}>↺ {resetLabel ?? (t as any)("settings.resetSection")}</button>
        ) : null}
      </div>
    </div>
  );
}

function SetGroup({ icon: Icon, title, count, action, children }: {
  icon?: any; title: string; count?: string; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="set-group">
      <div className="set-group-head">
        {Icon ? <span className="set-group-ic" aria-hidden><Icon size={14} /></span> : null}
        <span className="set-group-ttl">{title}</span>
        {count ? <span className="set-group-count">{count}</span> : null}
        {action ? <span style={{ flex: 1 }} /> : null}
        {action}
      </div>
      {children}
    </div>
  );
}

export default function SettingsModal({ settings, onChange, onClose, onTestToast, initialTab, updater }: {
  settings: Settings; onChange: (s: Settings) => void; onClose: () => void; onTestToast?: (msg: string, kind: ToastKind) => void; initialTab?: string; updater?: AppUpdater;
}) {
  const { t, lang } = useT();
  const TABS: { id: string; label: string; Icon: LucideIcon }[] = [
    { id: "editor", label: t("settings.tab.editor"), Icon: Pencil },
    { id: "codeEditor", label: lang === "ar" ? "محرر الأكواد" : "Code editor", Icon: Braces },
    { id: "shortcuts", label: t("settings.tab.shortcuts"), Icon: Keyboard },
    { id: "autosave", label: t("settings.tab.autosave"), Icon: Save },
    { id: "robot", label: t("settings.tab.robot"), Icon: Cpu },
    { id: "ai", label: t("settings.tab.ai"), Icon: Sparkles },
    { id: "git", label: t("settings.tab.git"), Icon: GitCommitHorizontal },
    { id: "kanban", label: t("settings.tab.kanban"), Icon: ClipboardList },
    { id: "widgets", label: t("settings.tab.widgets"), Icon: Blocks },
    { id: "folder", label: lang === "ar" ? "عرض المجلد" : "Folder view", Icon: Folder },
    { id: "panels", label: t("settings.tab.panels"), Icon: LayoutDashboard },
    { id: "ui", label: lang === "ar" ? "الواجهة" : "Interface", Icon: MousePointer2 },
    { id: "statusbar", label: t("settings.tab.statusbar"), Icon: PanelBottom },
    { id: "performance", label: (t as any)("settings.tab.performance") ?? "Performance", Icon: Activity },
    { id: "clipboard", label: (t as any)("settings.tab.clipboard") ?? "Clipboard", Icon: ClipboardCopy },
    { id: "notifications", label: t("settings.tab.notifications"), Icon: Bell },
    { id: "appearance", label: t("settings.tab.appearance"), Icon: Palette },
    { id: "terminal", label: t("settings.tab.terminal"), Icon: Terminal },
    { id: "updates", label: lang === "ar" ? "التحديثات" : "Updates", Icon: Download },
    { id: "integration", label: t("settings.tab.integration"), Icon: Plug },
    { id: "language", label: t("settings.tab.language"), Icon: Languages },
  ];
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(
    ((initialTab as (typeof TABS)[number]["id"]) ?? "editor"),
  );
  const [themeQuery, setThemeQuery] = useState("");
  const [darkOpen, setDarkOpen] = useState(false);
  const [lightOpen, setLightOpen] = useState(false);
  const [appearanceSub, setAppearanceSub] = useState<"themes" | "editor" | "icons">("themes");
  const [codeGroup, setCodeGroup] = useState(CODE_EDITOR_GROUPS[0]?.id ?? "completions");
  // ---- Sub-tabs for dense sections (pill pattern) ----
  const [widgetsTab, setWidgetsTab] = useState<"list" | "prayer">("list");
  const [folderTab, setFolderTab] = useState<"view" | "actions">("view");
  const [panelsTab, setPanelsTab] = useState<"left" | "right" | "bottom" | "layout">("left");
  const [statusbarTab, setStatusbarTab] = useState<"clock" | "tools">("clock");
  const [perfTab, setPerfTab] = useState<"sampling" | "indicators">("sampling");
  const [notifTab, setNotifTab] = useState<"behavior" | "position" | "timing" | "style" | "preview">("behavior");
  const [integ, setInteg] = useState<IntegrationStatus | null>(null);
  const [integBusy, setIntegBusy] = useState<string | null>(null);
  const [integError, setIntegError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void api.integrationStatus()
      .then((s) => { if (alive) setInteg(s); })
      .catch(() => { if (alive) setInteg(null); });
    return () => { alive = false; };
  }, []);
  async function runIntegration(kind: "cli-in" | "cli-out" | "menu-in" | "menu-out") {
    if (integBusy) return;
    setIntegBusy(kind);
    setIntegError(null);
    try {
      const s = kind === "cli-in" ? await api.integrationInstallCli()
        : kind === "cli-out" ? await api.integrationUninstallCli()
        : kind === "menu-in" ? await api.integrationInstallContextMenu()
        : await api.integrationUninstallContextMenu();
      setInteg(s);
      const msg = kind === "cli-in" ? (t as any)("integ.installCliDone", { path: s.cli_path })
        : kind === "cli-out" ? (t as any)("integ.removeCliDone")
        : kind === "menu-in" ? (t as any)("integ.installMenuDone")
        : (t as any)("integ.removeMenuDone");
      onTestToast?.(msg, "success");
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      setIntegError(msg);
      onTestToast?.(msg, "error");
    } finally {
      setIntegBusy(null);
    }
  }
  const set = <K extends Exclude<keyof Settings, "schemaRev">, F extends keyof Settings[K]>(section: K, field: F, value: Settings[K][F]) =>
    onChange({ ...settings, [section]: { ...settings[section], [field]: value } });
  const importRef = useRef<HTMLInputElement | null>(null);

  // ---- Per-section + factory reset (custom confirm, never window.confirm) ----
  // NOTHING resets until the user presses Reset inside the custom dialog.
  // Factory = first-run defaults (settings only; session/recents/files untouched).
  type PendingReset =
    | { kind: "factory"; keep: Record<string, boolean> }
    | { kind: "section"; title: string; items: string[]; run: () => void };
  const [pendingReset, setPendingReset] = useState<PendingReset | null>(null);

  const FACTORY_SECTIONS: SettingsSection[] = [
    "editor", "autosave", "updates", "robot", "ai", "git", "kanban", "panels",
    "widgets", "appearance", "terminal", "locale", "statusbar",
    "notifications", "performance", "folderView", "clipboard", "layout", "shortcuts",
  ];
  const sectionItemList = (s: SettingsSection): string[] => {
    try {
      const v: any = (DEFAULT_SETTINGS as any)[s];
      if (v && typeof v === "object") return Object.keys(v);
    } catch { /* ignore */ }
    return [];
  };
  const openFactoryReset = () => setPendingReset({ kind: "factory", keep: {} });
  const openSectionReset = (title: string, items: string[], run: () => void) =>
    setPendingReset({ kind: "section", title, items, run });
  const doFactoryReset = () => openFactoryReset();
  const doSectionReset = (section: SettingsSection) => {
    const title = TABS.find((x) => (
      (x.id === "folder" && section === "folderView") ||
      (x.id === "language" && section === "locale") ||
      x.id === section
    ))?.label ?? section;
    openSectionReset(title, sectionItemList(section), () => {
      onChange({ ...settings, [section]: sectionDefaults(section) });
      onTestToast?.((t as any)("settings.sectionResetDone"), "success");
    });
  };

  function exportSettings() {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "easyrf-settings.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    onTestToast?.(t("settings.exported"), "success");
  }

  function importSettingsFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    void (async () => {
      try {
        const p = JSON.parse(await f.text());
        if (!p || typeof p !== "object") throw new Error("bad file");
        onChange({
          ...DEFAULT_SETTINGS,
          ...(p as Partial<Settings>),
          ai: sanitizeAiSettings((p as any).ai),
          terminal: sanitizeTerminalSettings((p as any).terminal),
          notifications: sanitizeNotifications((p as any).notifications),
          performance: sanitizePerformance((p as any).performance),
          clipboard: sanitizeClipboard((p as any).clipboard),
          folderView: sanitizeFolderView((p as any).folderView),
          layout: sanitizeDockLayout((p as any).layout),
          shortcuts: sanitizeShortcutMap((p as any).shortcuts),
        });
        onTestToast?.(t("settings.imported"), "success");
      } catch {
        onTestToast?.(t("settings.importFailed"), "error");
      }
    })();
  }

  return (
    <div className="modal-back">
      <div className="modal settings-modal">
        <div className="settings-hero">
          <span className="settings-hero-ic" aria-hidden="true">
            <Settings2 size={19} strokeWidth={2} />
          </span>
          <div className="tx">
            <div className="ttl">
              {t("settings.title")}
              <span className="settings-hero-pill">{lang === "ar" ? "هذا الجهاز" : "This machine"}</span>
              <span className="settings-hero-count">{TABS.length} · {lang === "ar" ? "قسم" : "tabs"}</span>
            </div>
            <div className="sub">{t("settings.sub")}</div>
          </div>
          <div className="acts">
            <button className="hero-btn" title={t("settings.exportHint")} onClick={exportSettings}>
              <Download size={14} strokeWidth={2} aria-hidden="true" />
              <span>{t("settings.export")}</span>
            </button>
            <button className="hero-btn" title={t("settings.importHint")} onClick={() => importRef.current?.click()}>
              <Upload size={14} strokeWidth={2} aria-hidden="true" />
              <span>{t("settings.import")}</span>
            </button>
            <input ref={importRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={importSettingsFile} />
            <button className="hero-btn danger" title={(t as any)("settings.factoryResetHint") ?? t("settings.resetHint")} onClick={doFactoryReset}>
              <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
              <span>{(t as any)("settings.factoryReset") ?? t("settings.reset")}</span>
            </button>
          </div>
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
          <div className={`settings-body${tab === "codeEditor" ? " is-code-editor" : ""}`}>
            {tab === "editor" && (
              <>
                <SHead
                  icon={Pencil}
                  title={t("settings.tab.editor")}
                  sub={lang === "ar"
                    ? "أساسيات المحرر فقط. كل مفاتيح التشغيل/الإيقاف انتقلت إلى تبويب «محرر الأكواد»."
                    : "Editor basics only. All on/off feature switches now live in the “Code editor” tab."}
                  onReset={() => {
                    const defEd = sectionDefaults("editor") as any;
                    const items = [...EDITOR_BASICS_KEYS];
                    openSectionReset(t("settings.tab.editor"), items, () => {
                      const keep: any = {};
                      for (const k of EDITOR_BASICS_KEYS) keep[k] = defEd[k];
                      onChange({ ...settings, editor: { ...settings.editor, ...keep } });
                      onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                    });
                  }}
                  extra={
                    <button className="s-reset" style={{ color: "var(--accent) !important", borderColor: "var(--accent) !important" }} onClick={() => setTab("codeEditor" as any)}>
                      {lang === "ar" ? "فتح محرر الأكواد" : "Open Code editor"} →
                    </button>
                  }
                />
                <div className="form-section">
                  <h4>{lang === "ar" ? "النص" : "Text"}</h4>
                <Field label={t("settings.fontSize")}>
                  <input type="number" min={10} max={24} value={settings.editor.fontSize}
                    onChange={(e) => set("editor", "fontSize", Number(e.target.value) || 13)} />
                </Field>
                <Field label={t("settings.wordWrap")}>
                  <input type="checkbox" checked={settings.editor.wordWrap} onChange={(e) => set("editor", "wordWrap", e.target.checked)} />
                </Field>
                <Field label="Font family">
                  <input value={settings.editor.fontFamily ?? ""} list="easyrf-editor-fonts" onChange={(e) => set("editor", "fontFamily" as any, e.target.value as any)}
                    placeholder="'JetBrains Mono', monospace" style={{ fontFamily: settings.editor.fontFamily?.trim() ? settings.editor.fontFamily : "var(--mono)", fontSize: 12 }} />
                  <datalist id="easyrf-editor-fonts">
                    {EDITOR_FONT_CHOICES.filter((c) => c.stack).map((c) => (
                      <option key={c.id} value={c.stack}>{c.label}</option>
                    ))}
                  </datalist>
                </Field>
                <Field label="Line height">
                  <input type="number" min={14} max={40} value={settings.editor.lineHeight ?? 20}
                    onChange={(e) => set("editor", "lineHeight" as any, (Number(e.target.value) || 20) as any)} />
                </Field>
                </div>
                <div className="form-section">
                  <h4>{lang === "ar" ? "المؤشر والأسطر والأدلة" : "Cursor, lines & guides"}</h4>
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
                <Field label="Rulers (comma, e.g. 100,120)">
                  <input value={(settings.editor.rulers ?? []).join(",")} onChange={(e) => {
                    const rulers = e.target.value.split(",").map((x) => Number(x.trim())).filter((n) => Number.isFinite(n) && n > 0 && n < 300).slice(0, 5);
                    onChange({ ...settings, editor: { ...settings.editor, rulers } });
                  }} placeholder="100" style={{ fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                </div>
                <div className="form-section">
                  <h4>{lang === "ar" ? "المسافة البادئة والملفات" : "Indentation & files"}</h4>
                <Field label="Tab size (RF = 4)">
                  <input type="number" min={2} max={8} value={settings.editor.tabSize ?? 4}
                    onChange={(e) => set("editor", "tabSize" as any, (Number(e.target.value) || 4) as any)} />
                </Field>
                <Field label={t("settings.customWords")} hint={t("settings.customWordsHint")}>
                  <input
                    value={(settings.editor.customWords ?? []).join(", ")}
                    onChange={(e) => {
                      const words = e.target.value.split(/[,\\n]+/).map((w) => w.trim()).filter(Boolean).slice(0, 2000);
                      onChange({ ...settings, editor: { ...settings.editor, customWords: words } });
                    }}
                    placeholder={t("settings.customWordsPh")}
                    style={{ fontFamily: "var(--mono)", fontSize: 12 }}
                  />
                </Field>
                <Field label="Formatter">
                  <select value={settings.editor.formatter ?? "builtin"} onChange={(e) => set("editor", "formatter" as any, e.target.value as any)}>
                    <option value="builtin">Built-in (safe)</option>
                    <option value="robotidy">robotidy (external)</option>
                    <option value="robocop">robocop (external)</option>
                  </select>
                </Field>
                <Field label="Per-language tab size (RF 4, YAML 2)">
                  <input type="checkbox" checked={settings.editor.perLangTabSize !== false} onChange={(e) => set("editor", "perLangTabSize" as any, e.target.checked as any)} />
                </Field>
                </div>
              </>
            )}
            {tab === "codeEditor" && (
              <div className="ce-page">
                {(() => {
                  const allKeys = CODE_EDITOR_GROUPS.flatMap((g) => g.items.map((i) => i.key as string));
                  const allOn = allKeys.filter((k) => (settings.editor as any)[k] !== false).length;
                  return (
                    <SHead icon={Braces} title={lang === "ar" ? "محرر الأكواد" : "Code editor"} sub={lang === "ar" ? "كل ميزة لها مفتاح تشغيل/إيقاف. عطّل ما لا تريده لتسريع المحرر وتبسيط الواجهة." : "Every feature has its own on/off switch. Turn off what you don't use to speed up the editor."} count={`${allOn}/${allKeys.length}`} onReset={() => {
                      const ak = CODE_EDITOR_GROUPS.flatMap((gg) => gg.items.map((i) => `${i.label} (${i.key as string})`));
                      openSectionReset("Code editor", ak, () => {
                        const defEd = sectionDefaults("editor") as any;
                        const keep = Object.fromEntries(Object.entries(defEd).filter(([k]) => CODE_EDITOR_GROUPS.some((gg) => gg.items.some((i) => (i.key as string) === k))));
                        onChange(structuredClone({ ...settings, editor: { ...settings.editor, ...keep } }));
                        onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                      });
                    }} />
                  );
                })()}
                {(() => {
                  const counts = groupCounts(settings.editor as any);
                  const g = CODE_EDITOR_GROUPS.find((x) => x.id === codeGroup) ?? CODE_EDITOR_GROUPS[0];
                  const onText = lang === "ar" ? "مفعّل" : "ON";
                  const resetLabel = (t as any)("settings.resetGroup") ?? (lang === "ar" ? "إعادة" : "Reset");
                  const enableLabel = lang === "ar" ? "تفعيل" : "Enable";
                  const disableLabel = lang === "ar" ? "تعطيل" : "Disable";
                  const setGroupKeys = (gg: NonNullable<typeof g>, value: boolean) => {
                    const next: any = { ...settings.editor };
                    for (const it of gg.items) next[it.key as string] = value;
                    onChange({ ...settings, editor: next });
                  };
                  const openGroupReset = (gg: NonNullable<typeof g>) => {
                    const items = gg.items.map((it) => `${it.label} (${it.key as string})`);
                    openSectionReset(gg.title, items, () => {
                      const defEd = sectionDefaults("editor") as any;
                      const next: any = { ...settings.editor };
                      for (const it of gg.items) next[it.key as string] = defEd[it.key as string];
                      onChange({ ...settings, editor: next });
                      onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                    });
                  };
                  const gkeys = g ? g.items.map((i) => i.key as string) : [];
                  const gon = g ? (counts[g.id]?.on ?? countOn(settings.editor as any, gkeys)) : 0;
                  const gAllOn = gkeys.length > 0 && gon === gkeys.length;
                  const gAllOff = gon === 0;
                  return (
                    <>
                      <div className="ce-top-card">
                        <div className="ce-top-row">
                          {g && (
                            <span className="ce-top-title ce-cat-title">
                              <span className="dot" aria-hidden />
                              <CodeCategorySelect
                                value={g.id}
                                onChange={setCodeGroup}
                                counts={counts}
                                label={lang === "ar" ? "فئة ميزات المحرر" : "Code editor category"}
                              />
                            </span>
                          )}
                          <span className="ce-stat">{gon}/{gkeys.length} {onText}</span>
                          <div className="ce-global-row" role="toolbar" aria-label={lang === "ar" ? "إجراءات عامة" : "Global actions"}>
                            <button
                              className="btn-sm"
                              onClick={() => {
                                const next: any = { ...settings.editor };
                                for (const gg of CODE_EDITOR_GROUPS) for (const it of gg.items) next[it.key as string] = true;
                                onChange({ ...settings, editor: next });
                              }}
                              title={lang === "ar" ? "تفعيل كل الميزات" : "Enable all features"}
                              aria-label={lang === "ar" ? "تفعيل الكل" : "Enable all"}
                            >
                              ✓
                            </button>
                            <button
                              className="btn-sm"
                              onClick={() => {
                                const next: any = { ...settings.editor };
                                for (const gg of CODE_EDITOR_GROUPS) for (const it of gg.items) next[it.key as string] = false;
                                onChange({ ...settings, editor: next });
                              }}
                              title={lang === "ar" ? "تعطيل كل الميزات" : "Disable all features"}
                              aria-label={lang === "ar" ? "تعطيل الكل" : "Disable all"}
                            >
                              ✕
                            </button>
                            <button
                              className="btn-sm"
                              onClick={() => {
                                const allKeys = CODE_EDITOR_GROUPS.flatMap((gg) => gg.items.map((i) => `${i.label} (${i.key as string})`));
                                openSectionReset("Code editor", allKeys, () => {
                                  const defEd = sectionDefaults("editor") as any;
                                  const keep = Object.fromEntries(Object.entries(defEd).filter(([k]) => CODE_EDITOR_GROUPS.some((gg) => gg.items.some((i) => (i.key as string) === k))));
                                  onChange(structuredClone({ ...settings, editor: { ...settings.editor, ...keep } }));
                                  onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                                });
                              }}
                              title={lang === "ar" ? "استعادة الافتراضيات" : "Restore defaults"}
                              aria-label={lang === "ar" ? "افتراضي" : "Defaults"}
                            >
                              ↺
                            </button>
                          </div>
                        </div>
                      </div>
                      {g ? (
                        <div key={g.id} className="theme-group ce-group" role="tabpanel">
                          <div className="ce-meta">
                            <div className="ce-meta-top">
                              <div className="ce-prog" aria-hidden>
                                <i style={{ width: `${gkeys.length ? Math.round((gon / gkeys.length) * 100) : 0}%` }} />
                              </div>
                              <div className="ce-actions ce-meta-actions" role="toolbar" aria-label={lang === "ar" ? "إجراءات الفئة" : "Category actions"}>
                                <button
                                  className="btn-sm"
                                  onClick={() => openGroupReset(g)}
                                  title={(t as any)("settings.resetSectionHint")}
                                  aria-label={resetLabel}
                                >
                                  ↺
                                </button>
                                <button
                                  className="btn-sm"
                                  onClick={() => setGroupKeys(g, true)}
                                  disabled={gAllOn}
                                  title={lang === "ar" ? "تفعيل كل عناصر هذه الفئة" : "Enable every switch in this category"}
                                  aria-label={enableLabel}
                                >
                                  ✓
                                </button>
                                <button
                                  className="btn-sm"
                                  onClick={() => setGroupKeys(g, false)}
                                  disabled={gAllOff}
                                  title={lang === "ar" ? "تعطيل كل عناصر هذه الفئة" : "Disable every switch in this category"}
                                  aria-label={disableLabel}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            <div className="muted ce-blurb">{g.blurb}</div>
                          </div>
                          <div className="ce-scroll">
                            <div className="ce-list">
                              {g.items.map((it) => {
                                const checked = (settings.editor as any)[it.key] !== false;
                                return (
                                  <CodeFeatureCard
                                    key={it.key as string}
                                    item={it}
                                    checked={checked}
                                    query=""
                                    onText={onText}
                                    offText="OFF"
                                    blocked={missingRequires(it, settings.editor as any).length > 0}
                                    onToggle={(next) => onChange({ ...settings, editor: { ...settings.editor, [it.key]: next } as any })}
                                  />
                                );
                              })}
                            </div>
                          </div>
                          <div className="ce-preview">
                            <CodeEditorPreview groupId={g.id} editor={settings.editor as any} />
                          </div>
                        </div>
                      ) : null}
                    </>
                  );
                })()}
                <div className="ce-note">
                  {lang === "ar"
                    ? "ملاحظة: إيقاف Master مثل Completion أو Diagnostics أو CodeLens أو Glyph margin يعطّل كل ما يعتمد عليه حتى لو كانت مفاتيحها الفرعية ON."
                    : "Note: turning OFF a master like Completion, Diagnostics, CodeLens or Glyph margin disables everything that depends on it even if sub-switches are ON."}
                </div>
              </div>
            )}
            {tab === "shortcuts" && (
              <ShortcutsEditor
                value={sanitizeShortcutMap(settings.shortcuts)}
                onChange={(next) => onChange({ ...settings, shortcuts: sanitizeShortcutMap(next) })}
              />
            )}
            {tab === "autosave" && (
              <>
                <SHead icon={Save} title={t("settings.tab.autosave")} sub={lang === "ar" ? "الحفظ التلقائي للمحرر." : "Automatic saving for the editor."} onReset={() => doSectionReset("autosave" as any)} />
                <div className="form-section s-form-card">
                  <h4>{t("settings.tab.autosave")}</h4>
                  <Field label={t("settings.enabled")}>
                    <input type="checkbox" checked={settings.autosave.enabled} onChange={(e) => set("autosave", "enabled", e.target.checked)} />
                  </Field>
                  <Field label={t("settings.delay")}>
                    <input type="number" min={300} max={10000} step={100} value={settings.autosave.delayMs}
                      onChange={(e) => set("autosave", "delayMs", Number(e.target.value) || 1500)} style={{ maxWidth: 140 }} />
                  </Field>
                </div>
              </>
            )}
            {tab === "robot" && (
              <>
                <SHead icon={Cpu} title={t("settings.tab.robot")} sub={t("settings.fallback")} onReset={() => doSectionReset("robot" as any)} />
                <div className="form-section s-form-card">
                  <h4>{t("settings.tab.robot")}</h4>
                  <div className="setting-hint" style={{ marginBottom: 8 }}>{t("settings.fallback")}</div>
                  <Field label={t("settings.pythonFallback")}>
                    <input value={settings.robot.python} onChange={(e) => set("robot", "python", e.target.value)}
                      placeholder={t("settings.pythonFallbackPh")} style={{ fontFamily: "var(--mono)", fontSize: 12 }} />
                  </Field>
                  <Field label={t("settings.logLevel")}>
                    <select value={settings.robot.logLevel} onChange={(e) => set("robot", "logLevel", e.target.value)}>
                      {["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].map((l) => <option key={l}>{l}</option>)}
                    </select>
                  </Field>
                </div>
              </>
            )}
            {tab === "ai" && (
              <>
                <SHead icon={Sparkles} title={t("settings.tab.ai")} sub={lang === "ar" ? "الاتصال والتوليد لنماذج الذكاء." : "Connection and generation for AI models."} onReset={() => doSectionReset("ai" as any)} />
                <div className="form-section">
                  <h4>{lang === "ar" ? "الاتصال" : "Connection"}</h4>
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
                    placeholder="http://localhost:11434" style={{ fontFamily: "var(--mono)", fontSize: 12 }} />
                </Field>
                </div>
                <div className="form-section">
                  <h4>{lang === "ar" ? "التوليد" : "Generation"}</h4>
                <Field label={`${t("settings.temperature")} (${settings.ai.temperature.toFixed(2)})`}>
                  <input
                    type="range" min={0} max={2} step={0.05} value={settings.ai.temperature}
                    onChange={(e) => set("ai", "temperature", Number(e.target.value))}
                    style={{ flex: 1 }} title={t("settings.temperatureHint")} />
                </Field>
                <Field label={t("settings.maxTokens")}>
                  <select value={settings.ai.maxTokens} onChange={(e) => set("ai", "maxTokens", Number(e.target.value))} title={t("settings.maxTokensHint")}>
                    {AI_MAX_TOKENS_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label={t("settings.stream")}>
                  <input type="checkbox" checked={settings.ai.stream} onChange={(e) => set("ai", "stream", e.target.checked)} title={t("settings.streamHint")} />
                </Field>
                <Field label={t("settings.systemPrompt")}>
                  <textarea
                    value={settings.ai.systemPrompt}
                    onChange={(e) => set("ai", "systemPrompt", e.target.value.slice(0, 2000))}
                    placeholder={t("settings.systemPromptPh")} rows={3}
                    style={{ flex: 1, minWidth: 200, resize: "vertical" }}
                    title={t("settings.systemPromptHint")} />
                </Field>
                </div>
              </>
            )}
            {tab === "appearance" && (
              <>
                <SHead icon={Palette} title={t("settings.tab.appearance")} sub={lang === "ar" ? "الثيمات وثيم المحرر وحزم الأيقونات." : "Themes, editor theme and icon packs."} onReset={() => doSectionReset("appearance" as any)} />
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
                  const packsList = ICON_PACKS.filter((p) =>
                    !q || p.name.toLowerCase().includes(q) || p.nameAr.includes(themeQuery.trim())
                    || p.blurb.toLowerCase().includes(q) || p.blurbAr.includes(themeQuery.trim())
                    || p.id.includes(q));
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
                  const APPEARANCE_SUBS = [
                    { id: "themes", label: lang === "ar" ? "الثيمات" : "Themes" },
                    { id: "editor", label: lang === "ar" ? "محرر الأكواد" : "Code editor" },
                    { id: "icons", label: lang === "ar" ? "حزم الأيقونات" : "Icon packs" },
                  ] as const;
                  return (
                    <>
                      <div className="seg" role="tablist" style={{ display: "flex", width: "100%", marginBottom: 8 }}>
                        {APPEARANCE_SUBS.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            role="tab"
                            aria-selected={appearanceSub === s.id}
                            className={appearanceSub === s.id ? "on" : ""}
                            onClick={() => setAppearanceSub(s.id)}
                            style={{ flex: 1, justifyContent: "center" }}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <input
                          value={themeQuery}
                          onChange={(e) => setThemeQuery(e.target.value)}
                          placeholder={
                            appearanceSub === "editor"
                              ? lang === "ar" ? "ابحث عن ثيم محرر…" : "Search editor themes…"
                              : appearanceSub === "icons"
                                ? lang === "ar" ? "ابحث عن حزم أيقونات…" : "Search icon packs…"
                                : lang === "ar" ? "ابحث عن ثيم… (dracula، أزرق…)" : "Search themes… (dracula, blue…)"
                          }
                          style={{ flex: 1 }}
                        />
                        {themeQuery && <button onClick={() => setThemeQuery("")}>{lang === "ar" ? "مسح" : "Clear"}</button>}
                      </div>
                      {appearanceSub === "themes" && (
                      <>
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
                      <div className="accent-card">
                        <div className="accent-card-head">
                          <span
                            className="accent-preview-dot"
                            aria-hidden="true"
                            style={curAccent === "auto" ? undefined : { background: curAccent }}
                            data-auto={curAccent === "auto" ? "1" : undefined}
                          />
                          <span className="accent-card-ttl">{lang === "ar" ? "لون التمييز" : "Accent color"}</span>
                          <span className="set-group-count">{curAccent === "auto" ? (lang === "ar" ? "تلقائي" : "auto") : curAccent}</span>
                          {curAccent !== "auto" && (
                            <button className="set-group-link" onClick={() => pickAccent("auto")}>
                              {lang === "ar" ? "إعادة" : "Reset"}
                            </button>
                          )}
                        </div>
                        <div className="accent-card-sub">
                          {lang === "ar"
                            ? "يُطبق على الأزرار والروابط والتحديد في كل الثيمات. ∅ = لون الثيم الأصلي."
                            : "Applies to buttons, links and highlights across every theme. ∅ = theme's own accent."}
                        </div>
                        <div className="accent-grid" role="radiogroup" aria-label={lang === "ar" ? "لون التمييز" : "Accent color"}>
                          {ACCENT_PRESETS.map((a) => {
                            const active = curAccent === a.id;
                            if (a.id === "auto") {
                              return (
                                <button
                                  key={a.id}
                                  role="radio"
                                  aria-checked={active}
                                  className={active ? "accent-dot auto active" : "accent-dot auto"}
                                  title={lang === "ar" ? "افتراضي الثيم" : "Theme default"}
                                  onClick={() => pickAccent("auto")}
                                >
                                  <span aria-hidden="true">∅</span>
                                </button>
                              );
                            }
                            return (
                              <button
                                key={a.id}
                                role="radio"
                                aria-checked={active}
                                className={active ? "accent-dot active" : "accent-dot"}
                                style={{ "--sw": a.color } as any}
                                title={`${a.name} · ${a.color}`}
                                onClick={() => pickAccent(a.id)}
                              >
                                {active && <span className="accent-check" aria-hidden="true">✓</span>}
                              </button>
                            );
                          })}
                        </div>
                        <div className="accent-custom-row">
                          <label className="accent-custom-swatch" title={lang === "ar" ? "لون مخصص" : "Custom color"}>
                            <input
                              type="color"
                              value={curAccent === "auto" ? "#6b9bff" : curAccent}
                              onChange={(e) => pickAccent(e.target.value.toLowerCase())}
                              aria-label={lang === "ar" ? "لون مخصص" : "Custom color"}
                            />
                            <span aria-hidden="true">+</span>
                          </label>
                          <div className="accent-custom-tx">
                            <div className="accent-custom-name">{lang === "ar" ? "لون مخصص" : "Custom color"}</div>
                            <div className="accent-custom-hint">{lang === "ar" ? "اختر أي لون — يُحفظ فورًا." : "Pick any color — saved instantly."}</div>
                          </div>
                          <code className="mono-break accent-hex">{curAccent}</code>
                        </div>
                      </div>
                      </>
                      )}
                      {appearanceSub === "editor" && (
                      <>
                        {editorList.length ? (
                          <div className="theme-grid">
                            {editorList.map(editorCard)}
                          </div>
                        ) : (
                          <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج." : "No matches."}</div>
                        )}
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
                      )}
                      {appearanceSub === "icons" && (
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
                                    <s.Icon key={i} size={17} strokeWidth={p.stroke ?? 1.9} style={s.color ? { color: s.color } : undefined} className={p.motion === "pulse" || p.motion === "orbit" ? `live-preview-${p.motion}` : undefined} />
                                  )) : <span className="muted">∅</span>}
                                </span>
                                <span className="theme-card-name">{lang === "ar" ? p.nameAr : p.name}{active ? " ✓" : ""}{p.motion ? <span className="iconpack-live-badge">● LIVE</span> : null}</span>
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
                    </>
                  );
                })()}
              </>
            )}
            {tab === "terminal" && (
              <>
                <SHead icon={Terminal} title={t("settings.tab.terminal")} sub={lang === "ar" ? "الألوان والتصميم والأحجام وكل مزايا الطرفية." : "Colors, design, sizes and every terminal enhancement."} onReset={() => {
                    const items = [...sectionItemList("terminal"), "appearance.terminalTheme", "appearance.terminalDesign", "appearance.terminalFontSize"];
                    openSectionReset(t("settings.tab.terminal"), items, () => {
                      const dApp = sectionDefaults("appearance") as any;
                      onChange({ ...settings, terminal: sectionDefaults("terminal"), appearance: { ...settings.appearance, terminalTheme: dApp.terminalTheme, terminalDesign: dApp.terminalDesign, terminalFontSize: dApp.terminalFontSize } });
                      onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                    });
                  }} />
                <TerminalSettingsTab settings={settings} onChange={onChange} />
              </>
            )}
            {tab === "kanban" && (
              <>
                <SHead icon={ClipboardList} title={t("settings.tab.kanban")} sub={t("settings.kanbanVisibleHint")} count={`${["backlog", "todo", "onhold", "dev", "review", "ready_test", "qa", "ready_deploy", "done", "cancelled"].filter((c) => !settings.kanban.hidden.includes(c)).length}/10`} onReset={() => doSectionReset("kanban" as any)} />
                {(() => {
                  const cols = ["backlog", "todo", "onhold", "dev", "review", "ready_test", "qa", "ready_deploy", "done", "cancelled"];
                  const isHidden = (c: string) => settings.kanban.hidden.includes(c);
                  const toggle = (c: string, show: boolean) => {
                    const hidden = show ? settings.kanban.hidden.filter((x) => x !== c) : [...new Set([...settings.kanban.hidden, c])];
                    onChange({ ...settings, kanban: { hidden } });
                  };
                  const setGroup = (ids: string[], show: boolean) => {
                    const hidden = show ? settings.kanban.hidden.filter((x) => !ids.includes(x)) : [...new Set([...settings.kanban.hidden, ...ids])];
                    onChange({ ...settings, kanban: { hidden } });
                  };
                  const groups: { id: string; title: string; titleAr: string; ids: string[] }[] = [
                    { id: "queue", title: "Queue & planning", titleAr: "الانتظار والتخطيط", ids: ["backlog", "todo", "onhold"] },
                    { id: "active", title: "Active work", titleAr: "العمل الجاري", ids: ["dev", "review", "ready_test", "qa"] },
                    { id: "done", title: "Finished", titleAr: "المنجزة", ids: ["ready_deploy", "done", "cancelled"] },
                  ];
                  return (
                    <>
                      {groups.map((g) => {
                        const vis = g.ids.filter((c) => !isHidden(c)).length;
                        return (
                          <SetGroup key={g.id} title={lang === "ar" ? g.titleAr : g.title} count={`${vis}/${g.ids.length}`} action={<button className="set-group-link" onClick={() => setGroup(g.ids, vis !== g.ids.length)}>{vis === g.ids.length ? (lang === "ar" ? "إخفاء الكل" : "Hide all") : (lang === "ar" ? "إظهار الكل" : "Show all")}</button>}>
                            <div className="set-grid">
                              {g.ids.map((c) => (
                                <label key={c} className={`set-check${isHidden(c) ? " is-off" : ""}`}>
                                  <input type="checkbox" checked={!isHidden(c)} onChange={(e) => toggle(c, e.target.checked)} />
                                  <span title={t(`kanban.col.${c}` as any)}>{t(`kanban.col.${c}` as any)}</span>
                                </label>
                              ))}
                            </div>
                          </SetGroup>
                        );
                      })}
                      <div className="notif-card-sub" style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.kanbanHint")}</div>
                      <div className="row" style={{ marginTop: 4 }}>
                        <button onClick={() => onChange({ ...settings, kanban: { hidden: [] } })}>{lang === "ar" ? "إظهار الكل" : "Show all"}</button>
                        <button onClick={() => onChange({ ...settings, kanban: { hidden: cols } })}>{lang === "ar" ? "إخفاء الكل" : "Hide all"}</button>
                      </div>
                    </>
                  );
                })()}
              </>
            )}
            {tab === "panels" && (
              <>
                <SHead icon={LayoutDashboard} title={t("settings.tab.panels")} sub={t("settings.panelsHint")} onReset={() => {
                    const items = [...sectionItemList("panels"), ...sectionItemList("layout")];
                    openSectionReset(t("settings.tab.panels"), items, () => {
                      onChange({ ...settings, panels: sectionDefaults("panels"), layout: sectionDefaults("layout") });
                      onTestToast?.((t as any)("settings.sectionResetDone"), "success");
                    });
                  }} />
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
                      case "filehistory": return (t as any)("tabs.filehistory") ?? id;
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
                      case "libs": return (t as any)("tabs.libs") ?? id;
                      case "widgets": return t("tabs.widgets");
                      case "datagen": return t("tabs.datagen");
                      case "performance": return (t as any)("tabs.performance") ?? id;
                      case "outline": return (t as any)("tabs.outline") ?? id;
                      case "suites": return (t as any)("tabs.suites") ?? id;
                      case "debug": return (t as any)("tabs.debug") ?? id;
                      case "history": return (t as any)("tabs.history") ?? id;
                      case "coverage": return (t as any)("tabs.coverage") ?? id;
                      case "env": return (t as any)("tabs.env") ?? id;
                      case "db": return (t as any)("tabs.db") ?? id;
                      case "trace": return (t as any)("tabs.trace") ?? id;
                      case "evidence": return (t as any)("tabs.evidence") ?? id;
                      case "todos": return (t as any)("tabs.todos") ?? id;
                      case "codeeditor": return (t as any)("tabs.codeeditor") ?? id;
                      default: return id;
                    }
                  };
                  const zones = settings.layout?.zones as Record<string, string[]> | undefined;
                  const cleanLayout = sanitizeDockLayout(settings.layout as any) as any;
                  const orient = cleanLayout.orient as Record<string, "horizontal" | "vertical">;
                  const iconsOnly = cleanLayout.iconsOnly as Record<string, boolean>;
                  const setOrient = (zone: string, o: "horizontal" | "vertical") => {
                    onChange({ ...settings, layout: sanitizeDockLayout({ ...(settings.layout as any), orient: { ...orient, [zone]: o } }) });
                  };
                  const setIconsOnly = (zone: string, v: boolean) => {
                    onChange({ ...settings, layout: sanitizeDockLayout({ ...(settings.layout as any), iconsOnly: { ...iconsOnly, [zone]: v } }) });
                  };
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
                      <SubTabs
                        items={[
                          { id: "left", label: t("dock.left"), count: `${groups.find((x) => x.key === "left")?.ids.filter((id) => !isHidden(id)).length ?? 0}/${groups.find((x) => x.key === "left")?.ids.length ?? 0}` },
                          { id: "right", label: t("dock.right"), count: `${groups.find((x) => x.key === "right")?.ids.filter((id) => !isHidden(id)).length ?? 0}/${groups.find((x) => x.key === "right")?.ids.length ?? 0}` },
                          { id: "bottom", label: t("dock.bottom"), count: `${groups.find((x) => x.key === "bottom")?.ids.filter((id) => !isHidden(id)).length ?? 0}/${groups.find((x) => x.key === "bottom")?.ids.length ?? 0}` },
                          { id: "layout", label: t("settings.panelsOrientation") },
                        ]}
                        active={panelsTab}
                        onPick={setPanelsTab}
                      />
                      {panelsTab === "layout" && (
                      <>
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
                        {LAYOUT_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => onChange({
                              ...settings,
                              layout: sanitizeDockLayout({ ...(settings.layout as any), zones: p.zones, active: p.active }),
                            })}
                            title={`Persona layout: ${p.id} (Writer / Runner / Reviewer workflow)`}
                            style={{ borderColor: "var(--accent)" }}
                          >
                            {p.id === "writer" ? "✎ Writer" : p.id === "runner" ? "▶ Runner" : "✓ Reviewer"}
                          </button>
                        ))}
                      </div>
                      <div className="form-section" style={{ marginBottom: 10 }}>
                        <h4>{t("settings.panelsOrientation")}</h4>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>{t("settings.panelsOrientationHint")}</div>
                        {(["left", "right", "bottom"] as DockZone[]).map((z) => (
                          <div key={z} className="row" style={{ marginBottom: 6, gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                            <span className="muted" style={{ maxWidth: 140 }}>{z === "left" ? t("dock.left") : z === "right" ? t("dock.right") : t("dock.bottom")}</span>
                            <div className="seg" role="radiogroup" aria-label={z}>
                              {([
                                { o: "horizontal" as const, Icon: PanelTop, label: t("settings.panelsHorizontal") },
                                { o: "vertical" as const, Icon: PanelLeft, label: t("settings.panelsVertical") },
                              ]).map(({ o, Icon, label }) => (
                                <button
                                  key={o}
                                  role="radio"
                                  aria-checked={orient[z] === o}
                                  className={orient[z] === o ? "on" : ""}
                                  onClick={() => setOrient(z, o)}
                                  title={label}
                                ><Icon size={14} aria-hidden="true" />{label}</button>
                              ))}
                            </div>
                            <label
                              className="checkline"
                              style={{ opacity: orient[z] === "vertical" ? 0.45 : 1 }}
                              title={orient[z] === "vertical" ? t("settings.panelsIconsOnlyVerticalHint") : t("settings.panelsIconsOnlyHint")}
                            >
                              <input
                                type="checkbox"
                                checked={orient[z] === "vertical" ? true : !!iconsOnly[z]}
                                disabled={orient[z] === "vertical"}
                                onChange={(e) => setIconsOnly(z, e.target.checked)}
                              />
                              <span>{t("settings.panelsIconsOnly")}</span>
                            </label>
                          </div>
                        ))}
                      </div>
                      </>
                      )}
                      {groups.filter((g) => g.key === panelsTab).map((g) => {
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
                              {g.ids.map((id) => {
                                const Icon = (PANEL_ICONS as any)[id];
                                return (
                                  <label key={id} className="checkline">
                                    <input type="checkbox" checked={!isHidden(id)} onChange={(e) => toggle(id, e.target.checked)} />
                                    {Icon ? <Icon size={14} aria-hidden="true" style={{ flex: "none", opacity: isHidden(id) ? 0.4 : 1 }} /> : null}
                                    <span>{titleFor(id)}</span>
                                  </label>
                                );
                              })}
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
                <SHead icon={Blocks} title={t("settings.tab.widgets")} sub={t("settings.widgetsHint")} count={`${WIDGET_DEFS.filter((w) => !(settings.widgets?.hidden ?? []).includes(w.id)).length}/${WIDGET_DEFS.length}`} onReset={() => doSectionReset("widgets" as any)} />
                <SubTabs
                  items={[
                    { id: "list", label: lang === "ar" ? "الودجات" : "Widgets", count: `${WIDGET_DEFS.filter((w) => !(settings.widgets?.hidden ?? []).includes(w.id)).length}/${WIDGET_DEFS.length}` },
                    { id: "prayer", label: t("settings.prayerTitle") },
                  ]}
                  active={widgetsTab}
                  onPick={setWidgetsTab}
                />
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
                      {widgetsTab === "list" && (
                      <>
                      {(() => {
                        const groups: { id: string; title: string; titleAr: string; ids: string[] }[] = [
                          { id: "quality", title: "Runs & quality", titleAr: "التشغيل والجودة", ids: ["run", "runs", "health", "stats", "suites", "problems", "dupes", "docs", "commits"] },
                          { id: "project", title: "Project", titleAr: "المشروع", ids: ["git", "tags", "board", "env", "launchpad"] },
                          { id: "plan", title: "Planner", titleAr: "المخطط", ids: ["todos", "notes", "bookmarks", "chats", "calendar", "today", "countdown", "focus"] },
                          { id: "daily", title: "Daily tools", titleAr: "أدوات يومية", ids: ["clock", "worldclock", "calc", "weather", "prayer", "quran", "password"] },
                        ];
                        const byId = Object.fromEntries(WIDGET_DEFS.map((w) => [w.id, w]));
                        return (
                          <>
                            <div className="row" style={{ marginBottom: 8 }}>
                              <button onClick={() => onChange({ ...settings, widgets: { ...settings.widgets, hidden: [] } })}>{t("settings.widgetsShowAll")}</button>
                              <span style={{ flex: 1 }} />
                              <span className="muted" style={{ fontSize: 12 }}>{visCount}/{WIDGET_DEFS.length}</span>
                            </div>
                            {groups.map((g) => {
                              const vis = g.ids.filter((id) => !isHidden(id)).length;
                              return (
                                <SetGroup key={g.id} title={lang === "ar" ? g.titleAr : g.title} count={`${vis}/${g.ids.length}`} action={<button className="set-group-link" onClick={() => {
                                  const allVis = vis === g.ids.length;
                                  const next = allVis ? [...new Set([...hidden, ...g.ids])] : hidden.filter((w) => !g.ids.includes(w));
                                  onChange({ ...settings, widgets: { ...settings.widgets, hidden: next } });
                                }}>{vis === g.ids.length ? (lang === "ar" ? "إخفاء" : "Hide") : (lang === "ar" ? "إظهار" : "Show")}</button>}>
                                  <div className="set-grid">
                                    {g.ids.map((id) => {
                                      const w = byId[id];
                                      if (!w) return null;
                                      return (
                                        <div key={id} className="row" style={{ gap: 2, minWidth: 0 }}>
                                          <label className={`set-check${isHidden(id) ? " is-off" : ""}`} style={{ flex: 1, minWidth: 0 }}>
                                            <input type="checkbox" checked={!isHidden(id)} onChange={(e) => toggle(id, e.target.checked)} />
                                            <span>{t(w.titleKey as any)}</span>
                                          </label>
                                          <button
                                            onClick={() => togglePin(id)}
                                            title={isPinned(id) ? t("widgets.unpin") : t("widgets.pin")}
                                            aria-label={isPinned(id) ? t("widgets.unpin") : t("widgets.pin")}
                                            aria-pressed={isPinned(id)}
                                            className={isPinned(id) ? "widget-pin-btn on" : "widget-pin-btn"}
                                            style={{ flex: "none", display: "inline-flex", opacity: isPinned(id) ? 1 : 0.45 }}
                                          >
                                            <Pin size={13} fill={isPinned(id) ? "currentColor" : "none"} />
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </SetGroup>
                              );
                            })}
                          </>
                        );
                      })()}
                      </>
                      )}
                      {widgetsTab === "prayer" && (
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
                      )}
                    </>
                  );
                })()}
              </>
            )}
            {tab === "git" && (
              <>
                <SHead icon={GitCommitHorizontal} title={t("settings.tab.git")} sub={lang === "ar" ? "الشارات والسجل الزمني والهوية والسلامة." : "Badges, timeline, identity and safety."} count={`${[settings.git.showTreeBadges, settings.git.fileHistory !== false, settings.git.fileHistoryFollow !== false, settings.git.fileHistoryConfirmRestore !== false, settings.git.confirmDestructive].filter(Boolean).length}/5`} onReset={() => doSectionReset("git" as any)} />
                <SetGroup title={lang === "ar" ? "المستكشف" : "Explorer"} count="1">
                  <Field label={t("settings.gitBadges")} hint={t("settings.gitBadgesHint") as string}>
                    <input type="checkbox" checked={settings.git.showTreeBadges} onChange={(e) => set("git", "showTreeBadges", e.target.checked)} />
                  </Field>
                </SetGroup>
                <SetGroup title={lang === "ar" ? "السجل الزمني للملف" : "File timeline"} count={`${[settings.git.fileHistory !== false, settings.git.fileHistoryFollow !== false, settings.git.fileHistoryConfirmRestore !== false].filter(Boolean).length}/3`}>
                  <Field label={t("settings.fileHistory")} hint={t("settings.fileHistoryHint") as string}>
                    <input type="checkbox" checked={settings.git.fileHistory !== false} onChange={(e) => set("git", "fileHistory", e.target.checked)} />
                  </Field>
                  <Field label={t("settings.fileHistoryFollow")} hint={t("settings.fileHistoryFollowHint") as string}>
                    <input type="checkbox" checked={settings.git.fileHistoryFollow !== false} onChange={(e) => set("git", "fileHistoryFollow", e.target.checked)} />
                  </Field>
                  <Field label={t("settings.fileHistoryConfirmRestore")} hint={t("settings.fileHistoryConfirmRestoreHint") as string}>
                    <input type="checkbox" checked={settings.git.fileHistoryConfirmRestore !== false} onChange={(e) => set("git", "fileHistoryConfirmRestore", e.target.checked)} />
                  </Field>
                </SetGroup>
                <div className="form-section">
                  <h4>{t("settings.gitIdentity")}</h4>
                  <Field label={t("settings.gitAuthorName")}>
                    <input value={settings.git.authorName} onChange={(e) => set("git", "authorName", e.target.value)} placeholder="Ada Lovelace" style={{ flex: 1 }} dir="ltr" maxLength={100} />
                  </Field>
                  <Field label={t("settings.gitAuthorEmail")}>
                    <input value={settings.git.authorEmail} onChange={(e) => set("git", "authorEmail", e.target.value)} placeholder="ada@example.com" style={{ flex: 1 }} dir="ltr" inputMode="email" maxLength={254} />
                  </Field>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.gitAuthorHint")}</div>
                  <Field label={t("settings.gitDefaultBranch")}>
                    <input value={settings.git.defaultBranch} onChange={(e) => set("git", "defaultBranch", e.target.value)} style={{ width: 140 }} dir="ltr" maxLength={100} />
                  </Field>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.gitDefaultBranchHint")}</div>
                </div>
                <div className="form-section">
                  <h4>{t("settings.gitSafety")}</h4>
                  <Field label={t("settings.gitConfirm")}>
                    <input type="checkbox" checked={settings.git.confirmDestructive} onChange={(e) => set("git", "confirmDestructive", e.target.checked)} />
                  </Field>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.gitConfirmHint")}</div>
                </div>
              </>
            )}
            {tab === "ui" && (
              <>
                <SHead icon={MousePointer2} title={lang === "ar" ? "الواجهة" : "Interface"} sub={lang === "ar" ? "بطاقات المعاينة والتأخير لكل الواجهة." : "Hover cards and delay across the whole UI."} onReset={() => doSectionReset("ui" as any)} />
              <div className="form-section iface-card">
                <h4>{lang === "ar" ? "الواجهة" : "Interface"}</h4>
                <Field label={lang === "ar" ? "بطاقات المعاينة عند التحويم" : "Hover preview cards"}>
                  <input
                    type="checkbox"
                    checked={settings.ui?.hoverPreviews !== false}
                    onChange={(e) => onChange({ ...settings, ui: { hoverPreviews: e.target.checked, hoverPreviewDelayMs: settings.ui?.hoverPreviewDelayMs ?? 200 } })}
                  />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  {lang === "ar"
                    ? "بطاقات غنية تظهر عند التحويم على ألسنة اللوحات وأزرار الشريط وصفوف المستكشف وعرض المجلد. عند الإيقاف تُستبدل بالتلميحات البسيطة للنظام."
                    : "Rich hover cards on dock panel tabs, toolbar buttons, explorer rows and the folder view. Off = plain system tooltips instead."}
                </div>
                <Field label={lang === "ar" ? "زمن الظهور (مللي ثانية)" : "Show after (ms)"}>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    step={50}
                    style={{ width: 110, fontFamily: "var(--mono)" }}
                    value={Number.isFinite(settings.ui?.hoverPreviewDelayMs) ? settings.ui!.hoverPreviewDelayMs : 200}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isFinite(n)) return;
                      onChange({ ...settings, ui: { hoverPreviews: settings.ui?.hoverPreviews !== false, hoverPreviewDelayMs: Math.min(2000, Math.max(0, Math.round(n))) } });
                    }}
                  />
                </Field>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  {lang === "ar"
                    ? "التأخير قبل ظهور البطاقة (0 = فوري، حتى 2000). يطبَّق على جميع البطاقات: اللوحات والأزرار وصفوف المستكشف وعرض المجلد."
                    : "Delay before a card appears (0 = instant, up to 2000). Applies to all cards: panels, buttons, explorer rows and the folder view."}
                </div>
              </div>
              </>
            )}
            {tab === "statusbar" && (
              <>
                <SHead icon={PanelBottom} title={t("settings.tab.statusbar")} sub={t("settings.sbHint")} onReset={() => doSectionReset("statusbar" as any)} />
                <SubTabs
                  items={[
                    { id: "clock", label: lang === "ar" ? "الساعة" : "Clock", count: "5" },
                    { id: "tools", label: lang === "ar" ? "الأدوات" : "Tools", count: "2" },
                  ]}
                  active={statusbarTab}
                  onPick={setStatusbarTab}
                />
                {statusbarTab === "clock" && (
                <div className="form-section">
                  <h4>{lang === "ar" ? "الساعة" : "Clock"}</h4>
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
                </div>
                )}
                {statusbarTab === "tools" && (
                <div className="form-section tools-card">
                  <h4>{lang === "ar" ? "الأدوات" : "Tools"}</h4>
                <Field label={t("settings.sbTimer")}>
                  <input type="checkbox" checked={settings.statusbar.showTimer} onChange={(e) => set("statusbar", "showTimer", e.target.checked)} />
                </Field>
                <Field label={t("settings.sbStopwatch")}>
                  <input type="checkbox" checked={settings.statusbar.showStopwatch} onChange={(e) => set("statusbar", "showStopwatch", e.target.checked)} />
                </Field>
                <div className="tools-hint" style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>{t("settings.sbHint")}</div>
                </div>
                )}
                {statusbarTab === "clock" && (
                <div className="tools-hint" style={{ fontSize: 12, color: "var(--muted)" }}>{t("settings.sbHint")}</div>
                )}
              </>
            )}
            {tab === "folder" && (
              <>
                <SHead icon={Folder} title={lang === "ar" ? "عرض المجلد" : "Folder view"} sub={lang === "ar" ? "العرض والإجراءات لمدير المجلدات." : "View and actions for the folder manager."} onReset={() => doSectionReset("folderView" as any)} />
                <SubTabs
                  items={[
                    { id: "view", label: lang === "ar" ? "العرض" : "View", count: "6" },
                    { id: "actions", label: lang === "ar" ? "الإجراءات" : "Actions", count: "5" },
                  ]}
                  active={folderTab}
                  onPick={setFolderTab}
                />
                {(() => {
                  const fv = settings.folderView ?? DEFAULT_SETTINGS.folderView;
                  const setFv = (patch: Partial<typeof fv>) =>
                    onChange({ ...settings, folderView: { ...fv, ...patch } });
                  const row = (key: "showPaths" | "showCounts" | "showSubfolders" | "hoverPreview" | "multiSelect" | "allowGrid" | "sorting" | "quickCreate" | "showHidden" | "systemOpen" | "details", en: string, arTx: string, hintEn?: string, hintAr?: string) => (
                    <Field label={lang === "ar" ? arTx : en} hint={(hintEn || hintAr) ? (lang === "ar" ? hintAr : hintEn) : undefined}>
                      <input type="checkbox" checked={!!fv[key]} onChange={(e) => setFv({ [key]: e.target.checked } as Partial<typeof fv>)} />
                    </Field>
                  );
                  return (
                    <>
                      {folderTab === "view" && (
                      <div className="form-section">
                        <h4>{lang === "ar" ? "العرض" : "View"}</h4>
                        <Field label={lang === "ar" ? "مفعّل" : "Enabled"}>
                          <input type="checkbox" checked={fv.enabled !== false} onChange={(e) => setFv({ enabled: e.target.checked })} />
                        </Field>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>
                          {lang === "ar" ? "النقر المزدوج على مجلد في الشجرة يفتح عرض الإدارة." : "Double-clicking a folder in the tree opens the manager view."}
                        </div>
                        <Field label={lang === "ar" ? "التخطيط الافتراضي" : "Default layout"}>
                          <span className="seg" role="group">
                            <button className={fv.defaultView === "list" ? "on" : ""} onClick={() => setFv({ defaultView: "list" })}>☰ {lang === "ar" ? "قائمة" : "List"}</button>
                            <button className={fv.defaultView === "grid" ? "on" : ""} onClick={() => setFv({ defaultView: "grid" })}>▦ {lang === "ar" ? "شبكي" : "Grid"}</button>
                            <button className={fv.defaultView === "details" ? "on" : ""} onClick={() => setFv({ defaultView: "details" })}>⊞ {lang === "ar" ? "تفاصيل" : "Details"}</button>
                          </span>
                        </Field>
                        {row("showPaths", "Path column", "عمود المسار", "Root-relative path in every row.", "المسار النسبي للجذر في كل صف.")}
                        {row("showCounts", "Counts", "العدادات", "Badges, totals and “N items” labels.", "الشارات والمجاميع وتسميات «N عناصر».")}
                        {row("showSubfolders", "Subfolder chips", "رقائق المجلدات", "Clickable subfolders under each folder row.", "مجلدات فرعية قابلة للنقر تحت كل صف مجلد.")}
                        {row("sorting", "Sort control", "التحكم بالترتيب", "Name / size / date sorting.", "الترتيب بالاسم / الحجم / التاريخ.")}
                        {row("allowGrid", "Layout switcher", "مبدّل العرض", "Allow switching between list, grid and details layouts.", "السماح بالتبديل بين عرض القائمة والشبكة والتفاصيل.")}
                        {row("hoverPreview", "Hover previews", "معاينات التحويم", "Fast cards after 200ms. Off = native tooltips.", "بطاقات سريعةة بعد 200ms. إيقاف = تلميحات النظام.")}
                      </div>
                      )}
                      {folderTab === "actions" && (
                      <div className="form-section">
                        <h4>{lang === "ar" ? "الإجراءات" : "Actions"}</h4>
                        {row("multiSelect", "Multi-select", "تحديد متعدد", "Checkboxes + bulk delete bar.", "خانات اختيار + شريط حذف جماعي.")}
                        {row("quickCreate", "Quick create", "إنشاء سريع", "New file / folder buttons.", "أزرار ملف / مجلد جديد.")}
                        {row("systemOpen", "Open with system app", "فتح بتطبيق النظام", "Row action that opens files externally.", "إجراء صف يفتح الملفات خارجيًا.")}
                        {row("details", "Details action", "إجراء التفاصيل", "Row action that opens the file details dialog.", "إجراء صف يفتح حوار تفاصيل الملف.")}
                        {row("showHidden", "Show dotfiles", "إظهار الملفات المخفية", "List files starting with a dot.", "إدراج الملفات التي تبدأ بنقطة.")}
                      </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            {tab === "performance" && (
              <>
                <SHead icon={Activity} title={(t as any)("settings.tab.performance") ?? "Performance"} sub={(t as any)("settings.perfEnabledHint")} onReset={() => doSectionReset("performance" as any)} />
                <SubTabs
                  items={[
                    { id: "sampling", label: lang === "ar" ? "القياس" : "Sampling", count: "4" },
                    { id: "indicators", label: lang === "ar" ? "المؤشرات" : "Indicators", count: "4" },
                  ]}
                  active={perfTab}
                  onPick={setPerfTab}
                />
                {(() => {
                  const pf = settings.performance ?? DEFAULT_SETTINGS.performance;
                  const setPf = (patch: Partial<typeof pf>) =>
                    onChange({ ...settings, performance: { ...pf, ...patch } });
                  return (
                    <>
                      {perfTab === "sampling" && (
                      <div className="form-section">
                        <h4>{lang === "ar" ? "القياس" : "Sampling"}</h4>
                      <Field label={(t as any)("settings.perfEnabled")}>
                        <input type="checkbox" checked={pf.enabled} onChange={(e) => setPf({ enabled: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfEnabledHint")}</div>
                      <Field label={(t as any)("settings.perfAuto")}>
                        <input type="checkbox" checked={pf.autoRefresh} onChange={(e) => setPf({ autoRefresh: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfAutoHint")}</div>
                      <Field label={(t as any)("settings.perfInterval")}>
                        <input
                          type="number" min={1000} max={10000} step={500}
                          value={pf.refreshMs}
                          onChange={(e) => setPf({ refreshMs: Number(e.target.value) || DEFAULT_SETTINGS.performance.refreshMs })}
                          style={{ maxWidth: 140 }} disabled={!pf.autoRefresh}
                        />
                      </Field>
                      <Field label={(t as any)("settings.perfHistory")}>
                        <input
                          type="number" min={10} max={120} step={10}
                          value={pf.historyLen}
                          onChange={(e) => setPf({ historyLen: Number(e.target.value) || DEFAULT_SETTINGS.performance.historyLen })}
                          style={{ maxWidth: 140 }}
                        />
                      </Field>
                      </div>
                      )}
                      {perfTab === "indicators" && (
                      <div className="form-section">
                        <h4>{lang === "ar" ? "المؤشرات" : "Indicators"}</h4>
                      <Field label={(t as any)("settings.perfStatusbar")}>
                        <input type="checkbox" checked={pf.showInStatusbar} onChange={(e) => setPf({ showInStatusbar: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfStatusbarHint")}</div>
                      <Field label={(t as any)("settings.perfProject")}>
                        <input type="checkbox" checked={pf.includeProjectSize} onChange={(e) => setPf({ includeProjectSize: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfProjectHint")}</div>
                      <Field label={(t as any)("settings.perfProcs")}>
                        <input type="checkbox" checked={pf.includeProcesses !== false} onChange={(e) => setPf({ includeProcesses: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfProcsHint")}</div>
                      <Field label={(t as any)("settings.perfLow")}>
                        <input type="checkbox" checked={pf.lowOverhead} onChange={(e) => setPf({ lowOverhead: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.perfLowHint")}</div>
                      </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            {tab === "clipboard" && (
              <>
                <SHead icon={ClipboardCopy} title={(t as any)("settings.tab.clipboard") ?? "Clipboard"} sub={(t as any)("settings.clipEnabledHint")} onReset={() => doSectionReset("clipboard" as any)} />
                {(() => {
                  const cb = settings.clipboard ?? DEFAULT_SETTINGS.clipboard;
                  const setCb = (patch: Partial<typeof cb>) =>
                    onChange({ ...settings, clipboard: { ...cb, ...patch } });
                  return (
                    <div className="form-section">
                      <h4>{(t as any)("settings.tab.clipboard") ?? "Clipboard"}</h4>
                      <Field label={(t as any)("settings.clipEnabled") ?? "Record copies"}>
                        <input type="checkbox" checked={cb.enabled} onChange={(e) => setCb({ enabled: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.clipEnabledHint") ?? "When on, every copy made inside Robo-H is kept in the Clipboard panel. Off pauses recording (existing clippings stay)."}</div>
                      <Field label={(t as any)("settings.clipCapacity") ?? "Max clippings"}>
                        <input
                          type="number" min={20} max={500} step={10}
                          value={cb.capacity}
                          onChange={(e) => setCb({ capacity: Number(e.target.value) || DEFAULT_SETTINGS.clipboard.capacity })}
                          style={{ maxWidth: 140 }}
                        />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.clipCapacityHint") ?? "Oldest unpinned clippings drop off first; pinned ones never count against the limit."}</div>
                      <Field label={(t as any)("settings.clipMaxChars") ?? "Max characters per clipping"}>
                        <input
                          type="number" min={1000} max={100000} step={1000}
                          value={cb.maxChars}
                          onChange={(e) => setCb({ maxChars: Number(e.target.value) || DEFAULT_SETTINGS.clipboard.maxChars })}
                          style={{ maxWidth: 140 }}
                        />
                      </Field>
                      <Field label={(t as any)("settings.clipAutoClear") ?? "Auto-clear unpinned"}>
                        <input type="checkbox" checked={cb.autoClear} onChange={(e) => setCb({ autoClear: e.target.checked })} />
                      </Field>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{(t as any)("settings.clipAutoClearHint") ?? "A background sweep removes unpinned clippings older than the interval below. Pinned ones always stay."}</div>
                      <Field label={(t as any)("settings.clipMinutes") ?? "Keep unpinned for (minutes)"}>
                        <input
                          type="number" min={1} max={1440} step={1}
                          value={cb.autoClearMinutes}
                          onChange={(e) => setCb({ autoClearMinutes: Number(e.target.value) || DEFAULT_SETTINGS.clipboard.autoClearMinutes })}
                          style={{ maxWidth: 140 }} disabled={!cb.autoClear}
                        />
                      </Field>
                      <div className="row wrap" style={{ marginTop: 4 }}>
                        {[5, 15, 30, 60, 240].map((m) => (
                          <button key={m} disabled={!cb.autoClear} className={cb.autoClearMinutes === m ? "active" : ""}
                            onClick={() => setCb({ autoClearMinutes: m })}>
                            {m >= 60 ? `${m / 60}h` : `${m}m`}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
            {tab === "notifications" && (
              <>
                <SHead icon={Bell} title={t("settings.tab.notifications")} sub={t("settings.quietHint" as any)} count={`${settings.notifications?.historyLimit ?? 100}`} onReset={() => doSectionReset("notifications" as any)} />
                <SubTabs
                  items={[
                    { id: "behavior", label: t("settings.notifBehavior" as any) },
                    { id: "position", label: t("settings.notifPosition") },
                    { id: "timing", label: t("settings.notifDuration") },
                    { id: "style", label: t("settings.notifDesign") },
                    { id: "preview", label: t("settings.notifPreview") },
                  ]}
                  active={notifTab}
                  onPick={setNotifTab}
                />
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
                  const designs: ToastDesign[] = ["glass", "solid", "outline", "pill", "filled", "minimal", "neon", "soft", "rail", "banner", "center", "compact", "titled", "panel", "mono", "underline", "striped", "ghost"];
                  const designBlurb: Record<ToastDesign, string> = {
                    glass: "○",
                    solid: "■",
                    outline: "□",
                    pill: "⬯",
                    filled: "⬣",
                    minimal: "–",
                    neon: "✦",
                    soft: "◍",
                    rail: "▍",
                    banner: "▔",
                    center: "◎",
                    compact: "⋯",
                    titled: "≡",
                    panel: "▤",
                    mono: ">_",
                    underline: "▁",
                    striped: "///",
                    ghost: "┄",
                  };
                  return (
                    <>
                      {notifTab === "behavior" && (
                      <div className="notif-card">
                        <div className="notif-card-head"><span className="notif-card-ic" aria-hidden>◐</span><span className="notif-card-ttl">{t("settings.notifBehavior" as any)}</span><span className="set-group-count">{[notif.quiet, notif.quietAllowErrors !== false].filter(Boolean).length}/2</span></div>
                        <div className="notif-card-sub">{t("settings.quietHint" as any)}</div>
                      <Field label={t("settings.quiet" as any)} hint={t("settings.quietHint" as any)}>
                        <input
                          type="checkbox"
                          checked={notif.quiet === true}
                          onChange={(e) => setNotif({ quiet: e.target.checked })}
                        />
                      </Field>
                      <Field label={t("settings.quietAllowErrors" as any)} hint={t("settings.quietAllowErrorsHint" as any)}>
                        <input
                          type="checkbox"
                          checked={notif.quietAllowErrors !== false}
                          onChange={(e) => setNotif({ quietAllowErrors: e.target.checked })}
                        />
                      </Field>
                      <Field label={t("settings.notifHistory" as any)} hint={t("settings.notifHistoryHint" as any)}>
                        <input
                          type="number" min={20} max={200} step={10}
                          value={notif.historyLimit ?? DEFAULT_SETTINGS.notifications.historyLimit}
                          onChange={(e) => setNotif({ historyLimit: Number(e.target.value) || DEFAULT_SETTINGS.notifications.historyLimit })}
                          style={{ maxWidth: 140 }}
                        />
                      </Field>
                      </div>
                      )}
                      {notifTab === "position" && (
                      <div className="notif-card">
                        <div className="notif-card-head"><span className="notif-card-ic" aria-hidden>◧</span><span className="notif-card-ttl">{t("settings.notifPosition")}</span></div>
                        <div className="notif-card-sub">{t("settings.notifPositionHint")}</div>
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
                      </div>
                      )}
                      {notifTab === "timing" && (
                      <div className="notif-card">
                        <div className="notif-card-head"><span className="notif-card-ic" aria-hidden>◷</span><span className="notif-card-ttl">{t("settings.notifDuration")}</span><span className="set-group-count">{notif.durationMs}ms</span></div>
                        <div className="notif-card-sub">{t("settings.notifDurationHint")}</div>
                      <Field label={t("settings.notifDuration")}>
                        <input
                          type="number" min={1500} max={10000} step={500}
                          value={notif.durationMs}
                          onChange={(e) => setNotif({ durationMs: Number(e.target.value) || DEFAULT_SETTINGS.notifications.durationMs })}
                          style={{ maxWidth: 140 }}
                        />
                      </Field>
                      <div className="notif-timing-row">
                        <div className="notif-timing-presets">
                          {[2000, 3500, 5000, 8000].map((ms) => (
                            <button key={ms} className={notif.durationMs === ms ? "active" : ""} onClick={() => setNotif({ durationMs: ms })}>{ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`}</button>
                          ))}
                        </div>
                      </div>
                      </div>
                      )}
                      {notifTab === "style" && (
                      <div className="notif-card">
                        <div className="notif-card-head"><span className="notif-card-ic" aria-hidden>◈</span><span className="notif-card-ttl">{t("settings.notifDesign")}</span><span className="set-group-count">{notif.design}</span></div>
                        <div className="notif-card-sub">{t("settings.notifDesignHint")}</div>
                      <div className="notif-design-grid" role="radiogroup" aria-label={t("settings.notifDesign")}>
                        {designs.map((d) => {
                          const active = notif.design === d;
                          return (
                            <button
                              key={d}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              title={t(`settings.notifDesign.${d}` as any)}
                              className={active ? `notif-design on nd-${d}` : `notif-design nd-${d}`}
                              onClick={() => setNotif({ design: d })}
                            >
                              <span className={`nd-mock nd-mock-${d}`} aria-hidden="true">
                                <i className="nd-ic" />
                                <span className="nd-lines"><i /><i /></span>
                              </span>
                              <span>{designBlurb[d]} {t(`settings.notifDesign.${d}` as any)}</span>
                            </button>
                          );
                        })}
                      </div>
                      </div>
                      )}
                      {notifTab === "preview" && (
                      <div className="notif-card">
                        <div className="notif-card-head"><span className="notif-card-ic" aria-hidden>◎</span><span className="notif-card-ttl">{t("settings.notifPreview")}</span><span className="set-group-count">{notif.design} · {notif.position}</span></div>
                        <div className="notif-card-sub">{t("settings.notifDesignHint")}</div>
                      <div className={`notif-demo toasts-${notif.design}`}>
                        <div className="toast-card toast-success">
                          <span className="toast-icon">✓</span>
                          <span className="toast-body"><span className="toast-title">{t("toast.success")}</span><span className="toast-text">{t("toast.demoSuccess")}</span></span>
                          <span className="toast-bar" aria-hidden="true" />
                        </div>
                        <div className="toast-card toast-warning">
                          <span className="toast-icon">!</span>
                          <span className="toast-body"><span className="toast-title">{t("toast.warning")}</span><span className="toast-text">{t("toast.demoInfo")}</span></span>
                          <span className="toast-bar" aria-hidden="true" />
                        </div>
                        <div className="toast-card toast-error">
                          <span className="toast-icon">✕</span>
                          <span className="toast-body"><span className="toast-title">{t("toast.error")}</span><span className="toast-text">{t("toast.demoError")}</span></span>
                          <span className="toast-bar" aria-hidden="true" />
                        </div>
                        <div className="toast-card toast-info">
                          <span className="toast-icon">i</span>
                          <span className="toast-body"><span className="toast-title">{t("toast.info")}</span><span className="toast-text">{t("toast.demoInfo")}</span></span>
                          <span className="toast-bar" aria-hidden="true" />
                        </div>
                      </div>
                      {onTestToast && (
                        <div className="notif-send-row">
                          <button
                            onClick={() => {
                              onTestToast(t("toast.demoSuccess"), "success");
                              setTimeout(() => onTestToast(t("toast.demoInfo"), "info"), 250);
                              setTimeout(() => onTestToast(t("toast.demoError"), "error"), 500);
                            }}
                          >
                            ✉ {t("settings.notifSendTest")}
                          </button>
                        </div>
                      )}
                      </div>
                      )}
                      {notifTab !== "preview" && onTestToast && (
                        <div className="notif-send-row">
                          <button
                            onClick={() => {
                              onTestToast(t("toast.demoSuccess"), "success");
                              setTimeout(() => onTestToast(t("toast.demoInfo"), "info"), 250);
                              setTimeout(() => onTestToast(t("toast.demoError"), "error"), 500);
                            }}
                          >
                            ✉ {t("settings.notifSendTest")}
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            {tab === "updates" && (() => {
              const ar = lang === "ar";
              const u = updater;
              const phase = u?.phase ?? "idle";
              const busy = phase === "checking" || phase === "downloading" || phase === "installing";
              const last = u?.lastCheckedAt ? new Date(u.lastCheckedAt).toLocaleTimeString() : null;
              const status =
                phase === "checking"
                  ? (ar ? "جارٍ التحقق من التحديثات…" : "Checking for updates…")
                  : phase === "up-to-date"
                    ? (ar ? "أنت تستخدم أحدث إصدار." : "You're on the latest version.")
                    : phase === "available" && u?.update
                      ? (ar ? `الإصدار ${u.update.version} متاح.` : `Version ${u.update.version} is available.`)
                      : phase === "downloading"
                        ? (ar ? `جارٍ التنزيل… ${u?.progress?.percent ?? 0}%` : `Downloading… ${u?.progress?.percent ?? 0}%`)
                        : phase === "installing"
                          ? (ar ? "جارٍ التثبيت…" : "Installing…")
                          : phase === "error"
                            ? (u?.error ?? (ar ? "تعذّر التحقق من التحديثات." : "Could not check for updates."))
                            : null;
              const tone = phase === "error" ? "var(--red)" : phase === "up-to-date" ? "var(--green)" : "var(--muted)";
              const percent = Math.max(0, Math.min(100, u?.progress?.percent ?? (phase === "installing" ? 100 : 0)));
              return (
                <>
                  <SHead icon={Download} title={ar ? "التحديثات" : "Updates"} sub={ar ? "تحديثات تطبيق سطح المكتب دون إعادة تثبيت." : "Keep the desktop app up to date without reinstalling."} onReset={() => doSectionReset("updates" as any)} />
                  <div className="form-section s-form-card">
                    <h4>{ar ? "تحديث التطبيق" : "Application update"}</h4>
                    <Field label={ar ? "الإصدار الحالي" : "Current version"}>
                      <code className="mono" style={{ fontSize: 12 }}>v{BRAND.version}</code>
                    </Field>
                    <Field label={ar ? "التحقق تلقائيًا عند التشغيل" : "Check automatically on startup"}>
                      <input
                        type="checkbox"
                        checked={settings.updates?.autoCheck !== false}
                        onChange={(e) => set("updates", "autoCheck", e.target.checked)}
                      />
                    </Field>
                    <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.55 }}>
                      {ar
                        ? "يتحقق Robo-H من التحديثات الجديدة في الخلفية بعد بدء التشغيل. التحديثات موقّعة من المطوّر وتُثبَّت داخل مكان التطبيق الحالي."
                        : "Robo-H checks for new signed releases in the background after startup. Updates are verified and installed in place over the current app."}
                    </div>
                    <div className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
                      <button
                        className="primary"
                        disabled={!u || busy}
                        onClick={() => void u?.check()}
                      >
                        <Download size={14} aria-hidden /> {phase === "checking" ? (ar ? "جارٍ التحقق…" : "Checking…") : (ar ? "التحقق من التحديثات" : "Check for updates")}
                      </button>
                      {u?.update && (phase === "available" || phase === "error") && (
                        <button className="primary" disabled={busy} onClick={() => void u.install()}>
                          {ar ? "تنزيل وإعادة التشغيل" : "Download & restart"}
                        </button>
                      )}
                      {u?.update && phase === "available" && (
                        <button disabled={busy} onClick={u.dismiss}>{ar ? "لاحقًا" : "Later"}</button>
                      )}
                    </div>
                    {status && (
                      <div style={{ fontSize: 12.5, color: tone, marginTop: 10, lineHeight: 1.5 }} role="status" aria-live="polite">
                        {status}
                        {last && phase !== "checking" ? <span style={{ color: "var(--muted)" }}> · {ar ? "آخر تحقق" : "checked"} {last}</span> : null}
                      </div>
                    )}
                    {(phase === "downloading" || phase === "installing") && (
                      <div style={{ marginTop: 8 }}>
                        <div className="update-banner-bar" aria-hidden><span style={{ width: `${percent}%` }} /></div>
                        <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 5 }}>
                          {u?.progress
                            ? `${Math.round((u.progress.downloaded ?? 0) / 1024)} KB${u.progress.total ? ` / ${Math.round(u.progress.total / 1024)} KB` : ""}`
                            : `${percent}%`}
                        </div>
                      </div>
                    )}
                    {phase === "available" && u?.update && (
                      <div style={{ marginTop: 10 }}>
                        {u.update.body?.trim() && (
                          <pre className="update-notes" dir="auto">{u.update.body}</pre>
                        )}
                        <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>
                          {ar
                            ? "بعد التنزيل سيُثبَّت التحديث ويُعاد تشغيل Robo-H تلقائيًا. لن تُفقد ملفاتك أو إعداداتك."
                            : "After downloading, the update installs and Robo-H restarts automatically. Your projects and settings are kept."}
                        </div>
                      </div>
                    )}
                    {phase === "error" && u?.error && (
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>
                        {ar
                          ? "إذا استمر الفشل، تحقق من اتصالك بالإنترنت أو نزّل أحدث إصدار يدويًا من صفحة الإصدارات."
                          : "If this persists, check your connection or download the latest release manually from the Releases page."}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
            {tab === "integration" && (() => {
              const ar = lang === "ar";
              const s = integ;
              const platformLabel = s?.platform === "macos" ? "macOS" : s?.platform === "windows" ? "Windows" : s?.platform === "linux" ? "Linux" : (s?.platform ?? "");
              const cliDir = s?.cli_path ? s.cli_path.replace(/[\\/][^\\/]*$/, "") : "";
              const usage = s?.platform === "macos"
                ? (ar
                  ? "في Finder: انقر بالزر الأيمن على مجلد مشروع أو ملف ‎.robot‎ أو ‎.resource‎ ثم اختر «فتح باستخدام» ← «Robo-H» (أو انقر نقرًا مزدوجًا على ملف)."
                  : "Finder: right-click a project folder, .robot or .resource file → Open With → Robo-H (or double-click a file).")
                : s?.platform === "windows"
                  ? (ar
                    ? "في مستكشف الملفات: انقر بالزر الأيمن على مجلد مشروع أو ملف ‎.robot‎ أو ‎.resource‎ ثم اختر «Open in Robo-H»."
                    : "File Explorer: right-click a project folder, .robot or .resource file → Open in Robo-H.")
                  : (ar
                    ? "في مدير الملفات: استخدم قائمة السياق «Open in Robo-H» أو «فتح باستخدام» ← «Robo-H»، أو نفّذ ‎roboh <path>‎ في الطرفية."
                    : "File manager: use the “Open in Robo-H” context entry or “Open With → Robo-H”, or run roboh <path> in a terminal.");
              return (
                <>
                  <SHead icon={Plug} title={t("settings.tab.integration")} sub={t("integ.sub")} />
                  <div className="form-section s-form-card">
                    <h4>{t("integ.title")}</h4>
                    <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.55 }}>{t("integ.intro")}</div>
                    {!s ? (
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>{t("integ.loading")}</div>
                    ) : (
                      <>
                        <Field label={t("integ.appPath")}>
                          <code className="mono" style={{ fontSize: 11.5, overflowWrap: "anywhere" }}>{s.app_path}</code>
                        </Field>
                        {platformLabel ? (
                          <Field label={t("integ.os")}>
                            <span className="pill">{platformLabel}</span>
                          </Field>
                        ) : null}

                        <h4 style={{ marginTop: 16 }}>{t("integ.cli")}</h4>
                        <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.55 }}>{t("integ.cliHint")}</div>
                        {s.cli_supported ? (
                          <>
                            <Field label={t("integ.status")}>
                              <span dir="ltr" style={{ fontSize: 12.5, color: s.cli_installed ? "var(--green)" : "var(--muted)" }}>
                                {s.cli_installed ? t("integ.cliInstalled", { path: s.cli_path }) : t("integ.cliMissing")}
                              </span>
                            </Field>
                            {s.cli_installed && !s.cli_in_path ? (
                              <div style={{ fontSize: 12, color: "var(--amber, #d99a2b)", lineHeight: 1.5, marginBottom: 8 }}>
                                {t("integ.cliNotInPath", { dir: cliDir })}
                              </div>
                            ) : null}
                            <div className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}>
                              {s.cli_installed ? (
                                <button disabled={!!integBusy} onClick={() => void runIntegration("cli-out")}>
                                  {integBusy === "cli-out" ? "…" : `🗑 ${t("integ.removeCli")}`}
                                </button>
                              ) : (
                                <button className="primary" disabled={!!integBusy} onClick={() => void runIntegration("cli-in")}>
                                  {integBusy === "cli-in" ? "…" : `⌘ ${t("integ.installCli")}`}
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{t("integ.cliNotSupported")}</div>
                        )}

                        <h4 style={{ marginTop: 16 }}>{t("integ.menu")}</h4>
                        <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.55 }}>{t("integ.menuHint")}</div>
                        {s.context_menu_builtin ? (
                          <div style={{ fontSize: 12.5, color: "var(--green)", marginTop: 8, lineHeight: 1.5 }}>
                            {t("integ.menuBuiltin")}
                          </div>
                        ) : s.context_menu_supported ? (
                          <>
                            <Field label={t("integ.status")}>
                              <span style={{ fontSize: 12.5, color: s.context_menu_installed ? "var(--green)" : "var(--muted)" }}>
                                {s.context_menu_installed ? t("integ.menuInstalled") : t("integ.menuMissing")}
                              </span>
                            </Field>
                            <div className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}>
                              {s.context_menu_installed ? (
                                <button disabled={!!integBusy} onClick={() => void runIntegration("menu-out")}>
                                  {integBusy === "menu-out" ? "…" : `🗑 ${t("integ.removeMenu")}`}
                                </button>
                              ) : (
                                <button className="primary" disabled={!!integBusy} onClick={() => void runIntegration("menu-in")}>
                                  {integBusy === "menu-in" ? "…" : `+ ${t("integ.installMenu")}`}
                                </button>
                              )}
                            </div>
                          </>
                        ) : null}

                        {integError ? (
                          <div style={{ fontSize: 12, color: "var(--red)", marginTop: 10, lineHeight: 1.5 }} role="alert">{integError}</div>
                        ) : null}
                        <div className="tools-hint" style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, lineHeight: 1.55 }}>{usage}</div>
                      </>
                    )}
                  </div>
                </>
              );
            })()}
            {tab === "language" && (
              <>
                <SHead icon={Languages} title={t("settings.tab.language")} sub={t("settings.language.hint")} onReset={() => doSectionReset("locale" as any)} />
                <div className="form-section s-form-card">
                  <h4>{t("settings.tab.language")}</h4>
                  <Field label={t("settings.language")} hint={t("settings.language.hint")}>
                    <span className="seg">
                      <button className={lang === "en" ? "on" : ""} onClick={() => set("locale", "lang", "en")}>{t("settings.language.en")}</button>
                      <button className={lang === "ar" ? "on" : ""} onClick={() => set("locale", "lang", "ar")}>{t("settings.language.ar")}</button>
                    </span>
                  </Field>
                  <Field label={t("settings.numerals")} hint={t("settings.numeralsHint")}>
                    <span className="seg">
                      <button className={settings.locale.numerals === "latn" ? "on" : ""} onClick={() => set("locale", "numerals", "latn")}>{t("settings.numLatn")}</button>
                      <button className={settings.locale.numerals === "arab" ? "on" : ""} onClick={() => set("locale", "numerals", "arab")}>{t("settings.numArab")}</button>
                    </span>
                  </Field>
                  <Field label={t("settings.calendar")} hint={t("settings.calendarHint")}>
                    <span className="seg">
                      <button className={settings.locale.calendar === "gregory" ? "on" : ""} onClick={() => set("locale", "calendar", "gregory")}>{t("settings.calGregory")}</button>
                      <button className={settings.locale.calendar === "hijri" ? "on" : ""} onClick={() => set("locale", "calendar", "hijri")}>{t("settings.calHijri")}</button>
                    </span>
                  </Field>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="settings-footer">
          <button className="primary" onClick={onClose}>{t("common.done")}</button>
        </div>
      </div>
      {pendingReset && (
        <div className="modal-back" style={{ zIndex: 60 }} onClick={() => setPendingReset(null)}>
          <div className="modal reset-modal" onClick={(e) => e.stopPropagation()}>
            {pendingReset.kind === "factory" ? (
              <>
                <div className="reset-head">
                  <span className="reset-ic" aria-hidden>↺</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="reset-ttl">{(t as any)("settings.factoryReset")} <span className="reset-count">{FACTORY_SECTIONS.length} sections</span></div>
                    <div className="reset-sub">{(t as any)("settings.confirmFactoryReset")}</div>
                    <div className="reset-sub" style={{ marginTop: 4 }}>{(t as any)("settings.factoryKeepHint")} {(t as any)("settings.noResetWithoutConfirm")}</div>
                  </div>
                </div>
                <div className="reset-body">
                  <div className="reset-sub">{(t as any)("settings.resetPreviewNote")}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10, maxHeight: 320, overflow: "auto" }}>
                    {FACTORY_SECTIONS.map((s) => {
                      const keep = !!pendingReset.keep[s];
                      const items = sectionItemList(s);
                      return (
                        <label key={s} className="reset-keep-card" title={items.join(", ")}>
                          <input
                            type="checkbox"
                            checked={!keep}
                            onChange={(e) => setPendingReset({ kind: "factory", keep: { ...pendingReset.keep, [s]: !e.target.checked } })}
                          />
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 700, fontSize: 13 }}>
                                {TABS.find((x) => x.id === s || (s === "folderView" && x.id === "folder") || (s === "locale" && x.id === "language"))?.label ?? s}
                              </span>
                              <span className="reset-count">{items.length} {(t as any)("settings.willReset")}</span>
                            </span>
                            <span className="muted" style={{ display: "block", fontSize: 11, fontFamily: "var(--mono)", wordBreak: "break-word", marginTop: 4 }}>
                              {items.slice(0, 8).join(" · ")}{items.length > 8 ? ` +${items.length - 8}` : ""}
                            </span>
                            <span style={{ display: "block", fontSize: 11, marginTop: 4, color: keep ? "var(--green)" : "var(--muted)" }}>
                              {keep ? `✓ ${(t as any)("settings.keepSection")}` : `↺ ${(t as any)("settings.willReset")}`}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="reset-foot">
                  <span className="reset-note">{(t as any)("settings.resetPreviewNote")}</span>
                  <button onClick={() => setPendingReset(null)}>{t("common.cancel")}</button>
                  <button
                    className="danger"
                    style={{ color: "var(--red)" }}
                    onClick={() => {
                      const keep = pendingReset.keep;
                      const base = factorySettings();
                      const next: any = { ...base };
                      for (const s of FACTORY_SECTIONS) {
                        if (keep[s]) (next as any)[s] = (settings as any)[s];
                      }
                      // editor/codeEditor split is inside `editor`; factory keep for editor keeps whole object
                      onChange(next);
                      setPendingReset(null);
                      onTestToast?.((t as any)("settings.factoryResetDone"), "success");
                    }}
                  >
                    ↺ {(t as any)("settings.resetIt")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="reset-head">
                  <span className="reset-ic" aria-hidden>↺</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="reset-ttl">{pendingReset.title} <span className="reset-count">{pendingReset.items.length}</span></div>
                    <div className="reset-sub">{(t as any)("settings.confirmSectionReset")} {(t as any)("settings.noResetWithoutConfirm")}</div>
                  </div>
                </div>
                <div className="reset-body">
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                    {(t as any)("settings.willReset")}
                  </div>
                  <div className="reset-list" dir="auto">
                    {pendingReset.items.map((k) => {
                      const m = String(k).match(/^(.*)\s\(([^()]+)\)\s*$/);
                      const label = m ? m[1].trim() : String(k);
                      const key = m ? m[2].trim() : null;
                      return (
                        <div key={k} className="reset-item">
                          <span className="reset-dot" aria-hidden />
                          <span className="reset-label" title={String(k)}>{label}</span>
                          {key && <code className="reset-key">{key}</code>}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="reset-foot">
                  <span className="reset-note">{(t as any)("settings.resetPreviewNote")}</span>
                  <button onClick={() => setPendingReset(null)}>{t("common.cancel")}</button>
                  <button
                    className="danger"
                    style={{ color: "var(--red)" }}
                    onClick={() => { const run = pendingReset.run; setPendingReset(null); run(); }}
                  >
                    ↺ {(t as any)("settings.resetIt")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
