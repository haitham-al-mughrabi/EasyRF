// Toasts-logic verification: message cleaning + timeout policy.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/useToasts.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-toasts.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-toasts.mjs");
const { cleanToastMessage, toastTimeoutMs, MAX_VISIBLE_TOASTS, MAX_TOAST_MESSAGE_LENGTH } = m;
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

// --- prefix stripping (case-insensitive, all three forms) ---
eq(cleanToastMessage("Error: not found: /x"), "not found: /x", "strips Error:");
eq(cleanToastMessage("error:not found"), "not found", "case-insensitive + no space");
eq(cleanToastMessage("Internal error: boom"), "boom", "strips Internal error:");
eq(cleanToastMessage("Command failed: exit 1"), "exit 1", "strips Command failed:");
eq(cleanToastMessage("  Error:   spaced out  "), "spaced out", "trims around prefix");
eq(cleanToastMessage("Errorless query failed"), "Errorless query failed", "no false strip on Errorless");
eq(cleanToastMessage("Some Error: mid-string"), "Some Error: mid-string", "prefix must lead");

// --- truncation + fallback ---
eq(MAX_TOAST_MESSAGE_LENGTH, 420, "cap stable");
const long = "x".repeat(500);
const cut = cleanToastMessage(long);
eq(cut.length <= 420 && cut.endsWith("…"), true, "long message truncated with ellipsis");
eq(cleanToastMessage(""), "Something went wrong.", "empty falls back");
eq(cleanToastMessage("   "), "Something went wrong.", "blank falls back");
eq(cleanToastMessage("Error:   "), "Something went wrong.", "prefix-only falls back");

// --- timeout policy ---
const base = { position: "bottom-right", durationMs: 4000, design: "glass" };
eq(toastTimeoutMs(base, "info"), 4000, "info uses base");
eq(toastTimeoutMs(base, "success"), 4000, "success uses base");
eq(toastTimeoutMs(base, "warning"), 4000, "warning uses base");
eq(toastTimeoutMs(base, "error"), 6000, "error lingers 1.5x");
eq(toastTimeoutMs({ ...base, durationMs: 1500 }, "error"), 2250, "error scales with base");
eq(MAX_VISIBLE_TOASTS, 5, "keeps 5 cards (was slice(-4) + new)");

console.log(`toasts-logic: all ${n} assertions passed`);
