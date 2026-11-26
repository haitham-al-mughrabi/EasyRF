import { useState } from "react";
import { api } from "./api";

// Right panel: real Keywords + Variables index from Rust (index_workspace).
// Drag a row into the editor: keyword name inserted, import auto-added from root.
export default function RightPanel({ projectRoot, onInsert }: { projectRoot: string; onInsert: (text: string, source?: string, hint?: string) => void }) {
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [filter, setFilter] = useState("");
  const [kws, setKws] = useState<{ name: string; source: string; docType?: string }[]>([]);
  const [vars, setVars] = useState<{ name: string; source: string }[]>([]);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    if (!projectRoot) return;
    const idx = await api.indexWorkspace(projectRoot);
    setKws(idx.keywords);
    setVars(idx.variables);
    setLoaded(true);
  }

  const f = filter.toLowerCase();
  const shownKw = kws.filter((k) => !f || k.name.toLowerCase().includes(f)).slice(0, 400);
  const shownVars = vars.filter((v) => !f || v.name.toLowerCase().includes(f)).slice(0, 400);

  return (
    <div style={{ padding: 8 }}>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <button onClick={() => setTab("kw")} style={{ fontWeight: tab === "kw" ? "bold" : undefined }}>Keywords{loaded ? ` (${kws.length})` : ""}</button>
        <button onClick={() => setTab("vars")} style={{ fontWeight: tab === "vars" ? "bold" : undefined }}>Variables{loaded ? ` (${vars.length})` : ""}</button>
        <button onClick={load} disabled={!projectRoot} title="Scan workspace">↻</button>
      </div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="filter…" style={{ width: "100%", margin: "4px 0" }} />
      <div style={{ fontSize: 11, color: "#666", marginBottom: 4 }}>
        Drag into editor. Import auto-added from root (Resource/Variables/Library).
      </div>
      {!loaded && <div style={{ fontSize: 12, color: "#999" }}>Press ↻ to index {projectRoot || "a project"}.</div>}
      {tab === "kw" && shownKw.map((k, i) => (
        <div
          key={`${k.source}${k.name}${i}`}
          draggable
          onDragEnd={() => onInsert(k.name, `${projectRoot}/${k.source}`.replace(/\/\//g, "/"))}
          style={{ cursor: "grab", padding: "2px 4px", borderBottom: "1px solid #eee", fontSize: 12 }}
          title={`${k.source}${k.docType ? ` — ${k.docType}` : ""}`}
        >
          🔧 {k.name}
          <div style={{ fontSize: 10, color: "#999" }}>{k.source}</div>
        </div>
      ))}
      {tab === "vars" && shownVars.map((v, i) => (
        <div
          key={`${v.source}${v.name}${i}`}
          draggable
          onDragEnd={() => onInsert(v.name, `${projectRoot}/${v.source}`.replace(/\/\//g, "/"))}
          style={{ cursor: "grab", padding: "2px 4px", borderBottom: "1px solid #eee", fontSize: 12 }}
          title={v.source}
        >
          📦 {v.name}
          <div style={{ fontSize: 10, color: "#999" }}>{v.source}</div>
        </div>
      ))}
    </div>
  );
}
