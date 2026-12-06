// Paths-logic verification: root join/strip helpers.
// Run: npm run test:logic
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/paths.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-paths.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-paths.mjs");
const { normalizeSlashes, joinRoot, stripRootPrefix, resolveRooted } = m;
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

// --- joinRoot ---
eq(joinRoot("/proj", "POM/A.resource"), "/proj/POM/A.resource", "basic join");
eq(joinRoot("/proj/", "POM/A.resource"), "/proj/POM/A.resource", "trailing slash root");
eq(joinRoot("/proj", "/POM/A.resource"), "/proj/POM/A.resource", "leading slash rel");
eq(joinRoot("C:\\proj", "POM\\A.resource"), "C:/proj/POM/A.resource", "backslash join");
eq(joinRoot("/proj", "Results", "output.xml"), "/proj/Results/output.xml", "multi-seg");
eq(joinRoot("/proj", ""), "/proj", "empty rel returns base");

// --- stripRootPrefix (the old naive `abs.replace(root, "")` bugs) ---
eq(stripRootPrefix("/proj", "/proj/Tests/Smoke.robot"), "Tests/Smoke.robot", "basic strip");
eq(stripRootPrefix("/proj/", "/proj/Tests/S.robot"), "Tests/S.robot", "trailing slash root");
eq(stripRootPrefix("/proj", "/proj"), "", "root itself");
eq(stripRootPrefix("/proj", "/other/proj/f.robot"), "/other/proj/f.robot", "mid-string occurrence untouched (was mangled)");
eq(stripRootPrefix("/proj", "/proj-backup/f.robot"), "/proj-backup/f.robot", "prefix without boundary untouched (was '-backup/f.robot')");
eq(stripRootPrefix("/proj", "/proj2/f.robot"), "/proj2/f.robot", "sibling prefix untouched (was '2/f.robot')");
eq(stripRootPrefix("C:\\proj", "C:\\proj\\Tests\\S.robot"), "Tests/S.robot", "backslash abs");
eq(stripRootPrefix("/proj", "/elsewhere/f.robot"), "/elsewhere/f.robot", "outside root unchanged");
eq(stripRootPrefix("", "/proj/f.robot"), "/proj/f.robot", "empty root passthrough");

// --- resolveRooted ---
eq(resolveRooted("/proj", "POM/A.resource"), "/proj/POM/A.resource", "rel joins");
eq(resolveRooted("/proj", "/abs/POM/A.resource"), "/abs/POM/A.resource", "posix absolute passthrough");
eq(resolveRooted("/proj", "C:/libs/X.py"), "C:/libs/X.py", "drive passthrough");
eq(resolveRooted("/proj", "C:\\libs\\X.py"), "C:/libs/X.py", "drive backslash normalized");

console.log(`paths-logic: all ${n} assertions passed`);
