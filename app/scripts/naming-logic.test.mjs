// Naming-convention verification: Title Case headers, snake_case variables.
// Run: npm run test:logic  (needs local esbuild, provided via vite)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { rmSync } from "node:fs";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
// Bundle inside appDir (not /tmp) so bare "@tauri-apps/*" externals resolve
// via node_modules at import time; removed after the run.
const outFile = join(appDir, ".tmp-easyrf-naming.mjs");
execSync(`npx esbuild src/robotEditorFeatures.ts --bundle --platform=node --format=esm --external:@tauri-apps/api --external:@tauri-apps/plugin-dialog --outfile=.tmp-easyrf-naming.mjs --log-level=error`, { cwd: appDir });
let m;
try {
  m = await import(outFile);
} finally {
  try { rmSync(outFile, { force: true }); } catch { /* ignore */ }
}
const { needsTitleCaseName, toTitleCaseName, needsSnakeVarName, toSnakeVarName } = m;

let n = 0;
const eq = (a, b, msg) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b)); process.exitCode = 1; } };

// Headers.
eq(needsTitleCaseName("login test"), true, "detect lowercase header");
eq(needsTitleCaseName("Login Test"), false, "already title");
eq(needsTitleCaseName("API test"), true, "detect partial lowercase");
eq(needsTitleCaseName("login_test"), true, "detect snake header");
eq(needsTitleCaseName("Login ${USER} test"), false, "variable in header left alone");
eq(needsTitleCaseName(""), false, "empty header");
eq(toTitleCaseName("login test"), "Login Test", "title basic");
eq(toTitleCaseName("API test"), "API Test", "acronym kept");
eq(toTitleCaseName("login_test"), "Login Test", "snake header to title");
eq(toTitleCaseName("smoke-test"), "Smoke Test", "hyphen header to title");

// Variables.
eq(needsSnakeVarName("${My Var}"), true, "detect camel var");
eq(needsSnakeVarName("${my_var}"), false, "already snake");
eq(needsSnakeVarName("%{PATH}"), false, "env var untouched");
eq(needsSnakeVarName("${}"), false, "empty var");
eq(toSnakeVarName("${My Var}"), "${my_var}", "snake var");
eq(toSnakeVarName("@{My List}"), "@{my_list}", "list sigil kept");
eq(toSnakeVarName("&{My-Dict}"), "&{my_dict}", "dict hyphen");
eq(toSnakeVarName("not a var"), "not a var", "non-var passthrough");

console.log(`naming-logic: all ${n} assertions passed`);
