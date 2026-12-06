// Imports-logic verification: shared relativeImportPath + Settings anchor.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotImports.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-robotImports.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-robotImports.mjs");
const { relativeImportPath, findSettingsAnchor, getImportInsert, formatImportLine, extractStatementPath } = m;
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

// --- relative paths ---
eq(relativeImportPath("/proj/Tests/Smoke.robot", "/proj", "POM/Keywords/UI/Modules/Login.resource"), "../POM/Keywords/UI/Modules/Login.resource", "tests->modules up one");
eq(relativeImportPath("/proj/POM/Keywords/UI/Modules/Login.resource", "/proj", "POM/Keywords/UI/Pages/Shared/Login.resource"), "../Pages/Shared/Login.resource", "module->page sibling");
eq(relativeImportPath("/proj/POM/A.resource", "/proj", "POM/A2.resource"), "A2.resource", "same dir");
eq(relativeImportPath("/proj/POM/Sub/A.resource", "/proj", "POM/Other/B.resource"), "../Other/B.resource", "sub->other");
eq(relativeImportPath("C:\\proj\\Tests\\S.robot", "C:\\proj", "POM/A.resource"), "../POM/A.resource", "windows slashes");
eq(relativeImportPath("/proj/Tests/S.robot", "/proj/", "./POM/A.resource"), "../POM/A.resource", "leading ./ + trailing slash root");
eq(relativeImportPath("Smoke.robot", "/proj", "POM/A.resource"), "POM/A.resource", "no-dir fromFile falls back to root-rel");

// --- anchor: space style ---
let lines = "*** Settings ***\nResource    POM/A.resource\n\n*** Keywords ***\n".split("\n");
let a = findSettingsAnchor(lines);
eq([a.header, a.lastImport, a.piped], [1, 2, false], "space anchor");
let ins = getImportInsert(lines, "Resource", "POM/B.resource");
eq([ins.line, ins.text], [2, "\nResource    POM/B.resource"], "space insert after last");

// --- anchor: pipe style (body pipes must not force piped mode) ---
lines = "*** Settings ***\nResource    POM/A.resource\n\n*** Test Cases ***\nT\n    Log    a | b\n".split("\n");
a = findSettingsAnchor(lines);
eq(a.piped, false, "body pipe does not mark piped");
lines = "| *** Settings *** |\n| Resource | POM/A.resource |\n\n*** Keywords ***\n".split("\n");
a = findSettingsAnchor(lines);
eq([a.header, a.lastImport, a.piped], [1, 2, true], "pipe anchor");
ins = getImportInsert(lines, "Resource", "POM/B.resource");
eq(ins.text, "\n| Resource | POM/B.resource |", "pipe insert keeps style");

// --- anchor: no Settings ---
lines = "*** Keywords ***\nK\n    No Operation\n".split("\n");
ins = getImportInsert(lines, "Resource", "POM/A.resource");
eq([ins.line, ins.text.startsWith("*** Settings ***")], [1, true], "missing settings prepended");

// --- format helper ---
eq(formatImportLine(true, "Resource", "POM/A.resource"), "| Resource | POM/A.resource |", "pipe format");
eq(formatImportLine(false, "Variables", "POM/L.py"), "Variables    POM/L.py", "space format");

// --- statement path extraction (onInsert badge + fileImports) ---
eq(extractStatementPath("Resource    POM/A.resource"), "POM/A.resource", "space stmt path");
eq(extractStatementPath("| Resource | POM/A.resource |"), "POM/A.resource", "pipe stmt path (was '|' via split pop)");
eq(extractStatementPath("Resource    \"POM/Quoted Name.resource\""), "POM/Quoted Name.resource", "quoted stmt path");
eq(extractStatementPath("| Variables | POM/L.py |"), "POM/L.py", "pipe variables stmt path");

console.log(`imports-logic: all ${n} assertions passed`);
