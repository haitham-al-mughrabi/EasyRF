// Panel-drop logic: drop cursor landing, sibling indent, key suppression.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/panelDrop.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-paneldrop.mjs --log-level=error", { cwd: appDir });

const m = await import("/tmp/easyrf-paneldrop.mjs");
const { leadingWhitespace, dropIndentFor, buildPanelDropInsert, beginPanelDrag, consumePanelDrop, endPanelDrag } = m;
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

const fakeModel = (lines) => ({
  getLine: (i) => lines[i - 1] ?? "",
  getMaxCol: (i) => (lines[i - 1] ?? "").length + 1,
  count: lines.length,
});

// --- indent: sibling mirror, tabs preserved ---
eq(leadingWhitespace("    foo"), "    ", "4 spaces");
eq(leadingWhitespace("\t\tfoo"), "\t\t", "tabs preserved");
eq(leadingWhitespace("foo"), "", "no indent");
eq(dropIndentFor((i) => ["a", "    b"][i - 1], 2, 2), "    ", "non-blank target mirrors itself");
eq(dropIndentFor((i) => ["    a", "", "x"][i - 1], 3, 2), "    ", "blank fills from line above");
eq(dropIndentFor((i) => ["", "        b"][i - 1], 2, 1), "        ", "blank fills from line below");
eq(dropIndentFor(() => "", 1, 1), "", "empty file -> no indent");

// --- keyword call onto a blank row fills it at body level ---
{
  const lines = ["*** Test Cases ***", "Login", "    Log    hi", ""];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 4, 4, 1, "Fill Form    ${x}");
  eq(r.edits[0].range, { startLineNumber: 4, startColumn: 1, endLineNumber: 4, endColumn: 1 }, "blank row replaced");
  eq(r.edits[0].text, "    Fill Form    ${x}", "inherits 4-space body indent");
  eq(r.cursor, { lineNumber: 4, column: 22 }, "cursor at end of insert");
}

// --- keyword call onto a body row opens a sibling row below (never nested) ---
{
  const lines = ["    Log    hi", "    Sleep    1s"];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 2, 1, 13, "Fill Form    ${x}");
  eq(r.edits[0].text, "\n    Fill Form    ${x}", "sibling row below with same indent");
  eq(r.edits[0].range.startLineNumber, 1, "anchored on target row");
  eq(r.cursor.lineNumber, 2, "cursor on new row");
}

// --- tabs mirrored exactly ---
{
  const lines = ["\tLog\thi"];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 1, 1, 5, "Fill Form");
  eq(r.edits[0].text, "\n\tFill Form", "tab indent mirrored");
}

// --- variable ref drops inline at the cursor ---
{
  const lines = ["    Log    hello"];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 1, 1, 12, "${name}");
  eq(r.edits.length, 1, "single edit");
  eq(r.edits[0].text, "${name}", "inline text");
  eq(r.edits[0].range.startColumn, 12, "inline at drop column");
}

// --- variable ref onto a blank row becomes a filled row, not inline ---
{
  const lines = ["    Log    hi", ""];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 2, 2, 1, "${name}");
  eq(r.edits[0].text, "    ${name}", "blank row filled with indent");
}

// --- multi-line payload keeps relative indentation ---
{
  const lines = ["    Log    hi"];
  const r = buildPanelDropInsert(fakeModel(lines).getLine, fakeModel(lines).getMaxCol, 1, 1, 3, "My Keyword\n    Step One\n        Step Two");
  eq(r.edits[0].text, "\n    My Keyword\n    Step One\n        Step Two", "relative indentation kept");
}

// --- consume coordination: editor-handled drops skip the EOF fallback ---
beginPanelDrag("Fill Form    ${x}");
eq(consumePanelDrop("Fill Form    ${x}"), true, "editor-handled drop consumed");
beginPanelDrag("Fill Form    ${x}");
endPanelDrag();
eq(consumePanelDrop("Fill Form    ${x}"), false, "drops elsewhere are NOT consumed");
eq(consumePanelDrop("other text"), false, "payload mismatch not consumed");

console.log(`paneldrop-logic: ${n} assertions ${process.exitCode ? "FAILED" : "passed"}`);
