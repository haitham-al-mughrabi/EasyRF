import { useMemo, useState } from "react";
import type { KwDef, VarDef } from "./api";
import { useT } from "./i18n";

type DirNode = { name: string; path: string; dirs: DirNode[]; files: FileNode[] };
type Item = { label: string; sub?: string; line: number };
type FileNode = { name: string; path: string; items: Item[] };

function buildTree(entries: { label: string; sub?: string; line: number; source: string }[]): DirNode {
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
    f.items.push({ label: e.label, sub: e.sub, line: e.line });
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

function Row({ label, sub, line, kind, imported, onInsert, onGoto, onUsages, onRename }: {
  label: string; sub?: string; line: number; kind: "kw" | "var"; imported?: boolean;
  onInsert: () => void; onGoto: () => void; onUsages?: () => void; onRename?: () => void;
}) {
  const { t } = useT();
  return (
    <div className="kwrow" draggable onDragEnd={onInsert} title={sub ? `${sub} (line ${line}) — drag to insert, ⌖ jump, ⌕ usages` : `line ${line} — drag to insert, ⌖ jump, ⌕ usages`}>
      <span onClick={onGoto} style={{ cursor: "pointer" }} title="Jump to definition">⌖</span>
      {onUsages && <span onClick={onUsages} style={{ cursor: "pointer" }} title="Find usages across the project"> ⌕</span>}
      {onRename && kind === "kw" && <span onClick={onRename} style={{ cursor: "pointer" }} title="Rename across the project"> ✎</span>}
      {kind === "kw" ? " 🔧 " : " 📦 "}{label}
      {imported && <span className="pill" title={t("side.importedBadge")}>✓</span>}
      {sub && <div className="src">{sub} · :{line}</div>}
      {!sub && <div className="src">:{line}</div>}
    </div>
  );
}

function FileTree({ node, depth, kind, importedSources, onInsert, onGoto, onUsages, onRename }: {
  node: DirNode; depth: number; kind: "kw" | "var"; importedSources: Set<string>;
  onInsert: (text: string, absSource: string) => void;
  onGoto: (absSource: string, line: number) => void;
  onUsages?: (name: string) => void;
  onRename?: (name: string) => void;
}) {
  return (
    <>
      {node.dirs.map((d) => (
        <details key={d.path} style={{ marginInlineStart: depth === 0 ? 0 : 10 }}>
          <summary className="tnode" title={d.path}>
            📁 {d.name} <span style={{ color: "var(--muted)" }}>({countItems(d)})</span>
          </summary>
          <div style={{ borderInlineStart: "1px solid var(--border)", paddingInlineStart: 4 }}>
            <FileTree node={d} depth={depth + 1} kind={kind} importedSources={importedSources} onInsert={onInsert} onGoto={onGoto} onUsages={onUsages} onRename={onRename} />
          </div>
        </details>
      ))}
      {node.files.map((f) => (
        <details key={f.path} style={{ marginInlineStart: depth === 0 ? 0 : 10 }}>
          <summary className="tnode" title={f.path}>
            📄 {f.name} <span style={{ color: "var(--muted)" }}>({f.items.length})</span>
          </summary>
          <div style={{ borderInlineStart: "1px solid var(--border)", paddingInlineStart: 4 }}>
            {f.items.map((it, i) => (
              <Row key={`${it.label}${i}`} label={it.label} sub={it.sub} line={it.line} kind={kind}
                imported={importedSources.has(f.path)} onInsert={() => onInsert(it.label, f.path)} onGoto={() => onGoto(f.path, it.line)}
                onUsages={onUsages ? () => onUsages(it.label) : undefined}
                onRename={onRename ? () => onRename(it.label) : undefined} />
            ))}
          </div>
        </details>
      ))}
    </>
  );
}

export default function RightPanel({ projectRoot, index, importedSources, onReload, onInsert, onGoto, onUsages, onRename }: {
  projectRoot: string;
  index: { keywords: KwDef[]; variables: VarDef[] } | null;
  importedSources: string[];
  onReload: () => void;
  onInsert: (text: string, source?: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onUsages: (name: string) => void;
  onRename: (name: string) => void;
}) {
  const { t } = useT();
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [filter, setFilter] = useState("");
  const imported = useMemo(() => new Set((importedSources ?? []).map((s) => s.replace(/\\/g, "/"))), [importedSources]);
  const loaded = index !== null;
  const kws = index?.keywords ?? [];
  const vars = index?.variables ?? [];

  // Backend sources are root-relative; make them absolute for open/import.
  const abs = (source: string) => {
    const s = source.replace(/\\/g, "/");
    if (s.startsWith("/")) return s;
    return `${projectRoot.replace(/\/$/, "")}/${s}`;
  };
  const insert = (text: string, relSource: string) => onInsert(text, abs(relSource));
  const goto = (relSource: string, line: number) => onGoto(abs(relSource), line);

  const kwTree = useMemo(() => buildTree(kws.map((k) => ({ label: k.name, sub: k.docType, line: k.line, source: k.source }))), [kws]);
  const varTree = useMemo(() => buildTree(vars.map((v) => ({ label: v.name, line: v.line, source: v.source }))), [vars]);

  const f = filter.toLowerCase();
  const flatKw = f ? kws.filter((k) => k.name.toLowerCase().includes(f)).slice(0, 200) : [];
  const flatVars = f ? vars.filter((v) => v.name.toLowerCase().includes(f)).slice(0, 200) : [];

  return (
    <div style={{ padding: 8 }}>
      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <button onClick={() => setTab("kw")} style={{ fontWeight: tab === "kw" ? "bold" : undefined }}>{t("side.keywords")}{loaded ? ` (${kws.length})` : ""}</button>
        <button onClick={() => setTab("vars")} style={{ fontWeight: tab === "vars" ? "bold" : undefined }}>{t("side.variables")}{loaded ? ` (${vars.length})` : ""}</button>
        <button onClick={onReload} disabled={!projectRoot} title={t("common.refresh")}>↻</button>
      </div>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("side.filter")} style={{ width: "100%", margin: "4px 0" }} />
      <div className="muted" style={{ marginBottom: 4 }}>
        {t("side.hint")}
      </div>
      {!loaded && <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("side.openProject")} {projectRoot || ""}.</div>}
      {loaded && !f && tab === "kw" && <FileTree node={kwTree} depth={0} kind="kw" importedSources={imported} onInsert={insert} onGoto={goto} onUsages={onUsages} onRename={onRename} />}
      {loaded && !f && tab === "vars" && <FileTree node={varTree} depth={0} kind="var" importedSources={imported} onInsert={insert} onGoto={goto} />}
      {loaded && !!f && tab === "kw" && flatKw.map((k, i) => (
        <Row key={`${k.source}${k.name}${i}`} label={k.name} sub={k.docType} line={k.line} kind="kw" imported={imported.has(k.source.replace(/\\/g, "/"))}
          onInsert={() => insert(k.name, k.source)} onGoto={() => goto(k.source, k.line)} onUsages={() => onUsages(k.name)} onRename={() => onRename(k.name)} />
      ))}
      {loaded && !!f && tab === "vars" && flatVars.map((v, i) => (
        <Row key={`${v.source}${v.name}${i}`} label={v.name} line={v.line} kind="var" imported={imported.has(v.source.replace(/\\/g, "/"))}
          onInsert={() => insert(v.name, v.source)} onGoto={() => goto(v.source, v.line)} />
      ))}
    </div>
  );
}
