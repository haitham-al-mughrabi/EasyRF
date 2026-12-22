// Action registry verification: every registered editor action has a home in
// the right-click menu (or the data submenu), and neither menu list has
// duplicates or dangling ids.
// Run: npm run test:logic (or node scripts/action-registry.test.mjs)
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(appDir, "src");
let n = 0;
let failed = 0;
const ok = (cond, msg) => {
  n++;
  if (!cond) {
    failed++;
    console.error("FAIL", msg);
    process.exitCode = 1;
  } else {
    console.log("ok", msg);
  }
};
const uniq = (arr) => [...new Set(arr)];

const files = readdirSync(srcDir).filter((f) => /\.(ts|tsx)$/.test(f));
const registered = new Set();
for (const f of files) {
  const s = readFileSync(join(srcDir, f), "utf8");
  for (const m of s.matchAll(/\bid:\s*"(easyrf\.[A-Za-z0-9_]+)"/g)) registered.add(m[1]);
}
// Skeleton action ids are generated dynamically in robotEditorRound4.ts.
for (const k of ["For", "If", "Try", "While", "Group"]) registered.add(`easyrf.skeleton${k}`);

const menuSrc = readFileSync(join(srcDir, "EditorContextMenu.tsx"), "utf8");
const rfSubsBody = menuSrc.match(/const RF_SUBS[\s\S]*?=\s*\{([\s\S]*?)\n\};/)?.[1] ?? "";
const rfSubs = [...rfSubsBody.matchAll(/"(easyrf\.[A-Za-z0-9_]+)"/g)].map((m) => m[1]);

const dataSrc = readFileSync(join(srcDir, "robotEditorData.ts"), "utf8");
const dataBody = dataSrc.match(/DATA_ACTION_IDS\s*=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
const dataIds = [...dataBody.matchAll(/"(easyrf\.[A-Za-z0-9_]+)"/g)].map((m) => m[1]);

ok(registered.size > 150, `registered action ids discovered (${registered.size})`);
ok(uniq(rfSubs).length === rfSubs.length, "RF_SUBS has no duplicate ids");
ok(uniq(dataIds).length === dataIds.length, "DATA_ACTION_IDS has no duplicate ids");

const menuSet = new Set([...rfSubs, ...dataIds]);
const missing = [...registered].filter((id) => !menuSet.has(id)).sort();
const dangling = [...menuSet].filter((id) => !registered.has(id)).sort();
ok(missing.length === 0, `all registered actions appear in a menu${missing.length ? ` (missing: ${missing.join(", ")})` : ""}`);
ok(dangling.length === 0, `all menu entries resolve to registered actions${dangling.length ? ` (dangling: ${dangling.join(", ")})` : ""}`);

console.log(`action-registry: all ${n} assertions ${failed ? "failed" : "passed"}`);
