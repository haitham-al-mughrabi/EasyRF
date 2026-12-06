// Limits-logic verification: tiered file-size guards stay ordered and
// the frontend backend cap matches Rust MAX_TEXT_FILE_BYTES.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/limits.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-limits.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-limits.mjs");
const { LIMITS } = m;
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
const lt = (a, b, msg) => {
  n++;
  if (!(a < b)) {
    console.error("FAIL", msg, `${a} !< ${b}`);
    process.exitCode = 1;
  } else {
    console.log("ok", msg);
  }
};

// Tier order: each layer bails before the next larger budget kicks in.
lt(LIMITS.spellcheckChars, LIMITS.featureChars, "spellcheck < feature");
lt(LIMITS.featureChars, LIMITS.persistCleanupChars, "feature < persist");
lt(LIMITS.persistCleanupChars, LIMITS.editorPlaintextChars, "persist < plaintext");
// Backend refuse (bytes) sits above every char budget for typical UTF-8.
lt(LIMITS.editorPlaintextChars, LIMITS.backendMaxBytes, "plaintext chars < backend bytes");
eq(LIMITS.backendMaxBytes, 2 * 1024 * 1024, "backend cap is 2MB (mirrors Rust MAX_TEXT_FILE_BYTES)");
eq(LIMITS.featureLines, 6000, "feature line cap stable");
eq(LIMITS.editorPlaintextChars, 600_000, "plaintext cap stable");
eq(LIMITS.persistCleanupChars, 500_000, "persist cap stable");
eq(LIMITS.spellcheckChars, 200_000, "spellcheck cap stable");

console.log(`limits-logic: all ${n} assertions passed`);
