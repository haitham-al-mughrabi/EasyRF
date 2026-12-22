// EditorConfig parser + glob/path matching verification.
// Run: npm run test:logic (or node scripts/editorconfig-logic.test.mjs)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/editorconfig.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-editorconfig.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-editorconfig.mjs");
const { parseEditorConfig, editorConfigGlobMatch, editorConfigForFile } = m;

let n = 0;
let failed = 0;
const eq = (a, b, msg) => {
  n++;
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    failed++;
    console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b));
    process.exitCode = 1;
  } else {
    console.log("ok", msg);
  }
};

// --- parse: root, comments, whitespace, sections ---
const sample = `
# project standards
; another comment style
root = true

[*]
indent_style = space
indent_size = 4
trim_trailing_whitespace = false

[*.py]
indent_size = 4

[*.{robot,resource}]
indent_style = tab
indent_size = 4
tab_width = 4
trim_trailing_whitespace = true

[tests/**]
indent_size = 2
tab_width = 2
`;
const parsed = parseEditorConfig(sample);
eq(parsed.root, true, "root = true parsed");
eq(parsed.sections.length, 4, "four sections parsed");
eq(parsed.sections[0].pattern, "*", "first pattern trimmed");
eq(parsed.sections[0].props.indent_style, "space", "property value trimmed");
eq(parsed.sections[0].props.trim_trailing_whitespace, "false", "boolean value kept");
eq(parsed.sections[2].pattern, "*.{robot,resource}", "brace pattern preserved");

// --- glob matching ---
eq(editorConfigGlobMatch("*", "a/b/c.robot"), true, "* matches basename");
eq(editorConfigGlobMatch("*.robot", "tests/login.robot"), true, "*.robot matches nested file");
eq(editorConfigGlobMatch("*.robot", "tests/login.resource"), false, "*.robot rejects resource");
eq(editorConfigGlobMatch("*.{robot,resource}", "a/b/x.resource"), true, "brace alternation resource");
eq(editorConfigGlobMatch("*.{robot,resource}", "a/b/x.py"), false, "brace alternation rejects py");
eq(editorConfigGlobMatch("tests/**", "tests/a/b/c.robot"), true, "tests/** matches deeply");
eq(editorConfigGlobMatch("tests/**", "src/tests/a.robot"), false, "tests/** anchored to relative path");
eq(editorConfigGlobMatch("/tests/*.robot", "tests/a.robot"), true, "leading slash matches root path");
eq(editorConfigGlobMatch("/tests/*.robot", "sub/tests/a.robot"), false, "leading slash rejects nested dir");
eq(editorConfigGlobMatch("**/*.py", "main.py"), true, "**/ matches zero directories");
eq(editorConfigGlobMatch("**/*.py", "pkg/mod.py"), true, "**/ matches nested file");
eq(editorConfigGlobMatch("file?.robot", "file1.robot"), true, "? matches one char");
eq(editorConfigGlobMatch("file?.robot", "file10.robot"), false, "? does not match two chars");
eq(editorConfigGlobMatch("[ab].robot", "b.robot"), true, "char class matches");
eq(editorConfigGlobMatch("[!ab].robot", "c.robot"), true, "negated char class matches");
eq(editorConfigGlobMatch("[!ab].robot", "a.robot"), false, "negated char class rejects");

// --- resolution + precedence ---
const robot = editorConfigForFile(sample, "suites/Login.robot");
eq(robot.insertSpaces, false, "robot section tab overrides * space");
eq(robot.tabSize, 4, "tab_width/indent_size -> tabSize");
eq(robot.trimTrailingWhitespace, true, "robot section trim true");

const py = editorConfigForFile(sample, "lib/helpers.py");
eq(py.insertSpaces, true, "py inherits * spaces");
eq(py.tabSize, 4, "py indent_size 4");
eq(py.trimTrailingWhitespace, false, "py inherits * trim false");

const nested = editorConfigForFile(sample, "tests/unit/flow.robot");
eq(nested.tabSize, 2, "later matching tests/** overrides size");
eq(nested.insertSpaces, false, "earlier robot style still applies");

// --- indent_size=tab / tab_width defaults ---
{
  const cfg = "[*]\nindent_style = tab\nindent_size = tab\ntab_width = 3\n";
  eq(editorConfigForFile(cfg, "x.robot"), { insertSpaces: false, tabSize: 3 }, "indent_size=tab resolves tab_width");
  const cfg2 = "[*]\nindent_style = space\nindent_size = 2\n";
  eq(editorConfigForFile(cfg2, "x.robot"), { insertSpaces: true, tabSize: 2 }, "tab_width defaults to indent_size");
}

// --- unset and case-insensitive property names ---
{
  const cfg = "[*]\nindent_style = space\nindent_size = 4\nTrim_Trailing_Whitespace = true\n\n[*.py]\nindent_style = unset\nindent_size = 2\n";
  const r = editorConfigForFile(cfg, "a.py");
  eq(r.insertSpaces, undefined, "unset removes indent_style");
  eq(r.tabSize, 2, "later indent_size still applies");
  eq(r.trimTrailingWhitespace, true, "property names are case-insensitive");
}

// --- no matching section / empty input ---
eq(editorConfigForFile("", "a.robot"), {}, "empty config -> no overrides");
eq(editorConfigForFile("[*.py]\nindent_size = 2\n", "a.robot"), {}, "no matched section -> no overrides");

console.log(`editorconfig: all ${n} assertions ${failed ? "failed" : "passed"}`);
