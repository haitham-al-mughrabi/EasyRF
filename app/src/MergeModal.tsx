// 3-way merge: base vs ours vs theirs, editable result + per-hunk accept.
import { DiffEditor } from "@monaco-editor/react";
import { useMemo, useState } from "react";
import { findConflictHunks } from "./robotEditorPro";

export default function MergeModal({ file, ours, base, theirs, theme, onClose, onResolved }: {
  file: string; ours: string; base: string; theirs: string; theme: string; onClose: () => void; onResolved: (merged: string) => void;
}) {
  const [view, setView] = useState<"ours-base" | "theirs-base" | "ours-theirs">("ours-theirs");
  const [result, setResult] = useState(ours);
  const [baseRef, setBaseRef] = useState("HEAD");
  void baseRef;
  void setBaseRef;
  const pair = view === "ours-base" ? { left: base, right: ours, l: "BASE", r: "OURS" }
    : view === "theirs-base" ? { left: base, right: theirs, l: "BASE", r: "THEIRS" }
    : { left: ours, right: theirs, l: "OURS", r: "THEIRS" };
  const hunks = useMemo(() => findConflictHunks(result), [result]);
  const applyHunk = (idx: number, side: "ours" | "theirs" | "both") => {
    const lines = result.split("\n");
    // Re-find hunks on current result to get fresh offsets.
    const hs = findConflictHunks(result);
    const h = hs[idx];
    if (!h) return;
    const rep = side === "ours" ? h.ours : side === "theirs" ? h.theirs : [...h.ours, ...h.theirs];
    const next = [...lines.slice(0, h.start - 1), ...rep, ...lines.slice(h.end)];
    setResult(next.join("\n"));
  };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 920, maxWidth: "96vw", height: "86vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 8 }}>
          <strong>Merge — {file.split("/").slice(-1)[0]}</strong>
          {!!hunks.length && <span className="pill bad">{hunks.length} conflict{hunks.length === 1 ? "" : "s"}</span>}
          <span style={{ flex: 1 }} />
          <button className={view === "ours-base" ? "active" : ""} onClick={() => setView("ours-base")}>Ours vs Base</button>
          <button className={view === "theirs-base" ? "active" : ""} onClick={() => setView("theirs-base")}>Theirs vs Base</button>
          <button className={view === "ours-theirs" ? "active" : ""} onClick={() => setView("ours-theirs")}>Ours vs Theirs</button>
          <button onClick={onClose}>Close</button>
          <button className="primary" onClick={() => onResolved(result)}>Use edited result</button>
        </div>
        {!!hunks.length && (
          <div style={{ maxHeight: 150, overflow: "auto", border: "1px solid var(--border)", borderRadius: 8, padding: 6, marginBottom: 8 }}>
            {hunks.slice(0, 20).map((h, i) => (
              <div key={`${h.start}-${i}`} className="row" style={{ gap: 6, padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
                <b style={{ fontFamily: "var(--mono)", fontSize: 11 }}>Hunk {i + 1} · L{h.start}–L{h.end}</b>
                <span className="muted" style={{ fontSize: 11 }}>ours {h.ours.length} / theirs {h.theirs.length}</span>
                <span style={{ flex: 1 }} />
                <button onClick={() => applyHunk(i, "ours")}>Take Ours</button>
                <button onClick={() => applyHunk(i, "theirs")}>Take Theirs</button>
                <button onClick={() => applyHunk(i, "both")}>Both</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateRows: "1fr 140px", gap: 8 }}>
          <DiffEditor height="100%" theme={theme} language="robotframework" original={pair.left} modified={pair.right}
            options={{ readOnly: true, renderSideBySide: true, automaticLayout: true } as any} beforeMount={() => {}} onMount={() => {}} />
          <div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>Merged result (edit manually, then “Use edited result”): {pair.l} → {pair.r}</div>
            <textarea value={result} onChange={(e) => setResult(e.target.value)} style={{ width: "100%", height: 110, fontFamily: "var(--mono)", fontSize: 12 }} />
            <div className="row" style={{ marginTop: 4 }}>
              <button onClick={() => setResult(ours)}>Use Ours</button>
              <button onClick={() => setResult(theirs)}>Use Theirs</button>
              <button onClick={() => setResult(base)}>Use Base</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
