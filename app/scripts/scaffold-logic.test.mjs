// Scaffold unit checks: pure functions only (no Tauri, no DOM).
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/keywordScaffold.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-scaffold.mjs --log-level=error", { cwd: appDir });
const s = await import("/tmp/easyrf-scaffold.mjs");
let n = 0, bad = 0;
const eq = (a, b, msg) => {
  n++;
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) { bad++; console.error("FAIL", msg, "\n  got: ", x, "\n  want:", y); }
  else console.log("ok", msg);
};

// naming
eq(s.toSnakeCase("Check Page Scrollability"), "check_page_scrollability", "snake");
eq(s.toSnakeCase("  Login-As  Provider! "), "login_as_provider", "snake punctuation");
eq(s.toPascalCase("my_lib"), "MyLib", "pascal");

// python params
eq(s.pyParamFor({ kind: "$", name: "url", def: "" }), "url", "py positional");
eq(s.pyParamFor({ kind: "$", name: "timeout", def: "30s" }), 'timeout="30s"', "py default quoted");
eq(s.pyParamFor({ kind: "@", name: "items", def: "" }), "*items", "py varargs");
eq(s.pyParamFor({ kind: "&", name: "cfg", def: "" }), "**cfg", "py kwargs");
eq(s.validatePyArgs([{ kind: "$", name: "a", def: "" }]), null, "args ok");
eq(s.validatePyArgs([{ kind: "@", name: "a", def: "" }, { kind: "$", name: "b", def: "" }]), "bad-order", "collector not last");
eq(s.validatePyArgs([{ kind: "@", name: "a", def: "x" }]), "bad-default", "varargs default rejected");
eq(s.validatePyArgs([{ kind: "$", name: "9bad", def: "" }]), "bad-name", "bad identifier");

// python function scaffold carries @keyword + docstring + signature
const fn = s.buildPythonFunction({
  rfName: "Check Page Scrollability", funcName: "check_page_scrollability",
  doc: "Checks scroll.", args: [{ kind: "$", name: "url", def: "" }, { kind: "$", name: "timeout", def: "30s" }],
});
eq(fn.includes('@keyword("Check Page Scrollability")'), true, "explicit @keyword name");
eq(fn.includes("def check_page_scrollability(url, timeout="), true, "signature");
eq(fn.includes('"""Checks scroll."""'), true, "docstring");
eq(s.pyFuncExists(fn, "check_page_scrollability", "Check Page Scrollability"), true, "self-detect");
eq(s.pyFuncExists("def other():\n pass\n", "check_page_scrollability", "Check Page Scrollability"), false, "no false positive");

// class-based append goes inside the class, module append at top level
const cls = "from robot.api.deco import keyword, library\n\n\n@library(doc_format='ROBOT')\nclass Utils:\n    \"\"\"Utils.\"\"\"\n\n    @keyword(\"Old\")\n    def old(self):\n        return 1\n";
const methodFn = s.buildPythonFunction({
  rfName: "Check Page Scrollability", funcName: "check_page_scrollability",
  doc: "Checks scroll.", args: [{ kind: "$", name: "url", def: "" }, { kind: "$", name: "timeout", def: "30s" }],
  method: true,
});
const added = s.appendPythonFunction(cls, methodFn, "class");
eq(added.includes("    def check_page_scrollability(self, url, timeout="), true, "method has self");
eq(added.includes('    @keyword("Check Page Scrollability")'), true, "decorator indented into class");
console.log("--- appended class tail ---\n" + added.split("\n").slice(-12).join("\n"));
const mod = s.appendPythonFunction("from robot.api.deco import keyword\n", fn, "module");
eq(mod.startsWith("from robot.api.deco import keyword\n\n\n@keyword("), true, "module append spacing");
eq(s.ensureDecoImport("from robot.api.deco import library\n"), "from robot.api.deco import library, keyword\n", "deco import extended");
eq(s.ensureDecoImport("x = 1\n"), "from robot.api.deco import keyword\nx = 1\n", "deco import prepended");
eq(s.detectPyStyle(cls), "class", "class style detected");
eq(s.detectPyStyle("import re\n\n\n@keyword(\"X\")\ndef x():\n    pass\n"), "module", "module style detected");

// new module scaffold
const nm = s.buildNewPyModule({ className: "PageSupport", rfName: "Check Page Scrollability", funcName: "check_page_scrollability", doc: "Checks scroll.", args: [] });
eq(nm.includes("@library(doc_format='ROBOT')") && nm.includes("class PageSupport:") && nm.includes("def check_page_scrollability(self):"), true, "new module shape");

// JS wrapper block mirrors the user's proven pattern
const js = s.buildJsKeywordBlock({
  name: "Check Page Scrollability", doc: "Checks scroll.",
  args: [{ kind: "@", name: "args", def: "" }], returns: [{ kind: "$", name: "isPageScrollable" }],
  selector: "body",
  jsCode: "(elements, arg) => {\n    const docElement = document.documentElement;\n    return docElement.scrollHeight > docElement.clientHeight;\n}",
});
console.log("--- js block ---\n" + js);
eq(js.includes("${isPageScrollable}    Evaluate Javascript    body    (elements, arg) => {"), true, "js call row");
eq(js.includes("    ...        const docElement = document.documentElement;"), true, "js continuation");
eq(js.includes("    ...    arg=@{args}"), true, "js arg passing");
eq(js.includes("    RETURN    ${isPageScrollable}"), true, "js return");
eq(js.includes("@{args}    Create List    @{args}"), true, "js args list");

// python type hints / return annotation / tags / async
eq(s.pyParamFor({ kind: "$", name: "url", def: "", type: "str" }), "url: str", "py typed positional");
eq(s.pyParamFor({ kind: "$", name: "timeout", def: "30s", type: "str" }), 'timeout: str = "30s"', "py typed default");
eq(s.pyParamFor({ kind: "@", name: "items", def: "", type: "str" }), "*items: str", "py typed varargs");
const fnTyped = s.buildPythonFunction({
  rfName: "Check It", funcName: "check_it", doc: "",
  args: [{ kind: "$", name: "url", def: "", type: "str" }],
  returnType: "bool", tags: ["smoke", "ui"], isAsync: true,
});
eq(fnTyped.includes('@keyword("Check It", tags=["smoke", "ui"])'), true, "keyword tags");
eq(fnTyped.includes("async def check_it(url: str) -> bool:"), true, "async typed signature");
const nmScoped = s.buildNewPyModule({
  className: "PageSupport", rfName: "Check It", funcName: "check_it", doc: "",
  args: [], scope: "suite", returnType: "bool", tags: ["smoke"], isAsync: true,
});
eq(nmScoped.includes("ROBOT_LIBRARY_SCOPE = 'SUITE'"), true, "library scope line");
eq(nmScoped.includes("async def check_it(self) -> bool:"), true, "scoped module async method");
eq(nmScoped.includes('@keyword("Check It", tags=["smoke"])'), true, "scoped module tags");

// JS run modes / timeout / dict args (existing default behaviour unchanged)
const jsBase = {
  name: "Check Scroll", doc: "",
  args: [{ kind: "$", name: "tolerance", def: "" }], returns: [{ kind: "$", name: "ok" }],
  selector: "body",
  jsCode: "(elements, arg) => {\n    return true;\n}",
};
const jsExec = s.buildJsKeywordBlock({ ...jsBase, runMode: "execute", timeout: "5s" });
eq(jsExec.includes("${ok}    Execute Javascript    body    (elements, arg) => {    timeout=5s"), true, "execute + timeout");
const jsAsyncDict = s.buildJsKeywordBlock({ ...jsBase, runMode: "execute-async", argMode: "dict" });
eq(jsAsyncDict.includes("Execute Async Javascript"), true, "async runner");
eq(jsAsyncDict.includes("    &{args}    Create Dictionary    tolerance=${tolerance}"), true, "dict args row");
eq(jsAsyncDict.includes("    ...    arg=&{args}"), true, "dict arg passing");
eq(jsAsyncDict.includes("@{args}"), false, "no list leftovers in dict mode");
const jsDefault = s.buildJsKeywordBlock(jsBase);
eq(jsDefault.includes("Evaluate Javascript"), true, "default runner unchanged");
eq(jsDefault.includes("arg=@{args}"), true, "default list passing unchanged");

if (bad) { console.error(bad + "/" + n + " FAILURES"); process.exit(1); }
console.log(`ALL ${n} SCAFFOLD CHECKS PASSED`);
