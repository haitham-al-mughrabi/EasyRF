import { useMemo, useState } from "react";
import { api } from "./api";

type Kw = { name: string; source: string; docType?: string };
type Vr = { name: string; source: string };

type DirNode = { name: string; path: string; dirs: DirNode[]; files: FileNode[] };
type FileNode = { name: string; path: string; items: { label: string; sub?: string }[] };

function buildTree(entries: { label: string; sub?: string; source: string }[]): DirNode {
  const root: DirNode = { name: "", path: "", dirs: [], files: [] };
  for (const e of entries) {
    const parts = e.source.split("/");
    const file = parts.pop() ?? e.source;
    let node = root;
    let prefix = "";
    for (const d of parts) {
      prefix = prefix ? `${prefix}/${d}` : d;
      let child = node.dirs.find((x) => x.name === d);
      if (!child) {
        child = { name: d, path: prefix, dirs: [], files: [] };
        node.dirs.push(child);
      }
      node = child;
    }
    let f = node.files.find((x) => x.name === file);
    if (!f) {
      f = { name: file, path: e.source, items: [] };
      node.files.push(f);
    }
    f.items.push({ label: e.label, sub: e.sub });
  }
  const sort = (n: DirNode) => {
    n.dirs.sort((a, b) => a.name.localeCompare(b.name));
    n.files.sort((a, b) => a.name.localeCompare(b.name));
    n.dirs.forEach(sort);
  };
  sort(root);
  return root;
}

function countItems(n: DirNode): number {
  return (
    n.files.reduce((s, f) => s + f.items.length, 0) +
    n.dirs.reduce((s, d) => s + countItems(d), 0)
  );
}

// Drag payload carries the real insert text + source for auto-import.
function Row({ label, sub, source, kind, onInsert }: {
  label: string; sub?: string; source: string; kind: "kw" | "var";
  onInsert: (text: string, source?: string) => void;
}) {
  return (
    <div
      className="kwrow"
      draggable
      onDragEnd={() => onInsert(label, source)}
      title={sub ? `${source} — ${sub}` : source}
    >
      {kind === "kw" ? "🔧 " : "📦 "}{label}
      {sub && <div className="src">{sub}</div>}
    </div>
  );
}

function FileTree({ node, depth, kind, onInsert }: {
  node: DirNode; depth: number; kind: "kw" | "var";
  onInsert: (text: string, source?: string) => void;
}) {
  return (
    <>
      {node.dirs.map((d) => (
        <details key={d.path} style={{ marginLeft: depth === 0 ? 0 : 10 }}>
          <summary className="tnode" title={d.path}>
            📁 {d.name} <span style={{ color: "var(--muted)" }}>({countItems(d)})</span>
          </summary>
          <div style={{ borderLeft: "1px solid var(--border)", paddingLeft: 4 }}>
            <FileTree node={d} depth={depth + 1} kind={kind} onInsert={onInsert} />
          </div>
        </details>
      ))}
      {node.files.map((f) => (
        <details key={f.path} style={{ marginLeft: depth === 0 ? 0 : 10 }}>
          <summary className="tnode" title={f.path}>
            📄 {f.name} <span style={{ color: "var(--muted)" }}>({f.items.length})</span>
          </summary>
          <div style={{ borderLeft: "1px solid var(--border)", paddingLeft: 4 }}>
            {f.items.map((it, i) => (
              <Row key={`${it.label}${i}`} label={it.label} sub={it.sub} source={f.path} kind={kind} onInsert={onInsert} />
            ))}
          </div>
        </details>
      ))}
    </>
  );
}

export default function RightPanel({ projectRoot, onInsert }: { projectRoot: string; onInsert: (text: string, source?: string) => void }) {
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [filter, setFilter] = useState("");
  const [kws, setKws] = useState<Kw[]>([]);
  const [vars, setVars] = useState<Vr[]>([]);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    if (!projectRoot) return;
    const idx = await api.indexWorkspace(projectRoot);
    setKws(idx.keywords);
    setVars(idx.variables);
    setLoaded(true);
  }

  // Root-relative source for display + absolute path for the backend import.
  const rel = (abs: string) => {
    const r = abs.replace(/\\/g, "/");
    const root = projectRoot.replace(/\\/g, "/").replace(/\/$/, "");
    return r.startsWith(root + "/") ? r.slice(root.length + 1) : r;
  };
  const abs = (source: string) => {
    const s = source.replace(/\\/g, "/");
    if (s.startsWith("/")) return s;
    return `${projectRoot.replace(/\/$/, "")}/${s}`;
  };

  const kwTree = useMemo(
    () => buildTree(kws.map((k) => ({ label: k.name, sub: k.docType, source: rel(k.source) }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kws]
  );
  const varTree = useMemo(
    () => buildTree(vars.map((v) => ({ label: v.name, source: rel(v.source) }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vars]
  );

  const f = filter.toLowerCase();
  const flatKw = f ? kws.filter((k) => k.name.toLowerCase().includes(f)).slice(0, 200) : [];
  const flatVars = f ? vars.filter((v) => v.name.toLowerCase().includes(f)).slice(0, 200) : [];
  const insert = (text: string, source?: string) => onInsert(text, source ? abs(source) : undefined);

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
      {!loaded && <div style={{ fontSize: 12, color: "var(--muted)" }}>Press ↻ to index {projectRoot || "a project"}.</div>}
      {loaded && !f && tab === "kw" && <FileTree node={kwTree} depth={0} kind="kw" onInsert={insert} />}
      {loaded && !f && tab === "vars" && <FileTree node={varTree} depth={0} kind="var" onInsert={insert} />}
      {loaded && !!f && tab === "kw" && flatKw.map((k, i) => (
        <Row key={`${k.source}${k.name}${i}`} label={k.name} sub={k.docType} source={k.source} kind="kw" onInsert={onInsert} />
      ))}
      {loaded && !!f && tab === "vars" && flatVars.map((v, i) => (
        <Row key={`${v.source}${v.name}${i}`} label={v.name} source={v.source} kind="var" onInsert={onInsert} />
      ))}
    </div>
  );
}
