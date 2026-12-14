import { useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { confirmNative } from "./dialog";
import { stripRootPrefix } from "./paths";

type ReplaceHit = { file: string; line: number; before: string; after: string };

export default function SearchPanel({ root, onJump, onChanged }: {
  root: string;
  onJump: (file: string, line: number) => void;
  onChanged?: () => void;
}) {
  const { t } = useT();
  const [mode, setMode] = useState<"find" | "replace">("find");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ file: string; line: number; preview: string }[]>([]);
  const [repl, setRepl] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [wholeWord, setWholeWord] = useState(true);
  const [preview, setPreview] = useState<ReplaceHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function run(query?: string) {
    const queryText = query ?? q;
    if (!root || !queryText.trim()) return;
    setBusy(true);
    try {
      setHits(await api.searchText(root, queryText.trim()));
    } finally {
      setBusy(false);
    }
  }

  async function previewReplace() {
    if (!root || !q.trim()) return;
    setBusy(true);
    setNote("");
    try {
      setPreview(await api.searchReplace(root, q, repl, caseSensitive, wholeWord, true));
    } catch (e: any) {
      setNote(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function applyReplace() {
    if (!root || !q.trim() || !preview?.length) return;
    if (!(await confirmNative(t("dlg.replacePlaces", { n: preview.length })))) return;
    setBusy(true);
    try {
      const done = await api.searchReplace(root, q, repl, caseSensitive, wholeWord, false);
      setNote(t("note.replaced", { n: done.length }));
      setPreview(null);
      onChanged?.();
    } catch (e: any) {
      setNote(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-card">
      <div className="row">
        <button className={mode === "find" ? "active" : ""} onClick={() => setMode("find")}>{t("search.find")}</button>
        <button className={mode === "replace" ? "active" : ""} onClick={() => setMode("replace")} title={t("tip.searchReplaceAll")}>{t("search.replace")}</button>
      </div>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") mode === "find" ? run() : previewReplace(); }}
          placeholder={mode === "find" ? t("search.findPh") : t("search.replacePh")}
          style={{ flex: "1 1 160px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
        />
        {mode === "find" ? (
          <button className="primary" onClick={() => run()} disabled={!root || busy}>{busy ? t("search.busy") : t("common.search")}</button>
        ) : (
          <button className="primary" onClick={previewReplace} disabled={!root || busy || !q.trim()} title={t("tip.searchPreview")}>{busy ? t("search.busy") : t("search.previewBtn")}</button>
        )}
      </div>
      {mode === "replace" && (
        <>
          <div className="row wrap" style={{ marginTop: 8 }}>
            <input value={repl} onChange={(e) => setRepl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") previewReplace(); }}
              placeholder={t("search.replPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
            <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center", flex: "none", whiteSpace: "nowrap" }}>
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> {t("search.case")}
            </label>
            <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center", flex: "none", whiteSpace: "nowrap" }}>
              <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} /> {t("search.whole")}
            </label>
          </div>
          {note && <div style={{ fontSize: 12, color: "var(--green)", marginTop: 6 }}>{note}</div>}
          {preview !== null && (
            <div style={{ marginTop: 8 }}>
              <div className="row wrap" style={{ justifyContent: "space-between" }}>
                <span className="muted">{preview.length} {t("search.review")}</span>
                <button className="primary" onClick={applyReplace} disabled={!preview.length || busy}>{t("search.apply")} {t("search.to")} {preview.length} {t("search.places")}</button>
              </div>
              <div style={{ maxHeight: 220, overflow: "auto", marginTop: 6 }}>
                {preview.map((h, i) => (
                  <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => onJump(h.file, h.line)} title={t("tip.searchInspect", { f: h.file, l: h.line })}>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--red)", textDecoration: "line-through" }}>{h.before || "(empty)"}</div>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--green)" }}>→ {h.after || "(empty)"}</div>
                    <div className="src">{stripRootPrefix(root, h.file)}:{h.line}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      </div>
      {mode === "find" && (
        <div className="panel-card" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6, flex: "none" }}>{hits.length ? `${hits.length} ${t("search.hits")}` : null}</div>
          {!hits.length && <PanelEmpty id="search" title={t("search.enterHint")} />}
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          {hits.map((h, i) => (
            <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => onJump(h.file, h.line)} title={`${h.file}:${h.line}`}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
              <div className="src">{stripRootPrefix(root, h.file)}:{h.line}</div>
            </div>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
