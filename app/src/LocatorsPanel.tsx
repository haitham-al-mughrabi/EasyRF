import { useEffect, useMemo, useState } from "react";
import { api, type VarDef } from "./api";
import { joinRoot } from "./paths";
import { Crosshair } from "lucide-react";

// Locators repository: every variable defined under POM/Locators (or any
// *locator* file), with a strategy guess + basic health check. Insert into
// the editor, jump to definition, or copy for Browser keywords.
export default function LocatorsPanel({ root, onJump, onInsert }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onInsert: (text: string) => void;
}) {
  const [vars, setVars] = useState<VarDef[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [onlyBad, setOnlyBad] = useState(false);

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.indexWorkspace(root)
      .then((idx) => setVars(idx.variables ?? []))
      .catch((e) => setErr(String(e)));
  }, [root]);

  function strategyOf(v: string): string {
    const s = v.trim().toLowerCase();
    if (s.startsWith("xpath=") || s.startsWith("//") || s.startsWith("(")) return "xpath";
    if (s.startsWith("css=") || s.startsWith(".") || s.startsWith("#")) return "css";
    if (s.startsWith("id=") || s.startsWith("name=")) return s.slice(0, s.indexOf("="));
    if (s.startsWith("text=") || s.startsWith("role=") || s.startsWith("test-id=") || s.startsWith("data-testid")) return "role/text";
    return "other";
  }
  function problemOf(v: string): string {
    const s = v.trim();
    if (!s) return "empty value";
    if (s.includes("  ")) return "double space — fragile";
    if (/^\/html\/body(\/\w+\[\d+\])+$/.test(s.toLowerCase())) return "absolute xpath — fragile";
    if (s.length > 220) return "very long — consider a shorter hook";
    return "";
  }

  const locs = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return vars
      .filter((v) => /locator/i.test(v.source))
      .map((v) => ({ ...v, strategy: strategyOf(v.value), problem: problemOf(v.value) }))
      .filter((v) => (!onlyBad || !!v.problem) && (!f || `${v.name} ${v.value} ${v.source}`.toLowerCase().includes(f)));
  }, [vars, filter, onlyBad]);
  const bad = useMemo(() => vars.filter((v) => /locator/i.test(v.source) && !!problemOf(v.value)).length, [vars]);

  if (!root) return <div className="muted">Open a project to browse locators.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <Crosshair size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter name / value / file…" style={{ width: 180 }} />
        <label className="muted" style={{ fontSize: 12 }}>
          <input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} /> fragile only{bad ? ` (${bad})` : ""}
        </label>
        <span style={{ flex: 1 }} />
        <button onClick={() => { if (root) api.indexWorkspace(root).then((idx) => setVars(idx.variables ?? [])).catch((e) => setErr(String(e))); }} title="Refresh">↻</button>
      </div>
      {!locs.length && <div className="muted">No locators match. Variables under <span dir="ltr">POM/Locators</span> appear here automatically.</div>}
      {locs.slice(0, 300).map((v, i) => (
        <div key={`${v.source}${v.name}${i}`} className="panel-card">
          <div className="row" style={{ alignItems: "center" }}>
            <b dir="auto" style={{ fontSize: 12, overflowWrap: "anywhere" }}>{v.name}</b>
            <span className="pill" title="Guessed strategy">{v.strategy}</span>
            {v.problem && <span className="pill" style={{ background: "var(--yellow-soft)", color: "var(--yellow)" }} title={v.problem}>⚠ fragile</span>}
            <span style={{ flex: 1 }} />
            <button onClick={() => onInsert(v.name)} title="Insert variable into editor">+ Insert</button>
            <button onClick={() => onJump(joinRoot(root, v.source), v.line)} title={`${v.source}:${v.line}`}>⌖</button>
          </div>
          <div className="src" dir="ltr" title={v.value || "(empty)"} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {v.value || "(empty)"}
          </div>
          <div className="muted" dir="ltr" style={{ fontSize: 11 }}>{v.source}:{v.line}</div>
        </div>
      ))}
    </div>
  );
}
