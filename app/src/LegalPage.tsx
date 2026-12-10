import { useEffect, useRef } from "react";
import { ArrowLeft, BadgeCheck, Copy, FileText, HeartHandshake, Info, Mail, Scale, ShieldCheck } from "lucide-react";
import { useT } from "./i18n";
import { BRAND, CONTACT_MAILTO } from "./branding";
import {
  LICENSE_TEXT_EN, LICENSE_TEXT_AR,
  PRIVACY_TEXT_EN, PRIVACY_TEXT_AR,
  TERMS_TEXT_EN, TERMS_TEXT_AR,
  TRADEMARK_TEXT_EN, TRADEMARK_TEXT_AR,
  THIRDPARTY_TEXT_EN, THIRDPARTY_TEXT_AR,
} from "./legal";

export type LegalDocId = "about" | "license" | "privacy" | "terms" | "trademark" | "credits";

export const LEGAL_DOCS: { id: LegalDocId; en: string; ar: string }[] = [
  { id: "about", en: "About this app", ar: "عن التطبيق" },
  { id: "license", en: "License", ar: "الترخيص" },
  { id: "privacy", en: "Privacy policy", ar: "سياسة الخصوصية" },
  { id: "terms", en: "Terms of use", ar: "شروط الاستخدام" },
  { id: "trademark", en: "Trademark", ar: "العلامة التجارية" },
  { id: "credits", en: "Open-source credits", ar: "شكر المكونات" },
];

export function legalDocIcon(id: LegalDocId, size = 16) {
  const p = { size, "aria-hidden": true } as const;
  if (id === "license") return <FileText {...p} />;
  if (id === "privacy") return <ShieldCheck {...p} />;
  if (id === "terms") return <Scale {...p} />;
  if (id === "trademark") return <BadgeCheck {...p} />;
  if (id === "credits") return <HeartHandshake {...p} />;
  return <Info {...p} />;
}

export function legalDocBlurb(id: LegalDocId, ar: boolean): string {
  if (ar) {
    if (id === "about") return "المؤلف والتواصل وحقوق النشر";
    if (id === "license") return "رخصة خاصة — جميع الحقوق محفوظةة";
    if (id === "privacy") return "محلي أولًا، بلا تتبع";
    if (id === "terms") return "قواعد الاستخدام المقبول";
    if (id === "trademark") return "قواعد اسم EasyRF والشعار";
    return "المكتبات مفتوحة المصدر التي يقوم عليها التطبيق";
  }
  if (id === "about") return "Author, contact & copyright";
  if (id === "license") return "Proprietary — all rights reserved";
  if (id === "privacy") return "Local-first, no tracking";
  if (id === "terms") return "Acceptable-use rules";
  if (id === "trademark") return "Name & logo usage rules";
  return "Open-source libraries this app stands on";
}

function docBody(id: LegalDocId, ar: boolean): string {
  if (id === "license") return ar ? LICENSE_TEXT_AR : LICENSE_TEXT_EN;
  if (id === "privacy") return ar ? PRIVACY_TEXT_AR : PRIVACY_TEXT_EN;
  if (id === "terms") return ar ? TERMS_TEXT_AR : TERMS_TEXT_EN;
  if (id === "trademark") return ar ? TRADEMARK_TEXT_AR : TRADEMARK_TEXT_EN;
  if (id === "credits") return ar ? THIRDPARTY_TEXT_AR : THIRDPARTY_TEXT_EN;
  return "";
}

export default function LegalPage({ doc, onNavigate, onBack }: {
  doc: LegalDocId;
  onNavigate: (d: LegalDocId) => void;
  onBack: () => void;
}) {
  const { lang } = useT();
  const ar = lang === "ar";
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [doc, ar]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  function copyText(text: string) {
    void (async () => {
      try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    })();
  }

  const meta = LEGAL_DOCS.find((d) => d.id === doc) ?? LEGAL_DOCS[0];

  return (
    <div className="welcome welcome-v4">
      <div className="welcome-bg" aria-hidden="true">
        <span className="orb orb-a" />
        <span className="orb orb-b" />
      </div>
      <div className="welcome-page legal-page">
        <header className="legal-head">
          <button className="cta-ghost sm legal-back" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden />
            <span>{ar ? "الرئيسية" : "Home"}</span>
          </button>
          <div className="legal-head-tx">
            <span className="eyebrow">{ar ? "موارد قانونية" : "Legal & resources"}</span>
            <h1>{ar ? meta.ar : meta.en}</h1>
          </div>
        </header>

        <div className="legal-layout">
          <nav className="legal-side" aria-label={ar ? "المستندات" : "Documents"}>
            {LEGAL_DOCS.map((d) => (
              <button
                key={d.id}
                className={d.id === doc ? "legal-nav-btn active" : "legal-nav-btn"}
                onClick={() => onNavigate(d.id)}
                aria-current={d.id === doc ? "page" : undefined}
              >
                <span className="legal-nav-ic" aria-hidden="true">{legalDocIcon(d.id, 16)}</span>
                <span className="legal-nav-tx">
                  <b>{ar ? d.ar : d.en}</b>
                  <span className="muted">{legalDocBlurb(d.id, ar)}</span>
                </span>
              </button>
            ))}
            <div className="legal-side-foot muted">
              {ar ? "النسخ المعتمدة في ملفات جذر المستودع." : "Canonical copies live in the repo root."}
              <br />
              <code dir="ltr">LICENSE · PRIVACY.md · TERMS.md · TRADEMARK.md</code>
            </div>
          </nav>

          <div className="welcome-card legal-body" ref={bodyRef}>
            {doc === "about" ? (
              <div className="legal-about">
                <div className="legal-about-hero">
                  <img
                    src="/app-icon.png"
                    alt="EasyRF"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                  <div>
                    <strong className="legal-about-name">Easy<span>RF</span></strong>
                    <div className="muted">v{BRAND.version} · {ar ? "Windows / macOS / Linux" : "Windows / macOS / Linux"}</div>
                  </div>
                  <span className="pill ok">{ar ? "جميع الحقوق محفوظةة" : "All rights reserved"}</span>
                </div>
                <p className="legal-about-tag">
                  {ar
                    ? "بيئة عمل سطح مكتب لكتابة وتشغيل مجموعات Robot Framework بهيكلية Page-Object منضبطة الطبقات، مع استيرادات نسبية للجذر وفهرسة تلقائية وتحقق عند كل حفظ."
                    : "A desktop workspace for authoring and running Robot Framework suites with a layer-guarded page-object layout, root-relative imports, auto-indexing, and validation on every save."}
                </p>
                <div className="legal-about-grid">
                  <div className="legal-about-card">
                    <span className="muted">{ar ? "المؤلف" : "Author"}</span>
                    <b>{BRAND.author}</b>
                  </div>
                  <div className="legal-about-card">
                    <span className="muted">{ar ? "البريد" : "Contact"}</span>
                    <a href={CONTACT_MAILTO}>{BRAND.email}</a>
                  </div>
                  <div className="legal-about-card">
                    <span className="muted">{ar ? "الترخيص" : "License"}</span>
                    <b>{BRAND.licenseId}</b>
                  </div>
                </div>
                <div className="legal-copyright">
                  <b>{ar ? "حقوق النشر" : "Copyright"}</b>
                  <div>© {BRAND.copyrightYear} {BRAND.author}. {ar ? "جميع الحقوق محفوظةة." : "All rights reserved."}</div>
                  <div className="muted">
                    {ar
                      ? "اسم EasyRF والشعار والأيقونة علامات تجارية مملوكةة للمؤلف — راجع صفحة العلامة التجارية."
                      : "The EasyRF name, logo, and app icon are trademarks of the author — see the Trademark page."}
                  </div>
                </div>
                <div className="legal-about-actions">
                  <a className="cta-primary sm-a" href={CONTACT_MAILTO}>
                    <Mail size={14} aria-hidden /> {ar ? "مراسلة المؤلف" : "Email the author"}
                  </a>
                  <button className="cta-secondary sm" onClick={() => copyText(BRAND.email)}>
                    <Copy size={14} aria-hidden /> {ar ? "نسخ البريد" : "Copy email"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="legal-doc-head">
                  <h2>{ar ? meta.ar : meta.en}</h2>
                  <button className="cta-ghost sm" onClick={() => copyText(docBody(doc, ar))}>
                    <Copy size={14} aria-hidden /> {ar ? "نسخ النص" : "Copy text"}
                  </button>
                </div>
                <pre className="legal-pre" dir="auto">{docBody(doc, ar)}</pre>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
