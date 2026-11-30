import { useEffect, useRef, useState } from "react";
import { api, type ProjectConfig } from "./api";
import { mergeVars } from "./ProjectSetupModal";
import type { Settings } from "./settings";

import { useT } from "./i18n";
import { copyFallback } from "./dialog";

function quote(s: string) {
  return /\s/.test(s) ? `"${s}"` : s;
}

export default function Runner({ root, settings, config, onManage, runRequest, onConsumedRun, onFinished }: { root: string; settings: Settings; config: ProjectConfig | null; onManage: () => void; runRequest?: { suites: string[]; tests: string[]; vars: string[]; tagsInclude?: string[]; tagsExclude?: string[]; nonce: number } | null; onConsumedRun: () => void; onFinished?: (summary: { passed: number; failed: number; skipped: number } | null, nonce: number) => void }) {
  const { t } = useT();
  const [suites, setSuites] = useState<string[]>(["Tests/Smoke.robot"]);
  const [available, setAvailable] = useState<string[]>([]);
  const [adhoc, setAdhoc] = useState(settings.robot.defaultVars);
  const [testFilter, setTestFilter] = useState("");
  const [includeTags, setIncludeTags] = useState("");
  const [excludeTags, setExcludeTags] = useState("");
  const [parallel, setParallel] = useState(0);
  const [pyHint, setPyHint] = useState("python3");
  const [log, setLog] = useState(t("runner.initial"));
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Elapsed clock while a run is in flight (1s ticks, cleaned up on stop).
  useEffect(() => {
    if (startedAt == null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  function fmtElapsed(ms: number) {
    const s = Math.floor(ms / 1000);
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : `${ss}s`;
  }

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

  function tagList(s: string) {
    return s.split(/[,\s]+/).map((t) => t.trim()).filter(Boolean);
  }

  function buildCommand(py: string, vars: string[], tests: string[], inc: string[], exc: string[], dry: boolean, par: number) {
    const parts = [
      par > 1 ? `${quote(py)} -m pabot --processes ${par}` : `${quote(py)} -m robot`,
      "--pythonpath .",
      `--loglevel ${logLevel}`,
    ];
    if (dry) {
      parts.push("--dryrun", "--output", "NONE", "--log", "NONE", "--report", "NONE");
    } else {
      parts.push("--outputdir", quote(outputDir));
    }
    parts.push(
      ...vars.flatMap((v) => ["--variable", quote(v)]),
      ...tests.flatMap((t) => ["--test", quote(t)]),
      ...inc.flatMap((t) => ["--include", quote(t)]),
      ...exc.flatMap((t) => ["--exclude", quote(t)]),
      ...suites.map(quote),
    );
    return parts.join(" ");
  }

  const consumedNonce = useRef(0);
  const logRef = useRef<HTMLPreElement | null>(null);
  useEffect(() => {
    if (runRequest && runRequest.nonce !== consumedNonce.current) {
      consumedNonce.current = runRequest.nonce;
      setSuites(runRequest.suites);
      setTestFilter(runRequest.tests.join(", "));
      if (runRequest.vars.length) setAdhoc(runRequest.vars.join("\n"));
      if (runRequest.tagsInclude?.length) setIncludeTags(runRequest.tagsInclude.join(" "));
      if (runRequest.tagsExclude?.length) setExcludeTags(runRequest.tagsExclude.join(" "));
      onConsumedRun();
      void run(false, runRequest.suites, runRequest.tests, runRequest.vars, runRequest.tagsInclude, runRequest.tagsExclude, runRequest.nonce);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runRequest?.nonce, root]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log]);

  async function stop() {
    try {
      const msg = await api.stopRun();
      setLog((l) => `${l}\n${msg}`);
    } catch (e: any) {
      setLog((l) => `${l}\nstop failed: ${e}`);
    }
  }

  async function run(dry = false, suitesOverride?: string[], testsOverride?: string[], adhocOverride?: string[], tagsIncOverride?: string[], tagsExcOverride?: string[], nonce?: number) {
    const runSuites = suitesOverride ?? suites;
    const runTests = testsOverride ?? testList();
    const runAdhoc = adhocOverride ?? adhoc.split("\n").map((v) => v.trim()).filter(Boolean);
    if (!root || !runSuites.length) return;
    setBusy(true);
    setStartedAt(Date.now());
    setNow(Date.now());
    try {
      const vars = mergeVars(env, [...(activeSet?.vars ?? []), ...runAdhoc]);
      const inc = tagsIncOverride ?? tagList(includeTags);
      const exc = tagsExcOverride ?? tagList(excludeTags);
      const par = parallel;
      const py = effectivePy() || (await api.detectPython()).python;
      const runner = par > 1 ? `pabot x${par}` : "robot";
      const mode = dry ? "validate (dry-run)" : "run";
      setLog(`using ${py} · ${runner} · loglevel=${logLevel} · out=${dry ? "(none — dry run)" : outputDir}\n$ ${par > 1 ? "pabot" : "robot"} ${dry ? "--dryrun " : ""}${par > 1 ? `--processes ${par} ` : ""}${runTests.map((t) => `--test ${t}`).join(" ")}${inc.map((t) => ` --include ${t}`).join("")}${exc.map((t) => ` --exclude ${t}`).join("")}${vars.map((v) => ` --variable ${v}`).join(" ")} ${runSuites.join(" ")}\n…`);
      const out = await api.runTests(root, runSuites, vars, logLevel, settings.robot.python.trim() || easyrf?.python.path.trim() || "", outputDir, runTests, inc, exc, dry, par);
      setLog(out.slice(-12000) || (dry ? "(dry-run passed — no output)" : "(no output)"));
      if (!dry) {
        // Best-effort completion summary for toast + auto-open of Results.
        // The nonce lets the host match completions to queued requests.
        try {
          const xml = `${root.replace(/\/$/, "")}/${outputDir}/output.xml`;
          const s = await api.resultsSummary(xml);
          onFinished?.({ passed: s.passed, failed: s.failed, skipped: s.skipped }, nonce ?? 0);
        } catch {
          onFinished?.(null, nonce ?? 0);
        }
      }
    } catch (e: any) {
      setLog(String(e));
      // Infra failure (no suites, bad python, killed run): still report so a
      // profile queue can advance instead of stalling forever.
      if (!dry) onFinished?.(null, nonce ?? 0);
    } finally {
      setBusy(false);
      setStartedAt(null);
    }
  }

  async function copyCmd() {
    const cmd = buildCommand(effectivePy(), effectiveVars(), testList(), tagList(includeTags), tagList(excludeTags), false, parallel);
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      void copyFallback(cmd);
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
        {!available.length && <span style={{ color: "var(--muted)", fontSize: 12 }}>{t("runner.suitesFallback")} {suites.join(", ")}</span>}
      </div>
      <div className="row wrap" style={{ margin: "6px 0" }}>
        <input value={testFilter} onChange={(e) => setTestFilter(e.target.value)} placeholder={t("runner.testFilter")}
          title={t("tip.runnerTests")} style={{ flex: "1 1 140px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <input value={includeTags} onChange={(e) => setIncludeTags(e.target.value)} placeholder={t("runner.include")}
          title={t("tip.runnerInclude")} style={{ flex: "1 1 140px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <input value={excludeTags} onChange={(e) => setExcludeTags(e.target.value)} placeholder={t("runner.exclude")}
          title={t("tip.runnerExclude")} style={{ flex: "1 1 140px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <label title={t("tip.runnerParallel")} style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          ⚡×<input type="number" min={0} max={32} value={parallel} onChange={(e) => setParallel(Math.max(0, Number(e.target.value) || 0))} style={{ width: 52 }} />
        </label>
      </div>
      <div className="row wrap" style={{ margin: "6px 0" }}>
        <input value={adhoc} onChange={(e) => setAdhoc(e.target.value)} placeholder={t("runner.extraVars")} title={t("tip.runnerAdhoc")}
          style={{ flex: "1 1 160px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="pill" title={t("tip.runnerActiveSet")}>🧪 {activeSet?.name ?? t("tip.noSet")} · {env}</span>
        <span className="pill" title={t("tip.runnerLogLevel")}>{logLevel}</span>
        <button onClick={onManage} title={t("tip.runnerManage")}>{t("runner.env")}</button>
        <button onClick={copyCmd} title={t("tip.runnerCopyCmd")}>{copied ? t("runner.copied") : t("runner.copyCmd")}</button>
        <button onClick={() => run(true)} disabled={!root || !suites.length || busy} title={t("tip.runnerValidate")}>{t("runner.validate")}</button>
        <button className="primary" onClick={() => run(false)} disabled={!root || !suites.length || busy}>{busy ? t("runner.running") : t("runner.run")}</button>
        {busy && <button onClick={stop} title={t("tip.runnerStop")}>{t("runner.stop")}</button>}
        {busy && startedAt != null && (
          <span className="pill" dir="ltr" title={t("runner.elapsedHint")} style={{ fontFamily: "var(--mono)" }}>⏱ {fmtElapsed(now - startedAt)}</span>
        )}
      </div>
      <pre className="log" ref={logRef}>{log}</pre>
    </div>
  );
}
