// Keep all app version locations in sync before tagging a release.
// Usage: npm run version:bump -- 0.2.0
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = join(appDir, "..");
const next = String(process.argv[2] ?? "").replace(/^v/, "").trim();
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(next)) {
  console.error("Usage: npm run version:bump -- <semver>  (e.g. 0.2.0)");
  process.exit(1);
}

function patch(relPath, transforms) {
  const file = join(repoDir, relPath);
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const [re, replacement] of transforms) after = after.replace(re, replacement);
  if (after === before) throw new Error(`No version field matched in ${relPath}`);
  writeFileSync(file, after);
  console.log(`updated ${relPath}`);
}

patch("app/package.json", [[/("version"\s*:\s*")[^"]+(")/, `$1${next}$2`]]);
patch("app/package-lock.json", [
  // top-level version + packages[""].version (root entry)
  [/^(\s*"version"\s*:\s*")[^"]+(")/m, `$1${next}$2`],
  [/(^\s*"packages"\s*:\s*\{\s*"":\s*\{\s*"name"\s*:\s*"[^"]+",\s*"version"\s*:\s*")[^"]+(")/m, `$1${next}$2`],
]);
patch("app/src-tauri/tauri.conf.json", [[/("version"\s*:\s*")[^"]+(")/, `$1${next}$2`]]);
patch("app/src-tauri/Cargo.toml", [[/(\[package\][\s\S]*?\nversion\s*=\s*")[^"]+(")/, `$1${next}$2`]]);
patch("app/src/branding.ts", [[/(version:\s*")[^"]+(")/, `$1${next}$2`]]);
patch("Cargo.lock", [[/(name = "easyrf-app"\nversion = ")[^"]+(")/, `$1${next}$2`]]);
console.log(`Robo-H version -> ${next}`);
