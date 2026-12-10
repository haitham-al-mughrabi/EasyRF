// Git-settings logic verification: defaults, sanitize + round-trip.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/settings.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-git-settings.mjs --log-level=error", { cwd: appDir });

// In-memory localStorage for Node.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(String(k), String(v)); },
  removeItem: (k) => { store.delete(k); },
};

const m = await import("/tmp/easyrf-git-settings.mjs");
const { DEFAULT_SETTINGS, DEFAULT_GIT_SETTINGS, loadSettings, saveSettings, sanitizeGitSettings } = m;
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

// --- defaults: badges on, empty identity (repo config wins), main, confirms on ---
eq(DEFAULT_GIT_SETTINGS.showTreeBadges, true, "default badges on");
eq(DEFAULT_GIT_SETTINGS.authorName, "", "default author empty");
eq(DEFAULT_GIT_SETTINGS.authorEmail, "", "default email empty");
eq(DEFAULT_GIT_SETTINGS.defaultBranch, "main", "default branch main");
eq(DEFAULT_GIT_SETTINGS.confirmDestructive, true, "default confirms on");
eq(DEFAULT_SETTINGS.git.defaultBranch, "main", "settings carry git defaults");

// --- sanitize: trim + cap, blanks fall back ---
const s = sanitizeGitSettings({ showTreeBadges: false, authorName: "  Ada  ", authorEmail: "ADA@X.COM ", defaultBranch: "  ", confirmDestructive: "yes" });
eq(s.showTreeBadges, false, "sanitize keeps false badges");
eq(s.authorName, "Ada", "sanitize trims author");
eq(s.authorEmail, "ADA@X.COM", "sanitize trims email");
eq(s.defaultBranch, "main", "blank branch falls back to main");
eq(s.confirmDestructive, true, "non-boolean confirm falls back to true");
eq(sanitizeGitSettings(null).authorName, "", "null input gives defaults");
eq(sanitizeGitSettings({ defaultBranch: "my branch" }).defaultBranch, "my-branch", "spaces become dashes");

// --- round-trip preserves git fields ---
store.clear();
const custom = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
custom.git.authorName = "Tester";
custom.git.authorEmail = "t@example.com";
custom.git.defaultBranch = "trunk";
custom.git.confirmDestructive = false;
saveSettings(custom);
const back = loadSettings();
eq(back.git.authorName, "Tester", "round-trip authorName");
eq(back.git.authorEmail, "t@example.com", "round-trip authorEmail");
eq(back.git.defaultBranch, "trunk", "round-trip defaultBranch");
eq(back.git.confirmDestructive, false, "round-trip confirmDestructive");
eq(back.git.showTreeBadges, true, "round-trip showTreeBadges");

// --- legacy files with only { showTreeBadges } still load with new defaults ---
store.clear();
saveSettings({ ...JSON.parse(JSON.stringify(DEFAULT_SETTINGS)), git: { showTreeBadges: false } });
const legacy = loadSettings();
eq(legacy.git.showTreeBadges, false, "legacy badges preserved");
eq(legacy.git.defaultBranch, "main", "legacy gains branch default");

if (!process.exitCode) console.log(`git-logic: ${n} checks passed`);
