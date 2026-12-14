import { useEffect, useMemo, useState } from "react";
import { api, type KwDef } from "./api";
import { joinRoot } from "./paths";
import { Network } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

// Layer taxonomy mirrors the backend classifier 1:1
// (crates/easyrf-core/src/layers.rs :: classify): lowercase the path,
// match most-specific POM bucket first, then Tests / Libraries /
// Resources / Utilities. Anything else is genuinely unclassified.
function layerOf(source: string): string {
  const p = source.replace(/\\/g, "/").toLowerCase();
  if (p.includes("pom/keywords/ui/generic")) return "UI · Generic";
  if (p.includes("pom/keywords/ui/pages")) return "UI · Pages";
  if (p.includes("pom/keywords/ui/modules")) return "UI · Modules";
  if (p.includes("pom/keywords/api/calls")) return "API · Calls";
  if (p.includes("pom/keywords/api/actions")) return "API · Actions";
  if (p.includes("pom/keywords/db")) {
    if (p.includes("command")) return "DB · Cmd";
    if (p.includes("action")) return "DB · Act";
    return "DB";
  }
  if (p.includes("pom/locators")) return "Locators";
  if (p.includes("tests/") || (p.endsWith(".robot") && p.includes("tests"))) return "Tests";
  if (p.includes("libraries/")) return "Libraries";
  if (p.includes("utilities/") && !p.includes("resources/")) return "Utilities";
  if (p.includes("resources/")) return "Resources";
  if (p.endsWith(".robot")) return "Tests";
  if (p.endsWith(".py")) return "Python";
  return "Other";
}

const LAYER_COLORS: Record<string, string> = {
  "UI · Generic": "var(--accent)",
  "UI · Pages": "var(--green)",
  "UI · Modules": "var(--yellow)",
  "API · Calls": "var(--purple)",
  "API · Actions": "#ff8fb3",
  "DB": "#38b8f8",
  "DB · Cmd": "#38b8f8",
  "DB · Act": "#22d3ee",
  "Locators": "#a78bfa",
  "Libraries": "#fb923c",
  "Resources": "#94a3b8",
  "Utilities": "#64748b",
  "Tests": "#2dd4bf",
  "Python": "#3776ab",
  "Other": "var(--faint)",
};

function LayerPill({ layer }: { layer: string }) {
  const c = LAYER_COLORS[layer] ?? "var(--faint)";
  return (
    <span className="pill" title={`Layer: ${layer}`} style={{ flex: "none", borderInlineStart: `3px solid ${c}` }}>
      {layer}
    </span>
  );
}

// Graph: for the selected keyword — its layer, what it calls (outgoing,
// matched client-side against the index) and who calls it (incoming via
// find_usages). Double-click any node to jump. List view groups by layer
// and filters by layer + text.
export default function GraphPanel({ root, index, onJump, onUsages }: {
  root: string;
  index: { keywords: KwDef[]; variables: { name: string; source: string; line: number; value: string }[] } | null;
  onJump: (absPath: string, line: number) => void;
  onUsages: (name: string) => void;
}) {
  const [sel, setSel] = useState("");
  const [filter, setFilter] = useState("");
  const [layerFilter, setLayerFilter] = useState("all");
  const [incoming, setIncoming] = useState<{ file: string; line: number; preview: string }[]>([]);
  const [block, setBlock] = useState<string | null>(null);

  const kws = index?.keywords ?? [];
  const layers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const k of kws) counts.set(layerOf(k.source), (counts.get(layerOf(k.source)) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [kws]);

  const f = filter.trim().toLowerCase();
  const shown = useMemo(() => {
    const list = kws.filter((k) => (layerFilter === "all" || layerOf(k.source) === layerFilter));
    const hit = f ? list.filter((k) => k.name.toLowerCase().includes(f) || k.source.toLowerCase().includes(f)) : list;
    return hit.slice(0, 300);
  }, [kws, f, layerFilter]);

  const current = kws.find((k) => k.name === sel) ?? null;

  useEffect(() => {
    if (!root || !current) { setIncoming([]); setBlock(null); return; }
    let alive = true;
    api.findUsages(root, current.name).then((r) => { if (alive) setIncoming(r ?? []); }).catch(() => { /* ignore */ });
    api.getKeywordBlock(joinRoot(root, current.source), current.name)
      .then((b) => { if (alive) setBlock(b); })
      .catch(() => { if (alive) setBlock(null); });
    return () => { alive = false; };
  }, [root, current]);

  const outgoing = useMemo(() => {
    if (!block || !current) return [];
    const low = block.toLowerCase();
    return kws
      .filter((k) => k.name !== current.name && k.name.length > 2 && low.includes(k.name.toLowerCase()))
      .slice(0, 30);
  }, [block, current, kws]);

  if (!root) return <div className="muted">Open a project to explore the call graph.</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Network size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter keyword / file…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <select value={layerFilter} onChange={(e) => setLayerFilter(e.target.value)} title="Filter by layer" style={{ fontSize: 12, maxWidth: 140 }}>
          <option value="all">All layers ({kws.length})</option>
          {layers.map(([l, n]) => <option key={l} value={l}>{l} ({n})</option>)}
        </select>
      </div>
      {!current ? (
        <>
          {!shown.length && <PanelEmpty id="graph" title={`No keywords match${!kws.length ? " — open a project to index keywords" : ""}.`} />}
          {shown.map((k) => (
            <div key={`${k.source}${k.name}`} className="git-row" style={{ alignItems: "center" }}>
              <LayerPill layer={layerOf(k.source)} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="git-path" dir="auto" style={{ cursor: "pointer", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                  onClick={() => setSel(k.name)} title={`${k.source}:${k.line} — click to inspect, double-click to open`}>
                  {k.name}
                </span>
                <span className="muted" dir="ltr" style={{ fontSize: 10, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                  onDoubleClick={() => onJump(joinRoot(root, k.source), k.line)} title={`${k.source}:${k.line} — double-click to open`}>
                  {k.source.split("/").slice(-1)[0]}:{k.line}
                </span>
              </span>
            </div>
          ))}
          {kws.length > shown.length && <div className="muted" style={{ fontSize: 11 }}>Showing {shown.length} of {kws.length} — narrow the filter.</div>}
        </>
      ) : (
        <div className="panel-card">
          <div className="row wrap" style={{ alignItems: "center" }}>
            <button onClick={() => setSel("")} title="Back to list">←</button>
            <b dir="auto" style={{ overflowWrap: "anywhere" }}>{current.name}</b>
            <LayerPill layer={layerOf(current.source)} />
            <span style={{ flex: 1 }} />
            <button onClick={() => onJump(joinRoot(root, current.source), current.line)} title="Jump to definition">⌖</button>
            <button onClick={() => onUsages(current.name)} title="Project-wide usages">⌕</button>
          </div>
          <div className="cols-2" style={{ marginTop: 8 }}>
            <div>
              <b style={{ fontSize: 12 }}>↓ Calls ({outgoing.length})</b>
              {!outgoing.length && <div className="muted" style={{ fontSize: 12 }}>{block == null ? "Loading…" : "No detected calls."}</div>}
              {outgoing.map((k) => (
                <div key={k.name} className="git-row" style={{ alignItems: "center" }}>
                  <LayerPill layer={layerOf(k.source)} />
                  <span className="git-path" dir="auto" style={{ cursor: "pointer", fontSize: 12 }}
                    onClick={() => setSel(k.name)} title={`${k.source}:${k.line}`}>{k.name}</span>
                </div>
              ))}
            </div>
            <div>
              <b style={{ fontSize: 12 }}>↑ Called by ({incoming.length})</b>
              {!incoming.length && <div className="muted" style={{ fontSize: 12 }}>No callers found.</div>}
              {incoming.slice(0, 40).map((h, i) => (
                <div key={`${h.file}${h.line}${i}`} className="git-row">
                  <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 12 }}
                    onClick={() => onJump(joinRoot(root, h.file), h.line)} title={h.preview}>
                    {h.file.split("/").slice(-1)[0]}:{h.line}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
