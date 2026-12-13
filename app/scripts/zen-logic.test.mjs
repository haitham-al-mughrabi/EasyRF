// Zen-mode logic: shortcut default, normalize/format round-trip, no conflicts,
// and sanitize keeps custom bindings while filling the default.
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/shortcuts.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-zen.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-zen.mjs");
const { DEFAULT_SHORTCUTS, SHORTCUT_DEFS, normalizeBinding, formatBinding, sanitizeShortcutMap, findConflicts } = m;

let n = 0;
const ok = (cond, msg) => {
  n++;
  if (!cond) { console.error("FAIL", msg); process.exitCode = 1; }
  else console.log("ok", msg);
};

// Def exists in the view group with a default binding.
const def = SHORTCUT_DEFS.find((d) => d.id === "zenMode");
ok(!!def, "zenMode def exists");
ok(def?.group === "view", "zenMode in view group");
ok((def?.default ?? "") !== "", "zenMode has a default");
ok(DEFAULT_SHORTCUTS.zenMode === "mod+shift+z", `default is mod+shift+z (got ${DEFAULT_SHORTCUTS.zenMode})`);

// Normalize / format round-trip.
ok(normalizeBinding("Mod+Shift+Z") === "mod+shift+z", "normalize Mod+Shift+Z");
ok(normalizeBinding(DEFAULT_SHORTCUTS.zenMode) === "mod+shift+z", "default normalizes cleanly");
ok(formatBinding("mod+shift+z", false).toLowerCase().includes("shift"), "format shows Shift (non-mac)");
ok(formatBinding("mod+shift+z", true).includes("⇧"), "format shows ⇧ (mac)");

// Sanitize: empty map fills default; custom binding survives; garbage clears.
const filled = sanitizeShortcutMap({});
ok(filled.zenMode === "mod+shift+z", "sanitize fills default");
const custom = sanitizeShortcutMap({ ...DEFAULT_SHORTCUTS, zenMode: "alt+z" });
ok(custom.zenMode === "alt+z", "sanitize keeps custom alt+z");
const bad = sanitizeShortcutMap({ ...DEFAULT_SHORTCUTS, zenMode: "+++" });
ok(bad.zenMode === "", "sanitize clears garbage");

// No duplicate with existing defaults (mod+shift+z must be unique).
const dups = findConflicts(DEFAULT_SHORTCUTS);
ok(!dups.has("mod+shift+z"), "no conflict on mod+shift+z");

console.log(`zen-logic: all ${n} assertions passed`);
