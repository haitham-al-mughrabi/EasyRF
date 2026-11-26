import { useEffect, useState } from "react";
import { api, type ProjectConfig } from "./api";
import { mergeVars } from "./ProjectSetupModal";
import type { Settings } from "./settings";

export default function Runner({ root, settings, config, onManage }: {
  root: string; settings: Settings; config: ProjectConfig | null; onManage: () => void;
}) {
  const [suites, setSuites] = useState<string[]>(["Tests/Smoke.robot"]);
  const [available, setAvailable] = useState<string[]>([]);
  const [adhoc, setAdhoc] = useState(settings.robot.defaultVars);
  const [log, setLog] = useState("Pick suites and ▶ Run.");
  const [busy, setBusy] = useState(false);

  const easyrf = config?.easyrf;
  const activeSet = easyrf?.variable_sets.find((s) => s.name === easyrf.run.variable_set)
    ?? easyrf?.variable_sets[0];
  const env = easyrf?.run.env ?? "uat";
  const logLevel = easyrf?.run.log_level ?? settings.robot.logLevel;
  const outputDir = easyrf?.run.output_dir ?? "Results/Reports";
  const setKey = JSON.stringify(easyrf?.variable_sets ?? []);

  useEffect(() => {
    setAdhoc((activeSet?.vars ?? settings.robot.defaultVars.split("\n")).join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, easyrf?.run.variable_set, easyrf?.run.env, setKey]);

  useEffect(() => {
    if (!root) return;
    api.listTree(root).then((t: any) => {
      const found: string[] = [];
      const walk = (n: any) => {
        if (!n.is_dir && n.path.endsWith(".robot") && n.path.includes("Tests")) {
          found.push(n.path.replace(root, "").replace(/^[/\\]/, ""));
        }
        (n.children ?? []).forEach(walk);
      };
      walk(t);
      if (found.length) {
        setAvailable(found);
        setSuites([found[0]]);
      }
    }).catch(() => {});
  }, [root]);

  function toggle(s: string) {
    setSuites((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  async function run() {
    if (!root || !suites.length) return;
    setBusy(true);
    try {
      const adhocVars = adhoc.split("\n").map((v) => v.trim()).filter(Boolean);
      const extraVars = mergeVars(env, [...(activeSet?.vars ?? []), ...adhocVars]);
      const py = settings.robot.python.trim() || easyrf?.python.path.trim() || (await api.detectPython()).python;
      setLog(`using ${py} · loglevel=${logLevel} · out=${outputDir}\n$ robot ${suites.join(" ")} ${extraVars.map((v) => `--variable ${v}`).join(" ")}\n…`);
      const out = await api.runTests(root, suites, extraVars, logLevel, settings.robot.python.trim() || easyrf?.python.path.trim() || "", outputDir);
      setLog(out.slice(-12000) || "(no output)");
    } catch (e: any) {
      setLog(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {available.map((s) => (
          <label key={s} style={{ display: "flex", gap: 4, alignItems: "center", fontFamily: "var(--mono)", fontSize: 12 }}>
            <input type="checkbox" checked={suites.includes(s)} onChange={() => toggle(s)} /> {s}
          </label>
        ))}
        {!available.length && <span style={{ color: "var(--muted)", fontSize: 12 }}>suites: {suites.join(", ")}</span>}
      </div>
      <div className="row" style={{ margin: "6px 0" }}>
        <input value={adhoc} onChange={(e) => setAdhoc(e.target.value)} placeholder="extra VAR:value, one per line" title="Extra --variable values on top of the active set"
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="pill" title="Active variable set + env (Env panel)">🧪 {activeSet?.name ?? "none"} · {env}</span>
        <span className="pill" title="Settings → Robot & Browser">{logLevel}</span>
        <button onClick={onManage} title="Manage Python, variables, env, Robot config">Env…</button>
        <button className="primary" onClick={run} disabled={!root || !suites.length || busy}>{busy ? "Running…" : "▶ Run"}</button>
      </div>
      <pre className="log">{log}</pre>
    </div>
  );
}
