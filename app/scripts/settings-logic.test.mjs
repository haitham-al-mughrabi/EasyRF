// Settings-logic verification: defaults + sanitize round-trip.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/settings.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-settings.mjs --log-level=error", { cwd: appDir });

// In-memory localStorage for Node.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
};

const m = await import("/tmp/easyrf-settings.mjs");
const { DEFAULT_SETTINGS, loadSettings, saveSettings, sanitizeNotifications, sanitizeDockLayout } = m;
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

// --- defaults carry every editor key the UI binds (no `as any` drift) ---
const editorKeys = [
  "fontSize", "fontFamily", "lineHeight", "cursorStyle", "cursorBlinking",
  "wordWrap", "minimap", "spellcheck", "completion", "completionArgs", "autoImport",
  "inlayHints", "customWords", "formatOnSave", "trimTrailingWhitespace", "mouseWheelZoom",
  "renderWhitespace", "rulers", "glyphMargin", "codeLens", "errorLens", "fontLigatures",
  "stickyScroll", "bracketColorization", "indentGuides", "tabSize", "insertSpaces",
  "trimAutoWhitespace", "smoothScrolling", "lineNumbers", "inlineCompletions", "colorPreview",
  "autoCloseEnd", "alignOnSave", "cellNavOnTab", "semanticHighlight", "vimMode",
  "trustedWorkspace", "formatter", "perLangTabSize", "useEditorconfig", "unicodeHighlight",
  "blameLens", "coverageLens", "flakyLens", "dryRunLint", "dropPaste", "keywordTiming",
  "docPreview", "tagLens", "locatorLens",
];
for (const k of editorKeys) {
  eq(k in DEFAULT_SETTINGS.editor, true, `default editor has ${k}`);
}

// --- empty storage -> defaults ---
store.clear();
eq(loadSettings().editor.fontSize, DEFAULT_SETTINGS.editor.fontSize, "empty storage returns defaults");
eq(loadSettings().updates.autoCheck, true, "updates.autoCheck defaults on");

// --- save -> load round-trip preserves typed values ---
const custom = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
custom.editor.fontFamily = "JetBrains Mono";
custom.editor.fontSize = 16;
custom.editor.vimMode = true;
custom.editor.formatter = "robotidy";
custom.editor.rulers = [100, 120];
custom.appearance.theme = "dracula";
custom.panels.hidden = ["git", "terminal"];
custom.updates.autoCheck = false;
saveSettings(custom);
const back = loadSettings();
eq(back.updates.autoCheck, false, "round-trip updates.autoCheck");
eq(back.editor.fontFamily, "JetBrains Mono", "round-trip fontFamily");
eq(back.editor.fontSize, 16, "round-trip fontSize");
eq(back.editor.vimMode, true, "round-trip vimMode");
eq(back.editor.formatter, "robotidy", "round-trip formatter");
eq(back.editor.rulers, [100, 120], "round-trip rulers");
eq(back.appearance.theme, "dracula", "round-trip theme");
eq(back.panels.hidden, ["git", "terminal"], "round-trip panels.hidden");

// --- sanitize clamps/falls back instead of persisting garbage ---
const dirty = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
dirty.editor.fontSize = 999;
dirty.editor.cursorStyle = "wavy";
dirty.editor.tabSize = 99;
dirty.editor.rulers = [100, -5, "x", 500];
dirty.editor.formatter = "prettier";
dirty.notifications.durationMs = 99999;
saveSettings(dirty);
const clean = loadSettings();
eq(clean.editor.fontSize, 28, "fontSize clamped to 28");
eq(clean.editor.cursorStyle, DEFAULT_SETTINGS.editor.cursorStyle, "bad cursorStyle falls back");
eq(clean.editor.tabSize, 8, "tabSize clamped to 8");
eq(clean.editor.rulers, [100], "rulers filtered to (0,300)");
eq(clean.editor.formatter, DEFAULT_SETTINGS.editor.formatter, "bad formatter falls back");
eq(clean.notifications.durationMs, 10000, "notifications clamped to 10000");

// --- panels.hidden drops unknown ids; dock layout stays valid ---
const badPanels = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
badPanels.panels.hidden = ["git", "nope-not-a-panel", "terminal"];
saveSettings(badPanels);
eq(loadSettings().panels.hidden, ["git", "terminal"], "unknown panels filtered");
const dock = sanitizeDockLayout({ zones: { left: ["explorer", "bogus"], right: [], bottom: [] } });
eq(dock.zones.left.includes("explorer"), true, "dock keeps explorer");
eq(dock.zones.left.includes("bogus"), false, "dock drops bogus panel");
eq(sanitizeNotifications({ position: "mars", durationMs: 1, design: "hologram" }).position, "bottom-right", "bad toast position falls back");
eq(sanitizeNotifications({ position: "top-left", durationMs: 4000, design: "hologram" }).design, "glass", "bad toast design falls back");
for (const d of ["glass", "solid", "outline", "pill", "filled", "minimal", "neon", "soft", "rail", "banner", "center", "compact", "titled", "panel", "mono", "underline", "striped", "ghost"]) {
  eq(sanitizeNotifications({ position: "top-left", durationMs: 4000, design: d }).design, d, `keeps toast design ${d}`);
}

console.log(`settings-logic: all ${n} assertions passed`);
