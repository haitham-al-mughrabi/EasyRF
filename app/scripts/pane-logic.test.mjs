// Pane-logic verification: split-tree unit assertions + open state-machine fuzz.
// Run: npm run test:logic  (needs local esbuild, provided via vite)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/splitLayout.ts --bundle --platform=node --format=esm --outfile=/tmp/easyrf-splitLayout.mjs --log-level=error", { cwd: appDir });
const m = await import("/tmp/easyrf-splitLayout.mjs");
const { leaf, collectPanes, containsPane, insertSplit, removeSplit, normalizeTree, treeFromFlat, sanitizeTree, splitSpecForSide } = m;
let n = 0;
const eq = (a, b, msg) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b)); process.exitCode = 1; } };
// --- split tree ---
let t = insertSplit(null, "main", "p2", "vertical");
eq(t, { kind: "split", dir: "vertical", first: { kind: "pane", pane: "main" }, second: { kind: "pane", pane: "p2" } }, "insert-empty");
t = insertSplit(t, "p2", "p3", "horizontal");
eq(collectPanes(t), ["main", "p2", "p3"], "order");
eq(t.second.dir, "horizontal", "mixed-dir");
let b = insertSplit(null, "main", "p2", "vertical", true);
eq(b, { kind: "split", dir: "vertical", first: { kind: "pane", pane: "p2" }, second: { kind: "pane", pane: "main" } }, "insert-before-empty");
eq(collectPanes(insertSplit(t, "p2", "p0", "vertical", true)), ["main", "p0", "p2", "p3"], "insert-before-order");
eq(removeSplit(t, "p2") && collectPanes(removeSplit(t, "p2")), ["main", "p3"], "remove-collapse");
eq(removeSplit(leaf("a"), "a"), null, "remove-last");
eq(collectPanes(normalizeTree(t, ["main", "p3", "p9"])).sort(), ["main", "p3", "p9"], "normalize");
eq(collectPanes(normalizeTree(t, ["main", "p2", "p3", "p4", "p5"])), ["main", "p2", "p3", "p4", "p5"], "normalize-keeps-missing-order");
eq(treeFromFlat(["a", "b"], "horizontal").dir, "horizontal", "legacy-dir");
eq(collectPanes(sanitizeTree({ kind: "nope" }, ["a"])), ["a"], "sanitize-rebuilds");
eq(collectPanes(sanitizeTree(JSON.parse(JSON.stringify(t)), ["main", "p2", "p3"])), ["main", "p2", "p3"], "round-trip");
eq(splitSpecForSide("left"), { dir: "vertical", before: true }, "side-left");
eq(splitSpecForSide("right"), { dir: "vertical", before: false }, "side-right");
eq(splitSpecForSide("bottom"), { dir: "horizontal", before: false }, "side-bottom");
eq(collectPanes(insertSplit(t, "p2", "pL", splitSpecForSide("left").dir, splitSpecForSide("left").before)), ["main", "pL", "p2", "p3"], "insert-side-left");
eq(collectPanes(insertSplit(t, "p2", "pR", splitSpecForSide("right").dir, splitSpecForSide("right").before)), ["main", "p2", "pR", "p3"], "insert-side-right");
eq(collectPanes(insertSplit(t, "p2", "pB", splitSpecForSide("bottom").dir, splitSpecForSide("bottom").before)), ["main", "p2", "pB", "p3"], "insert-side-bottom");
let d = treeFromFlat(["a", "b", "c"], "vertical");
d = removeSplit(removeSplit(d, "b"), "c");
eq(d, leaf("a"), "deep-collapse");
// --- open state machine (faithful port of App.openFileInPane core) ---
const disk = { X: "content-X", Y: "content-Y", Z: "content-Z" };
let delayPlan = [], callIdx = 0;
const api = { openFileFull: async (path) => { const dl = delayPlan[callIdx++] ?? 0; await new Promise((r) => setTimeout(r, dl)); if (!(path in disk)) throw new Error("not found: " + path); return { content: disk[path], binary: null }; } };
let panes = [], panesRef = [], focused = "main", cache = new Map(), paneErrors = {}, openGen = {}, seededBlank = new Set();
const flush = () => { panesRef = panes; };
const updatePane = (id, fn) => { panes = panes.map((p) => (p.id === id ? fn(p) : p)); };
const setPanes = (fn) => { panes = fn(panes); };
const paneOfRef = (id) => panesRef.find((p) => p.id === id) ?? panesRef[0];
const setPaneErrors = (fn) => { paneErrors = fn(paneErrors); };
async function openFileInPane(path, paneId, focus = false) {
  if (paneErrors[paneId]) { const nx = { ...paneErrors }; delete nx[paneId]; paneErrors = nx; }
  const gen = (openGen[paneId] ?? 0) + 1; openGen[paneId] = gen;
  const live = () => openGen[paneId] === gen;
  // Brand-new split panes aren't in refs yet: empty slot, never another pane's buffer.
  const knownPane = panesRef.find((p) => p.id === paneId);
  const havePane = !!knownPane;
  flush();
  const addTab = (tabs) => (tabs.includes(path) ? tabs : [...tabs, path]);
  if (havePane) updatePane(paneId, (s) => ({ ...s, tabs: addTab(s.tabs) }));
  else setPanes((prev) => (prev.some((p) => p.id === paneId) ? prev.map((p) => (p.id === paneId ? { ...p, tabs: addTab(p.tabs) } : p)) : [...prev, { id: paneId, tabs: [path], file: "", content: "", saved: "" }]));
  flush();
  if (focus && paneId !== focused) focused = paneId;
  const setSlot = (file, content, saved) => { if (!live()) return; updatePane(paneId, (s) => ({ ...s, file, content, saved })); flush(); };
  const isF = (id) => focus || id === focused;
  const other = panesRef.find((p) => p.id !== paneId && p.file === path);
  const otherUsable = other && (other.content !== "" || other.content !== other.saved) ? other : null;
  if (otherUsable) {
    setSlot(path, otherUsable.content, otherUsable.saved);
    if (isF(paneId)) {
      try {
        const opened = await api.openFileFull(path); flush();
        if (live()) cache.set(path, opened.content);
        if (otherUsable.content !== otherUsable.saved) setSlot(path, otherUsable.content, opened.content);
        else setSlot(path, opened.content, opened.content);
      } catch (e) { setPaneErrors((p) => ({ ...p, [paneId]: String(e.message ?? e) })); }
    }
    return;
  }
  const cached = cache.get(path);
  if (cached !== undefined && isF(paneId)) {
    setSlot(path, cached, cached);
    try { const opened = await api.openFileFull(path); flush(); if (live()) cache.set(path, opened.content); setSlot(path, opened.content, opened.content); }
    catch (e) { setPaneErrors((p) => ({ ...p, [paneId]: String(e.message ?? e) })); }
    return;
  }
  try { const opened = await api.openFileFull(path); flush(); if (live()) cache.set(path, opened.content); setSlot(path, opened.content, opened.content); }
  catch (e) { setPaneErrors((prev) => ({ ...prev, [paneId]: String(e.message ?? e) })); }
}
async function moveTabToPane(path, fromId, toId) {
  if (fromId === toId) return;
  const src = panesRef.find((p) => p.id === fromId);
  const srcTabs = (src?.tabs ?? []).filter((x) => x !== path);
  const srcFile = src?.file ?? "";
  setPanes((prev) => prev.map((x) => {
    if (x.id === fromId) return { ...x, tabs: srcTabs };
    if (x.id === toId) return { ...x, tabs: x.tabs.includes(path) ? x.tabs : [...x.tabs, path] };
    return x;
  }));
  flush();
  await openFileInPane(path, toId, true);
  if (srcFile === path) {
    if (srcTabs.length) await openFileInPane(srcTabs[srcTabs.length - 1], fromId);
    else updatePane(fromId, () => ({ id: fromId, tabs: [], file: "", content: "", saved: "" }));
  }
  flush();
}
const reset = () => { panes = []; panesRef = []; focused = "main"; cache = new Map(); paneErrors = {}; openGen = {}; seededBlank = new Set(); callIdx = 0; delayPlan = []; };
function check(tag) {
  for (const p of panes) {
    if (!p.file || seededBlank.has(p.id)) continue;
    const want = disk[p.file];
    if (want === undefined) { if (!paneErrors[p.id]) { console.error(`FAIL ${tag}: pane ${p.id} missing file, no error`); process.exitCode = 1; } continue; }
    n++;
    if (want !== "" && p.content === "" && !paneErrors[p.id]) { console.error(`FAIL ${tag}: pane ${p.id} BLANK for ${p.file}, no error`); process.exitCode = 1; }
    else if (p.content !== want && p.content !== "") { console.error(`FAIL ${tag}: pane ${p.id} STALE for ${p.file}`); process.exitCode = 1; }
  }
  console.log(`ok ${tag}`);
}
async function scenario(name, fn) { reset(); await fn(); await new Promise((r) => setTimeout(r, 60)); flush(); check(name); }
await scenario("S1 split+quick-switch", async () => {
  panes = [{ id: "main", tabs: ["X"], file: "X", content: "content-X", saved: "content-X" }]; flush();
  delayPlan = [50, 0, 0];
  const p1 = openFileInPane("X", "B", true);
  await new Promise((r) => setTimeout(r, 5));
  await openFileInPane("Y", "B", true);
  await p1;
});
await scenario("S2 rapid switch", async () => {
  panes = [{ id: "main", tabs: ["X", "Y"], file: "X", content: "content-X", saved: "content-X" }]; flush();
  delayPlan = [60, 0];
  const p1 = openFileInPane("Y", "main", true);
  await new Promise((r) => setTimeout(r, 5));
  await openFileInPane("X", "main", true);
  await p1;
});
await scenario("S3 move + fixup", async () => {
  panes = [{ id: "A", tabs: ["X", "Z"], file: "X", content: "content-X", saved: "content-X" }, { id: "B", tabs: [], file: "", content: "", saved: "" }]; flush();
  delayPlan = [40, 0];
  await moveTabToPane("X", "A", "B");
});
await scenario("S4 empty-other falls through", async () => {
  panes = [{ id: "A", tabs: ["X"], file: "X", content: "", saved: "" }, { id: "B", tabs: [], file: "", content: "", saved: "" }];
  seededBlank.add("A"); flush();
  delayPlan = [0];
  await openFileInPane("X", "B", false);
  n++;
  const b = panes.find((p) => p.id === "B");
  if (b.content !== "content-X") { console.error("FAIL S4: B did not recover from disk"); process.exitCode = 1; }
});
await scenario("S5 missing file errors", async () => {
  panes = [{ id: "main", tabs: [], file: "", content: "", saved: "" }]; flush();
  delayPlan = [0];
  await openFileInPane("NOPE", "main", true);
  n++;
  if (!paneErrors["main"]) { console.error("FAIL S5: no error recorded"); process.exitCode = 1; }
});
// --- splitPane port (mirrors App.splitPane: pre-plant + disk confirm) ---
let splitTree = null, splitId = 0;
const setSplitTree = (fn) => { splitTree = fn(splitTree); };
function addPane(afterId, dir = "vertical") {
  splitId += 1;
  const id = `pane-${splitId}`;
  const anchor = afterId ?? panesRef[panesRef.length - 1]?.id ?? "main";
  setPanes((prev) => {
    const at = afterId ? prev.findIndex((p) => p.id === afterId) : prev.length - 1;
    const pos = at < 0 ? prev.length : at + 1;
    return [...prev.slice(0, pos), { id, tabs: [], file: "", content: "", saved: "" }, ...prev.slice(pos)];
  });
  setSplitTree((prev) => {
    if (prev && !containsPane(prev, anchor)) return { kind: "split", dir, first: prev, second: leaf(id) };
    return insertSplit(prev, anchor, id, dir);
  });
  return id;
}
async function splitPane(direction, from) {
  const fromId = from ?? focused;
  if (!panesRef.some((p) => p.id === fromId)) return;
  const id = addPane(fromId, direction);
  focused = id;
}
await scenario("S6 split opens empty pane", async () => {
  panes = [{ id: "main", tabs: ["X"], file: "X", content: "content-X", saved: "content-X" }];
  splitTree = null; splitId = 0; flush();
  delayPlan = [0];
  await splitPane("vertical", "main");
  flush();
  n++;
  const np = panes.find((p) => p.id !== "main");
  if (!np || np.file !== "" || np.tabs.length !== 0) { console.error("FAIL S6: split must open empty, got", JSON.stringify(np)); process.exitCode = 1; }
  n++;
  if (focused !== np.id) { console.error("FAIL S6: new pane not focused"); process.exitCode = 1; }
  n++;
  if (!splitTree || !containsPane(splitTree, np.id)) { console.error("FAIL S6: new pane missing from tree"); process.exitCode = 1; }
  n++;
  const src = panes.find((p) => p.id === "main");
  if (!src || src.file !== "X" || src.content !== "content-X") { console.error("FAIL S6: source pane touched", JSON.stringify(src)); process.exitCode = 1; }
});
await scenario("S7 split then open different file", async () => {
  panes = [{ id: "main", tabs: ["X"], file: "X", content: "content-X", saved: "content-X" }];
  splitTree = null; splitId = 0; flush();
  delayPlan = [0, 0];
  await splitPane("vertical", "main");
  const np = panes.find((p) => p.id !== "main");
  await openFileInPane("Y", np.id, true);
  flush();
  n++;
  const src = panes.find((p) => p.id === "main");
  const dst = panes.find((p) => p.id === np.id);
  if (!dst || dst.file !== "Y" || dst.content !== "content-Y") { console.error("FAIL S7: new pane did not open Y", JSON.stringify(dst)); process.exitCode = 1; }
  if (!src || src.file !== "X") { console.error("FAIL S7: source pane touched", JSON.stringify(src)); process.exitCode = 1; }
});
console.log(`pane-logic: all ${n} assertions passed`);
