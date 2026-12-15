import { useState } from "react";
import type { RecentProject } from "./settings";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import {
  ArrowRight, Clock3, Folder, FolderOpen, FolderPlus, Info, Sparkles, Trash2, X,
} from "lucide-react";
import { BRAND } from "./branding";
import { TEMPLATE_ORDER, TEMPLATE_ICONS, TEMPLATE_TITLE_KEYS, TEMPLATE_DESC_KEYS, type TemplateId } from "./ProjectWizard";
import LegalPage, { LEGAL_DOCS, legalDocBlurb, legalDocIcon, type LegalDocId } from "./LegalPage";

export default function Welcome({ recents, onOpen, onBrowse, onBrowseNew, onNew, onRemove, onClear, onAbout }: {
  recents: RecentProject[];
  onOpen: (path: string) => void;
  onBrowse: () => void;
  onBrowseNew: () => void;
  onNew: (template?: TemplateId) => void;
  onRemove: (path: string) => void;
  onClear: () => void;
  onAbout?: () => void;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
  const ar = lang === "ar";
  const [doc, setDoc] = useState<LegalDocId | null>(null);

  if (doc) {
    return <LegalPage doc={doc} onNavigate={setDoc} onBack={() => setDoc(null)} />;
  }

  return (
    <div className="welcome welcome-v4">
      <div className="welcome-bg" aria-hidden="true">
        <span className="orb orb-a" />
        <span className="orb orb-b" />
      </div>

      <div className="welcome-page">
        {/* ── Brand header (full-width: logo left, version + about right) ── */}
        <header className="welcome-top" data-tauri-drag-region>
          <div className="welcome-brand" aria-label="Robo-H">
            <img className="brand-icon" src="/app-icon.png" alt="Robo-H" />
            <span className="brand">Robo<span>-H</span></span>
            <span className="welcome-ver" title={BRAND.tagline}>v{BRAND.version}</span>
          </div>
          <div className="welcome-top-actions">
            <span className="welcome-tagpill">{BRAND.tagline}</span>
            {onAbout && (
              <button className="welcome-about" onClick={onAbout} title={ar ? "حول Robo-H" : "About Robo-H"}>
                <Info size={13} aria-hidden />
                <span>{ar ? "حول" : "About"}</span>
              </button>
            )}
          </div>
        </header>

        {/* ── Hero ─────────────────────────────── */}
        <section className="hero">
          <div className="hero-main">
            <div className="hero-badge">
              <span className="hero-dot" />
              {ar ? "أتمتة واجهات Browser-first بهيكلية POM منضبطة" : "Browser-first UI automation · Layer-guarded POM"}
            </div>
            <h1 className="welcome-title">
              <span className="title-line">{t("welcome.title")}</span>
              <span className="title-line grad">{t("welcome.title2")}</span>
            </h1>
            <p className="hero-sub">{t("welcome.tagline")}</p>
            <div className="welcome-cta">
              <button className="cta-primary" onClick={() => onNew()}>
                <Sparkles size={16} aria-hidden />
                <span>{t("welcome.new")}</span>
              </button>
              <button className="cta-secondary" onClick={onBrowse}>
                <Folder size={16} aria-hidden />
                <span>{t("welcome.open")}</span>
              </button>
              <button className="cta-ghost" onClick={onBrowseNew} title={t("welcome.openNewHint")}>
                <FolderPlus size={16} aria-hidden />
                <span>{t("welcome.openNew")}</span>
              </button>
            </div>
          </div>

          {/* Product visual */}
          <div className="hero-visual" aria-hidden="true">
            <div className="code-card">
              <div className="code-head">
                <span className="traffic"><i /><i /><i /></span>
                <span className="code-tab" dir="ltr">Smoke.robot</span>
                <span className="code-run"><span className="pill-dot" />{ar ? "ناجح" : "passed"}</span>
              </div>
              <div className="code-body" dir="ltr">
                <div className="cl"><span className="ln">1</span><span className="tk-sec">*** Test Cases ***</span></div>
                <div className="cl"><span className="ln">2</span><span className="tk-test">Login Smoke</span></div>
                <div className="cl"><span className="ln">3</span><span className="tk-kw">Open Storefront</span><span className="tk-arg">{"${URL}"}</span></div>
                <div className="cl"><span className="ln">4</span><span className="tk-kw">Login As</span><span className="tk-arg">{"${USER}"}</span><span className="tk-arg">{"${PASS}"}</span></div>
                <div className="cl"><span className="ln">5</span><span className="tk-kw">Verify Dashboard</span><span className="tk-str">visible</span></div>
              </div>
              <div className="code-foot">
                <span className="code-check">✓</span>
                <span dir="ltr">12 passed · 3.2s</span>
                <span className="code-src" dir="ltr">output.xml → Results</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Recent + Templates ─────────────── */}
        <div className="home-cols">
        {/* ── Recent ───────────────────────────── */}
        <section className="welcome-card recent-card" aria-label={ar ? "المشاريع الأخيرة" : "Recent projects"}>
          <div className="card-head">
            <div className="card-title">
              <strong>{t("welcome.recent")}</strong>
              {recents.length > 0 && <span className="count-badge">{recents.length}</span>}
            </div>
            {recents.length > 0 && (
              <button className="link-btn danger" onClick={onClear} title={t("tip.clearList")}>
                <Trash2 size={13} aria-hidden /> {t("common.clear")}
              </button>
            )}
          </div>
          {recents.length === 0 ? (
            <div className="empty-state">
              <span className="empty-ic" aria-hidden="true"><FolderOpen size={22} /></span>
              <p>{t("welcome.recent.empty")}</p>
              <button className="cta-secondary sm" onClick={() => onNew()}>
                <Sparkles size={14} aria-hidden /> {t("welcome.new")}
              </button>
            </div>
          ) : (
            <div className="welcome-scroll">
              {recents.map((r) => (
                <div key={r.path} className="recent-row" onClick={() => onOpen(r.path)} title={r.path} role="button" tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter") onOpen(r.path); }}>
                  <span className="recent-ic" aria-hidden="true"><Folder size={15} /></span>
                  <div className="recent-tx">
                    <div className="recent-name">{r.name}</div>
                    <div className="recent-meta">
                      <span className="recent-path" dir="ltr">{r.path}</span>
                      <span className="recent-dot" aria-hidden="true">·</span>
                      <span className="recent-date"><Clock3 size={11} aria-hidden /> {formatDateTime(new Date(r.openedAt), prefs)}</span>
                    </div>
                  </div>
                  <button className="recent-x" onClick={(e) => { e.stopPropagation(); onRemove(r.path); }} title={t("welcome.recent.remove")} aria-label={t("welcome.recent.remove")}>
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Templates ────────────────────────── */}
        <section className="welcome-card templates-card" aria-label={ar ? "القوالب" : "Templates"}>
          <div className="card-head">
            <div className="card-title"><strong>{t("welcome.templates")}</strong></div>
            <span className="count-badge">{TEMPLATE_ORDER.length}</span>
          </div>
          <p className="card-sub muted">{t("welcome.templatesSub")}</p>
          <div className="tpl-pick-grid">
            {TEMPLATE_ORDER.map((id) => {
              const TplIcon = TEMPLATE_ICONS[id];
              return (
                <button key={id} className="tpl-pick-card" onClick={() => onNew(id)} title={t(TEMPLATE_DESC_KEYS[id])}>
                  <span className="tpl-pick-ic" aria-hidden="true"><TplIcon size={17} /></span>
                  <span className="tpl-pick-tx">
                    <b>{t(TEMPLATE_TITLE_KEYS[id])}</b>
                    <span className="muted">{t(TEMPLATE_DESC_KEYS[id])}</span>
                  </span>
                  <span className="tpl-pick-go" aria-hidden="true"><ArrowRight size={15} /></span>
                </button>
              );
            })}
          </div>
        </section>
        </div>

        {/* ── Legal ────────────────────────────── */}
        <section className="welcome-card legal-strip" aria-label={ar ? "موارد قانونية" : "Legal and resources"}>
          <div className="legal-strip-head">
            <strong>{ar ? "القانونية والموارد" : "Legal & resources"}</strong>
          </div>
          <div className="legal-strip-links">
            {LEGAL_DOCS.map((d) => (
              <button key={d.id} className="legal-strip-link" onClick={() => setDoc(d.id)} title={legalDocBlurb(d.id, ar)}>
                <span aria-hidden="true">{legalDocIcon(d.id, 14)}</span>
                {ar ? d.ar : d.en}
              </button>
            ))}
          </div>
        </section>

        {/* ── Footer ───────────────────────────── */}
        <footer className="welcome-foot">
          <span className="muted">© 2026 Haitham Al Mughrabi · {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}</span>
          <span className="foot-keys">{t("welcome.footer.keys")}</span>
        </footer>
      </div>
    </div>
  );
}
