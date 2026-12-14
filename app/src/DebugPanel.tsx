import { useCallback, useEffect, useState } from "react";
import { Bug, Trash2 } from "lucide-react";
import { clearBreakpoints, toggleBreakpoint } from "./robotEditorDebug";

const BP_KEY = "easyrf.breakpoints.v1";
type BPMap = Record<string, number[]>;

function loadAll(): BPMap {
  try {
    const raw = localStorage.getItem(BP_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return {};
    const out: BPMap = {};
    for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
      if (typeof k === "string" && Array.isArray(v)) {
        out[k] = (v as unknown[]).filter((x) => typeof x === "number" && Number.isFinite(x)).map(Number).sort((a, b) => a - b).slice(0, 200);
      }
    }
    return out;
  } catch {
    return {};
  }
}

// Debug: every breakpoint in the workspace. Jump to it, remove it, or
// clear a whole file. Toggling here writes the same store the editor
// gutter reads, so both stay in sync.
export default function DebugPanel({ currentFile, onJump }: {
  currentFile: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const [bps, setBps] = useState<BPMap>({});
  const refresh = useCallback(() => setBps(loadAll()), []);
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(id); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, [refresh, currentFile]);

  const files = Object.keys(bps).sort();
  const total = files.reduce((a, f) => a + (bps[f]?.length ?? 0), 0);

  function remove(file: string, line: number) {
    toggleBreakpoint(file, line);
    refresh();
  }
  function clearFile(file: string) {
    clearBreakpoints(file);
    refresh();
  }
  function clearAll() {
    try { localStorage.removeItem(BP_KEY); } catch { /* ignore */ }
    refresh();
  }

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Bug size={13} />
        <span className="muted" style={{ fontSize: 12 }}>{total} breakpoint(s) in {files.length} file(s)</span>
        <span style={{ flex: 1 }} />
        <button onClick={refresh} title="Refresh">↻</button>
        <button onClick={clearAll} disabled={!total} title="Remove all breakpoints"><Trash2 size={12} /></button>
      </div>
      {!files.length && <div className="muted">No breakpoints. Alt+Click the editor gutter (or F9) to add one — it shows up here.</div>}
      {files.map((f) => (
        <div key={f} className="panel-card" style={{ minWidth: 0, maxWidth: "100%" }}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <b dir="ltr" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: "1 1 auto", minWidth: 0 }} title={f}>
              {f.split(/[/\\]/).slice(-2).join("/")}
            </b>
            <span className="pill" style={{ flex: "none" }}>{bps[f]?.length ?? 0}</span>
            <button onClick={() => clearFile(f)} title={`Clear breakpoints in ${f}`} style={{ flex: "none" }}>Clear</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {(bps[f] ?? []).map((ln) => (
              <span key={ln} className="pill" dir="ltr" style={{ cursor: "pointer", fontSize: 11 }}
                onClick={() => onJump(f, ln)} title={`${f}:${ln} — click to jump, ✕ to remove`}>
                ● {ln}
                <button style={{ marginInlineStart: 4 }} onClick={(e) => { e.stopPropagation(); remove(f, ln); }} title="Remove">✕</button>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
