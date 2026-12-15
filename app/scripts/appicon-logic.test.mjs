// App-icon logic verification: pure helpers behind the theme-tinted mark.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync(
  "npx esbuild src/appIcon.ts --bundle --platform=node --format=esm " +
  "--external:@tauri-apps/api/image --external:@tauri-apps/api/window " +
  "--outfile=/tmp/easyrf-appicon.mjs --log-level=error",
  { cwd: appDir },
);

const m = await import("/tmp/easyrf-appicon.mjs");
const { isIconHex, darkenIconHex, normalizeIconHex, appIconSvg, appIconSvgUrl } = m;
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

// --- hex validation ---
eq(isIconHex("#6b9bff"), true, "accepts lowercase hex");
eq(isIconHex("#6B9BFF"), true, "accepts uppercase hex");
eq(isIconHex("  #6b9bff  "), true, "trims whitespace");
eq(isIconHex("#6b9bf"), false, "rejects short hex");
eq(isIconHex("red"), false, "rejects names");
eq(isIconHex(""), false, "rejects empty");
eq(isIconHex(null), false, "rejects null");

// --- darken keeps #rrggbb shape and actually darkens ---
const dark = darkenIconHex("#6b9bff");
eq(/^#[0-9a-f]{6}$/.test(dark), true, "darken returns hex");
eq(dark !== "#6b9bff", true, "darken changes the color");
eq(darkenIconHex("#ffffff", 0.5), "#808080", "white halves to gray");
eq(darkenIconHex("nope"), "#6b9bff", "bad input falls back");
eq(normalizeIconHex("#ABCDEF"), "#abcdef", "normalize lowercases");
eq(normalizeIconHex("bad", "#112233"), "#112233", "normalize uses fallback");

// --- svg mark carries the accent + deep stop ---
const svg = appIconSvg("#ff0000");
eq(svg.includes("#ff0000"), true, "svg embeds accent");
eq(svg.includes("linearGradient"), true, "svg has gradient");
eq(svg.includes('width="128"'), true, "svg sized for raster");
eq(svg.includes("#ffffff"), true, "svg keeps white glyph");
const customDeep = appIconSvg("#ff0000", "#00ff00");
eq(customDeep.includes("#00ff00"), true, "svg honors explicit deep");
const url = appIconSvgUrl("#6b9bff");
eq(url.startsWith("data:image/svg+xml"), true, "svg url is a data url");
eq(decodeURIComponent(url).includes("#6b9bff"), true, "svg url round-trips accent");
eq(svg.includes('rx="30"'), true, "svg uses the new rounded frame");
eq(svg.includes('rx="18"'), true, "svg uses the visor-bot head");
eq(svg.includes('x="43" y="58"'), true, "svg has the visor");
eq(svg.includes("M54 82v8M74 82v8M54 86h20"), true, "svg has the H chin");

// --- runtime mark stays identical to the shipped static source (app-icon.svg):
// same geometry, only the gradient stops are tinted per theme ---
const fs = await import("node:fs");
const fileSvg = fs.readFileSync(join(appDir, "public/app-icon.svg"), "utf8");
for (const needle of ['viewBox="0 0 128 128"', 'rx="30"', 'rx="18"', 'x="43" y="58"', "M54 82v8M74 82v8M54 86h20", 'cy="17" r="6.5"']) {
  eq(svg.includes(needle), true, `runtime svg matches static source (${needle})`);
  eq(fileSvg.includes(needle), true, `static source keeps geometry (${needle})`);
}

if (!process.exitCode) console.log(`appicon-logic: ${n} checks passed`);
