import { useEffect, useMemo, useState } from "react";
import { api, type EasyrfConfig, type ProjectConfig } from "./api";

export function mergeVars(env: string, setVars: string[]): string[] {
  const base = [`DEVELOPMENT_ENVIRONMENT:${env}`, "EXECUTION_ENV:local"];
  const seen = new Map<string, string>();
  for (const v of [...base, ...setVars]) {
    const key = v.split(":")[0].trim();
    if (key) seen.set(key, v);
  }
  return [...seen.values()];
}

const BASE_DEPS = "robotframework robotframework-browser robotframework-requests";

export default function ProjectSetupModal({ root, config, onSaved, onClose, onOpenFile }: {
  root: string;
  config: ProjectConfig;
  onSaved: (cfg: ProjectConfig) => void;
  onClose: () => void;
  onOpenFile: (path: string) => void;
}) {
  const [tab, setTab] = useState<"python" | "vars" | "robot">("python");
  const [draft, setDraft] = useState<EasyrfConfig>(() => JSON.parse(JSON.stringify(config.easyrf)));
  const [pythons, setPythons] = useState<{ path: string; version: string }[]>([]);
  const [robotVer, setRobotVer] = useState("");
  const [pkgs, setPkgs] = useState(BASE_DEPS);
  const [log, setLog] = useState("Pick an interpreter, or create a project .venv.");
  const [busy, setBusy] = useState(false);
  const [editVars, setEditVars] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(config.easyrf);

  const activeSet = draft.variable_sets.find((s) => s.name === draft.run.variable_set) ?? draft.variable_sets[0];

  useEffect(() => {
    refreshPythons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setEditVars((activeSet?.vars ?? []).join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.run.variable_set, draft.variable_sets.length]);

  async function refreshPythons() {
    try {
      const list = await api.listPythons(root);
      setPythons(list);
      const sel = draft.python.path || list[0]?.path || "";
      if (sel) setRobotVer(await api.robotVersion(sel).catch(() => "robot: not installed"));
    } catch (e: any) {
      setLog(String(e));
    }
  }

  async function runOp(label: string, fn: () => Promise<string>) {
    setBusy(true);
    setLog(`${label}…`);
    try {
      setLog(await fn());
    } catch (e: any) {
      setLog(String(e));
    } finally {
      setBusy(false);
    }
  }

  const sel = draft.python.path || pythons[0]?.path || "";
  const preview = useMemo(() => mergeVars(draft.run.env, activeSet?.vars ?? []), [draft.run.env, activeSet]);

  function set(path: string, value: any) {
    setDraft((d) => {
      const next = JSON.parse(JSON.stringify(d));
      const keys = path.split(".");
      let o: any = next;
      for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
      o[keys[keys.length - 1]] = value;
      return next;
    });
  }

  function commitVars() {
    const vars = editVars.split("\n").map((v) => v.trim()).filter(Boolean);
    setDraft((d) => ({
      ...d,
      variable_sets: d.variable_sets.map((s) => (s.name === d.run.variable_set ? { ...s, vars } : s)),
    }));
  }

  async function save() {
    commitVars();
    // commitVars is async-state; build the saved object explicitly
    const vars = editVars.split("\n").map((v) => v.trim()).filter(Boolean);
    const toSave: EasyrfConfig = {
      ...draft,
      variable_sets: draft.variable_sets.map((s) => (s.name === draft.run.variable_set ? { ...s, vars } : s)),
    };
    await api.writeEasyrfConfig(root, toSave);
    onSaved(await api.readProjectConfig(root));
    onClose();
  }

  return (
    <div className="modal-back">
      <div className="modal settings-modal">
        <h3 style={{ margin: "0 0 4px" }}>Project environment <span className="pill">{root.split("/").slice(-1)}</span></h3>
        <div className="settings-layout">
          <div className="settings-side">
            {(["python", "vars", "robot"] as const).map((t) => (
              <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
                {t === "python" ? "🐍 Python" : t === "vars" ? "🧪 Variables & Env" : "🤖 Robot config"}
              </button>
            ))}
          </div>
          <div className="settings-body">
            {tab === "python" && (
              <>
                <label style={{ fontSize: 12 }}>Interpreter (saved to easyrf.toml)</label>
                <div className="row">
                  <select value={sel} onChange={async (e) => { set("python.path", e.target.value); setRobotVer(await api.robotVersion(e.target.value).catch(() => "robot: not installed")); }} style={{ flex: 1 }}>
                    {pythons.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
                    {!pythons.length && <option value="">none found</option>}
                  </select>
                  <button onClick={refreshPythons} title="Re-scan interpreters">↻</button>
                </div>
                <input value={draft.python.path} onChange={(e) => set("python.path", e.target.value)}
                  placeholder="custom path, or blank = auto (.venv → PATH)" style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
                <div style={{ fontSize: 12, margin: "4px 0" }}>{robotVer}</div>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <button disabled={busy} onClick={() => runOp("Creating .venv", async () => {
                    const venvPy = await api.createVenv(root, sel || "python3");
                    set("python.path", venvPy);
                    await refreshPythons();
                    return `venv ready: ${venvPy}\nNow install deps below.`;
                  })}>+ Create .venv</button>
                  <button disabled={busy || !sel} onClick={() => runOp("pip install", () => api.pipInstall(sel, pkgs.split(/\s+/).filter(Boolean)))}>⬇ Install deps</button>
                  <button disabled={busy || !sel} onClick={() => runOp("rfbrowser init", () => api.rfbrowserInit(sel))}>🌐 rfbrowser init</button>
                </div>
                <input value={pkgs} onChange={(e) => setPkgs(e.target.value)} title="pip packages"
                  style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
                <pre className="log" style={{ maxHeight: 120 }}>{log}</pre>
              </>
            )}
            {tab === "vars" && (
              <>
                <div className="row">
                  <label style={{ fontSize: 12 }}>Environment</label>
                  <select value={draft.run.env} onChange={(e) => set("run.env", e.target.value)}>
                    {["local", "uat", "stage", "prod"].map((e) => <option key={e}>{e}</option>)}
                  </select>
                  <label style={{ fontSize: 12, marginLeft: 8 }}>Set</label>
                  <select value={draft.run.variable_set} onChange={(e) => set("run.variable_set", e.target.value)}>
                    {draft.variable_sets.map((s) => <option key={s.name}>{s.name}</option>)}
                  </select>
                  <button title="Add set" onClick={() => {
                    const n = prompt("New set name:");
                    if (n) setDraft((d) => ({ ...d, variable_sets: [...d.variable_sets, { name: n, vars: [] }], run: { ...d.run, variable_set: n } }));
                  }}>+</button>
                  <button title="Delete active set" onClick={() => {
                    if (draft.variable_sets.length <= 1) return;
                    setDraft((d) => {
                      const rest = d.variable_sets.filter((s) => s.name !== d.run.variable_set);
                      return { ...d, variable_sets: rest, run: { ...d.run, variable_set: rest[0].name } };
                    });
                  }}>−</button>
                </div>
                <label style={{ fontSize: 12 }}>Variables (VAR:value, one per line)</label>
                <textarea value={editVars} onChange={(e) => setEditVars(e.target.value)} onBlur={commitVars}
                  style={{ width: "100%", height: 110, fontFamily: "var(--mono)", fontSize: 12 }} />
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Effective for runs (env + set, last key wins):</div>
                <pre className="log" style={{ maxHeight: 90 }}>{preview.join("\n")}</pre>
              </>
            )}
            {tab === "robot" && (
              <>
                <div style={{ fontSize: 12 }}>
                  <div><b>robot.toml:</b> {config.robot_toml_path ?? "not found"}</div>
                  <div><b>main library:</b> {config.easyrf.run.main_library === "selenium" ? "🧪 Selenium" : "🌐 Browser"} <span className="muted">(set at project creation)</span></div>
                  {config.robot_toml && (
                    <div style={{ color: "var(--muted)", margin: "4px 0" }}>
                      pythonpath: {config.robot_toml.pythonpath.join(", ") || "—"}<br />
                      loglevel: {config.robot_toml.loglevel ?? "—"} · title: {config.robot_toml.logtitle ?? "—"}<br />
                      outputdir: {config.robot_toml.outputdir ?? "—"} · variables: {config.robot_toml.variables.length}
                    </div>
                  )}
                </div>
                <label style={{ fontSize: 12 }}>Log level (easyrf override)</label>
                <select value={draft.run.log_level} onChange={(e) => set("run.log_level", e.target.value)}>
                  {["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].map((l) => <option key={l}>{l}</option>)}
                </select>
                <label style={{ fontSize: 12 }}>Output dir (easyrf override)</label>
                <input value={draft.run.output_dir} onChange={(e) => set("run.output_dir", e.target.value)}
                  style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                  {config.robot_toml_path && <button onClick={() => { onOpenFile(config.robot_toml_path!); }}>Open robot.toml</button>}
                  <button onClick={() => onOpenFile(`${root}/robot.args`)}>Open robot.args</button>
                  <button onClick={() => onOpenFile(`${root}/easyrf.toml`)}>Open easyrf.toml</button>
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>robot.toml itself is never rewritten — overrides live in easyrf.toml.</div>
              </>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <span style={{ fontSize: 12, color: dirty ? "var(--yellow)" : "var(--muted)", marginRight: "auto" }}>
            {dirty ? "● unsaved" : config.easyrf_exists ? "saved to easyrf.toml" : "will create easyrf.toml on save"}
          </span>
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}
