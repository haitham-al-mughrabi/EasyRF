import { useState } from "react";
import { api } from "./api";

export default function SearchPanel({ root, onJump }: { root: string; onJump: (file: string, line: number) => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ file: string; line: number; preview: string }[]>([]);
  const [busy, setBusy] = useState(false);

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

  return (
    <div>
      <div className="row">
        <input
          value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") run(); }}
          placeholder="Search all .resource / .robot / .py files…"
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }}
        />
        <button className="primary" onClick={() => run()} disabled={!root || busy}>{busy ? "…" : "Search"}</button>
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", margin: "4px 0" }}>{hits.length ? `${hits.length} hits (click to jump)` : "Enter to search the whole project."}</div>
      {hits.map((h, i) => (
        <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => onJump(h.file, h.line)} title={`${h.file}:${h.line}`}>
          <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
          <div className="src">{h.file.replace(root, "").replace(/^[/\\]/, "")}:{h.line}</div>
        </div>
      ))}
    </div>
  );
}
