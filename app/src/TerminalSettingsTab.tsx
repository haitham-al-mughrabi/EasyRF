import { useState } from "react";
import type { Settings, TerminalSettings } from "./settings";
import { DEFAULT_TERMINAL_SETTINGS, sanitizeTerminalSettings } from "./settings";
import { useT } from "./i18n";
import {
  TERMINAL_DESIGNS,
  TERMINAL_FONT_DEFAULT,
  TERMINAL_FONT_MAX,
  TERMINAL_FONT_MIN,
  TERMINAL_THEME_AUTO,
  TERMINAL_THEMES,
  normalizeTerminalDesign,
  normalizeTerminalFontSize,
  normalizeTerminalTheme,
  terminalPromptFor,
} from "./themes";

// Dedicated Settings → Terminal tab. Previously this UI lived at the bottom
// of Appearance (theme colors + design + sizes + every behavior toggle).
// Data paths are unchanged (`settings.appearance.terminal*` /
// `settings.terminal`), so no migration is needed — readers (App theme vars,
// Terminal panel dropdowns) keep working untouched.
export default function TerminalSettingsTab({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
}) {
  const { lang } = useT();
  const [activeTab, setActiveTab] = useState<"theme" | "design" | "sizes" | "features">("theme");
  const [themeOpen, setThemeOpen] = useState(true);
  const [designOpen, setDesignOpen] = useState(true);
  const [sizesOpen, setSizesOpen] = useState(true);
  const [featuresOpen, setFeaturesOpen] = useState(true);
  const [termDarkOpen, setTermDarkOpen] = useState(true);
  const [termLightOpen, setTermLightOpen] = useState(true);

  const tn = normalizeTerminalTheme((settings.appearance as any)?.terminalTheme);
  const dn = normalizeTerminalDesign((settings.appearance as any)?.terminalDesign);
  const tName =
    tn === TERMINAL_THEME_AUTO
      ? lang === "ar"
        ? "تلقائي"
        : "Auto"
      : TERMINAL_THEMES.find((x) => x.id === tn)?.name ?? tn;
  const dName = TERMINAL_DESIGNS.find((x) => x.id === dn)?.name ?? dn;

  const groupHead = (
    open: boolean,
    onToggle: () => void,
    title: string,
    pill?: string,
  ) => (
    <button
      type="button"
      className="theme-group-head"
      onClick={onToggle}
      aria-expanded={open}
      title={open ? (lang === "ar" ? "طي" : "Collapse") : (lang === "ar" ? "فتح" : "Expand")}
    >
      <span className={`theme-chev${open ? " open" : ""}`}>▸</span>
      <span>{title}</span>
      {pill && (
        <span className="pill ok" style={{ marginInlineStart: 6 }}>
          {pill} ✓
        </span>
      )}
      <span style={{ flex: 1 }} />
      <span className="muted" style={{ fontSize: 11 }}>
        {open ? (lang === "ar" ? "طي" : "Hide") : (lang === "ar" ? "عرض" : "Show")}
      </span>
    </button>
  );

  const termTabs = [
    { id: "theme" as const, label: lang === "ar" ? "الألوان" : "Theme" },
    { id: "design" as const, label: lang === "ar" ? "التصميم" : "Design" },
    { id: "sizes" as const, label: lang === "ar" ? "الأحجام" : "Sizes" },
    { id: "features" as const, label: lang === "ar" ? "المزايا" : "Features" },
  ];
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }} role="tablist" aria-label="Terminal">
        {termTabs.map((tb) => {
          const isActive = tb.id === activeTab;
          return (
            <button
              key={tb.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tb.id)}
              style={{
                minHeight: 28,
                padding: "5px 12px",
                borderRadius: 999,
                fontSize: 12,
                lineHeight: 1.4,
                border: isActive ? "1px solid var(--accent)" : "1px solid var(--border)",
                background: isActive ? "var(--accent-soft, var(--panel))" : "transparent",
                fontWeight: isActive ? 700 : 500,
              }}
            >
              {tb.label}
            </button>
          );
        })}
      </div>
      {activeTab === "theme" && (
      <div className="theme-group">
        {groupHead(themeOpen, () => setThemeOpen((v) => !v), lang === "ar" ? "الألوان" : "Theme", tName)}
        {themeOpen && (
          <>
            <div style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 6px" }}>
              {lang === "ar"
                ? "ألوان الطرفية فقط (تلقائي = تتبع ثيم الواجهة)."
                : "Terminal-only colors (Auto follows the UI theme)."}
            </div>
            <div className="theme-grid">
              <button
                type="button"
                onClick={() => onChange({ ...settings, appearance: { ...settings.appearance, terminalTheme: TERMINAL_THEME_AUTO } })}
                title={lang === "ar" ? "تلقائي — يتبع ثيم الواجهة" : "Auto — follows the UI theme"}
                className={tn === TERMINAL_THEME_AUTO ? "theme-card active" : "theme-card"}
                style={{ textAlign: "start" }}
              >
                <span dir="ltr" style={{ borderRadius: 8, border: "1px solid var(--border)", background: "linear-gradient(135deg, var(--log-bg) 50%, var(--panel) 50%)", padding: "6px 8px", fontFamily: "var(--mono)", fontSize: 11, display: "flex", flexDirection: "column", gap: 2, minHeight: 56 }}>
                  <span style={{ color: "var(--log-fg)" }}>$ <span style={{ color: "var(--muted)" }}>rn</span></span>
                  <span style={{ color: "var(--green)", fontSize: 10 }}>✓ 1 passed</span>
                </span>
                <span className="theme-card-name">{lang === "ar" ? "تلقائي" : "Auto"}{tn === TERMINAL_THEME_AUTO ? " ✓" : ""}</span>
                <span className="muted" style={{ fontSize: 11 }}>{lang === "ar" ? "يتبع ثيم الواجهة" : "Follows the UI theme"}</span>
              </button>
            </div>
            {(() => {
              const darkList = TERMINAL_THEMES.filter((x) => x.mode === "dark");
              const lightList = TERMINAL_THEMES.filter((x) => x.mode === "light");
              const card = (th: (typeof TERMINAL_THEMES)[number]) => {
                const active = tn === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onChange({ ...settings, appearance: { ...settings.appearance, terminalTheme: th.id } })}
                    title={`${th.name} — ${th.blurb}`}
                    className={active ? "theme-card active" : "theme-card"}
                    style={{ textAlign: "start" }}
                  >
                    <span dir="ltr" style={{ borderRadius: 8, border: "1px solid var(--border)", background: th.bg, padding: "6px 8px", fontFamily: "var(--mono)", fontSize: 11, display: "flex", flexDirection: "column", gap: 2, minHeight: 56 }}>
                      <span><span style={{ color: th.accent, fontWeight: 700 }}>$</span> <span style={{ color: th.fg }}>rn</span></span>
                      <span style={{ color: th.green, fontSize: 10 }}>✓ passed</span>
                      <span style={{ color: th.muted, fontSize: 10 }}>···</span>
                    </span>
                    <span className="theme-card-name">{th.name}{active ? " ✓" : ""}</span>
                    <span className="muted" style={{ fontSize: 11 }}>{th.blurb}</span>
                  </button>
                );
              };
              const groupHeadInner = (
                mode: "dark" | "light",
                open: boolean,
                onToggle: () => void,
                count: number,
                total: number,
              ) => (
                <button
                  type="button"
                  className="theme-group-head"
                  onClick={onToggle}
                  aria-expanded={open}
                  style={{ marginTop: 10 }}
                >
                  <span className={`theme-chev${open ? " open" : ""}`}>▸</span>
                  <span>{mode === "dark" ? (lang === "ar" ? "داكن" : "Dark") : (lang === "ar" ? "فاتح" : "Light")}</span>
                  <span className="muted">· {count}/{total}</span>
                  <span style={{ flex: 1 }} />
                  <span className="muted" style={{ fontSize: 11 }}>{open ? (lang === "ar" ? "طي" : "Hide") : (lang === "ar" ? "عرض" : "Show")}</span>
                </button>
              );
              return (
                <>
                  <div className="theme-group">
                    {groupHeadInner("dark", termDarkOpen, () => setTermDarkOpen((v) => !v), darkList.length, darkList.length)}
                    {termDarkOpen && (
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
                    {groupHeadInner("light", termLightOpen, () => setTermLightOpen((v) => !v), lightList.length, lightList.length)}
                    {termLightOpen && (
                      lightList.length ? (
                        <div className="theme-grid">
                          {lightList.map(card)}
                        </div>
                      ) : (
                        <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج فاتحة." : "No light matches."}</div>
                      )
                    )}
                  </div>
                </>
              );
            })()}
          </>
        )}
      </div>
      )}
      {activeTab === "design" && (
      <div className="theme-group" style={{ marginTop: 12 }}>
        {groupHead(designOpen, () => setDesignOpen((v) => !v), lang === "ar" ? "التصميم" : "Design", dName)}
        {designOpen && (
          <>
            <div style={{ fontSize: 12, color: "var(--muted)", margin: "2px 0 6px" }}>
              {lang === "ar"
                ? "التصميم يغيّر الكثافة والإطار ورمز الموجه."
                : "Design changes density, frame and prompt glyph."}
            </div>
            <div className="theme-grid">
              {TERMINAL_DESIGNS.map((d) => {
                const active = dn === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ ...settings, appearance: { ...settings.appearance, terminalDesign: d.id } })}
                    title={`${d.name} — ${d.blurb}`}
                    className={active ? "theme-card active" : "theme-card"}
                    style={{ textAlign: "start" }}
                  >
                    <span dir="ltr" style={{ borderRadius: 8, border: "1px solid var(--border)", background: "var(--log-bg)", padding: "6px 8px", fontFamily: "var(--mono)", fontSize: 11, display: "flex", flexDirection: "column", gap: 2, minHeight: 56 }}>
                      <span><span style={{ color: "var(--accent)", fontWeight: 700 }}>{d.prompt}</span> <span style={{ color: "var(--log-fg)" }}>help</span></span>
                      <span style={{ color: "var(--muted)", fontSize: 10 }}>{d.blurb}</span>
                    </span>
                    <span className="theme-card-name">{d.name}{active ? " ✓" : ""}</span>
                    <span className="muted" style={{ fontSize: 11 }}>{d.blurb} · <code className="mono-break">{terminalPromptFor(d.id)}</code></span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      )}
      {activeTab === "sizes" && (
      <div className="theme-group" style={{ marginTop: 12 }}>
        {groupHead(sizesOpen, () => setSizesOpen((v) => !v), lang === "ar" ? "الأحجام" : "Sizes")}
        {sizesOpen &&
          (() => {
            const fs = normalizeTerminalFontSize((settings.appearance as any)?.terminalFontSize);
            const setFs = (n: number) =>
              onChange({ ...settings, appearance: { ...settings.appearance, terminalFontSize: normalizeTerminalFontSize(n) } });
            const sb = sanitizeTerminalSettings(settings.terminal).scrollback;
            const setSb = (n: number) =>
              onChange({ ...settings, terminal: { ...sanitizeTerminalSettings(settings.terminal), scrollback: n } });
            const clampSb = (n: number) => Math.min(2000, Math.max(100, Math.round(n)));
            const slow = sanitizeTerminalSettings(settings.terminal).slowSeconds;
            const setSlow = (n: number) =>
              onChange({ ...settings, terminal: { ...sanitizeTerminalSettings(settings.terminal), slowSeconds: n } });
            const clampSlow = (n: number) => Math.min(300, Math.max(1, Math.round(n)));
            return (
              <>
                <div className="row" style={{ marginTop: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{lang === "ar" ? "حجم الخط" : "Font size"}</span>
                  <button type="button" onClick={() => setFs(fs - 1)} disabled={fs <= TERMINAL_FONT_MIN} aria-label={lang === "ar" ? "تصغير" : "Decrease"}>−</button>
                  <code className="mono-break">{fs}px</code>
                  <button type="button" onClick={() => setFs(fs + 1)} disabled={fs >= TERMINAL_FONT_MAX} aria-label={lang === "ar" ? "تكبير" : "Increase"}>+</button>
                  {fs !== TERMINAL_FONT_DEFAULT && (
                    <button type="button" onClick={() => setFs(TERMINAL_FONT_DEFAULT)}>{lang === "ar" ? "إعادة" : "Reset"}</button>
                  )}
                  <span className="muted" style={{ fontSize: 11 }}>10–20px · Ctrl+= / Ctrl+-</span>
                </div>
                <div className="row" style={{ marginTop: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{lang === "ar" ? "أسطر السجل" : "Scrollback"}</span>
                  <button type="button" onClick={() => setSb(clampSb(sb - 100))} disabled={sb <= 100} aria-label={lang === "ar" ? "تقليل" : "Decrease"}>−</button>
                  <code className="mono-break">{sb}</code>
                  <button type="button" onClick={() => setSb(clampSb(sb + 100))} disabled={sb >= 2000} aria-label={lang === "ar" ? "زيادة" : "Increase"}>+</button>
                  {sb !== 500 && (
                    <button type="button" onClick={() => setSb(500)}>{lang === "ar" ? "إعادة" : "Reset"}</button>
                  )}
                  <span className="muted" style={{ fontSize: 11 }}>100–2000 lines</span>
                </div>
                <div className="row" style={{ marginTop: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{lang === "ar" ? "عتبة البطء" : "Slow threshold"}</span>
                  <button type="button" onClick={() => setSlow(clampSlow(slow - 5))} disabled={slow <= 1} aria-label={lang === "ar" ? "تقليل" : "Decrease"}>−</button>
                  <code className="mono-break">{slow}s</code>
                  <button type="button" onClick={() => setSlow(clampSlow(slow + 5))} disabled={slow >= 300} aria-label={lang === "ar" ? "زيادة" : "Increase"}>+</button>
                  {slow !== 10 && (
                    <button type="button" onClick={() => setSlow(10)}>{lang === "ar" ? "إعادة" : "Reset"}</button>
                  )}
                  <span className="muted" style={{ fontSize: 11 }}>1–300s · flash + beep floor</span>
                </div>
              </>
            );
          })()}
      </div>
      )}
      {activeTab === "features" && (
      <div className="theme-group" style={{ marginTop: 12 }}>
        {groupHead(featuresOpen, () => setFeaturesOpen((v) => !v), lang === "ar" ? "المزايا" : "Features")}
        {featuresOpen && (
          <>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
              {lang === "ar"
                ? "كل ميزة جديدة في الطرفية لها مفتاح مستقل."
                : "Every terminal enhancement has its own on/off switch."}
            </div>
            {(() => {
              const tf: TerminalSettings = { ...DEFAULT_TERMINAL_SETTINGS, ...((settings.terminal ?? {}) as Partial<TerminalSettings>) };
              const setTf = (p: Partial<TerminalSettings>) =>
                onChange({ ...settings, terminal: { ...tf, ...p } });
              type FeatureCat = "input" | "output" | "nav" | "links" | "safety";
              const FEATURE_CATS: { id: FeatureCat; label: string; labelAr: string }[] = [
                { id: "input", label: "Prompt & input", labelAr: "الموجه والإدخال" },
                { id: "output", label: "Output & readability", labelAr: "المخرجات والقراءة" },
                { id: "nav", label: "Find & navigation", labelAr: "البحث والتنقل" },
                { id: "links", label: "Links", labelAr: "الروابط" },
                { id: "safety", label: "Confirmations", labelAr: "التأكيدات" },
              ];
              const items: { key: keyof TerminalSettings; cat: FeatureCat; label: string; labelAr: string; hint: string }[] = [
                { key: "richPrompt", cat: "input", label: "Rich prompt", labelAr: "موجه غني", hint: "branch · dirty dot · exit code" },
                { key: "ghostText", cat: "input", label: "Ghost completion", labelAr: "إكمال شبحي", hint: "Tab accepts the history suggestion" },
                { key: "emacsKeys", cat: "input", label: "Emacs line keys", labelAr: "مفاتيح تحرير السطر", hint: "Ctrl+U/K kill, Ctrl+Y yank, Alt+B/F words" },
                { key: "yankArg", cat: "input", label: "Yank last arg (Alt+.)", labelAr: "لصق آخر وسيط", hint: "insert previous command's last word" },
                { key: "pathComplete", cat: "input", label: "Tab path completion", labelAr: "إكمال المسارات", hint: "Tab completes project files" },
                { key: "historySearch", cat: "input", label: "Reverse history search", labelAr: "بحث عكسي في السجل", hint: "Ctrl+R in the prompt" },
                { key: "histDedupe", cat: "input", label: "Dedupe history", labelAr: "إزالة تكرار السجل", hint: "re-runs move to the front" },
                { key: "keepDraft", cat: "input", label: "Keep prompt drafts", labelAr: "الاحتفاظ بالمسودات", hint: "unsubmitted input survives reload" },
                { key: "dropPath", cat: "input", label: "Drop files into prompt", labelAr: "إفلات الملفات في الموجه", hint: "inserts the project path" },
                { key: "clickFocus", cat: "input", label: "Click focuses prompt", labelAr: "النقر يركز على الموجه", hint: "click output to focus input" },
                { key: "linkInput", cat: "input", label: "Linked panes", labelAr: "اللوحات المرتبطة", hint: "submit runs in all idle panes" },
                { key: "copyCwd", cat: "input", label: "Click copies folder", labelAr: "النقر ينسخ المجلد", hint: "cwd pills copy the full path" },
                { key: "ansiColors", cat: "output", label: "ANSI colors", labelAr: "ألوان ANSI", hint: "render git/robot/pytest colors" },
                { key: "ansiContrast", cat: "output", label: "ANSI auto-contrast", labelAr: "تباين تلقائي", hint: "readable colors on light terminals" },
                { key: "fontShortcuts", cat: "output", label: "Font zoom shortcuts", labelAr: "اختصارات الخط", hint: "Ctrl+= / Ctrl+- / Ctrl+0" },
                { key: "wordWrap", cat: "output", label: "Wrap long lines", labelAr: "التفاف الأسطر", hint: "off = horizontal scroll" },
                { key: "lineNumbers", cat: "output", label: "Output line numbers", labelAr: "أرقام أسطر المخرجات", hint: "gutter for scrollback" },
                { key: "timestamps", cat: "output", label: "Command timestamps", labelAr: "طابع زمني للأوامر", hint: "[HH:MM:SS] echo prefix" },
                { key: "autoTiming", cat: "output", label: "Command timing", labelAr: "توقيت الأوامر", hint: "duration pill per command" },
                { key: "liveElapsed", cat: "output", label: "Live running timer", labelAr: "مؤقت التشغيل المباشر", hint: "ticking seconds while busy" },
                { key: "unreadDots", cat: "output", label: "Unread dots", labelAr: "نقاط غير المقروء", hint: "background tabs with new output" },
                { key: "scrollPill", cat: "output", label: "New-output pill", labelAr: "زر المخرجات الجديدة", hint: "jump to bottom when scrolled up" },
                { key: "compactOutput", cat: "output", label: "Collapse blank lines", labelAr: "طي الأسطر الفارغة", hint: "3+ blanks become one marker" },
                { key: "dedupLines", cat: "output", label: "Collapse repeats", labelAr: "طي الأسطر المكررة", hint: "3+ identical lines become one marker" },
                { key: "foldOld", cat: "output", label: "Fold old commands", labelAr: "طي الأوامر القديمة", hint: "collapse older blocks, keep latest open" },
                { key: "stickEcho", cat: "output", label: "Sticky command header", labelAr: "ترويسة ملتصقة", hint: "shows the command you're scrolled into" },
                { key: "echoStatus", cat: "output", label: "Echo status marks", labelAr: "علامات الحالة", hint: "✓/✗ + time on the echo line" },
                { key: "filterOutput", cat: "output", label: "Filter to matches", labelAr: "تصفية حسب التطابق", hint: "funnel button in the find bar" },
                { key: "runningCmd", cat: "output", label: "Show running command", labelAr: "إظهار الأمر الجاري", hint: "headers + tab tooltips" },
                { key: "failBorder", cat: "output", label: "Failed-pane border", labelAr: "إطار اللوحة الفاشلة", hint: "red border when last command failed" },
                { key: "flashDone", cat: "output", label: "Slow-command flash", labelAr: "وميض الأوامر البطيئة", hint: "glow when a >10s command ends" },
                { key: "flashError", cat: "output", label: "Flash on failure", labelAr: "وميض عند الفشل", hint: "red flash for any failed command" },
                { key: "bellDone", cat: "output", label: "Beep on slow finish", labelAr: "صوت عند الانتهاء البطيء", hint: "sound when a >10s command ends" },
                { key: "clearBeforeRun", cat: "output", label: "Clear before robot runs", labelAr: "مسح قبل تشغيل الروبوت", hint: "rn/test/rerun start clean" },
                { key: "expandErrors", cat: "output", label: "Keep failures open", labelAr: "إبقاء الإخفاقات مفتوحة", hint: "failed blocks never auto-fold" },
                { key: "findBar", cat: "nav", label: "Find in output", labelAr: "بحث في المخرجات", hint: "Ctrl+F per pane" },
                { key: "findRegex", cat: "nav", label: "Regex find", labelAr: "بحث بتعابير نمطية", hint: "`re:` prefix in find" },
                { key: "jumpEcho", cat: "nav", label: "Jump between commands", labelAr: "التنقل بين الأوامر", hint: "Alt+PgUp / Alt+PgDn" },
                { key: "jumpToError", cat: "nav", label: "Jump to first failure", labelAr: "الانتقال لأول فشل", hint: "go to the error line on failure" },
                { key: "paneKeys", cat: "nav", label: "Pane cycle keys", labelAr: "مفاتيح التنقل بين اللوحات", hint: "Alt+Up / Alt+Down" },
                { key: "paneZoom", cat: "nav", label: "Pane zoom button", labelAr: "زر تكبير اللوحة", hint: "maximize one split pane" },
                { key: "focusOnSwitch", cat: "nav", label: "Focus prompt on switch", labelAr: "تركيز الموجه عند التبديل", hint: "focus input when changing tabs/panes" },
                { key: "autoTabCwd", cat: "nav", label: "Tabs follow folder", labelAr: "التبويبات تتبع المجلد", hint: "un-renamed tabs track the folder" },
                { key: "splitInheritCwd", cat: "nav", label: "Splits keep folder", labelAr: "الاحتفاظ بالمجلد عند التقسيم", hint: "new panes start in the focused folder" },
                { key: "links", cat: "links", label: "Clickable file links", labelAr: "روابط ملفات قابلة للنقر", hint: "file.robot:12 opens the editor" },
                { key: "linksBare", cat: "links", label: "Bare path links", labelAr: "روابط المسارات المجردة", hint: "linkify paths without :line" },
                { key: "linksUrls", cat: "links", label: "Clickable URLs", labelAr: "روابط قابلة للنقر", hint: "http(s) links open externally" },
                { key: "copyOnSelect", cat: "links", label: "Copy on select", labelAr: "النسخ عند التحديد", hint: "auto-copy output selections" },
                { key: "ctxMenu", cat: "links", label: "Context menu", labelAr: "قائمة سياقية", hint: "right-click menu on output" },
                { key: "confirmUrl", cat: "links", label: "Confirm external links", labelAr: "تأكيد الروابط الخارجية", hint: "asks before opening URLs" },
                { key: "confirmClear", cat: "safety", label: "Confirm before wiping", labelAr: "تأكيد قبل المسح", hint: "asks before clear/reset" },
                { key: "confirmBusyClose", cat: "safety", label: "Confirm busy close", labelAr: "تأكيد الإغلاق المشغول", hint: "asks before closing running commands" },
                { key: "confirmWindowClose", cat: "safety", label: "Confirm window close", labelAr: "تأكيد إغلاق النافذة", hint: "asks if a command is still running" },
                { key: "eofClose", cat: "safety", label: "Ctrl+D closes pane", labelAr: "إغلاق بزر Ctrl+D", hint: "EOF on an empty prompt (like q)" },
              ];
              return (
                <div>
                  {FEATURE_CATS.map((c) => (
                    <div key={c.id}>
                      <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", margin: "10px 0 2px" }}>
                        {lang === "ar" ? c.labelAr : c.label}
                      </div>
                      {items.filter((it) => it.cat === c.id).map((it) => (
                        <label key={it.key} className="checkline" title={it.hint}>
                          <input
                            type="checkbox"
                            checked={!!tf[it.key]}
                            onChange={(e) => setTf({ [it.key]: e.target.checked } as Partial<TerminalSettings>)}
                          />
                          <span>{lang === "ar" ? it.labelAr : it.label} <span className="muted">· {it.hint}</span></span>
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </div>
      )}
    </>
  );
}
