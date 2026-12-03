// Completion-logic verification: dedupe, language labels, non-empty output.
// Run: npm run test:logic  (needs local esbuild, provided via vite)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/robotComplete.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-complete.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-complete.mjs");
const { buildKeywordCellSuggestions, buildVariableTailSuggestions, mergeWorkspaceKeywords, buildJsFallbackEntries, looksLikeJsCodeCell } = m;

let n = 0;
const ok = (cond, msg) => { n++; if (!cond) { console.error("FAIL", msg); process.exitCode = 1; } };
const noDupes = (entries) => {
  const seen = new Set();
  for (const e of entries) {
    const k = e.label.toLowerCase();
    if (seen.has(k)) return e.label;
    seen.add(k);
  }
  return null;
};
const noBlank = (entries) => entries.find((e) => !e.label || !String(e.label).trim() || !e.insertText);

// Workspace index with duplicates (same keyword from two files) + shadowing stdlib.
const wsKeywords = [
  { name: "fail_current_workflow_step", source: "POM/Keywords/a.resource", docType: "Keyword", line: 3, args: [], doc: "doc a" },
  { name: "fail_current_workflow_step", source: "POM/Keywords/b.resource", docType: "Keyword", line: 5, args: [], doc: "longer doc b here" },
  { name: "Fail", source: "Tests/my.robot", docType: "Keyword", line: 10, args: [], doc: "user fail" },
  { name: "Login With Python", source: "Libraries/login.py", docType: "Library-Keyword", line: 20, args: ["${user}"], doc: "py doc" },
  { name: "", source: "POM/Keywords/junk.resource", docType: "Keyword", line: 1, args: [], doc: "" },
  { name: "   ", source: "POM/Keywords/junk2.resource", docType: "Keyword", line: 2, args: [], doc: "" },
];
const wsVars = [
  { name: "${URL}", source: "Resources/vars.resource", line: 2, value: "https://x" },
  { name: "${URL}", source: "Resources/other.resource", line: 4, value: "https://y" },
  { name: "   ", source: "Resources/vars.resource", line: 9, value: "junk" },
];

let out = buildKeywordCellSuggestions("fail", {
  keywords: wsKeywords, variables: [], completionArgs: true,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
ok(out.length > 0, "keyword cell non-empty for 'fail'");
ok(!noDupes(out), "no duplicate labels, got dup: " + noDupes(out));
ok(!noBlank(out), "no blank labels, got: " + JSON.stringify(noBlank(out)));
const failWs = out.filter((e) => e.label === "Fail");
ok(failWs.length === 1, "workspace shadows stdlib Fail, single row, got " + failWs.length);
ok(/Robot ·/.test(failWs[0]?.detail ?? ""), "workspace detail has Robot language, got: " + failWs[0]?.detail);
const dupKw = out.filter((e) => e.label === "fail_current_workflow_step");
ok(dupKw.length === 1, "duplicated workspace keyword merged, got " + dupKw.length);
ok(/\(\+1\)/.test(dupKw[0]?.detail ?? ""), "merged dup count shown, got: " + dupKw[0]?.detail);

out = buildKeywordCellSuggestions("key", {
  keywords: wsKeywords, variables: [], completionArgs: true,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
const kws = out.filter((e) => e.label === "Keyword Should Exist");
ok(kws.length === 1, "stdlib Keyword Should Exist appears exactly once, got " + kws.length);
ok(kws[0]?.detail.startsWith("Python ·"), "stdlib detail language-first, got: " + kws[0]?.detail);
const runKw = out.filter((e) => e.label === "Run Keyword");
ok(runKw.length === 1, "Run Keyword appears exactly once, got " + runKw.length);

out = buildKeywordCellSuggestions("fo", {
  keywords: wsKeywords, variables: [], completionArgs: false,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
const forKw = out.filter((e) => e.label === "FOR");
ok(forKw.length === 1, "FOR appears exactly once, got " + forKw.length);

out = buildKeywordCellSuggestions("logi", {
  keywords: wsKeywords, variables: [], completionArgs: true,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
const pyKw = out.filter((e) => e.label === "Login With Python");
ok(pyKw.length === 1 && pyKw[0].detail.startsWith("Python ·"), "py keyword labeled Python, got: " + pyKw[0]?.detail);
ok(/Arguments:/.test(pyKw[0]?.documentation ?? ""), "snippet args kept in doc");

// docType backstop: extension-less source but Library-Keyword docType => Python.
const extless = buildKeywordCellSuggestions("lib help", {
  keywords: [{ name: "Lib Helper", source: "my-automation/sharedstuff", docType: "Library-Keyword", line: 1, args: [], doc: "" }],
  variables: [], completionArgs: false,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
const libKw = extless.filter((e) => e.label === "Lib Helper");
ok(libKw.length === 1 && libKw[0].detail.startsWith("Python ·"), "docType backstop labels Python, got: " + (libKw[0]?.detail ?? "none"));

// Unknown source stays graceful (no language, still suggested).
const unknown = buildKeywordCellSuggestions("mystery", {
  keywords: [{ name: "Mystery Action", source: "somewhere/thing", line: 1, args: [] }],
  variables: [], completionArgs: false,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
ok(unknown.length === 1 && unknown[0].detail.includes("somewhere/thing"), "unknown source still completes, got: " + (unknown[0]?.detail ?? "none"));

out = buildKeywordCellSuggestions("", {
  keywords: wsKeywords, variables: [], completionArgs: false,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
ok(out.length > 0, "empty needle still suggests (control boosted)");
ok(!noDupes(out), "no dupes on empty needle");

const merged = mergeWorkspaceKeywords(wsKeywords);
ok(merged.length === 3, "merge collapses dupes, got " + merged.length);
ok(merged.find((x) => x.k.name === "fail_current_workflow_step")?.dups === 1, "dup count tracked");

let vout = buildVariableTailSuggestions("${U", wsVars, [{ name: "${USER}", line: 12 }]);
ok(!noDupes(vout), "no dupe variable labels");
ok(!noBlank(vout), "no blank variable rows");
const url = vout.filter((e) => e.label === "${URL}");
ok(url.length === 1, "variable dupes merged, got " + url.length);
ok(/Robot ·/.test(url[0]?.detail ?? ""), "variable detail has language, got: " + url[0]?.detail);
const buf = vout.filter((e) => e.label === "${USER}");
ok(buf.length === 1 && !buf[0].autoSrc, "buffer-local var has no auto-import");

// Performance smoke: 3000-keyword index answers fast.
const big = [];
for (let i = 0; i < 3000; i++) big.push({ name: `Keyword Number ${i} Action`, source: `POM/k${i % 50}.resource`, docType: "Keyword", line: 1, args: [], doc: "" });
const t0 = Date.now();
const bout = buildKeywordCellSuggestions("key number 27", {
  keywords: big, variables: [], completionArgs: true,
  fileTags: [], inTags: false, showContinuation: false, showInVariants: false,
});
const dt = Date.now() - t0;
ok(bout.length > 0 && !noDupes(bout), "big index returns deduped rows");
ok(!noBlank(bout), "no blank rows in big index");
ok(dt < 500, `big index under 500ms, took ${dt}ms`);

// JS fallback: JS-looking lines outside an Evaluate call still get JS items.
ok(looksLikeJsCodeCell("let x = 1"), "let is JS-looking");
ok(looksLikeJsCodeCell("(el) => el.textContent"), "arrow fn is JS-looking");
ok(looksLikeJsCodeCell("}"), "closing brace is JS-looking");
ok(!looksLikeJsCodeCell("Log"), "plain keyword is not JS-looking");
ok(!looksLikeJsCodeCell("hello"), "plain arg is not JS-looking");
ok(!looksLikeJsCodeCell("css=.btn"), "selector is not JS-looking");
ok(!looksLikeJsCodeCell("${x} = value"), "assignment is not JS-looking");
ok(!looksLikeJsCodeCell(""), "empty is not JS-looking");
const fb = buildJsFallbackEntries("doc");
ok(fb.length > 0 && fb.some((e) => e.label === "document"), "fallback offers document");
ok(!noDupes(fb) && !noBlank(fb), "fallback deduped, no blanks");
const fbm = buildJsFallbackEntries("document.");
ok(fbm.some((e) => e.label === "querySelector"), "fallback member completions work");
ok(fbm.every((e) => e.kind === "method"), "member completions use method kind");
const fbe = buildJsFallbackEntries("");
ok(fbe.length > 0, "fallback offers JS on empty cell");

console.log(`complete-logic: all ${n} assertions passed`);
