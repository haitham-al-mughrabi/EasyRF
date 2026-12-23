import { useState } from "react";
import { Copy, Download, Mail, X } from "lucide-react";
import { useT } from "./i18n";
import { BRAND, CONTACT_MAILTO } from "./branding";
import {
  LICENSE_TEXT_EN, LICENSE_TEXT_AR,
  PRIVACY_TEXT_EN, PRIVACY_TEXT_AR,
  TERMS_TEXT_EN, TERMS_TEXT_AR,
  TRADEMARK_TEXT_EN, TRADEMARK_TEXT_AR,
  THIRDPARTY_TEXT_EN, THIRDPARTY_TEXT_AR,
} from "./legal";
import { LEGAL_DOCS, legalDocIcon, type LegalDocId } from "./LegalPage";

type TabId = LegalDocId;

export default function AboutModal({ onClose, onOpenUpdates }: { onClose: () => void; onOpenUpdates?: () => void }) {
  const { lang } = useT();
  const ar = lang === "ar";
  const [tab, setTab] = useState<TabId>("about");
  const [copied, setCopied] = useState(false);

  function flashCopied() {
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function copyText(text: string) {
    void (async () => {
      try {
        await navigator.clipboard.writeText(text);
        flashCopied();
      } catch {
        /* clipboard unavailable */
      }
    })();
  }

  const bodyFor = (en: string, arb: string) => (ar ? arb : en);

  const bodies: Record<Exclude<TabId, "about">, string> = {
    license: bodyFor(LICENSE_TEXT_EN, LICENSE_TEXT_AR),
    privacy: bodyFor(PRIVACY_TEXT_EN, PRIVACY_TEXT_AR),
    terms: bodyFor(TERMS_TEXT_EN, TERMS_TEXT_AR),
    trademark: bodyFor(TRADEMARK_TEXT_EN, TRADEMARK_TEXT_AR),
    credits: bodyFor(THIRDPARTY_TEXT_EN, THIRDPARTY_TEXT_AR),
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div
        className="modal about-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={ar ? "حول Robo-H" : "About Robo-H"}
      >
        {/* ── Hero ── */}
        <div className="about-hero">
          <span className="about-orb a" aria-hidden="true" />
          <span className="about-orb b" aria-hidden="true" />
          <button className="about-x" onClick={onClose} title={ar ? "إغلاق" : "Close"} aria-label={ar ? "إغلاق" : "Close"}>
            <X size={15} aria-hidden />
          </button>
          <img
            className="about-logo"
            src="/app-icon.png"
            alt="Robo-H"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <div className="about-name">
            Robo<span>-H</span>
            <span className="about-ver">v{BRAND.version}</span>
          </div>
          <p className="about-tag">
            {ar ? "بيئة عمل Robot Framework — سطح المكتب" : `${BRAND.tagline} · Windows / macOS / Linux`}
          </p>
          <div className="about-byline">
            {ar ? "صُنع بواسطة" : "Made by"} <b>{BRAND.author}</b>
            <span aria-hidden="true">·</span>
            <a href={CONTACT_MAILTO}>{BRAND.email}</a>
          </div>
          <div className="about-pills">
            <span className="pill ok"><span className="pill-dot" />{ar ? "جميع الحقوق محفوظة" : "All rights reserved"}</span>
            <span className="pill">{BRAND.licenseId}</span>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="about-tabs" role="tablist" aria-label={ar ? "أقسام حول" : "About sections"}>
          {LEGAL_DOCS.map((d) => (
            <button
              key={d.id}
              role="tab"
              aria-selected={tab === d.id}
              onClick={() => setTab(d.id)}
              className={tab === d.id ? "on" : ""}
              title={ar ? d.ar : d.en}
            >
              {legalDocIcon(d.id, 13)}
              <span>{ar ? d.ar : d.en}</span>
            </button>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="about-body">
          {tab === "about" && (
            <div className="about-cards">
              <p className="about-desc">
                {ar
                  ? "Robo-H بيئة عمل سطح مكتب لكتابة وتشغيل مجموعات Robot Framework بهيكلية Page-Object منضبطة الطبقات (Generic ← Pages ← Modules و Calls ← Actions)، مع استيرادات نسبية للجذر وفهرسة تلقائية وتحقق عند كل حفظ."
                  : "Robo-H is a desktop workspace for authoring and running Robot Framework suites with a layer-guarded page-object layout (Generic → Pages → Modules and Calls → Actions), root-relative imports, auto-indexing, and validation on every save."}
              </p>
              <div className="about-fact-grid">
                <div className="about-fact">
                  <span className="muted">{ar ? "المؤلف" : "Author"}</span>
                  <b>{BRAND.author}</b>
                </div>
                <div className="about-fact">
                  <span className="muted">{ar ? "البريد" : "Contact"}</span>
                  <a href={CONTACT_MAILTO}>{BRAND.email}</a>
                </div>
                <div className="about-fact">
                  <span className="muted">{ar ? "الترخيص" : "License"}</span>
                  <b>{BRAND.licenseId}</b>
                </div>
              </div>
              <div className="about-copyright">
                <b>{ar ? "حقوق النشر" : "Copyright"}</b>
                <div>© {BRAND.copyrightYear} {BRAND.author}. {ar ? "جميع الحقوق محفوظة." : "All rights reserved."}</div>
                <div className="muted">
                  {ar
                    ? "اسم Robo-H والشعار والأيقونة علامات تجارية مملوكةة للمؤلف — راجع صفحة العلامة."
                    : "The Robo-H name, logo, and app icon are trademarks of the author — see the Trademark page."}
                </div>
              </div>
              <p className="muted about-note">
                {ar
                  ? "تطبيق محلي أولًا: تبقى مشاريعك وإعداداتك على جهازك. مزايا الذكاء الاصطناعي تتصل فقط بالمزود الذي تُعدّه أنت — راجع صفحة الخصوصية."
                  : "Local-first: your projects and settings stay on your machine. AI features only contact the provider you configure — see the Privacy page."}
              </p>
              <div className="about-actions">
                <a className="cta-primary sm-a" href={CONTACT_MAILTO}>
                  <Mail size={14} aria-hidden /> {ar ? "مراسلة المؤلف" : "Email the author"}
                </a>
                <button className="cta-secondary sm" onClick={() => copyText(BRAND.email)}>
                  <Copy size={14} aria-hidden /> {copied ? (ar ? "تم النسخ ✓" : "Copied ✓") : (ar ? "نسخ البريد" : "Copy email")}
                </button>
                {onOpenUpdates && (
                  <button className="cta-secondary sm" onClick={onOpenUpdates}>
                    <Download size={14} aria-hidden /> {ar ? "التحقق من التحديثات" : "Check for updates"}
                  </button>
                )}
              </div>
            </div>
          )}

          {tab !== "about" && (
            <div className="about-doc">
              <pre className="legal-pre" dir="auto">{bodies[tab as Exclude<TabId, "about">]}</pre>
              <div className="about-doc-foot">
                <button className="cta-ghost sm" onClick={() => copyText(bodies[tab as Exclude<TabId, "about">])}>
                  <Copy size={14} aria-hidden /> {copied ? (ar ? "تم النسخ ✓" : "Copied ✓") : (ar ? "نسخ النص" : "Copy text")}
                </button>
                <span className="muted">
                  {ar ? "النسخة المعتمدة في ملفات جذر المستودع." : "Canonical copies live in the repo root."}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="about-foot">
          <span className="muted">
            © {BRAND.copyrightYear} {BRAND.author} · {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}
          </span>
          <button className="cta-primary sm-a" onClick={onClose}>{ar ? "إغلاق" : "Close"}</button>
        </div>
      </div>
    </div>
  );
}
