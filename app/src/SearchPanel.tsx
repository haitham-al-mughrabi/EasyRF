import { useState } from "react";
import { api } from "./api";

type ReplaceHit = { file: string; line: number; before: string; after: string };

export default function SearchPanel({ root, onJump, onChanged }: {
  root: string;
  onJump: (file: string, line: number) => void;
  onChanged?: () => void;
}) {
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
    if (!confirm(`Replace in ${preview.length} place(s)? This edits files on disk.`)) return;
    setBusy(true);
    try {
      const done = await api.searchReplace(root, q, repl, caseSensitive, wholeWord, false);
      setNote(`Replaced ${done.length} occurrence(s).`);
      setPreview(null);
      onChanged?.();
    } catch (e: any) {
      setNote(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 6 }}>
        <button className={mode === "find" ? "active" : ""} onClick={() => setMode("find")}>Find</button>
        <button className={mode === "replace" ? "active" : ""} onClick={() => setMode("replace")} title="Project-wide search & replace with preview">Replace</button>
      </div>
      <div className="row">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") mode === "find" ? run() : previewReplace(); }}
          placeholder={mode === "find" ? "Search all .resource / .robot / .py files…" : "Text to find (whole-word, case options below)…"}
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }}
        />
        {mode === "find" ? (
          <button className="primary" onClick={() => run()} disabled={!root || busy}>{busy ? "…" : "Search"}</button>
        ) : (
          <button className="primary" onClick={previewReplace} disabled={!root || busy || !q.trim()} title="Preview matches without changing files">{busy ? "…" : "Preview"}</button>
        )}
      </div>
      {mode === "replace" && (
        <>
          <div className="row" style={{ marginTop: 6 }}>
            <input value={repl} onChange={(e) => setRepl(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") previewReplace(); }}
              placeholder="Replacement text…" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
            <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> case
            </label>
            <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
              <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} /> whole word
            </label>
          </div>
          {note && <div style={{ fontSize: 12, color: "var(--green)", marginTop: 4 }}>{note}</div>}
          {preview !== null && (
            <div style={{ marginTop: 6 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="muted">{preview.length} match(es) — review, then apply:</span>
                <button className="primary" onClick={applyReplace} disabled={!preview.length || busy}>Apply to {preview.length} place(s)</button>
              </div>
              <div style={{ maxHeight: 220, overflow: "auto", marginTop: 4 }}>
                {preview.map((h, i) => (
                  <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => onJump(h.file, h.line)} title={`${h.file}:${h.line} — click to inspect`}>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--red)", textDecoration: "line-through" }}>{h.before || "(empty)"}</div>
                    <div style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--green)" }}>→ {h.after || "(empty)"}</div>
                    <div className="src">{h.file.replace(root, "").replace(/^[/\\]/, "")}:{h.line}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {mode === "find" && (
        <>
          <div style={{ fontSize: 11, color: "var(--muted)", margin: "4px 0" }}>{hits.length ? `${hits.length} hits (click to jump)` : "Enter to search the whole project."}</div>
          {hits.map((h, i) => (
            <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => onJump(h.file, h.line)} title={`${h.file}:${h.line}`}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
              <div className="src">{h.file.replace(root, "").replace(/^[/\\]/, "")}:{h.line}</div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
