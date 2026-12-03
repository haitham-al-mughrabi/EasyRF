// Editor Tab/Shift+Tab math: cell jumps never move text; fallback inserts
// spaces at the cursor (never whole-line indent on a bare cursor).
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotEditorPro.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-keys.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-keys.mjs");
const { nextCellStart, prevCellMove, tabInsertText } = m;

let n = 0;
const ok = (cond, msg) => { n++; if (!cond) { console.error("FAIL", msg); process.exitCode = 1; } else { console.log("ok", msg); } };

// Forward: lands on next cell content, never mutates text.
ok(nextCellStart("    Log    hello", 0) === 4, "jump to first cell from col 0");
ok(nextCellStart("    Log    hello", 7) === 11, "jump to second cell");
ok(nextCellStart("    Log", 7) === -1, "no next cell -> fallback (insert spaces, not indent)");
ok(nextCellStart("NoIndent", 0) === -1, "single word -> fallback");
ok(nextCellStart("    Log    hello", 11) === -1, "end of line -> fallback");

// Backward: previous cell start, or real outdent in the first cell.
let r = prevCellMove("    Log    hello", 12);
ok(r.kind === "move" && r.column === 5, "back to first cell start, got " + JSON.stringify(r));
r = prevCellMove("    Log", 7);
ok(r.kind === "outdent", "first cell Shift+Tab outdents instead of parking at col 1");
r = prevCellMove("NoIndent", 3);
ok(r.kind === "outdent", "no separator -> outdent");

// Spaces to next tab stop (1-based columns), tabSize 4.
ok(tabInsertText(1, 4, true) === "    ", "col 1 -> 4 spaces");
ok(tabInsertText(2, 4, true) === "    ", "col 2 -> still full 4 spaces");
ok(tabInsertText(5, 4, true) === "    ", "col 5 -> full 4 spaces, no 1-space hop");
ok(tabInsertText(8, 4, true) === "    ", "col 8 -> full 4 spaces");
ok(tabInsertText(3, 4, false) === "\t", "no-insertSpaces -> tab char");
ok(tabInsertText(1, 99, true).length === 8, "tabSize clamped");

console.log(`editor-keys: all ${n} assertions passed`);
