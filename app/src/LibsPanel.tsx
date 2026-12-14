import { useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { copyFallback } from "./dialog";

type LibSpec = { name: string; version: string; doc: string; keywords: { name: string; args: string[]; doc: string }[] };

const SUGGESTIONS = ["Browser", "SeleniumLibrary", "Collections", "String", "DateTime", "OperatingSystem", "BuiltIn"];

// Library reference: live keyword browser for any installed Robot library
// (or .py path) via `robot.libdoc`. Search, read plain-text docs, insert
// the keyword name into the open file. Add the `Library` import yourself —
// the Imports panel flags it when missing.
export default function LibsPanel({ root, python, onInsert }: {
  root: string;
  python: string;
  onInsert: (text: string) => void;
}) {
  const { t } = useT();
  const [lib, setLib] = useState("Browser");
  const [spec, setSpec] = useState<LibSpec | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState("");

  async function load(name?: string) {
    const target = (name ?? lib).trim();
    if (!target || busy) return;
    setBusy(true);
    setErr("");
    try {
      const s = await api.libKeywords(python || undefined, target);
      setSpec(s);
      setLib(target);
      setOpen(null);
    } catch (e: any) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  }

  const shown = useMemo(() => {
    if (!spec) return [];
    const f = filter.trim().toLowerCase();
    const list = f ? spec.keywords.filter((k) => `${k.name}\n${k.doc}`.toLowerCase().includes(f)) : spec.keywords;
    return list.slice(0, 300);
  }, [spec, filter]);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copyFallback(text);
    }
    setCopied(key);
    setTimeout(() => setCopied(""), 1200);
  }

  if (!root) return <div className="muted">{t("libs.openProject")}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
      <div className="row wrap" style={{ width: "100%" }}>
        <input value={lib} onChange={(e) => setLib(e.target.value)}
          placeholder={t("libs.libPh")} dir="ltr" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%", fontFamily: "var(--mono)", fontSize: 12 }}
          onKeyDown={(e) => { if (e.key === "Enter") void load(); }} />
        <button className="primary" disabled={busy || !lib.trim()} onClick={() => void load()}>
          {busy ? t("libs.loading") : t("libs.load")}
        </button>
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("libs.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        {spec && <span className="muted" style={{ fontSize: 12 }}>{t("libs.count", { n: spec.keywords.length })}</span>}
      </div>
      <div className="row wrap" style={{ width: "100%" }}>
        {SUGGESTIONS.map((s) => (
          <button key={s} className={spec?.name === s ? "active" : ""} onClick={() => void load(s)}
            title={t("libs.loadHint", { n: s })} dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 11 }}>{s}</button>
        ))}
      </div>
      </div>
      {err && <div style={{ color: "var(--red)", marginBottom: 6 }} dir="auto">{err}</div>}
      {spec && spec.doc && (
        <div className="muted" dir="auto" style={{ fontSize: 11, marginBottom: 8, maxWidth: 900 }}>
          <b dir="ltr">{spec.name}</b>{spec.version && <span className="pill" dir="ltr" style={{ marginInlineStart: 6 }}>v{spec.version}</span>} — {spec.doc.slice(0, 300)}{spec.doc.length > 300 ? "…" : ""}
        </div>
      )}
      {!spec && !err && <PanelEmpty id="libs" title={t("libs.empty")} />}
      {spec && !shown.length && <div className="muted">{t("libs.noMatch")}</div>}
      {shown.map((k) => (
        <div key={k.name} className="card" style={{ marginBottom: 6 }}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <button className="pill" onClick={() => setOpen(open === k.name ? null : k.name)}
              title={t("libs.expandHint")} dir="ltr"
              style={{ fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", minWidth: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>
              {open === k.name ? "▾ " : "▸ "}{k.name}
            </button>
            <span style={{ flex: "1 0 auto", minWidth: 8 }} />
            <button className="primary" onClick={() => onInsert(k.name)} title={t("libs.insertHint", { n: k.name })}>
              + {t("libs.insert")}
            </button>
            <button onClick={() => void copy(k.name, k.name)} title={t("libs.copyHint")}>
              {copied === k.name ? t("libs.copied") : "⧉"}
            </button>
          </div>
          <div className="muted" dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 11, marginTop: 2, overflowWrap: "anywhere" }}>
            {k.args.length ? k.args.join("  |  ") : t("libs.noArgs")}
          </div>
          {open === k.name && k.doc && (
            <div dir="auto" style={{ fontSize: 12, marginTop: 6, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
              {k.doc}
            </div>
          )}
        </div>
      ))}
      {spec && spec.keywords.length > shown.length && (
        <div className="muted">{t("libs.andMore", { n: spec.keywords.length - shown.length })}</div>
      )}
    </div>
  );
}
