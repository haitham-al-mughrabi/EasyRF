import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api, type EasyrfConfig, type ExecSchema, type ProjectConfig } from "./api";
import { useT } from "./i18n";
import { copyFallback } from "./dialog";
import { blankEnv, effectiveVars, envSummary, getAllEnvs, metaForVar, parseVarsMap, sanitizeEnv, serializeVarsMap } from "./env";
import { joinRoot } from "./paths";

const BASE_DEPS = "robotframework robotframework-browser robotframework-requests";
const LOG_LEVELS = ["", "TRACE", "DEBUG", "INFO", "WARN", "ERROR"];

function normalizeDraft(src: EasyrfConfig): EasyrfConfig {
  const copy = JSON.parse(JSON.stringify(src)) as EasyrfConfig;
  const envs = getAllEnvs(copy);
  copy.envs = envs;
  if (!copy.run.env || !envs.some((e) => e.name === copy.run.env)) {
    copy.run.env = envs[0]?.name ?? "local";
  }
  // Keep legacy variable_sets in sync shape (derived on save, but present for old readers).
  if (!Array.isArray(copy.variable_sets)) copy.variable_sets = [];
  return copy;
}

export default function ProjectSetupModal({ root, config, onSaved, onClose, onOpenFile }: {
  root: string;
  config: ProjectConfig;
  onSaved: (cfg: ProjectConfig) => void;
  onClose: () => void;
  onOpenFile: (path: string) => void;
}) {
  const [tab, setTab] = useState<"python" | "vars" | "robot">("vars");
  const { t } = useT();
  const [draft, setDraft] = useState<EasyrfConfig>(() => normalizeDraft(config.easyrf));
  const [pythons, setPythons] = useState<{ path: string; version: string }[]>([]);
  const [robotVer, setRobotVer] = useState("");
  const [pkgs, setPkgs] = useState(BASE_DEPS);
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);
  const [editVars, setEditVars] = useState("");
  const [editSuites, setEditSuites] = useState("");
  const [showNewEnv, setShowNewEnv] = useState(false);
  const [newEnvName, setNewEnvName] = useState("");
  const [newVarKey, setNewVarKey] = useState("");
  const [newVarVal, setNewVarVal] = useState("");
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedVars, setCopiedVars] = useState(false);
  const [varFilter, setVarFilter] = useState("");
  const [envMsg, setEnvMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [schema, setSchema] = useState<ExecSchema | null>(null);
  const [schemaErr, setSchemaErr] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(normalizeDraft(config.easyrf));

  const activeName = draft.run.env || draft.envs[0]?.name || "local";
  const active = draft.envs.find((e) => e.name === activeName) ?? draft.envs[0] ?? sanitizeEnv(blankEnv(activeName), activeName);

  useEffect(() => {
    setLog(t("env.logPick"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    refreshPythons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync textareas when the active env changes.
  useEffect(() => {
    setEditVars((active.vars ?? []).join("\n"));
    setEditSuites((active.suites ?? ["Tests"]).join("\n"));
    setVarFilter("");
    setNewVarKey("");
    setNewVarVal("");
    setEnvMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeName, draft.envs.length]);

  // Execution schema: the controllable --variable surface parsed from
  // Execution.resource. Structured controls below edit the same editVars
  // text, so raw edits and grid edits never diverge.
  useEffect(() => {
    if (tab !== "vars" || !root) return;
    setSchemaErr("");
    api.executionSchema(root).then(setSchema).catch((e: any) => {
      setSchema(null);
      setSchemaErr(String(e));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, root]);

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

  function patchActive(patch: Partial<typeof active>) {
    setDraft((d) => ({
      ...d,
      envs: d.envs.map((e) => (e.name === active.name ? sanitizeEnv({ ...e, ...patch, name: e.name }, e.name) : e)),
    }));
  }

  function commitTexts() {
    const vars = editVars.split("\n").map((v) => v.trim()).filter(Boolean);
    const suites = editSuites.split("\n").map((v) => v.trim()).filter(Boolean);
    setDraft((d) => ({
      ...d,
      envs: d.envs.map((e) =>
        e.name === active.name
          ? sanitizeEnv({ ...e, vars, suites: suites.length ? suites : ["Tests"] }, e.name)
          : e
      ),
    }));
    return { vars, suites: suites.length ? suites : ["Tests"] };
  }

  function addEnv(name: string) {
    const clean = name.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 40);
    if (!clean || draft.envs.some((e) => e.name === clean)) return false;
    const base = sanitizeEnv({ ...blankEnv(clean), vars: [...active.vars], suites: [...active.suites], log_level: active.log_level, output_dir: active.output_dir }, clean);
    setDraft((d) => ({ ...d, envs: [...d.envs, base].sort((a, b) => a.name.localeCompare(b.name)), run: { ...d.run, env: clean } }));
    return true;
  }

  function duplicateActive() {
    let n = `${active.name}-copy`.slice(0, 40);
    let i = 2;
    while (draft.envs.some((e) => e.name === n)) n = `${active.name}-copy${i++}`.slice(0, 40);
    const copy = sanitizeEnv({ ...active, name: n }, n);
    setDraft((d) => ({ ...d, envs: [...d.envs, copy].sort((a, b) => a.name.localeCompare(b.name)), run: { ...d.run, env: n } }));
  }

  function deleteActive() {
    if (draft.envs.length <= 1) return;
    setDraft((d) => {
      const rest = d.envs.filter((e) => e.name !== active.name);
      return { ...d, envs: rest, run: { ...d.run, env: rest[0].name } };
    });
  }

  async function save() {
    const { vars, suites } = commitTexts();
    // Build the saved object explicitly (state commit above is async).
    const envs = draft.envs.map((e) =>
      e.name === active.name ? sanitizeEnv({ ...e, vars, suites }, e.name) : e
    );
    const toSave: EasyrfConfig = {
      ...draft,
      envs,
      // Legacy readers (and run_tests_local.sh users) still see variable_sets.
      variable_sets: envs.map((e) => ({ name: e.name, vars: e.vars })),
      run: { ...draft.run, env: active.name, variable_set: active.name },
    };
    await api.writeEasyrfConfig(root, toSave);
    onSaved(await api.readProjectConfig(root));
    onClose();
  }

  const effLog = active.log_level || draft.run.log_level || "INFO";
  const effOut = active.output_dir || draft.run.output_dir || "Results/Reports";
  const effPy = active.python || draft.python.path || sel || "python3";
  const previewSuites = useMemo(() => {
    const s = editSuites.split("\n").map((v) => v.trim()).filter(Boolean);
    return s.length ? s : ["Tests"];
  }, [editSuites]);
  const effVars = useMemo(() => {
    const vars = editVars.split("\n").map((v) => v.trim()).filter(Boolean);
    return effectiveVars({ ...active, vars }, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editVars, active]);
  const varLines = useMemo(() => editVars.split("\n").map((v) => v.trim()).filter(Boolean), [editVars]);
  const varsMap = useMemo(() => parseVarsMap(varLines), [varLines]);
  const schemaOrder = useMemo(() => (schema?.vars ?? []).map((v) => v.name), [schema]);
  const schemaSetCount = useMemo(() => schemaOrder.filter((k) => varsMap.has(k)).length, [schemaOrder, varsMap]);
  const schemaSet = useMemo(() => new Set(schemaOrder), [schemaOrder]);
  const varQuery = varFilter.trim().toLowerCase();
  const filteredSchema = useMemo(
    () => (schema?.vars ?? []).filter((v) => !varQuery || v.name.toLowerCase().includes(varQuery) || (varsMap.get(v.name) ?? "").toLowerCase().includes(varQuery)),
    [schema, varQuery, varsMap]
  );
  const extras = useMemo(
    () => [...varsMap.keys()].filter((k) => !schemaSet.has(k) && (!varQuery || k.toLowerCase().includes(varQuery))),
    [varsMap, schemaSet, varQuery]
  );
  function quoteArg(s: string) {
    return /\s/.test(s) ? `"${s}"` : s;
  }
  const envCommand = useMemo(() => {
    const parts = [
      ...(active.parallel > 1
        ? [effPy, "-m", "pabot", "--processes", String(active.parallel)]
        : [effPy, "-m", "robot"]),
      "--pythonpath", ".",
      "--loglevel", effLog,
      "--outputdir", effOut,
      ...active.tests.flatMap((x) => ["--test", x]),
      ...active.include_tags.flatMap((x) => ["--include", x]),
      ...active.exclude_tags.flatMap((x) => ["--exclude", x]),
      ...effVars.flatMap((v) => ["--variable", v]),
      ...previewSuites,
    ];
    return parts.map(quoteArg).join(" ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, effVars, effLog, effOut, effPy, previewSuites]);
  function setExecVar(key: string, value: string) {
    const next = new Map(varsMap);
    if (!value) next.delete(key);
    else next.set(key, value);
    const order = varLines
      .map((l) => {
        const i = l.indexOf(":");
        return i > 0 ? l.slice(0, i).trim() : "";
      })
      .filter(Boolean);
    setEditVars(serializeVarsMap(next, schemaOrder, order).join("\n"));
  }

  function addExtraVar() {
    const k = newVarKey.trim();
    if (!k || varsMap.has(k)) return;
    setExecVar(k, newVarVal.trim());
    setNewVarKey("");
    setNewVarVal("");
  }

  async function copyText(text: string, done: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
      done(true);
      setTimeout(() => done(false), 1500);
    } catch {
      copyFallback(text).catch(() => {});
      done(true);
      setTimeout(() => done(false), 1500);
    }
  }

  async function verifyEnv() {
    const issues: string[] = [];
    const suites = editSuites.split("\n").map((v) => v.trim()).filter(Boolean);
    if (!suites.length) {
      issues.push(t("env.verifyNoSuites"));
    } else {
      try {
        const abs = suites.map((s) => joinRoot(root, s));
        const found = await api.pathsExist(abs);
        const missing = suites.filter((_, i) => !found[i]);
        if (missing.length) issues.push(t("env.verifyMissing", { n: missing.join(", ") }));
      } catch (e: any) {
        issues.push(String(e));
      }
    }
    const bad = editVars.split("\n").map((v) => v.trim()).filter((v) => v && !v.includes(":"));
    if (bad.length) issues.push(t("env.verifyBadVars", { n: bad.join(", ") }));
    if (schema) {
      const known = new Set(schema.vars.map((v) => v.name));
      const unknown = [...varsMap.keys()].filter((k) => !known.has(k));
      if (unknown.length) issues.push(t("env.verifyUnknown", { n: unknown.join(", ") }));
    }
    setEnvMsg({ ok: !issues.length, text: issues.length ? issues.join("\n") : t("env.verifyOk") });
  }

  async function importRobotArgs() {
    try {
      const text = await api.readFile(joinRoot(root, "robot.args"));
      const lines = text.split("\n").map((l) => l.trim());
      const found: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i] === "--variable" && lines[i + 1]) found.push(lines[i + 1]);
      }
      if (!found.length) {
        setEnvMsg({ ok: false, text: t("env.importEmpty") });
        return;
      }
      const next = new Map(varsMap);
      for (const v of found) {
        const i = v.indexOf(":");
        if (i > 0) next.set(v.slice(0, i).trim(), v.slice(i + 1).trim());
      }
      const order = varLines
        .map((l) => {
          const i = l.indexOf(":");
          return i > 0 ? l.slice(0, i).trim() : "";
        })
        .filter(Boolean);
      setEditVars(serializeVarsMap(next, schemaOrder, order).join("\n"));
      setEnvMsg({ ok: true, text: t("env.importOk", { n: found.length }) });
    } catch (e: any) {
      setEnvMsg({ ok: false, text: String(e) });
    }
  }

  return (
    <div className="modal-back">
      <div className="modal settings-modal" style={{ maxWidth: 720 }}>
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
                  <input value={draft.python.path} list="easyrf-py-list"
                    onChange={(e) => set("python.path", e.target.value)}
                    onBlur={async () => {
                      const v = draft.python.path.trim() || sel;
                      if (v) setRobotVer(await api.robotVersion(v).catch(() => t("env.logNoRobot")));
                    }}
                    placeholder={t("env.customPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                  <datalist id="easyrf-py-list">
                    {pythons.map((p) => <option key={p.path} value={p.path}>{p.version} — {p.path}</option>)}
                  </datalist>
                  <button onClick={refreshPythons} title={t("tip.envRescan")}>↻</button>
                </div>
                {!pythons.length && <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("env.noPython")}</div>}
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
                  <label style={{ fontSize: 12 }}>{t("env.activeEnv")}</label>
                  <select value={activeName} onChange={(e) => set("run.env", e.target.value)} style={{ fontFamily: "var(--mono)" }}>
                    {draft.envs.map((e) => <option key={e.name} value={e.name}>{e.name}{e.name === activeName ? " ●" : ""}</option>)}
                  </select>
                  <button className="primary" onClick={() => setShowNewEnv((s) => !s)} title={t("env.addEnv")}>+</button>
                  <button onClick={duplicateActive} title={t("env.duplicate")}>⧉</button>
                  <button onClick={deleteActive} disabled={draft.envs.length <= 1} title={t("env.deleteEnv")} style={{ color: "var(--red)" }}>✕</button>
                  <button onClick={() => void verifyEnv()} title={t("env.verifyHint")}>{t("env.verify")}</button>
                  <button onClick={() => void importRobotArgs()} title={t("env.importArgsHint")}>{t("env.importArgs")}</button>
                  <span className="muted" style={{ fontSize: 11 }}>{envSummary(active)}</span>
                </div>
                {envMsg && (
                  <div style={{ fontSize: 12, marginTop: 4, whiteSpace: "pre-wrap", color: envMsg.ok ? "var(--green)" : "var(--red)" }}>{envMsg.text}</div>
                )}
                {showNewEnv && (
                  <div className="row" style={{ marginTop: 4 }}>
                    <input value={newEnvName} onChange={(e) => setNewEnvName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && addEnv(newEnvName)) { setNewEnvName(""); setShowNewEnv(false); }
                        if (e.key === "Escape") setShowNewEnv(false);
                      }}
                      placeholder={t("env.newEnvPh")} style={{ width: 160, fontFamily: "var(--mono)", fontSize: 12 }} autoFocus />
                    <button className="primary" disabled={!newEnvName.trim()} onClick={() => {
                      if (addEnv(newEnvName)) { setNewEnvName(""); setShowNewEnv(false); }
                    }}>{t("common.add")}</button>
                  </div>
                )}
                <div className="row wrap" style={{ marginTop: 8 }}>
                  <label style={{ flex: "1 1 150px", fontSize: 12 }}>{t("env.logLevel")}
                    <select value={active.log_level} onChange={(e) => patchActive({ log_level: e.target.value })} style={{ width: "100%", marginTop: 2 }}>
                      {LOG_LEVELS.map((l) => <option key={l} value={l}>{l || t("env.logLevelBlank")}</option>)}
                    </select>
                  </label>
                  <label style={{ flex: "2 1 200px", fontSize: 12 }}>{t("env.outDir")}
                    <input value={active.output_dir} onChange={(e) => patchActive({ output_dir: e.target.value })}
                      placeholder={t("env.outDirBlank")} style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                  </label>
                  <label style={{ flex: "1 1 120px", fontSize: 12 }}>{t("env.parallel")}
                    <input type="number" min={0} max={32} value={active.parallel}
                      onChange={(e) => patchActive({ parallel: Math.max(0, Math.min(32, Number(e.target.value) || 0)) })}
                      style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                  </label>
                </div>
                <label style={{ display: "block", fontSize: 12, marginTop: 8 }}>{t("env.pythonOverride")}
                  <input value={active.python} onChange={(e) => patchActive({ python: e.target.value })}
                    placeholder={t("env.pythonOverridePh")} style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                </label>
                <div className="row wrap" style={{ marginTop: 8, alignItems: "flex-start" }}>
                  <label style={{ flex: "1 1 180px", fontSize: 12 }}>{t("env.suites")}
                    <textarea value={editSuites} onChange={(e) => setEditSuites(e.target.value)} onBlur={commitTexts}
                      placeholder={t("env.suitesPh")} rows={3}
                      style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                  </label>
                  <div style={{ flex: "1 1 180px", display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontSize: 12 }}>{t("env.testsLabel")}
                      <input value={active.tests.join(", ")} onChange={(e) => patchActive({ tests: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                        placeholder={t("env.testsPh")} style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                    </label>
                    <label style={{ fontSize: 12 }}>{t("env.includeLabel")}
                      <input value={active.include_tags.join(" ")} onChange={(e) => patchActive({ include_tags: e.target.value.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean) })}
                        placeholder={t("env.tagsPh")} style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                    </label>
                    <label style={{ fontSize: 12 }}>{t("env.excludeLabel")}
                      <input value={active.exclude_tags.join(" ")} onChange={(e) => patchActive({ exclude_tags: e.target.value.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean) })}
                        placeholder={t("env.tagsPh")} style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                    </label>
                  </div>
                </div>
                <div className="row wrap" style={{ marginTop: 8 }}>
                  <label style={{ fontSize: 12 }}>{t("env.varsTitle")}</label>
                  <span className="muted" style={{ fontSize: 11 }}>{t("env.setCount", { a: schemaSetCount, n: schema?.vars.length ?? varsMap.size })}</span>
                  <span style={{ flex: 1 }} />
                  {schema && <button onClick={() => onOpenFile(`${root}/${schema.path}`)} title={schema.path}>{t("env.openExec")}</button>}
                  <input value={varFilter} onChange={(e) => setVarFilter(e.target.value)}
                    placeholder={t("env.filterVars")} style={{ width: 150, fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>{schema ? t("env.execVarsHint") : t("env.noExecSchema")}</div>
                {filteredSchema.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 6, marginTop: 6 }}>
                    {filteredSchema.map((v) => {
                        const meta = metaForVar(v.name);
                        const cur = varsMap.get(v.name) ?? "";
                        const common = {
                          value: cur,
                          onChange: (val: string) => setExecVar(v.name, val),
                          title: `${v.token} — ${t("env.defaultIs", { d: v.default || "—" })}`,
                        };
                        let control: ReactNode;
                        if (meta.kind === "boolean") {
                          const norm = /^(true)$/i.test(cur) ? "True" : /^(false)$/i.test(cur) ? "False" : cur;
                          const opts = ["", "True", "False"];
                          if (norm && !opts.includes(norm)) opts.push(norm);
                          control = (
                            <select value={norm} onChange={(e) => common.onChange(e.target.value)}
                              style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }}>
                              {opts.map((o) => <option key={o} value={o}>{o || t("env.unset")}</option>)}
                            </select>
                          );
                        } else if (meta.kind === "enum" && meta.options) {
                          const opts = ["" , ...meta.options];
                          if (cur && !opts.includes(cur)) opts.push(cur);
                          control = (
                            <select value={cur} onChange={(e) => common.onChange(e.target.value)}
                              style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }}>
                              {opts.map((o) => <option key={o} value={o}>{o || t("env.unset")}</option>)}
                            </select>
                          );
                        } else {
                          control = (
                            <input value={cur} onChange={(e) => common.onChange(e.target.value.trim())}
                              placeholder={v.default || ""} title={common.title}
                              style={{ width: "100%", marginTop: 2, fontFamily: "var(--mono)", fontSize: 12 }} />
                          );
                        }
                        return (
                          <label key={v.name} style={{ fontSize: 11 }} title={common.title}>
                            <span dir="ltr" style={{ fontFamily: "var(--mono)" }}>{v.name}</span>
                            {control}
                          </label>
                        );
                      })}
                    </div>
                )}
                {schemaErr && !schema && (
                  <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("env.noExecSchema")}</div>
                )}
                <div className="row wrap" style={{ marginTop: 8 }}>
                  <label style={{ fontSize: 12 }}>{t("env.extraVars")}</label>
                  <span className="muted" style={{ fontSize: 11 }}>{t("env.extraVarsHint")}</span>
                </div>
                {extras.map((k) => (
                  <div className="row" key={k} style={{ marginTop: 4 }}>
                    <span dir="ltr" style={{ fontFamily: "var(--mono)", fontSize: 12, minWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={k}>{k}</span>
                    <input value={varsMap.get(k) ?? ""} onChange={(e) => setExecVar(k, e.target.value)}
                      dir="ltr" style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
                    <button onClick={() => setExecVar(k, "")} title={t("common.delete")}>✕</button>
                  </div>
                ))}
                <div className="row" style={{ marginTop: 4 }}>
                  <input value={newVarKey} onChange={(e) => setNewVarKey(e.target.value)}
                    placeholder={t("env.varKeyPh")} dir="ltr" style={{ flex: "1 1 120px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
                    onKeyDown={(e) => { if (e.key === "Enter") addExtraVar(); }} />
                  <input value={newVarVal} onChange={(e) => setNewVarVal(e.target.value)}
                    placeholder={t("env.varValPh")} dir="ltr" style={{ flex: "2 1 160px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }}
                    onKeyDown={(e) => { if (e.key === "Enter") addExtraVar(); }} />
                  <button className="primary" disabled={!newVarKey.trim() || varsMap.has(newVarKey.trim())} onClick={addExtraVar}>{t("common.add")}</button>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>{t("env.effectiveTitle")}</div>
                <pre className="log" dir="ltr" style={{ maxHeight: 120, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{envCommand}</pre>
                <div className="row" style={{ marginTop: 4 }}>
                  <button onClick={() => void copyText(envCommand, setCopiedCmd)}>{copiedCmd ? t("runner.copied") : t("env.copyCmd")}</button>
                  <button onClick={() => void copyText(effVars.join("\n"), setCopiedVars)}>{copiedVars ? t("runner.copied") : t("env.copyVars")}</button>
                </div>
              </>
            )}
            {tab === "robot" && (
              <>
                <div style={{ fontSize: 12 }}>
                  <div><b>robot.toml:</b> {config.robot_toml_path ?? t("env.notFound")}</div>
                  <div><b>{t("env.mainLib")}:</b> {config.easyrf.run.main_library === "selenium" ? "Selenium" : config.easyrf.run.main_library === "requests" ? "API" : config.easyrf.run.main_library === "stdlib" ? "Stdlib" : "Browser"} <span className="muted">({t("env.setAtCreation")})</span></div>
                  {config.robot_toml && (
                    <div style={{ color: "var(--muted)", margin: "4px 0" }}>
                      pythonpath: {config.robot_toml.pythonpath.join(", ") || "—"}<br />
                      loglevel: {config.robot_toml.loglevel ?? "—"} · title: {config.robot_toml.logtitle ?? "—"}<br />
                      outputdir: {config.robot_toml.outputdir ?? "—"} · variables: {config.robot_toml.variables.length}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", margin: "4px 0" }}>
                  Project defaults — each env can leave its own fields blank to inherit these.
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
