// Signature-help resolution: named-arg awareness + live tracking.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotEditorFeatures.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-sighelp.mjs --log-level=error", { cwd: appDir });

const m = await import("/tmp/easyrf-sighelp.mjs");
const { normSigArgName, resolveSignatureActive, splitRobotCells } = m;
let n = 0;
const eq = (a, b, msg) => {
  n++;
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b));
    process.exitCode = 1;
  } else {
    console.log("ok", msg);
  }
};

// --- arg name normalization ---
eq(normSigArgName("${timeout}=5s"), "timeout", "decl with default");
eq(normSigArgName("timeout"), "timeout", "bare name");
eq(normSigArgName("time_out"), "timeout", "underscores ignored");
eq(normSigArgName("Alert Title"), "alerttitle", "spaces ignored");
eq(normSigArgName("${alert_title}"), "alerttitle", "variable form");
eq(normSigArgName(""), "", "empty");

// --- user's flow: Add Custom Automation Alert with named args ---
const ARGS = ["${alert_title}", "${alert_context}", "${timeout}", "${status_index}", "${context_direction}", "${alert_position}"];
// fresh call, first cell
eq(resolveSignatureActive(ARGS, [], true), { activeParameter: 0, filled: [] }, "fresh call -> arg 0");
// typing first value positionally
eq(resolveSignatureActive(ARGS, ["My Title"], false).activeParameter, 0, "typing first value -> arg 0");
// first named arg given, fresh cell -> next slot
eq(resolveSignatureActive(ARGS, ["alert_title=${alert_title}"], true), { activeParameter: 1, filled: [0] }, "named arg 0 filled -> arg 1");
// typing the second name (partial, no = yet) -> prefix match
eq(resolveSignatureActive(ARGS, ["alert_title=${alert_title}", "alert_con"], false).activeParameter, 1, "partial second name -> arg 1");
// typing a named value keeps its slot highlighted
eq(resolveSignatureActive(ARGS, ["alert_title=${alert_title}", "timeout=${timeout}"], false).activeParameter, 2, "named timeout= stays on timeout");
// out-of-order named arg jumps straight to it
eq(resolveSignatureActive(ARGS, ["status_index=${status_index}"], false), { activeParameter: 3, filled: [3] }, "out-of-order named arg");
// ${...}= form also counts as named
eq(resolveSignatureActive(ARGS, ["${timeout}=${timeout}"], true).filled, [2], "variable-form named arg fills slot");
// unknown = cell falls back to positional slot
eq(resolveSignatureActive(ARGS, ["foo=bar"], false).activeParameter, 0, "unknown key -> positional 0");
// all filled -> stays on last
eq(
  resolveSignatureActive(ARGS, ARGS.map((a) => `${a.replace(/[$@&%{}]/g, "")}=\${x}`), true).activeParameter,
  5,
  "all filled -> last slot",
);

// --- cell splitting sanity (2-space RF cells) ---
eq(splitRobotCells("Log    hello"), ["Log", "hello"], "basic cells");
eq(splitRobotCells("...    timeout=${timeout}"), ["...", "timeout=${timeout}"], "continuation cells");

console.log(`sighelp-logic: ${n} assertions ${process.exitCode ? "FAILED" : "passed"}`);
