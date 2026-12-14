import { useEffect, useMemo, useState } from "react";
import { api, type ExecSchema, type ProjectConfig } from "./api";
import { joinRoot } from "./paths";
import { SlidersHorizontal } from "lucide-react";
import { copyFallback } from "./dialog";

// Env matrix: variable sets + env presets from easyrf config, next to the
// execution schema (every ${VAR} the project expects with its default).
// Copy a ready --variable CLI snippet or jump to the defining file.
export default function EnvPanel({ root, onJump }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const [cfg, setCfg] = useState<ProjectConfig | null>(null);
  const [schema, setSchema] = useState<ExecSchema | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState(false);

  async function load() {
    if (!root) return;
    setErr("");
    try {
      const [c, s] = await Promise.all([
        api.readProjectConfig(root),
        api.executionSchema(root).catch(() => null),
      ]);
      setCfg(c);
      setSchema(s);
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }
  useEffect(() => { void load(); }, [root]);

  const f = filter.trim().toLowerCase();
  const vars = useMemo(() => {
    const list = schema?.vars ?? [];
    return f ? list.filter((v) => `${v.name} ${v.default}`.toLowerCase().includes(f)) : list;
  }, [schema, f]);

  function cliSnippet(names: string[]): string {
    return names.map((n) => {
      const hit = (schema?.vars ?? []).find((v) => v.name === n);
      return `--variable ${n.replace(/[${}@&%{}]/g, "")}:${hit?.default ?? "VALUE"}`;
    }).join(" ");
  }
  function copySnippet() {
    const s = cliSnippet((schema?.vars ?? []).slice(0, 20).map((v) => v.name));
    try { void navigator.clipboard.writeText(s).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }
    catch { void copyFallback(s).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }
  }

  if (!root) return <div className="muted">Open a project to inspect environments.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  const sets = cfg?.easyrf?.variable_sets ?? [];
  const envs = cfg?.easyrf?.envs ?? [];

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <SlidersHorizontal size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter ${VAR}…" style={{ flex: "0 1 150px", minWidth: 0, maxWidth: "100%" }} />
        <span className="muted" style={{ fontSize: 12 }}>{sets.length} sets · {envs.length} envs · {schema?.vars?.length ?? 0} vars</span>
        <span style={{ flex: 1 }} />
        <button onClick={copySnippet} title="Copy --variable args for the first 20 schema vars">{copied ? "Copied " : "⧉ CLI"}</button>
        <button onClick={() => void load()} title="Refresh">↻</button>
      </div>
      {!!sets.length && (
        <div className="panel-card">
          <b style={{ fontSize: 12 }}>Variable sets</b>
          {sets.map((s) => (
            <div key={s.name} className="git-row" style={{ fontSize: 12 }}>
              <span className="pill">{s.name}</span>
              <span className="muted" dir="ltr" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.vars.slice(0, 4).join(" · ")}{s.vars.length > 4 ? ` +${s.vars.length - 4}` : ""}</span>
            </div>
          ))}
        </div>
      )}
      {!!envs.length && (
        <div className="panel-card">
          <b style={{ fontSize: 12 }}>Environments</b>
          {envs.map((e) => (
            <div key={e.name} className="git-row" style={{ fontSize: 12 }}>
              <span className="pill">{e.name}</span>
              <span className="muted" dir="ltr" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {(e.suites ?? []).slice(0, 2).join(", ") || "suites"} · {(e.include_tags ?? []).join(", ") || "all tags"} · ×{e.parallel || 1}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="panel-card">
        <b style={{ fontSize: 12 }}>Expected variables ({vars.length})</b>
        {!vars.length && <div className="muted" style={{ fontSize: 12 }}>No schema vars detected.</div>}
        {vars.slice(0, 200).map((v, i) => (
          <div key={`${v.name}${i}`} className="git-row" style={{ fontSize: 12, alignItems: "center" }}>
            <b dir="ltr" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={v.name}>{v.name}</b>
            <span className="muted" dir="ltr" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: "1 1 auto", minWidth: 0 }}>= {v.default || "(empty)"}</span>
            <button onClick={() => onJump(joinRoot(root, schema?.path ?? ""), v.line)} title={`${schema?.path}:${v.line}`}>⌖</button>
          </div>
        ))}
      </div>
    </div>
  );
}
