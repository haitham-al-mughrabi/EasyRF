#!/usr/bin/env node
// One-command Robo-H release:
//   preflight -> verify -> bump version -> commit -> push main/tag ->
//   watch GitHub Actions -> verify release assets.
//
// Usage (from app/):
//   npm run release -- 0.2.3
//   npm run release -- patch
//   npm run release -- minor --notes-file ../RELEASE_NOTES.md
//
// Options:
//   --dry-run          Run preflight/checks and print what would happen
//   --skip-checks      Skip logic tests, frontend build and cargo check
//   --no-wait          Push the tag and exit without watching the workflow
//   --notes-file FILE  Replace the GitHub release body after publish
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = resolve(appDir, "..");
const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";
const gh = isWin ? "gh.exe" : "gh";

const args = process.argv.slice(2);
let versionArg = "";
let dryRun = false;
let skipChecks = false;
let noWait = false;
let notesFile = "";

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-h" || a === "--help") {
    console.log(`Usage: npm run release -- <version|patch|minor|major> [options]

Options:
  --dry-run          Preflight + checks only; prints the plan without changing files
  --skip-checks      Skip tests, frontend build and cargo check
  --no-wait          Push the release and exit without watching GitHub Actions
  --notes-file FILE  Set the GitHub release notes from a Markdown file after publish

Examples:
  npm run release -- 0.2.3
  npm run release -- patch
  npm run release -- 0.3.0 --notes-file ../RELEASE_NOTES.md`);
    process.exit(0);
  }
  if (a === "--dry-run") dryRun = true;
  else if (a === "--skip-checks") skipChecks = true;
  else if (a === "--no-wait") noWait = true;
  else if (a === "--notes-file") {
    const next = args[++i];
    if (!next) throw new Error("--notes-file needs a path");
    notesFile = isAbsolute(next) ? next : resolve(process.cwd(), next);
  } else if (a.startsWith("-")) {
    throw new Error(`Unknown option: ${a}`);
  } else if (!versionArg) {
    versionArg = a;
  } else {
    throw new Error(`Unexpected argument: ${a}`);
  }
}

function run(cmd, cmdArgs, opts = {}) {
  const { cwd = repoDir, env, input, capture = false } = opts;
  const res = spawnSync(cmd, cmdArgs, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...(env ?? {}) },
    input,
    stdio: capture ? ["pipe", "pipe", "pipe"] : input != null ? ["pipe", "inherit", "inherit"] : "inherit",
    timeout: opts.timeout,
  });
  if (res.error) throw new Error(`${cmd}: ${res.error.message}`);
  if (res.status !== 0 && !opts.allowFail) {
    const err = `${res.stderr ?? ""}\n${res.stdout ?? ""}`.trim();
    throw new Error(`${cmd} ${cmdArgs.join(" ")} failed${err ? `:\n${err}` : ""}`);
  }
  return res;
}

function capture(cmd, cmdArgs, opts = {}) {
  const res = run(cmd, cmdArgs, { ...opts, capture: true, allowFail: true });
  return { ok: res.status === 0, status: res.status, out: (res.stdout ?? "").trim(), err: (res.stderr ?? "").trim() };
}

function sleepSync(ms) {
  try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
  catch { /* ignore */ }
}

function captureRetry(cmd, cmdArgs, opts = {}) {
  const retries = opts.retries ?? 3;
  let res;
  for (let attempt = 0; attempt <= retries; attempt++) {
    res = capture(cmd, cmdArgs, opts);
    if (res.ok) return res;
    if (attempt < retries) sleepSync(1500 * (attempt + 1));
  }
  return res;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseSemver(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(v ?? "").trim());
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ?? "" };
}

function compareSemver(a, b) {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (!a.pre && b.pre) return 1;
  if (a.pre && !b.pre) return -1;
  return a.pre.localeCompare(b.pre);
}

function computeNext(currentVersion, spec) {
  const cur = parseSemver(currentVersion);
  if (!cur) throw new Error(`Invalid current version in package.json: ${currentVersion}`);
  const raw = String(spec ?? "").trim().replace(/^v/, "");
  if (!raw) throw new Error("Tell me the version: npm run release -- 0.2.3 (or patch / minor / major)");
  let next;
  if (raw === "patch") next = `${cur.major}.${cur.minor}.${cur.patch + 1}`;
  else if (raw === "minor") next = `${cur.major}.${cur.minor + 1}.0`;
  else if (raw === "major") next = `${cur.major + 1}.0.0`;
  else next = raw;
  const parsed = parseSemver(next);
  if (!parsed) throw new Error(`Invalid version "${spec}" (expected e.g. 0.2.3 or patch/minor/major)`);
  if (compareSemver(parsed, cur) <= 0) {
    throw new Error(`Next version ${next} must be greater than current ${currentVersion}`);
  }
  return next;
}

async function main() {
  if (notesFile && !existsSync(notesFile)) throw new Error(`Notes file not found: ${notesFile}`);

  // ---- version ----
  const pkg = JSON.parse(readFileSync(join(appDir, "package.json"), "utf8"));
  const currentVersion = pkg.version;
  const nextVersion = computeNext(currentVersion, versionArg);
  const tag = `v${nextVersion}`;
  console.log(`Robo-H release: v${currentVersion} -> ${tag}${dryRun ? " (dry run)" : ""}`);

  // ---- git preflight ----
  const branch = capture("git", ["branch", "--show-current"]).out;
  if (branch !== "main") throw new Error(`Release must run from the main branch (currently "${branch || "detached HEAD"}").`);
  const dirty = capture("git", ["status", "--porcelain"]).out;
  if (dirty) throw new Error(`Working tree is not clean. Commit or stash first:\n${dirty}`);
  const localTag = capture("git", ["rev-parse", "-q", "--verify", `refs/tags/${tag}`]);
  if (localTag.ok) throw new Error(`Local tag ${tag} already exists.`);
  const fetch = capture("git", ["fetch", "origin", "--tags"]);
  if (!fetch.ok) throw new Error(`git fetch failed:\n${fetch.err}`);
  const remoteTag = capture("git", ["ls-remote", "--tags", "origin", `refs/tags/${tag}`]);
  if (!remoteTag.ok) throw new Error(`git ls-remote failed:\n${remoteTag.err}`);
  if (remoteTag.out) throw new Error(`Remote tag ${tag} already exists on origin.`);
  const counts = capture("git", ["rev-list", "--left-right", "--count", "HEAD...origin/main"]);
  if (!counts.ok) throw new Error(`Could not compare with origin/main:\n${counts.err}`);
  const [aheadRaw, behindRaw] = counts.out.split(/\s+/);
  const ahead = Number(aheadRaw);
  const behind = Number(behindRaw);
  if (behind > 0) throw new Error(`Local main is behind origin/main by ${behind} commit(s). Pull/rebase first.`);
  if (ahead > 0) console.log(`• ${ahead} existing local commit(s) will be pushed with the release`);

  // ---- GitHub preflight ----
  const auth = capture(gh, ["auth", "status"]);
  if (!auth.ok) throw new Error("GitHub CLI is not authenticated. Run: gh auth login");
  const repoRes = captureRetry(gh, ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"], { cwd: repoDir });
  if (!repoRes.ok || !repoRes.out) throw new Error(`Could not detect GitHub repository:\n${repoRes.err}`);
  const repo = repoRes.out;
  console.log(`• GitHub repository: ${repo}`);

  const secretsRes = captureRetry(gh, ["secret", "list", "--repo", repo, "--json", "name", "--jq", ".[].name"]);
  if (!secretsRes.ok) throw new Error(`Could not list Actions secrets:\n${secretsRes.err}`);
  const secretNames = new Set(secretsRes.out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  if (!secretNames.has("TAURI_SIGNING_PRIVATE_KEY")) {
    const keyPath = join(homedir(), ".tauri", "roboh-updater.key");
    if (!existsSync(keyPath)) {
      throw new Error("Missing TAURI_SIGNING_PRIVATE_KEY secret and no local key at ~/.tauri/roboh-updater.key");
    }
    if (dryRun) {
      console.log("• Would upload TAURI_SIGNING_PRIVATE_KEY secret from ~/.tauri/roboh-updater.key");
    } else {
      console.log("• Uploading TAURI_SIGNING_PRIVATE_KEY secret from ~/.tauri/roboh-updater.key");
      run(gh, ["secret", "set", "TAURI_SIGNING_PRIVATE_KEY", "--repo", repo], { input: readFileSync(keyPath, "utf8") });
    }
  } else {
    console.log("• Signing secret present: TAURI_SIGNING_PRIVATE_KEY");
  }

  const permRes = captureRetry(gh, ["api", `repos/${repo}/actions/permissions/workflow`, "--jq", ".default_workflow_permissions"]);
  if (permRes.ok && permRes.out && permRes.out.trim() !== "write") {
    if (dryRun) {
      console.log("• Would enable Actions workflow write permission (needed to create releases)");
    } else {
      console.log("• Enabling Actions workflow write permission (needed to create releases)");
      const put = capture(gh, [
        "api", "-X", "PUT", `repos/${repo}/actions/permissions/workflow`,
        "-f", "default_workflow_permissions=write",
        "-F", "can_approve_pull_request_reviews=false",
      ]);
      if (!put.ok) throw new Error(`Could not enable Actions write permission:\n${put.err}`);
    }
  }

  const workflow = captureRetry(gh, ["api", `repos/${repo}/actions/workflows/release.yml`, "--jq", ".name"]);
  if (!workflow.ok) throw new Error(`Release workflow release.yml not found on GitHub:\n${workflow.err}`);

  // ---- verification ----
  if (!skipChecks) {
    console.log("▶ Running logic tests...");
    run(npm, ["run", "test:logic"], { cwd: appDir });
    console.log("▶ Building frontend + typecheck...");
    run(npm, ["run", "build"], { cwd: appDir });
    console.log("▶ Checking Rust workspace...");
    run("cargo", ["check", "-p", "easyrf-app"], { cwd: repoDir, timeout: 15 * 60 * 1000 });
  } else {
    console.log("• Skipping checks (--skip-checks)");
  }

  if (dryRun) {
    console.log(`\n✓ Dry run OK. Would release ${tag}:`);
    console.log(`  1. bump files to ${nextVersion}`);
    console.log(`  2. commit "chore(release): ${tag}"`);
    console.log(`  3. push main and tag ${tag}`);
    console.log("  4. watch the Release workflow and verify assets");
    return;
  }

  // ---- bump + commit + push ----
  console.log(`▶ Bumping version to ${nextVersion}...`);
  run(process.execPath, [join(appDir, "scripts", "bump-version.mjs"), nextVersion], { cwd: appDir });
  if (!capture("git", ["status", "--porcelain"]).out) throw new Error("Version bump changed no files.");
  run("git", ["add", "-A"]);
  run("git", ["commit", "-m", `chore(release): ${tag}`]);

  console.log("▶ Pushing main...");
  run("git", ["push", "origin", "main"]);

  console.log(`▶ Tagging and pushing ${tag}...`);
  run("git", ["tag", tag]);
  run("git", ["push", "origin", tag]);

  // ---- find the workflow run ----
  const sha = capture("git", ["rev-parse", "HEAD"]).out.trim();
  let runId = null;
  for (let attempt = 0; attempt < 40 && !runId; attempt++) {
    const list = captureRetry(gh, [
      "run", "list", "--repo", repo, "--workflow", "release.yml", "--limit", "10",
      "--json", "databaseId,headBranch,headSha,event,status,conclusion",
    ], { retries: 1 });
    if (list.ok) {
      try {
        const runs = JSON.parse(list.out);
        const hit = runs.find((r) => r.headBranch === tag && r.headSha === sha && r.event === "push");
        if (hit) runId = hit.databaseId;
      } catch { /* wait for next poll */ }
    }
    if (!runId) await sleep(3000);
  }
  if (!runId) throw new Error(`Release workflow did not start for ${tag}. Check Actions manually.`);
  console.log(`• Workflow run: https://github.com/${repo}/actions/runs/${runId}`);

  if (noWait) {
    console.log(`\n✓ ${tag} pushed. Watch with:\n  gh run watch ${runId} --repo ${repo}`);
    return;
  }

  console.log("▶ Watching build (this can take ~10–20 minutes on a cold cache)...");
  const watchDeadline = Date.now() + 35 * 60 * 1000;
  let lastProgress = "";
  let consecutiveErrors = 0;
  let workflowConclusion = "";
  while (Date.now() < watchDeadline) {
    const view = capture(gh, ["run", "view", String(runId), "--repo", repo, "--json", "status,conclusion,jobs"], { timeout: 30000 });
    if (!view.ok) {
      consecutiveErrors++;
      if (consecutiveErrors >= 8) {
        console.error(`\n✗ Lost contact with GitHub while watching the workflow.\nCheck manually: gh run view ${runId} --repo ${repo}`);
        process.exitCode = 1;
        return;
      }
      await sleep(8000);
      continue;
    }
    consecutiveErrors = 0;
    let info;
    try { info = JSON.parse(view.out); } catch { await sleep(5000); continue; }
    const jobs = Array.isArray(info.jobs) ? info.jobs : [];
    const progress = jobs.map((j) => `${String(j.name).split(",")[0].replace("publish (", "")}:${j.status}${j.conclusion ? `/${j.conclusion}` : ""}`).join(" | ");
    if (progress && progress !== lastProgress) {
      console.log(`• ${progress}`);
      lastProgress = progress;
    }
    if (info.status === "completed") {
      workflowConclusion = info.conclusion || "";
      break;
    }
    await sleep(15000);
  }
  if (workflowConclusion !== "success") {
    console.error(workflowConclusion
      ? `\n✗ Release workflow failed.\nInspect logs: gh run view ${runId} --repo ${repo} --log-failed`
      : `\n✗ Timed out waiting for the release workflow.\nCheck: gh run view ${runId} --repo ${repo}`);
    process.exitCode = 1;
    return;
  }
  console.log("✓ Release workflow succeeded.");

  // ---- verify release assets ----
  const relRes = capture(gh, ["release", "view", tag, "--repo", repo, "--json", "url,name,assets"]);
  if (!relRes.ok) throw new Error(`Workflow succeeded but release ${tag} was not found:\n${relRes.err}`);
  const rel = JSON.parse(relRes.out);
  if (!rel.assets?.length) throw new Error(`Release ${tag} has no uploaded assets.`);
  console.log(`\n✓ Release published: ${rel.url}`);
  console.log("Assets:");
  for (const a of rel.assets) console.log(`  • ${a.name}`);

  if (notesFile) {
    console.log(`▶ Updating release notes from ${notesFile}...`);
    run(gh, ["release", "edit", tag, "--repo", repo, "--notes-file", notesFile]);
    console.log("✓ Release notes updated.");
  }

  console.log(`\nDone. First install is manual; future versions auto-update from Settings → Updates.`);
}

main().catch((err) => {
  console.error(`\n✗ ${err?.message ?? err}`);
  process.exitCode = 1;
});
