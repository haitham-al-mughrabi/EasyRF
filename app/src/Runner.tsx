import { useEffect, useState } from "react";
import { api, type ProjectConfig } from "./api";
import { mergeVars } from "./ProjectSetupModal";
import type { Settings } from "./settings";

function quote(s: string) {
  return /\s/.test(s) ? `"${s}"` : s;
}

export default function Runner({ root, settings, config, onManage }: { root: string; settings: Settings; config: ProjectConfig | null; onManage: () => void }) {
  const [suites, setSuites] = useState<string[]>(["Tests/Smoke.robot"]);
  const [available, setAvailable] = useState<string[]>([]);
  const [adhoc, setAdhoc] = useState(settings.robot.defaultVars);
  const [testFilter, setTestFilter] = useState("");
  const [pyHint, setPyHint] = useState("python3");
  const [log, setLog] = useState("Pick suites and ▶ Run.");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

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
    api.detectPython().then((p) => setPyHint(p.python)).catch(() => {});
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

  function effectiveVars() {
    const adhocVars = adhoc.split("\n").map((v) => v.trim()).filter(Boolean);
    return mergeVars(env, [...(activeSet?.vars ?? []), ...adhocVars]);
  }

  function effectivePy() {
    return settings.robot.python.trim() || easyrf?.python.path.trim() || pyHint;
  }

  function testList() {
    return testFilter.split(",").map((t) => t.trim()).filter(Boolean);
  }

  function buildCommand(py: string, vars: string[], tests: string[]) {
    const parts = [
      `${quote(py)} -m robot`,
      "--pythonpath .",
      `--loglevel ${logLevel}`,
      `--outputdir ${quote(outputDir)}`,
      ...vars.flatMap((v) => ["--variable", quote(v)]),
      ...tests.flatMap((t) => ["--test", quote(t)]),
      ...suites.map(quote),
    ];
    return parts.join(" ");
  }

  async function stop() {
    try {
      const msg = await api.stopRun();
      setLog((l) => `${l}\n${msg}`);
    } catch (e: any) {
      setLog((l) => `${l}\nstop failed: ${e}`);
    }
  }

  async function run() {
    if (!root || !suites.length) return;
    setBusy(true);
    try {
      const vars = effectiveVars();
      const tests = testList();
      const py = effectivePy() || (await api.detectPython()).python;
      setLog(`using ${py} · loglevel=${logLevel} · out=${outputDir}\n$ robot ${suites.join(" ")}${tests.map((t) => ` --test ${t}`).join("")} ${vars.map((v) => `--variable ${v}`).join(" ")}\n…`);
      const out = await api.runTests(root, suites, vars, logLevel, settings.robot.python.trim() || easyrf?.python.path.trim() || "", outputDir, tests);
      setLog(out.slice(-12000) || "(no output)");
    } catch (e: any) {
      setLog(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function copyCmd() {
    try {
      await navigator.clipboard.writeText(buildCommand(effectivePy(), effectiveVars(), testList()));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      prompt("Run command:", buildCommand(effectivePy(), effectiveVars(), testList()));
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
        <input value={testFilter} onChange={(e) => setTestFilter(e.target.value)} placeholder="--test filter (comma separated, optional)"
          title="Only run tests matching these names" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
      </div>
      <div className="row" style={{ margin: "6px 0" }}>
        <input value={adhoc} onChange={(e) => setAdhoc(e.target.value)} placeholder="extra VAR:value, one per line" title="Extra --variable values on top of the active set"
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="pill" title="Active variable set + env (Env panel)">🧪 {activeSet?.name ?? "none"} · {env}</span>
        <span className="pill" title="Settings → Robot & Browser">{logLevel}</span>
        <button onClick={onManage} title="Manage Python, variables, env, Robot config">Env…</button>
        <button onClick={copyCmd} title="Copy the exact robot command">{copied ? "✓ copied" : "⧉ Copy cmd"}</button>
        <button className="primary" onClick={run} disabled={!root || !suites.length || busy}>{busy ? "Running…" : "▶ Run"}</button>
        {busy && <button onClick={stop} title="Kill the running robot process tree">■ Stop</button>}
      </div>
      <pre className="log">{log}</pre>
    </div>
  );
}
