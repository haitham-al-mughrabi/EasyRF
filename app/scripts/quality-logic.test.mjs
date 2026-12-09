// Quality-logic verification: failures, timeline, secrets, quarantine,
// recorder mapping, robocop parsing, coverage unrun.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/qualityLogic.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-quality.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-quality.mjs");
const { normalizeFailure, clusterFailures, buildTimeline, isSecretVar, redactVar, toggleInList, titleOf, recStepText, parseRobocopOutput, coverageUnrun } = m;
let n = 0;
let failed = 0;
const eq = (a, b, msg) => {
  n++;
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b));
    failed++;
    process.exitCode = 1;
  } else {
    console.log("ok", msg);
  }
};

// --- normalizeFailure: volatile bits stripped, stable key ---
eq(normalizeFailure(""), "(no message)", "empty message");
eq(normalizeFailure("Element 'Submit' not found"), "Element '<S>' not found", "quotes redacted");
eq(normalizeFailure("Timeout 30000ms exceeded"), "Timeout <N>ms exceeded", "durations redacted");
eq(normalizeFailure("C:\\proj\\Tests\\x.robot:42 failed"), "<PATH> failed", "win path redacted");
eq(normalizeFailure("2026-01-02 03:04:05 error"), "<TIME> error", "timestamps redacted");
eq(normalizeFailure("line 1\nline 1"), "line 1", "first line wins");

// --- clusterFailures: groups by normalized key ---
{
  const flat = [
    { suite: "S", test: { name: "A", message: "Timeout 30000ms", status: "FAIL", elapsed_ms: 10 } },
    { suite: "S", test: { name: "B", message: "Timeout 31000ms", status: "FAIL", elapsed_ms: 10 } },
    { suite: "S", test: { name: "C", message: "OK", status: "PASS", elapsed_ms: 5 } },
  ];
  const clusters = clusterFailures(flat);
  eq(clusters.length, 1, "same normalized failure clusters");
  eq(clusters[0].items.length, 2, "two items in cluster");
}

// --- buildTimeline: sorted, totals, bySuite ---
{
  const flat = [
    { suite: "B", test: { name: "slow", message: "", status: "FAIL", elapsed_ms: 900 } },
    { suite: "A", test: { name: "fast", message: "", status: "PASS", elapsed_ms: 100 } },
  ];
  const t = buildTimeline(flat);
  eq(t.sorted[0].test.name, "slow", "slowest first");
  eq(t.total, 1000, "total sums");
  eq(t.avg, 500, "avg");
  eq(t.bySuite[0][0], "B", "bySuite slowest first");
}

// --- secrets ---
eq(isSecretVar("GH_TOKEN:abc"), true, "token is secret");
eq(isSecretVar("BROWSER:chromium"), false, "browser not secret");
eq(redactVar("GH_TOKEN:abc"), "GH_TOKEN:***", "secret redacted");
eq(redactVar("BROWSER:chromium"), "BROWSER:chromium", "non-secret kept");

// --- quarantine toggle ---
eq(toggleInList([], "A"), ["A"], "quarantine add");
eq(toggleInList(["A"], "A"), [], "quarantine remove");

// --- recorder mapping ---
eq(titleOf("LOGIN_SUBMIT_BUTTON"), "Login Submit Button", "title case");
eq(recStepText("click", "BTN", ""), "Click    ${BTN}", "click step");
eq(recStepText("fill", "EMAIL", "a@b.c"), "Fill Text    ${EMAIL}    a@b.c", "fill step");
eq(recStepText("select", "COUNTRY", "EG"), "Select Options By    ${COUNTRY}    label    EG", "select step");

// --- robocop parsing: severity + grouping ---
{
  const out = [
    "Tests/Smoke.robot:10:1 [W] RuleOne (rule-one) Something off",
    "Tests/Smoke.robot:20:1 [E] RuleTwo (rule-two) Broken",
    "POM/X.resource:5:1 W0001 Old style message",
    "noise without location",
    "/site-packages/whatever.py:1:1 [W] Ignored (x) not a robot file",
  ].join("\n");
  const groups = parseRobocopOutput(out, "/proj");
  eq(groups.length, 2, "two files grouped");
  const smoke = groups.find((g) => g.file === "Tests/Smoke.robot");
  eq(smoke.diagnostics.length, 2, "smoke has two");
  eq(smoke.diagnostics[1].severity, "E", "error severity kept");
  eq(smoke.diagnostics[0].rule, "RuleOne", "rule kept");
}

// --- coverage unrun: basename + file match, capped ---
{
  const unrun = coverageUnrun(["Tests/A.robot", "Tests/B.robot"], ["a"], ["Tests/B.robot"]);
  eq(unrun, [], "all ran -> empty");
  const unrun2 = coverageUnrun(["Tests/A.robot", "Tests/C.robot"], ["a"], []);
  eq(unrun2, ["Tests/C.robot"], "c never run");
}

console.log(`quality-logic: all ${n} assertions passed${failed ? ` (${failed} FAILED)` : ""}`);
