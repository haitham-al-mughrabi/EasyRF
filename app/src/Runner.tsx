import { useEffect, useMemo, useRef, useState } from "react";
import { api, type ProjectConfig, type ProjectTag, type SuiteTests } from "./api";
import { effectiveOutputDir, effectiveLogLevel, effectivePython, effectiveVars, envSummary, getActiveEnv } from "./env";
import type { Settings } from "./settings";
import { getBreakpoints } from "./robotEditorDebug";
import { listen } from "@tauri-apps/api/event";
import { isSecretVar, redactVar } from "./qualityLogic";
import { computeFlaky } from "./robotEditorGitLens";

import { useT } from "./i18n";
import { FlaskConical, Folder, Timer, Zap } from "lucide-react";
import { LineMdLoadingLoop } from "./lineMdIcons";
import { MotionLoaderCircle } from "./lucideMotionPanels";
import type { LucideMotionHandle } from "./lucideMotionBase";
import { normalizeIconPack } from "./icons";
import { copyFallback } from "./dialog";
import { joinRoot, stripRootPrefix } from "./paths";

function quote(s: string) {
  return /\s/.test(s) ? `"${s}"` : s;
}

type TestMode = "all" | "include" | "exclude";

export default function Runner({ root, settings, config, onManage, runRequest, onConsumedRun, onFinished, onBusyChange }: { root: string; settings: Settings; config: ProjectConfig | null; onManage: () => void; runRequest?: { suites: string[]; tests: string[]; vars: string[]; tagsInclude?: string[]; tagsExclude?: string[]; nonce: number } | null; onConsumedRun: () => void; onFinished?: (summary: { passed: number; failed: number; skipped: number } | null, nonce: number) => void; onBusyChange?: (busy: boolean) => void }) {
  const { t } = useT();
  const [suites, setSuites] = useState<string[]>(["Tests/Smoke.robot"]);
  const [available, setAvailable] = useState<string[]>([]);
  const [suitesTruncated, setSuitesTruncated] = useState(false);
  const [suiteQuery, setSuiteQuery] = useState("");
  const [adhoc, setAdhoc] = useState("");
  const [pickedTests, setPickedTests] = useState<string[]>([]);
  const [testMode, setTestMode] = useState<TestMode>("all");
  const [incTags, setIncTags] = useState<string[]>([]);
  const [excTags, setExcTags] = useState<string[]>([]);
  const [parallel, setParallel] = useState(0);
  const [pyHint, setPyHint] = useState("python3");
  const [log, setLog] = useState(t("runner.initial"));
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  // Runner busy spinner follows the icon pack: Motion loader for the
  // lucide-animated pack (auto-started via ref), SMIL loop otherwise.
  const motionPack = normalizeIconPack((settings as Settings).appearance?.iconPack) === "lucidemotion";
  const loaderRef = useRef<LucideMotionHandle | null>(null);
  useEffect(() => {
    if (busy) loaderRef.current?.startAnimation();
    else loaderRef.current?.stopAnimation();
  }, [busy]);
  const [now, setNow] = useState(() => Date.now());
  // Test picker data + dropdown UI.
  const [suiteTests, setSuiteTests] = useState<SuiteTests[]>([]);
  const [testsLoading, setTestsLoading] = useState(false);
  const [suiteErr, setSuiteErr] = useState("");
  const [testsOpen, setTestsOpen] = useState(false);
  const [testsQuery, setTestsQuery] = useState("");
  // Tag picker data + dropdown UI.
  const [allTags, setAllTags] = useState<ProjectTag[]>([]);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagsQuery, setTagsQuery] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [quar, setQuar] = useState<string[]>(() => {
    try { const p = JSON.parse(localStorage.getItem("easyrf.quarantine.v1") || "[]"); return Array.isArray(p) ? p.filter((x) => typeof x === "string").slice(0, 500) : []; }
    catch { return []; }
  });
  const [traceOnce, setTraceOnce] = useState(false);
  const [flaky, setFlaky] = useState<{ name: string; runs: number; fails: number; rate: number }[] | null>(null);
  const [flakyBusy, setFlakyBusy] = useState(false);

  async function loadFlaky() {
    if (!root || flakyBusy) return;
    setFlakyBusy(true);
    try {
      const info = await computeFlaky(root, 5);
      setFlaky(Object.entries(info).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.rate - a.rate).slice(0, 50));
    } catch { setFlaky([]); }
    finally { setFlakyBusy(false); }
  }

  function quarantineFlaky() {
    if (!flaky?.length) return;
    const cur = new Set([...quar, ...flaky.map((f) => f.name)].slice(0, 500));
    const next = [...cur];
    setQuar(next);
    try { localStorage.setItem("easyrf.quarantine.v1", JSON.stringify(next)); } catch {}
    setPickedTests(next);
    setTestMode("exclude");
  }

  const bpCount = useMemo(() => {
    if (!root) return 0;
    try {
      let n = 0;
      for (const s of suites) {
        const abs = joinRoot(root, s);
        n += (getBreakpoints(abs)?.length ?? 0) + (getBreakpoints(s)?.length ?? 0);
      }
      return n;
    } catch { return 0; }
  }, [root, suites]);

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
  const active = getActiveEnv(easyrf);
  const logLevel = effectiveLogLevel(easyrf, active, settings.robot.logLevel);
  const outputDir = effectiveOutputDir(easyrf, active, "Results/Reports");
  const envKey = `${root}::${active.name}::${JSON.stringify(active.suites)}::${active.tests.join(",")}::${active.include_tags.join(",")}::${active.exclude_tags.join(",")}::${active.parallel}`;

  // The active env preset owns the run: switching env (or project) applies
  // its suites/tests/tags/parallel. Ad-hoc vars stay user-owned (temporary).
  const appliedEnvRef = useRef("");
  useEffect(() => {
    if (!root || appliedEnvRef.current === envKey) return;
    appliedEnvRef.current = envKey;
    setSuites(active.suites.length ? [...active.suites] : ["Tests"]);
    setPickedTests([...active.tests]);
    setTestMode(active.tests.length ? "include" : "all");
    setIncTags([...active.include_tags]);
    setExcTags([...active.exclude_tags]);
    setParallel(active.parallel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [envKey, root]);

  function applyPreset() {
    setSuites(active.suites.length ? [...active.suites] : ["Tests"]);
    setPickedTests([...active.tests]);
    setTestMode(active.tests.length ? "include" : "all");
    setIncTags([...active.include_tags]);
    setExcTags([...active.exclude_tags]);
    setParallel(active.parallel);
    setAdhoc("");
  }

  const isModified =
    JSON.stringify([...suites].sort()) !== JSON.stringify([...active.suites].sort()) ||
    testMode !== (active.tests.length ? "include" : "all") ||
    [...pickedTests].sort().join(",") !== [...active.tests].sort().join(",") ||
    [...incTags].sort().join(",") !== [...active.include_tags].sort().join(",") ||
    [...excTags].sort().join(",") !== [...active.exclude_tags].sort().join(",") ||
    parallel !== active.parallel ||
    adhoc.trim() !== "";

  // Discover .robot files (flat list, cheap even at 10k suites) + project
  // tags once per project. Falls back to the explorer tree on old backends.
  useEffect(() => {
    if (!root) return;
    api.detectPython().then((p) => setPyHint(p.python)).catch(() => {});
    api.projectTags(root).then(setAllTags).catch(() => setAllTags([]));
    const applyFiles = (files: string[]) => {
      if (!files.length) return;
      setAvailable(files);
      // Only default to the first discovered suite when the env preset
      // doesn't name a real suite (fresh projects, empty presets).
      if (!active.suites.length || (active.suites.length === 1 && active.suites[0] === "Tests")) {
        setSuites(files.slice(0, 1));
      }
    };
    api.listRobotSuites(root).then((res) => {
      setSuitesTruncated(res.truncated);
      applyFiles(res.files);
    }).catch(() => {
      api.listTree(root).then((t: any) => {
        const found: string[] = [];
        const walk = (n: any) => {
          if (!n.is_dir && n.path.endsWith(".robot") && n.path.includes("Tests")) {
            found.push(stripRootPrefix(root, n.path));
          }
          (n.children ?? []).forEach(walk);
        };
        walk(t);
        applyFiles(found);
      }).catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  // Suite test lists load on demand (picker open, refresh, run) — never
  // eagerly. Parsing thousands of suites on every checkbox click is what
  // made big projects unusable. While the picker is open, suite changes
  // reload in the background (debounced).
  const suitesKey = JSON.stringify([...suites].sort());
  useEffect(() => {
    if (!testsOpen || !root || !suites.length) return;
    setTestsLoading(true);
    setSuiteErr("");
    const id = setTimeout(() => {
      void api.listSuiteTests(root, suites).then((rows) => {
        setSuiteTests(rows);
        setTestsLoading(false);
      }).catch((e: any) => {
        setSuiteTests([]);
        setSuiteErr(String(e));
        setTestsLoading(false);
      });
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testsOpen, root, suitesKey]);

  async function refreshSuiteTests(): Promise<SuiteTests[]> {
    if (!root || !suites.length) {
      setSuiteTests([]);
      return [];
    }
    setTestsLoading(true);
    setSuiteErr("");
    try {
      const rows = await api.listSuiteTests(root, suites);
      setSuiteTests(rows);
      return rows;
    } catch (e: any) {
      setSuiteErr(String(e));
      return suiteTests;
    } finally {
      setTestsLoading(false);
    }
  }

  // Ordered unique test names known from the loaded suite data.
  const knownTests = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const e of suiteTests) {
      for (const tst of e.tests) {
        if (!seen.has(tst.name)) {
          seen.add(tst.name);
          out.push(tst.name);
        }
      }
    }
    return out;
  }, [suiteTests]);

  const missingSuites = useMemo(() => suiteTests.filter((e) => e.missing).map((e) => e.suite), [suiteTests]);
  const totalTests = knownTests.length;

  /** Effective --test flags for the current picker state. */
  function resolveTestFlags(cache: SuiteTests[], tests: string[], mode: TestMode): string[] {
    if (mode === "include") return [...tests];
    if (mode === "exclude") {
      const skip = new Set(tests);
      const out: string[] = [];
      const seen = new Set<string>();
      for (const e of cache) {
        for (const tst of e.tests) {
          if (!skip.has(tst.name) && !seen.has(tst.name)) {
            seen.add(tst.name);
            out.push(tst.name);
          }
        }
      }
      return out;
    }
    return [];
  }

  /** Suites for the run: selection plus files owning picked tests (include mode). */
  function runSuitesFor(cache: SuiteTests[], tests: string[], mode: TestMode): string[] {
    if (mode !== "include" || !tests.length) return suites;
    const want = new Set(tests);
    const owners = new Set<string>();
    for (const e of cache) {
      if (e.tests.some((tst) => want.has(tst.name))) owners.add(e.file);
    }
    const out = [...suites];
    for (const f of owners) {
      if (!out.includes(f)) out.push(f);
    }
    return out;
  }

  function toggle(s: string) {
    setSuites((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  }

  /** Folder header checkbox: select/deselect every suite file in the folder. */
  function toggleFolder(files: string[]) {
    const all = files.every((f) => suites.includes(f));
    if (all) setSuites((prev) => prev.filter((x) => !files.includes(x)));
    else setSuites((prev) => [...prev, ...files.filter((f) => !prev.includes(f))]);
  }

  function toggleTest(name: string) {
    const has = pickedTests.includes(name);
    // Auto-select the file(s) owning the checked test.
    if (!has) {
      const owners = suiteTests.filter((e) => e.tests.some((tst) => tst.name === name)).map((e) => e.file);
      if (owners.length) {
        setSuites((prev) => {
          const next = [...prev];
          for (const f of owners) if (!next.includes(f)) next.push(f);
          return next;
        });
      }
    }
    const next = has ? pickedTests.filter((x) => x !== name) : [...pickedTests, name];
    setPickedTests(next);
    if (!has && testMode === "all") setTestMode("include");
    else if (has && next.length === 0) setTestMode("all");
  }

  function toggleTag(list: string[], setList: (v: string[]) => void, other: string[], tag: string) {
    if (list.includes(tag)) setList(list.filter((x) => x !== tag));
    else {
      setList([...list, tag]);
      // A tag can't be included and excluded at once — last action wins.
      if (other.includes(tag)) {
        if (other === incTags) setIncTags(incTags.filter((x) => x !== tag));
        else setExcTags(excTags.filter((x) => x !== tag));
      }
    }
  }

  function varsNow() {
    const adhocVars = adhoc.split("\n").map((v) => v.trim()).filter(Boolean);
    return effectiveVars(active, adhocVars);
  }

  function pyNow() {
    return effectivePython(easyrf, active, settings.robot.python) || pyHint;
  }

  function buildCommand(py: string, vars: string[], tests: string[], inc: string[], exc: string[], dry: boolean, par: number, runSuites: string[]) {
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
      ...runSuites.map(quote),
    );
    return parts.join(" ");
  }

  const consumedNonce = useRef(0);
  const logRef = useRef<HTMLPreElement | null>(null);
  useEffect(() => {
    if (runRequest && runRequest.nonce !== consumedNonce.current) {
      consumedNonce.current = runRequest.nonce;
      setSuites(runRequest.suites);
      setPickedTests([...runRequest.tests]);
      setTestMode(runRequest.tests.length ? "include" : "all");
      if (runRequest.vars.length) setAdhoc(runRequest.vars.join("\n"));
      if (runRequest.tagsInclude?.length) setIncTags([...runRequest.tagsInclude]);
      if (runRequest.tagsExclude?.length) setExcTags([...runRequest.tagsExclude]);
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

  /** Short preview of --test flags (the full list can be thousands long). */
  function flagsPreview(flags: string[]) {
    if (flags.length <= 8) return flags.map((t) => `--test ${t}`).join(" ");
    return `--test ${flags.slice(0, 5).join(" --test ")} … (+${flags.length - 5} more)`;
  }

  async function run(dry = false, suitesOverride?: string[], testsOverride?: string[], adhocOverride?: string[], tagsIncOverride?: string[], tagsExcOverride?: string[], nonce?: number, logLevelOverride?: string) {
    // No test filtering -> no test data needed (skip parsing entirely).
    const cache = testsOverride || testMode === "all" ? suiteTests : await refreshSuiteTests();
    // Exclude-expansion against a capped listing would silently drop tests.
    if (!testsOverride && testMode === "exclude" && cache.some((e) => e.truncated)) {
      setLog(t("runner.excludeTruncated"));
      if (!dry) onFinished?.(null, nonce ?? 0);
      return;
    }
    const runSuites = suitesOverride ?? runSuitesFor(cache, pickedTests, testMode);
    const runTests = testsOverride ?? resolveTestFlags(cache, pickedTests, testMode);
    const runAdhoc = adhocOverride ?? adhoc.split("\n").map((v) => v.trim()).filter(Boolean);
    if (!root || !runSuites.length) return;
    setBusy(true);
    onBusyChange?.(true);
    setStartedAt(Date.now());
    setNow(Date.now());
    const lvl = logLevelOverride || (traceOnce ? "TRACE" : logLevel);
    const rid = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    let unlisten: (() => void) | null = null;
    try {
      const vars = effectiveVars(active, runAdhoc);
      const inc = tagsIncOverride ?? incTags;
      const exc = tagsExcOverride ?? excTags;
      const par = parallel;
      const py = pyNow() || (await api.detectPython()).python;
      const runner = par > 1 ? `pabot x${par}` : "robot";
      const scope = runTests.length ? flagsPreview(runTests) : `all tests in ${runSuites.length} suite${runSuites.length === 1 ? "" : "s"}`;
      const exclNote = !testsOverride && testMode === "exclude" && pickedTests.length ? ` (excluding ${pickedTests.join(", ")})` : "";
      const bpNote = bpCount ? ` · breakpoints ${bpCount} (simulated — run pauses are manual)` : "";
      const safeVars = vars.map(redactForLog);
      setLog(`using ${py} · ${runner} · env=${active.name} · loglevel=${lvl} · out=${dry ? "(none — dry run)" : outputDir}${bpNote}\n$ ${par > 1 ? "pabot" : "robot"} ${dry ? "--dryrun " : ""}${par > 1 ? `--processes ${par} ` : ""}${scope}${exclNote}${inc.map((t) => ` --include ${t}`).join("")}${exc.map((t) => ` --exclude ${t}`).join("")}${safeVars.map((v) => ` --variable ${v}`).join(" ")} ${runSuites.join(" ")}\n…\n`);
      try {
        unlisten = await listen("run-output", (ev: any) => {
          const p = (ev?.payload ?? {}) as { run_id?: string; chunk?: string; done?: boolean };
          if (p.run_id !== rid) return;
          if (p.done) return;
          if (typeof p.chunk === "string" && p.chunk) setLog((prev) => (prev + p.chunk).slice(-30000));
        });
      } catch { unlisten = null; }
      let out = "";
      try {
        out = await api.runTestsLive(root, runSuites, vars, lvl, py, outputDir, runTests, inc, exc, dry, par, rid);
      } catch (e: any) {
        // Fallback to the blocking runner (old backend / invoke error).
        try { unlisten?.(); } catch {}
        unlisten = null;
        out = await api.runTests(root, runSuites, vars, lvl, py, outputDir, runTests, inc, exc, dry, par);
      }
      setLog(out.slice(-12000) || (dry ? "(dry-run passed — no output)" : "(no output)"));
      if (!dry) {
        // Best-effort completion summary for toast + auto-open of Results.
        // The nonce lets the host match completions to queued requests.
        try {
          const xml = joinRoot(root, outputDir, "output.xml");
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
      try { unlisten?.(); } catch {}
      setBusy(false);
      onBusyChange?.(false);
      setStartedAt(null);
      setTraceOnce(false);
    }
  }

  function excludeQuarantined() {
    if (!quar.length) return;
    // Quarantine = test-name exclusion (uses the exclude-mode expansion path).
    const cur = new Set(pickedTests);
    for (const q of quar) cur.add(q);
    setPickedTests([...cur]);
    setTestMode("exclude");
  }

  async function copyCmd() {
    // Exclude-expansion needs fresh data; every other mode resolves locally.
    const cache = testMode === "exclude" ? await refreshSuiteTests() : suiteTests;
    if (testMode === "exclude" && cache.some((e) => e.truncated)) {
      setLog(t("runner.excludeTruncated"));
      return;
    }
    const flags = resolveTestFlags(cache, pickedTests, testMode);
    const cmd = buildCommand(pyNow(), varsNow(), flags, incTags, excTags, false, parallel, runSuitesFor(cache, pickedTests, testMode));
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      void copyFallback(cmd);
    }
  }

  function redactForLog(v: string): string { return redactVar(v); }

  function buildCiYaml(): string {
    const py = (pyNow() || "python3").replace(/"/g, "");
    const vars = varsNow();
    const varLines = vars.map((v) => {
      const m = v.match(/^([^:=]+)([:=])(.*)$/);
      if (!m) return '          --variable "' + v.replace(/"/g, '\\"') + '" \\';
      const n = m[1], sep = m[2];
      if (isSecretVar(v)) {
        const key = n.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
        return '          --variable "' + n + sep + '$' + '{{ secrets.' + key + ' }}" \\';
      }
      return '          --variable "' + v.replace(/"/g, '\\"') + '" \\';
    });
    const cmdParts = [
      `${py} -m ${parallel > 1 ? `pabot --processes ${parallel}` : "robot"}`,
      " --pythonpath .",
      ` --loglevel ${logLevel}`,
      " --outputdir Results/Reports",
      ...pickedTests.map((tst) => ` --test "${tst.replace(/"/g, '\\"')}"`),
      ...incTags.map((tg) => ` --include "${tg}"`),
      ...excTags.map((tg) => ` --exclude "${tg}"`),
      ...varLines.map((l) => `\n${l.slice(0, -2)}`).join(""),
      ...suites.map((s) => ` "${s}"`),
    ];
    const runCmd = cmdParts.join("").replace(/\n\s*\n/g, "\n");
    return [
      "name: Robo-H Robot Tests",
      "",
      "on:",
      "  push:",
      "  pull_request:",
      "  workflow_dispatch:",
      "",
      "jobs:",
      "  robot:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - uses: actions/setup-python@v5",
      "        with:",
      '          python-version: "3.11"',
      "      - name: Install deps",
      "        run: |",
      "          pip install -U pip",
      '          pip install robotframework rpaframework-browser || pip install robotframework-browser || true',
      ...(parallel > 1 ? ['          pip install robotframework-pabot || true'] : []),
      "          rfbrowser init || python -m Browser.entry init || true",
      "      - name: Run Robot",
      "        run: |",
      `          ${runCmd}`,
      "      - uses: actions/upload-artifact@v4",
      "        if: always()",
      "        with:",
      "          name: robot-reports",
      "          path: Results/Reports",
      "",
    ].join("\n");
  }

  async function copyCi() {
    const yml = buildCiYaml();
    try { await navigator.clipboard.writeText(yml); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { void copyFallback(yml); }
  }

  function downloadCi() {
    const yml = buildCiYaml();
    const blob = new Blob([yml], { type: "text/yaml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "easyrf-tests.yml";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const testsSummary = testMode === "all" || !pickedTests.length
    ? t("runner.testsAllLabel")
    : testMode === "include"
      ? pickedTests.join(", ")
      : t("runner.testsSummaryExcl", { n: pickedTests.length });
  const truncatedAny = suiteTests.some((e) => e.truncated);
  const tagsSummary = [...incTags.map((x) => `+${x}`), ...excTags.map((x) => `−${x}`)].join(" ") || t("runner.tagsAll");
  const q = testsQuery.trim().toLowerCase();
  const shownSuites = q
    ? suiteTests.map((e) => ({ ...e, tests: e.tests.filter((tst) => `${tst.name}\n${tst.tags.join(" ")}`.toLowerCase().includes(q)) })).filter((e) => e.tests.length)
    : suiteTests;
  const tq = tagsQuery.trim().toLowerCase();
  const shownTags = tq ? allTags.filter((tg) => tg.tag.toLowerCase().includes(tq)) : allTags;
  const SUITE_RENDER_CAP = 150;
  const sq = suiteQuery.trim().toLowerCase();
  const unselectedSuites = available.filter((s) => !suites.includes(s) && (!sq || s.toLowerCase().includes(sq)));
  const cappedUnselected = unselectedSuites.slice(0, SUITE_RENDER_CAP);
  const availableSet = useMemo(() => new Set(available), [available]);
  const cappedSet = useMemo(() => new Set(cappedUnselected), [cappedUnselected]);
  const missingSet = useMemo(() => new Set(missingSuites), [missingSuites]);
  // Custom suite paths (folders from env presets, stale entries): always shown on top.
  const nonFileSuites = suites.filter((s) => !availableSet.has(s));
  // Suites grouped by parent folder so a whole folder is one checkbox.
  const groups = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const f of available) {
      const i = f.lastIndexOf("/");
      const dir = i > 0 ? f.slice(0, i) : ".";
      if (!map.has(dir)) map.set(dir, []);
      map.get(dir)!.push(f);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [available]);
  const renderedSuiteRows = nonFileSuites.length + groups.reduce(
    (a, [, files]) => a + files.filter((f) => suites.includes(f) || cappedSet.has(f)).length, 0);

  return (
    <div>
      <div className="row wrap" style={{ margin: "6px 0" }}>
        <input value={suiteQuery} onChange={(e) => setSuiteQuery(e.target.value)}
          placeholder={t("runner.suiteSearch")} title={t("tip.runnerSuiteSearch")}
          dir="ltr" style={{ flex: "1 1 200px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="muted" style={{ fontSize: 11 }}>{t("runner.suitesCount", { s: suites.length, n: available.length })}</span>
        {suitesTruncated && <span className="pill" style={{ color: "var(--yellow)" }} title={t("runner.suitesTruncatedHint")}>⚠ {t("runner.suitesTruncated")}</span>}
        {suites.length > 0 && <button onClick={() => setSuites([])} title={t("runner.suitesClearHint")}>{t("runner.suitesClear")}</button>}
      </div>
      <div dir="ltr" style={{ maxHeight: 170, overflow: "auto", border: "1px solid var(--border)", borderRadius: 8, padding: 4 }}>
        {nonFileSuites.map((s) => (
          <label key={s} style={{ display: "flex", gap: 8, alignItems: "center", padding: "2px 4px", cursor: "pointer" }}>
            <input type="checkbox" checked onChange={() => toggle(s)} />
            <span title={missingSet.has(s) ? `${s}\n${t("runner.suiteMissing", { n: s })}` : s}
              style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--mono)", fontSize: 12 }}>
              {missingSet.has(s) ? `⚠ ${s}` : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Folder size={12} style={{ flexShrink: 0 }} /> {s}</span>}
            </span>
          </label>
        ))}
        {groups.map(([dir, files]) => {
          const shown = files.filter((f) => suites.includes(f) || cappedSet.has(f));
          if (!shown.length) return null;
          const selectedInGroup = files.filter((f) => suites.includes(f));
          const allChecked = files.every((f) => suites.includes(f));
          return (
            <div key={dir}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", padding: "2px 4px", cursor: "pointer" }}>
                <input type="checkbox" checked={allChecked} onChange={() => toggleFolder(files)} />
                <span title={dir} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--mono)", fontSize: 12, fontWeight: 700 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Folder size={12} style={{ flexShrink: 0 }} /> {dir} ({selectedInGroup.length}/{files.length})</span>
                </span>
              </label>
              {shown.filter((f) => suites.includes(f)).map((f) => (
                <label key={f} style={{ display: "flex", gap: 8, alignItems: "center", padding: "2px 4px 2px 26px", cursor: "pointer" }}>
                  <input type="checkbox" checked onChange={() => toggle(f)} />
                  <span title={f} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--mono)", fontSize: 12 }}>{f.slice(dir.length + 1)}</span>
                </label>
              ))}
              {shown.filter((f) => !suites.includes(f)).map((f) => (
                <label key={f} style={{ display: "flex", gap: 8, alignItems: "center", padding: "2px 4px 2px 26px", cursor: "pointer" }}>
                  <input type="checkbox" checked={false} onChange={() => toggle(f)} />
                  <span title={f} style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--mono)", fontSize: 12 }}>{f.slice(dir.length + 1)}</span>
                </label>
              ))}
            </div>
          );
        })}
        {!available.length && !suites.length && <span style={{ color: "var(--muted)", fontSize: 12 }}>{t("runner.suitesFallback")}</span>}
        {renderedSuiteRows === 0 && (available.length > 0 || suites.length > 0) && <span style={{ color: "var(--muted)", fontSize: 12 }}>{t("runner.suiteNoMatch")}</span>}
      </div>
      {unselectedSuites.length > cappedUnselected.length && (
        <div className="muted" style={{ fontSize: 11 }}>{t("runner.suitesCapped", { n: cappedUnselected.length, total: unselectedSuites.length })}</div>
      )}
      {missingSuites.length > 0 && <div className="muted" style={{ fontSize: 11, color: "var(--yellow)" }} title={missingSuites.join("\n")}>⚠ {t("runner.suiteMissing", { n: missingSuites.join(", ") })}</div>}
      <div className="row wrap" style={{ margin: "6px 0" }}>
        <span style={{ position: "relative" }}>
          <button onClick={() => setTestsOpen((o) => !o)} title={suiteErr || t("tip.runnerTests")}
            style={suiteErr ? { borderColor: "var(--red)" } : undefined}>
            {t("runner.tests")}: <span dir="ltr" style={{ fontFamily: "var(--mono)", maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "inline-block", verticalAlign: "bottom" }}>{testsSummary}</span>
            {testsLoading ? " …" : testsOpen ? " ▲" : " ▼"}
          </button>
          {testsOpen && (
            <>
              <div className="dock-menu-veil" onClick={() => setTestsOpen(false)} onContextMenu={(e) => { e.preventDefault(); setTestsOpen(false); }} />
              <div className="dock-menu" style={{ position: "absolute", insetInlineStart: 0, top: "calc(100% + 6px)", minWidth: 340, maxWidth: "min(480px, 90vw)", maxHeight: 380, overflow: "auto", zIndex: 80 }}>
                <div style={{ padding: "4px 8px" }}>
                  <div className="row" style={{ gap: 4 }}>
                    {(["all", "include", "exclude"] as TestMode[]).map((m) => (
                      <button key={m} className={testMode === m ? "active" : ""} style={{ width: "auto" }} onClick={() => {
                        setTestMode(m);
                        if (m === "all") setPickedTests([]);
                      }}>{t(`runner.mode${m[0].toUpperCase()}${m.slice(1)}` as any)}</button>
                    ))}
                    <span style={{ flex: 1 }} />
                    <button onClick={() => { setPickedTests([]); setTestMode("all"); }} style={{ width: "auto" }} title={t("runner.clearHint")}>{t("runner.clear")}</button>
                  </div>
                </div>
                <div style={{ padding: "4px 8px" }}>
                  <input value={testsQuery} onChange={(e) => setTestsQuery(e.target.value)} autoFocus
                    placeholder={t("runner.testsSearch")} dir="ltr"
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
                <div className="row wrap" style={{ padding: "0 8px 4px", fontSize: 11 }}>
                  <button style={{ width: "auto", fontSize: 11 }} onClick={() => void refreshSuiteTests()} disabled={testsLoading || !suites.length} title={t("tip.runnerTestsRefresh")}>↻ {t("common.refresh")}</button>
                  <span className="muted">
                    {testsLoading ? "…" : t("runner.testsFound", { n: totalTests, f: suiteTests.length })}
                  </span>
                  <span style={{ flex: 1 }} />
                  {truncatedAny && <span style={{ color: "var(--yellow)" }} title={t("runner.testsTruncatedHint")}>⚠ {t("runner.testsTruncated")}</span>}
                </div>
                {!shownSuites.length && !suiteErr && suites.length > 0 && <div className="muted" style={{ padding: "4px 8px", fontSize: 12 }}>{t("runner.noTests")}</div>}
                {!shownSuites.length && !suiteErr && !suites.length && <div className="muted" style={{ padding: "4px 8px", fontSize: 12 }}>{t("runner.pickSuiteFirst")}</div>}
                {suiteErr && (
                  <div style={{ padding: "4px 8px", fontSize: 12, color: "var(--red)" }}>
                    {t("runner.suiteErr", { e: suiteErr })}
                    {suiteErr.includes("list_suite_tests") && (
                      <div className="muted" style={{ marginTop: 4 }}>{t("runner.backendStale")}</div>
                    )}
                  </div>
                )}
                {shownSuites.slice(0, 200).map((e) => (
                  <div key={e.file}>
                    <div className="muted" dir="ltr" style={{ padding: "4px 8px 0", fontSize: 11, fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>
                      {e.file} ({e.tests.length}){e.truncated ? " ⚠" : ""}
                    </div>
                    {e.tests.map((tst) => (
                      <label key={`${e.file}::${tst.name}`} dir="ltr"
                        style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", padding: "3px 8px", borderRadius: 6 }}
                        onMouseEnter={(ev) => (ev.currentTarget.style.background = "var(--panel2)")}
                        onMouseLeave={(ev) => (ev.currentTarget.style.background = "transparent")}>
                        <input type="checkbox" checked={pickedTests.includes(tst.name)}
                          onChange={() => toggleTest(tst.name)} />
                        <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{tst.name}</span>
                        {tst.tags.slice(0, 3).map((tg) => (
                          <span key={tg} className="pill" style={{ fontSize: 10 }}>{tg}</span>
                        ))}
                      </label>
                    ))}
                  </div>
                ))}
                {shownSuites.length > 200 && (
                  <div className="muted" style={{ padding: "4px 8px", fontSize: 11 }}>{t("runner.testsCapped", { n: shownSuites.length - 200 })}</div>
                )}
              </div>
            </>
          )}
        </span>
        <span style={{ position: "relative" }}>
          <button onClick={() => setTagsOpen((o) => !o)} title={t("tip.runnerTags")}>
            {t("runner.tagsTitle")}: <span dir="ltr" style={{ fontFamily: "var(--mono)", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "inline-block", verticalAlign: "bottom" }}>{tagsSummary}</span>
            {tagsOpen ? " ▲" : " ▼"}
          </button>
          {tagsOpen && (
            <>
              <div className="dock-menu-veil" onClick={() => setTagsOpen(false)} onContextMenu={(e) => { e.preventDefault(); setTagsOpen(false); }} />
              <div className="dock-menu" style={{ position: "absolute", insetInlineStart: 0, top: "calc(100% + 6px)", minWidth: 300, maxWidth: "min(420px, 90vw)", maxHeight: 340, overflow: "auto", zIndex: 80 }}>
                <div style={{ padding: "4px 8px", display: "flex", gap: 4 }}>
                  <input value={customTag} onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => {
                      const v = customTag.trim();
                      if (e.key === "Enter" && v) {
                        if (!incTags.includes(v)) setIncTags([...incTags, v]);
                        setCustomTag("");
                      }
                    }}
                    placeholder={t("runner.customTagPh")} dir="ltr"
                    style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                  <button disabled={!customTag.trim()} onClick={() => {
                    const v = customTag.trim();
                    if (v && !incTags.includes(v)) setIncTags([...incTags, v]);
                    setCustomTag("");
                  }}>+ {t("runner.tagInclude")}</button>
                </div>
                <div style={{ padding: "4px 8px" }}>
                  <input value={tagsQuery} onChange={(e) => setTagsQuery(e.target.value)}
                    placeholder={t("runner.tagsSearch")} dir="ltr"
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                </div>
                {!shownTags.length && <div className="muted" style={{ padding: "4px 8px", fontSize: 12 }}>{t("runner.noTags")}</div>}
                {shownTags.map((tg) => (
                  <div key={tg.tag} className="git-row" dir="ltr">
                    <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontFamily: "var(--mono)", fontSize: 12 }}>
                      {tg.tag} <span className="muted">×{tg.count}</span>
                    </span>
                    <button className={incTags.includes(tg.tag) ? "active" : ""} onClick={() => toggleTag(incTags, setIncTags, excTags, tg.tag)} title={t("tip.runnerInclude")}>+ {t("runner.tagInclude")}</button>
                    <button className={excTags.includes(tg.tag) ? "active" : ""} onClick={() => toggleTag(excTags, setExcTags, incTags, tg.tag)} title={t("tip.runnerExclude")}>− {t("runner.tagExclude")}</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </span>
        <label title={t("tip.runnerParallel")} style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <Zap size={12} style={{ verticalAlign: "-2px" }} />×<input type="number" min={0} max={32} value={parallel} onChange={(e) => setParallel(Math.max(0, Number(e.target.value) || 0))} style={{ width: 52 }} />
        </label>
      </div>
      <div className="row wrap" style={{ margin: "6px 0" }}>
        <input value={adhoc} onChange={(e) => setAdhoc(e.target.value)} placeholder={t("runner.extraVars")} title={t("tip.runnerAdhoc")}
          style={{ flex: "1 1 160px", minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} />
        <span className="pill" title={`${t("tip.runnerActiveSet")}\n${envSummary(active)}\n${varsNow().join("\n")}`}><span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><FlaskConical size={12} /> {active.name}</span></span>
        <span className="pill" title={t("tip.runnerLogLevel")}>{traceOnce ? "TRACE (once)" : logLevel}</span>
        {!!bpCount && <span className="pill" title="Breakpoints in the selected suites (simulated — Alt+Click gutter to toggle)">● {bpCount} bp</span>}
        {!!quar.length && (
          <button onClick={excludeQuarantined} title={`Exclude ${quar.length} quarantined test(s) via test-name exclusion`}>
            ⛔ {quar.length}
          </button>
        )}
        <button onClick={() => void loadFlaky()} disabled={!root || flakyBusy} title="Detect flaky tests from the last 5 runs (pass↔fail)">
          {flakyBusy ? "…" : `Flaky${flaky?.length ? ` (${flaky.length})` : ""}`}
        </button>
        {!!flaky?.length && (
          <button onClick={quarantineFlaky} title={`Quarantine all ${flaky.length} flaky test(s) (excludes them from runs)`}>
            ⛔ Flaky
          </button>
        )}
        {isModified && <button onClick={applyPreset} title={t("runner.envDrives")}>↺ {t("runner.resetToEnv")}</button>}
        <button onClick={onManage} title={t("tip.runnerManage")}>{t("runner.env")}</button>
        <button onClick={copyCmd} title={t("tip.runnerCopyCmd")}>{copied ? t("runner.copied") : t("runner.copyCmd")}</button>
        <button onClick={copyCi} title="Copy GitHub Actions workflow for this run config">Copy CI</button>
        <button onClick={downloadCi} title="Download easyrf-tests.yml workflow">.yml</button>
        <button onClick={() => run(true)} disabled={!root || !suites.length || busy} title={t("tip.runnerValidate")}>{t("runner.validate")}</button>
        <button onClick={() => { setTraceOnce(true); void run(false); }} disabled={!root || !suites.length || busy} title="Run once with --loglevel TRACE for deep debugging (report + log show keywords)">TRACE</button>
        <button className="primary" onClick={() => run(false)} disabled={!root || !suites.length || busy}>{busy ? (<span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>{motionPack ? <MotionLoaderCircle ref={loaderRef} size={13} title={t("runner.running")} /> : <LineMdLoadingLoop size={13} title={t("runner.running")} />}{t("runner.running")}</span>) : t("runner.run")}</button>
        {busy && <button onClick={stop} title={t("tip.runnerStop")}>{t("runner.stop")}</button>}
        {busy && startedAt != null && (
          <span className="pill" dir="ltr" title={t("runner.elapsedHint")} style={{ fontFamily: "var(--mono)", display: "inline-flex", alignItems: "center", gap: 4 }}><Timer size={12} /> {fmtElapsed(now - startedAt)}</span>
        )}
      </div>
      <pre className="log" ref={logRef}>{log}</pre>
    </div>
  );
}
