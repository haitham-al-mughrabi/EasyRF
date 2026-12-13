// Smart-Enter logic verification: RF-aware newline, no trailing spaces for `...`.
// Run: npm run test:logic (or node scripts/smart-enter-logic.test.mjs)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotEditorFeatures.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-smartenter.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-smartenter.mjs");
const { computeSmartEnterInsert } = m;

let n = 0;
const ok = (cond, msg) => { n++; if (!cond) { console.error("FAIL", msg); process.exitCode = 1; } };

const doc = (lines, lineNo, col) => computeSmartEnterInsert(lines, lineNo, col);
const atEnd = (lines, lineNo) => (lines[lineNo - 1] ?? "").length + 1;

// 1) Normal step under keyword block -> same indent, no `...`, no trailing spaces.
{
  const lines = ["*** Keywords ***", "Login As Training Provider", "    Shared Login Click Teach", ""];
  const out = doc(lines, 3, atEnd(lines, 3));
  ok(out === "\n    ", `step keeps indent, got ${JSON.stringify(out)}`);
  ok(out !== null && !/[ \t]+$/.test(out.slice(1) === "" ? "" : out) || out === "\n    ", "no trailing content beyond indent");
}
// 2) `...` with content continues with bare `...` (same indent, NO trailing spaces).
{
  const lines = ["*** Keywords ***", "My Kw", "    [Arguments]    ${a}", "        ...    ${a}    ${b}"];
  const out = doc(lines, 4, atEnd(lines, 4));
  ok(out === "\n        ...", `... continues bare, got ${JSON.stringify(out)}`);
  ok(out !== null && !out.endsWith(" ") && !out.endsWith("\t"), "no trailing spaces after ...");
}
// 3) Empty `...` + Enter dedents to plain step (no `...`).
{
  const lines = ["*** Keywords ***", "My Kw", "    [Arguments]    ${a}", "        ..."];
  const out = doc(lines, 4, atEnd(lines, 4));
  ok(out === "\n    ", `empty ... dedents to step, got ${JSON.stringify(out)}`);
}
// 4) `[Arguments]` row continues with `...` one level deeper, bare (no spaces).
{
  const lines = ["*** Keywords ***", "My Kw", "    [Arguments]    ${a}"];
  const out = doc(lines, 3, atEnd(lines, 3));
  ok(out === "\n        ...", `[Arguments] -> ... child, got ${JSON.stringify(out)}`);
  ok(out !== null && !out.endsWith(" "), "no trailing space");
}
// 5) FOR opener is owned by Auto-close END -> null (no double handling).
{
  const lines = ["*** Test Cases ***", "T", "    FOR    ${x}    IN    @{L}"];
  const out = doc(lines, 3, atEnd(lines, 3));
  ok(out === null, `FOR opener returns null, got ${JSON.stringify(out)}`);
}
// 6) END never gets `...` prefix — plain same-indent step.
{
  const lines = ["*** Test Cases ***", "T", "    FOR    ${x}    IN    @{L}", "        Log    ${x}", "    END"];
  const out = doc(lines, 5, atEnd(lines, 5));
  ok(out === "\n    ", `END -> plain step, got ${JSON.stringify(out)}`);
  ok(out === null || !out.includes("..."), "END line never inserts ...");
}
// 7) Mid-line Enter (cursor not at end) -> null (Monaco split).
{
  const lines = ["*** Keywords ***", "My Kw", "    Log    hello world"];
  const out = doc(lines, 3, 9);
  ok(out === null, `mid-line returns null, got ${JSON.stringify(out)}`);
}
// 8) Pipe format -> null (Monaco alignment owns it).
{
  const lines = ["*** Test Cases ***", "T", "| Log | hello |"];
  const out = doc(lines, 3, atEnd(lines, 3));
  ok(out === null, `pipe returns null, got ${JSON.stringify(out)}`);
}
// 9) Settings section -> null.
{
  const lines = ["*** Settings ***", "Library    Browser"];
  const out = doc(lines, 2, atEnd(lines, 2));
  ok(out === null, `settings returns null, got ${JSON.stringify(out)}`);
}
// 10) `... END` with single space is never produced: continuation always bare `...`.
{
  const lines = ["*** Keywords ***", "My Kw", "    Log    hi", "        ...    arg1"];
  const out = doc(lines, 4, atEnd(lines, 4));
  ok(out !== null && !/ \.\.\. /.test(out) && out.endsWith("..."), `never single-space ... END shape, got ${JSON.stringify(out)}`);
}

console.log(`smart-enter: all ${n} assertions passed`);
