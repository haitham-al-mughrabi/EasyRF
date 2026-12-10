// Session restore hygiene: run artifacts never come back as tabs.
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/settings.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-session.mjs --log-level=error --external:@tauri-apps/api", { cwd: appDir });

const m = await import("/tmp/easyrf-session.mjs");
const { isSessionSkippedArtifact } = m;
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

eq(isSessionSkippedArtifact("output.xml"), true, "output.xml skipped");
eq(isSessionSkippedArtifact("Run Results/output.xml"), true, "nested output.xml skipped");
eq(isSessionSkippedArtifact("LOG.HTML"), true, "case-insensitive log.html");
eq(isSessionSkippedArtifact("report.html"), true, "report.html skipped");
eq(isSessionSkippedArtifact(".easyrf-runs.jsonl"), true, "runs journal skipped");
eq(isSessionSkippedArtifact("POM/Keywords/Alertion.resource"), false, "resource kept");
eq(isSessionSkippedArtifact("Login.py"), false, "python kept");
eq(isSessionSkippedArtifact("Smoke copy copy copy.robot"), false, "user copies kept");
eq(isSessionSkippedArtifact("myoutput.xml.bak"), false, "lookalikes kept");
eq(isSessionSkippedArtifact(""), false, "empty safe");
eq(isSessionSkippedArtifact(null), false, "null safe");

console.log(`session-logic: ${n} assertions ${process.exitCode ? "FAILED" : "passed"}`);
