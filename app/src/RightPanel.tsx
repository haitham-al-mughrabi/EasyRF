import { useMemo, useRef, useState } from "react";
import type { KwDef, VarDef } from "./api";
import { useT } from "./i18n";
import { Check, Copy, Crosshair, FileText, Folder, Package, Plus, RotateCw, Search, Wrench, X } from "lucide-react";
import { resolveRooted } from "./paths";
import { copyFallback } from "./dialog";
import { beginPanelDrag, consumePanelDrop, endPanelDrag } from "./panelDrop";

type DirNode = { name: string; path: string; dirs: DirNode[]; files: FileNode[] };
type Item = { label: string; sub?: string; line: number; args?: string[]; doc?: string; value?: string };
type FileNode = { name: string; path: string; items: Item[] };

function buildTree(entries: { label: string; sub?: string; line: number; args?: string[]; doc?: string; value?: string; source: string }[]): DirNode {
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
    f.items.push({ label: e.label, sub: e.sub, line: e.line, args: e.args, doc: e.doc, value: e.value });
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

function dropText(kind: "kw" | "var", label: string, args?: string[]) {
  return kind === "kw" && args?.length ? `${label}    ${args.join("    ")}` : label;
}

function Row({ label, sub, line, kind, args, doc, value, imported, selected, src, onSelect, onInsert, onGoto, onUsages, onRename }: {
  label: string; sub?: string; line: number; kind: "kw" | "var"; args?: string[]; doc?: string; value?: string; imported?: boolean; selected?: boolean; src?: string;
  onSelect: () => void; onInsert: (text: string) => void; onGoto: () => void; onUsages?: () => void; onRename?: () => void;
}) {
  const { t } = useT();
  // Dropping a keyword inserts its argument placeholders too, so the call is
  // immediately runnable: `Login With Credentials    ${username}    ${password}`.
  const insertText = dropText(kind, label, args);
  const docLine = doc ? doc.split("\n").map((s) => s.trim()).find((s) => s.length > 0) ?? "" : "";
  return (
    <div className={`kvrow${selected ? " picked" : ""}`} draggable
      onDragStart={(e) => {
        // Real payload so the editor drop lands exactly (plus a marker type
        // so foreign drags keep native behavior). beginPanelDrag also mutes
        // held keys until drop/dragend so typing can't leak into the buffer.
        try {
          e.dataTransfer.setData("text/plain", insertText);
          e.dataTransfer.setData("application/x-easyrf-insert", insertText);
          e.dataTransfer.effectAllowed = "copy";
        } catch { /* ignore */ }
        beginPanelDrag(insertText);
      }}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onDragEnd={() => {
        // Editor already inserted at the drop cursor → skip the fallback.
        // Otherwise append at end of file so the drop is never lost.
        if (!consumePanelDrop(insertText)) onInsert(insertText);
        endPanelDrag();
      }}
      title={sub ? `${sub} (line ${line}) — ${t("tip.rowInsert")}` : `line ${line} — ${t("tip.rowInsert")}`}
      style={{ cursor: "pointer" }}>
      <span className="kv-ic" aria-hidden>{kind === "kw" ? <Wrench size={12} /> : <Package size={12} />}</span>
      <span className="kv-label">
        <b dir="auto">{label}</b>
        {src
          ? <span className="kv-src" dir="auto">{src}</span>
          : kind === "var" && value
            ? <span className="kv-value" dir="auto" title={value}>{value}</span>
            : kind === "kw" && docLine
              ? <span className="kv-docline" dir="auto" title={doc}>{docLine}</span>
              : null}
      </span>
      {kind === "kw" && !!args?.length && <span className="kv-args" title={(args ?? []).join("    ")}>{args.length}</span>}
      {imported && <span className="kv-imported" title={t("side.importedBadge")}><Check size={11} aria-hidden /></span>}
      <span className="kv-row-actions" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => onInsert(insertText)} title={t("tip.rowInsert")} aria-label={t("snippets.insert")}>
          <Plus size={13} aria-hidden />
        </button>
        <button onClick={() => onGoto()} title={t("common.jumpToDef")} aria-label={t("kw.goDef")}>
          <Crosshair size={13} aria-hidden />
        </button>
      </span>
    </div>
  );
}

type Sel = { kind: "kw" | "var"; label: string; sub?: string; line: number; args?: string[]; doc?: string; value?: string; source: string };

function FileTree({ node, depth, kind, importedSources, selected, onSelect, onInsert, onGoto, onUsages, onRename }: {
  node: DirNode; depth: number; kind: "kw" | "var"; importedSources: Set<string>; selected: Sel | null;
  onSelect: (s: Sel) => void;
  onInsert: (text: string, relSource: string) => void;
  onGoto: (absSource: string, line: number) => void;
  onUsages?: (name: string) => void;
  onRename?: (name: string) => void;
}) {
  return (
    <div className="kv-tree">
      {node.dirs.map((d) => (
        <details key={d.path} className="kv-dir" style={{ marginInlineStart: depth === 0 ? 0 : 10 }}>
          <summary className="tnode kv-sum" title={d.path}>
            <Folder size={13} aria-hidden /> <span className="kv-sum-name">{d.name}</span> <span className="kv-count">{countItems(d)}</span>
          </summary>
          <div className="kv-kids">
            <FileTree node={d} depth={depth + 1} kind={kind} importedSources={importedSources} selected={selected} onSelect={onSelect} onInsert={onInsert} onGoto={onGoto} onUsages={onUsages} onRename={onRename} />
          </div>
        </details>
      ))}
      {node.files.map((f) => (
        <details key={f.path} className="kv-dir" style={{ marginInlineStart: depth === 0 ? 0 : 10 }}>
          <summary className="tnode kv-sum" title={f.path}>
            <FileText size={13} aria-hidden /> <span className="kv-sum-name">{f.name}</span> <span className="kv-count">{f.items.length}</span>
          </summary>
          <div className="kv-items">
            {f.items.map((it, i) => (
              <Row key={`${it.label}${i}`} label={it.label} sub={it.sub} line={it.line} kind={kind} args={it.args} doc={it.doc} value={it.value}
                imported={importedSources.has(f.path)}
                selected={!!selected && selected.label === it.label && selected.line === it.line && selected.source === f.path}
                onSelect={() => onSelect({ kind, label: it.label, sub: it.sub, line: it.line, args: it.args, doc: it.doc, value: it.value, source: f.path })}
                onInsert={(text) => onInsert(text, f.path)} onGoto={() => onGoto(f.path, it.line)}
                onUsages={onUsages ? () => onUsages(it.label) : undefined}
                onRename={onRename ? () => onRename(it.label) : undefined} />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

export default function RightPanel({ projectRoot, index, importedSources, onReload, onInsert, onGoto, onUsages, onRename, onRenameVar }: {
  projectRoot: string;
  index: { keywords: KwDef[]; variables: VarDef[] } | null;
  importedSources: string[];
  onReload: () => void;
  onInsert: (text: string, source?: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onUsages: (name: string) => void;
  onRename: (name: string) => void;
  onRenameVar?: (name: string) => void;
}) {
  const { t } = useT();
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Sel | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  async function copyText(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try { await copyFallback(text); } catch { /* ignore */ }
    }
    setCopied(what);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1400);
  }
  const imported = useMemo(() => new Set((importedSources ?? []).map((s) => s.replace(/\\/g, "/"))), [importedSources]);
  const loaded = index !== null;
  const kws = index?.keywords ?? [];
  const vars = index?.variables ?? [];

  // Backend sources are root-relative; make them absolute for open/import.
  const abs = (source: string) => resolveRooted(projectRoot, source);
  const insert = (text: string, relSource: string) => onInsert(text, abs(relSource));
  const goto = (relSource: string, line: number) => onGoto(abs(relSource), line);

  const kwTree = useMemo(() => buildTree(kws.map((k) => ({ label: k.name, sub: k.docType, line: k.line, args: k.args, doc: k.doc, source: k.source }))), [kws]);
  const varTree = useMemo(() => buildTree(vars.map((v) => ({ label: v.name, line: v.line, value: v.value, source: v.source }))), [vars]);

  const f = filter.toLowerCase();
  const flatKw = f ? kws.filter((k) => k.name.toLowerCase().includes(f)).slice(0, 200) : [];
  const flatVars = f ? vars.filter((v) => v.name.toLowerCase().includes(f)).slice(0, 200) : [];
  const selImported = selected ? imported.has(selected.source.replace(/\\/g, "/")) : false;
  const selInsertText = selected ? dropText(selected.kind, selected.label, selected.args) : "";

  return (
    <div className="panel kv-panel">
      <div className="panel-card kv-head">
        <div className="kv-tabs" role="tablist" aria-label={t("side.keywordsVars")}>
          <button role="tab" aria-selected={tab === "kw"} className={tab === "kw" ? "on" : ""} onClick={() => setTab("kw")} title={t("side.keywords")}>
            <Wrench size={13} aria-hidden /><span>{t("side.keywords")}</span><span className="kv-count">{loaded ? kws.length : "…"}</span>
          </button>
          <button role="tab" aria-selected={tab === "vars"} className={tab === "vars" ? "on" : ""} onClick={() => setTab("vars")} title={t("side.variables")}>
            <Package size={13} aria-hidden /><span>{t("side.variables")}</span><span className="kv-count">{loaded ? vars.length : "…"}</span>
          </button>
        </div>
        <button className="kv-refresh" onClick={onReload} disabled={!projectRoot} title={t("common.refresh")} aria-label={t("common.refresh")}>
          <RotateCw size={14} aria-hidden />
        </button>
      </div>
      <div className="kv-search">
        <Search size={14} aria-hidden />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("side.filter")} aria-label={t("side.filter")} />
        {!!filter && (
          <button className="kv-clear" onClick={() => setFilter("")} title={t("common.clear")} aria-label={t("common.clear")}>
            <X size={13} aria-hidden />
          </button>
        )}
      </div>
      <div className="kv-hint">{t("side.hint")}</div>
      {!loaded && (
        <div className="kv-empty">
          <span className="kv-empty-ic" aria-hidden><Package size={20} /></span>
          <span>{t("side.openProject")} {projectRoot || ""}.</span>
        </div>
      )}
      {loaded && (
      <div className="panel-card kv-body">
      <div className="kv-list">
      {!f && tab === "kw" && (kws.length > 0 ? (
        <FileTree node={kwTree} depth={0} kind="kw" importedSources={imported} selected={selected} onSelect={setSelected} onInsert={insert} onGoto={goto} onUsages={onUsages} onRename={onRename} />
      ) : (
        <div className="kv-empty"><span className="kv-empty-ic" aria-hidden><Wrench size={20} /></span><span>{t("side.emptyKw")}</span></div>
      ))}
      {!f && tab === "vars" && (vars.length > 0 ? (
        <FileTree node={varTree} depth={0} kind="var" importedSources={imported} selected={selected} onSelect={setSelected} onInsert={insert} onGoto={goto} onUsages={onUsages} onRename={onRenameVar} />
      ) : (
        <div className="kv-empty"><span className="kv-empty-ic" aria-hidden><Package size={20} /></span><span>{t("side.emptyVars")}</span></div>
      ))}
      {!!f && tab === "kw" && (flatKw.length > 0 ? flatKw.map((k, i) => (
        <Row key={`${k.source}${k.name}${i}`} label={k.name} sub={k.docType} line={k.line} kind="kw" args={k.args} doc={k.doc} imported={imported.has(k.source.replace(/\\/g, "/"))}
          src={k.source.split("/").slice(-1)[0]}
          selected={!!selected && selected.label === k.name && selected.line === k.line && selected.source === k.source}
          onSelect={() => setSelected({ kind: "kw", label: k.name, sub: k.docType, line: k.line, args: k.args, doc: k.doc, source: k.source })}
          onInsert={(text) => insert(text, k.source)} onGoto={() => goto(k.source, k.line)} onUsages={() => onUsages(k.name)} onRename={() => onRename(k.name)} />
      )) : (
        <div className="kv-empty"><span className="kv-empty-ic" aria-hidden><Search size={20} /></span><span>{t("side.noMatch", { q: filter })}</span></div>
      ))}
      {!!f && tab === "vars" && (flatVars.length > 0 ? flatVars.map((v, i) => (
        <Row key={`${v.source}${v.name}${i}`} label={v.name} line={v.line} kind="var" value={v.value} imported={imported.has(v.source.replace(/\\/g, "/"))}
          selected={!!selected && selected.label === v.name && selected.line === v.line && selected.source === v.source}
          onSelect={() => setSelected({ kind: "var", label: v.name, line: v.line, value: v.value, source: v.source })}
          onInsert={(text) => insert(text, v.source)} onGoto={() => goto(v.source, v.line)} onUsages={() => onUsages(v.name)} onRename={onRenameVar ? () => onRenameVar(v.name) : undefined} />
      )) : (
        <div className="kv-empty"><span className="kv-empty-ic" aria-hidden><Search size={20} /></span><span>{t("side.noMatch", { q: filter })}</span></div>
      ))}
      </div>
      </div>
      )}
      {loaded && selected && (
        <div className="panel-card kv-detail">
          <div className="kv-detail-head">
            <span className="kv-ic lg" aria-hidden>{selected.kind === "kw" ? <Wrench size={13} /> : <Package size={13} />}</span>
            <div className="kv-detail-meta">
              <b dir="auto" title={selected.label}>{selected.label}</b>
              <span className="kv-src" dir="ltr" title={`${selected.source}:${selected.line}`}>
                {selected.sub ? `${selected.sub} · ` : ""}{selected.source.split("/").slice(-1)[0]}:{selected.line}
              </span>
            </div>
            {selImported && <span className="kv-imported" title={t("side.importedBadge")}><Check size={11} aria-hidden /></span>}
          </div>
          {selected.kind === "kw" && !!selected.args?.length && (
            <div className="kv-argchips" dir="ltr" title={(selected.args ?? []).join("    ")}>
              {selected.args.map((a, i) => <code key={i}>{a}</code>)}
            </div>
          )}
          {selected.kind === "kw" && !!selected.doc?.trim() && (
            <div className="kv-docblock">
              <div className="kv-dochead">{t("side.doc")}</div>
              <pre dir="auto">{selected.doc.trim()}</pre>
            </div>
          )}
          {selected.kind === "var" && selected.value !== undefined && (
            <div className="kv-docblock">
              <div className="kv-dochead">{t("side.value")}</div>
              <pre dir="auto">{selected.value}</pre>
            </div>
          )}
          <div className="kv-detail-actions">
            <button className="primary kv-insert" onClick={() => insert(selInsertText, selected.source)} title={t("tip.rowInsert")}>+ {t("snippets.insert")}</button>
            <button onClick={() => goto(selected.source, selected.line)} title={t("common.jumpToDef")}><Crosshair size={14} aria-hidden /><span>{t("kw.goDef")}</span></button>
            <button onClick={() => onUsages(selected.label)} title={t("common.findUsages")}><Search size={14} aria-hidden /><span>{t("kw.findUses")}</span></button>
            {(selected.kind === "kw" ? onRename : onRenameVar) && (
              <button onClick={() => (selected.kind === "kw" ? onRename : onRenameVar!)(selected.label)} title={t("common.renameAcross")}>✎ <span>{t("kw.renameKw")}</span></button>
            )}
          </div>
          <div className="kv-detail-actions secondary">
            <button onClick={() => void copyText(selected.label, "name")} title={t("side.copyName")}>
              <Copy size={13} aria-hidden /><span>{t("side.copyName")}</span>
            </button>
            {selected.kind === "kw" && !!selected.args?.length && (
              <button onClick={() => void copyText(selInsertText, "call")} title={t("side.copyCall")}>
                <Copy size={13} aria-hidden /><span>{t("side.copyCall")}</span>
              </button>
            )}
            {selected.kind === "var" && selected.value !== undefined && (
              <button onClick={() => void copyText(selected.value ?? "", "value")} title={t("side.copyValue")}>
                <Copy size={13} aria-hidden /><span>{t("side.copyValue")}</span>
              </button>
            )}
            <button onClick={() => void copyText(`${selected.source}:${selected.line}`, "path")} title={t("side.copyPath")}>
              <Copy size={13} aria-hidden /><span>{t("side.copyPath")}</span>
            </button>
            {copied && <span className="kv-copied" role="status">✓ {t("side.copied")}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
