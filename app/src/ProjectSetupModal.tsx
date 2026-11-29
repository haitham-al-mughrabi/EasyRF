import { useEffect, useMemo, useState } from "react";
import { api, type EasyrfConfig, type ProjectConfig } from "./api";
import { useT } from "./i18n";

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
  const { t } = useT();
  const [draft, setDraft] = useState<EasyrfConfig>(() => JSON.parse(JSON.stringify(config.easyrf)));
  const [pythons, setPythons] = useState<{ path: string; version: string }[]>([]);
  const [robotVer, setRobotVer] = useState("");
  const [pkgs, setPkgs] = useState(BASE_DEPS);
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);
  const [editVars, setEditVars] = useState("");
  const [showNewSet, setShowNewSet] = useState(false);
  const [newSetName, setNewSetName] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(config.easyrf);

  useEffect(() => {
    setLog(t("env.logPick"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      if (sel) setRobotVer(await api.robotVersion(sel).catch(() => t("env.logNoRobot")));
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
        <h3 style={{ margin: "0 0 4px" }}>{t("env.title")} <span className="pill">{root.split("/").slice(-1)}</span></h3>
        <div className="settings-layout">
          <div className="settings-side">
            {(["python", "vars", "robot"] as const).map((tb) => (
              <button key={tb} className={tab === tb ? "active" : ""} onClick={() => setTab(tb)}>
                {tb === "python" ? t("env.python") : tb === "vars" ? t("env.vars") : t("env.robot")}
              </button>
            ))}
          </div>
          <div className="settings-body">
            {tab === "python" && (
              <>
                <label style={{ fontSize: 12 }}>{t("env.interp")}</label>
                <div className="row">
                  <select value={sel} onChange={async (e) => { set("python.path", e.target.value); setRobotVer(await api.robotVersion(e.target.value).catch(() => t("env.logNoRobot"))); }} style={{ flex: 1 }}>
                    {pythons.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
                    {!pythons.length && <option value="">{t("env.noPython")}</option>}
                  </select>
                  <button onClick={refreshPythons} title={t("tip.envRescan")}>↻</button>
                </div>
                <input value={draft.python.path} onChange={(e) => set("python.path", e.target.value)}
                  placeholder={t("env.customPh")} style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
                <div style={{ fontSize: 12, margin: "4px 0" }}>{robotVer}</div>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <button disabled={busy} onClick={() => runOp(t("env.opVenv"), async () => {
                    const venvPy = await api.createVenv(root, sel || "python3");
                    set("python.path", venvPy);
                    await refreshPythons();
                    return t("env.logVenvReady", { p: venvPy });
                  })}>{t("env.createVenv")}</button>
                  <button disabled={busy || !sel} onClick={() => runOp("pip install", () => api.pipInstall(sel, pkgs.split(/\s+/).filter(Boolean)))}>{t("env.install")}</button>
                  <button disabled={busy || !sel} onClick={() => runOp("rfbrowser init", () => api.rfbrowserInit(sel))}>{t("env.rfbrowser")}</button>
                </div>
                <input value={pkgs} onChange={(e) => setPkgs(e.target.value)} title={t("tip.envPipPkgs")}
                  style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }} />
                <pre className="log" style={{ maxHeight: 120 }}>{log}</pre>
              </>
            )}
            {tab === "vars" && (
              <>
                <div className="row wrap">
                  <label style={{ fontSize: 12 }}>{t("env.environment")}</label>
                  <select value={draft.run.env} onChange={(e) => set("run.env", e.target.value)}>
                    {["local", "uat", "stage", "prod"].map((e) => <option key={e}>{e}</option>)}
                  </select>
                  <label style={{ fontSize: 12, marginInlineStart: 8 }}>{t("env.set")}</label>
                  <select value={draft.run.variable_set} onChange={(e) => set("run.variable_set", e.target.value)}>
                    {draft.variable_sets.map((s) => <option key={s.name}>{s.name}</option>)}
                  </select>
                  <button title={t("tip.envAddSet")} onClick={() => { setNewSetName(""); setShowNewSet((s) => !s); }}>+</button>
                  {showNewSet && (
                    <span className="row">
                      <input value={newSetName} onChange={(e) => setNewSetName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && newSetName.trim()) {
                            setDraft((d) => ({ ...d, variable_sets: [...d.variable_sets, { name: newSetName.trim(), vars: [] }], run: { ...d.run, variable_set: newSetName.trim() } }));
                            setShowNewSet(false);
                          }
                          if (e.key === "Escape") setShowNewSet(false);
                        }}
                        placeholder={t("dlg.newSet")} style={{ width: 120 }} autoFocus />
                      <button disabled={!newSetName.trim()} onClick={() => {
                        setDraft((d) => ({ ...d, variable_sets: [...d.variable_sets, { name: newSetName.trim(), vars: [] }], run: { ...d.run, variable_set: newSetName.trim() } }));
                        setShowNewSet(false);
                      }}>{t("common.add")}</button>
                    </span>
                  )}
                  <button title={t("tip.envDelSet")} onClick={() => {
                    if (draft.variable_sets.length <= 1) return;
                    setDraft((d) => {
                      const rest = d.variable_sets.filter((s) => s.name !== d.run.variable_set);
                      return { ...d, variable_sets: rest, run: { ...d.run, variable_set: rest[0].name } };
                    });
                  }}>−</button>
                </div>
                <label style={{ fontSize: 12 }}>{t("env.varsLabel")}</label>
                <textarea value={editVars} onChange={(e) => setEditVars(e.target.value)} onBlur={commitVars}
                  style={{ width: "100%", height: 110, fontFamily: "var(--mono)", fontSize: 12 }} />
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("env.effective")}</div>
                <pre className="log" style={{ maxHeight: 90 }}>{preview.join("\n")}</pre>
              </>
            )}
            {tab === "robot" && (
              <>
                <div style={{ fontSize: 12 }}>
                  <div><b>robot.toml:</b> {config.robot_toml_path ?? t("env.notFound")}</div>
                  <div><b>{t("env.mainLib")}:</b> {config.easyrf.run.main_library === "selenium" ? "🧪 Selenium" : config.easyrf.run.main_library === "requests" ? "🔌 API" : config.easyrf.run.main_library === "stdlib" ? "📦 Stdlib" : "🌐 Browser"} <span className="muted">({t("env.setAtCreation")})</span></div>
                  {config.robot_toml && (
                    <div style={{ color: "var(--muted)", margin: "4px 0" }}>
                      pythonpath: {config.robot_toml.pythonpath.join(", ") || "—"}<br />
                      loglevel: {config.robot_toml.loglevel ?? "—"} · title: {config.robot_toml.logtitle ?? "—"}<br />
                      outputdir: {config.robot_toml.outputdir ?? "—"} · variables: {config.robot_toml.variables.length}
                    </div>
                  )}
                </div>
                <label style={{ fontSize: 12 }}>{t("env.logLevel")}</label>
                <select value={draft.run.log_level} onChange={(e) => set("run.log_level", e.target.value)}>
                  {["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].map((l) => <option key={l}>{l}</option>)}
                </select>
                <label style={{ fontSize: 12 }}>{t("env.outDir")}</label>
                <input value={draft.run.output_dir} onChange={(e) => set("run.output_dir", e.target.value)}
                  style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
                  {config.robot_toml_path && <button onClick={() => { onOpenFile(config.robot_toml_path!); }}>{t("env.openToml")}</button>}
                  <button onClick={() => onOpenFile(`${root}/robot.args`)}>{t("env.openArgs")}</button>
                  <button onClick={() => onOpenFile(`${root}/easyrf.toml`)}>{t("env.openEasyrf")}</button>
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{t("env.neverRewrite")}</div>
              </>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <span style={{ fontSize: 12, color: dirty ? "var(--yellow)" : "var(--muted)", marginInlineEnd: "auto" }}>
            {dirty ? t("env.unsaved") : config.easyrf_exists ? t("env.saved") : t("env.willCreate")}
          </span>
          <button onClick={onClose}>{t("common.cancel")}</button>
          <button className="primary" onClick={save}>{t("common.save")}</button>
        </div>
      </div>
    </div>
  );
}
