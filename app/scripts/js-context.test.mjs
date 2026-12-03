// JS-context verification: getJsCompletionContext on realistic RF rows.
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotEditorFeatures.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-jsctx.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-jsctx.mjs");
const { getJsCompletionContext } = m;

let n = 0;
const ok = (cond, msg) => { n++; if (!cond) { console.error("FAIL", msg); process.exitCode = 1; } else { console.log("ok", msg); } };

const doc = [
  "*** Keywords ***",
  "Check Page",
  "    Evaluate JavaScript    body    (elements, arg) => {",
  "    ...        return document.title;",
  "    ...    }",
  "    Log    done",
  "    ${x}    Evaluate JavaScript    body    document.title",
].join("\n");

// function cell of Evaluate JavaScript -> JS
let c = getJsCompletionContext(doc, 3, 45);
ok(c.inJs, "function cell is JS");
// selector cell -> NOT JS
c = getJsCompletionContext(doc, 3, 30);
ok(!c.inJs, "selector cell is not JS");
// ... continuation of function body -> JS
c = getJsCompletionContext(doc, 4, 20);
ok(c.inJs, "... continuation is JS");
// plain keyword call -> NOT JS
c = getJsCompletionContext(doc, 6, 10);
ok(!c.inJs, "plain Log call is not JS");
// assigned call: ${x} = Evaluate ... function cell -> JS
c = getJsCompletionContext(doc, 7, 50);
ok(c.inJs, "assigned Evaluate function cell is JS");
// member prefix parsing
c = getJsCompletionContext(doc, 3, "    Evaluate JavaScript    body    (elements, arg) => {".length);
ok(c.inJs, "end of function cell still JS");

console.log(`js-context: all ${n} assertions passed`);
