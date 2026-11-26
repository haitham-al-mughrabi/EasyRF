import { useEffect, useState } from "react";
import { api } from "./api";
import type { Settings } from "./settings";

export default function Runner({ root, settings }: { root: string; settings: Settings }) {
  const [suites, setSuites] = useState<string[]>(["Tests/Smoke.robot"]);
  const [available, setAvailable] = useState<string[]>([]);
  const [vars, setVars] = useState(settings.robot.defaultVars);
  const [log, setLog] = useState("Pick suites and ▶ Run.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVars(settings.robot.defaultVars);
  }, [settings.robot.defaultVars]);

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
      const py = settings.robot.python.trim() || (await api.detectPython()).python;
      const extraVars = vars.split("\n").map((v) => v.trim()).filter(Boolean);
      setLog(`using ${py} · loglevel=${settings.robot.logLevel}\n$ robot ${suites.join(" ")} ${extraVars.map((v) => `--variable ${v}`).join(" ")}\n…`);
      const out = await api.runTests(root, suites, extraVars, settings.robot.logLevel, settings.robot.python.trim());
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
        <input value={vars} onChange={(e) => setVars(e.target.value)} placeholder="VAR:value, one per line" title="Extra --variable values (defaults from Settings → Robot & Browser)"
          style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="pill" title="Settings → Robot & Browser">{settings.robot.logLevel}{settings.robot.python.trim() ? " · custom py" : ""}</span>
        <button className="primary" onClick={run} disabled={!root || !suites.length || busy}>{busy ? "Running…" : "▶ Run"}</button>
      </div>
      <pre className="log">{log}</pre>
    </div>
  );
}
