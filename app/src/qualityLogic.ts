// Pure, testable helpers for quality features (failures, timeline,
// secrets, quarantine, recorder mapping, robocop, coverage).
// No DOM, no localStorage, no imports — safe to bundle for node tests.

export type FlatTest = { suite: string; test: { name: string; message: string; status: string; elapsed_ms: number } };

export function normalizeFailure(msg: string): string {
  if (!msg) return "(no message)";
  const first = msg.split("\n").map((l) => l.trim()).find((l) => l.length) ?? "";
  const cut = first.slice(0, 220);
  return cut
    .replace(/[A-Z]:[\\/][^\s]*/g, "<PATH>")
    .replace(/\/[^\s]*\/[^\s]*/g, (m) => (m.includes(".") || m.includes("/") ? "<PATH>" : m))
    .replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?\b/g, "<TIME>")
    .replace(/\b\d+(\.\d+)+\b/g, "<N>")
    .replace(/:\d+\b/g, ":<N>")
    .replace(/\b\d{2,}ms\b/gi, "<N>ms")
    .replace(/\b\d{2,}s\b/gi, "<N>s")
    .replace(/'[^']*'/g, "'<S>'")
    .replace(/"[^"]*"/g, '"<S>"')
    .trim() || "(no message)";
}

export function clusterFailures(flat: FlatTest[]): { key: string; sample: string; items: FlatTest[] }[] {
  const m = new Map<string, { key: string; sample: string; items: FlatTest[] }>();
  const isFail = (s: string) => s !== "PASS" && s !== "SKIP";
  for (const x of flat) {
    if (!isFail(x.test.status)) continue;
    const key = normalizeFailure(x.test.message);
    let e = m.get(key);
    if (!e) {
      e = { key, sample: (x.test.message.split("\n").find((l) => l.trim()) ?? "").slice(0, 280), items: [] };
      m.set(key, e);
    }
    e.items.push(x);
  }
  return [...m.values()].sort((a, b) => b.items.length - a.items.length);
}

export function buildTimeline(flat: FlatTest[]): {
  sorted: FlatTest[]; total: number; avg: number;
  bySuite: [string, { count: number; ms: number; fail: number }][];
} {
  const isFail = (s: string) => s !== "PASS" && s !== "SKIP";
  const sorted = [...flat].sort((a, b) => b.test.elapsed_ms - a.test.elapsed_ms);
  const total = flat.reduce((a, x) => a + Math.max(0, x.test.elapsed_ms), 0) || 1;
  const byMap = new Map<string, { count: number; ms: number; fail: number }>();
  for (const x of flat) {
    let e = byMap.get(x.suite);
    if (!e) { e = { count: 0, ms: 0, fail: 0 }; byMap.set(x.suite, e); }
    e.count++; e.ms += Math.max(0, x.test.elapsed_ms); if (isFail(x.test.status)) e.fail++;
  }
  return {
    sorted: sorted.slice(0, 40),
    total,
    avg: flat.length ? total / flat.length : 0,
    bySuite: [...byMap.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 12),
  };
}

export function isSecretVar(v: string): boolean {
  const name = (v.split(/[:=]/)[0] ?? v).toUpperCase();
  return /SECRET|PASSWORD|PASSWD|TOKEN|API[_-]?KEY|PRIVATE[_-]?KEY/.test(name);
}

export function isSecretName(name: string): boolean {
  return /SECRET|PASSWORD|PASSWD|TOKEN|API[_-]?KEY|PRIVATE[_-]?KEY/i.test(name);
}

export function redactVar(v: string): string {
  if (!isSecretVar(v)) return v;
  const m = v.match(/^([^:=]+)([:=])(.*)$/);
  if (!m) return "***";
  return `${m[1]}${m[2]}***`;
}

export function toggleInList(list: string[], name: string, cap = 500): string[] {
  const next = list.includes(name) ? list.filter((x) => x !== name) : [...list, name];
  return next.slice(0, cap);
}

export function titleOf(upper: string): string {
  return upper.split("_").filter(Boolean).map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(" ");
}

export function recStepText(kind: string, name: string, value: string): string {
  const v = `\${${name}}`;
  if (kind === "fill") return `Fill Text    ${v}    ${value}`;
  if (kind === "select") return `Select Options By    ${v}    label    ${value}`;
  return `Click    ${v}`;
}

export type RobocopDiag = { message: string; line: number; severity?: string; rule?: string };

export function parseRobocopOutput(out: string, projRoot: string): { file: string; diagnostics: RobocopDiag[] }[] {
  const base = projRoot.replace(/\\/g, "/").replace(/\/$/, "");
  const byFile = new Map<string, RobocopDiag[]>();
  for (const raw of out.split("\n")) {
    const line = raw.trim();
    if (!line || /clean \(no issues\)/i.test(line) || /no module named robocop/i.test(line)) continue;
    const m = /^(.+?):(\d+)(?::(\d+))?\s+(.*)$/.exec(line);
    if (!m) continue;
    let f = m[1].trim().replace(/\\/g, "/");
    const ln = Math.max(1, parseInt(m[2], 10) || 1);
    const rest = (m[4] ?? "").trim().slice(0, 300);
    if (!f || !rest) continue;
    let severity = "";
    let rule = "";
    let msg = rest;
    let sm = /^\[([EWIC])\]\s*(\S+)?\s*(?:\(([^)]+)\))?\s*(.*)$/.exec(rest);
    if (sm) {
      severity = sm[1];
      rule = (sm[2] || sm[3] || "").trim();
      msg = (sm[4] || rest).trim() || rest;
    } else {
      sm = /^([EWIC])\d{3,4}\b\s*(.*)$/.exec(rest) as RegExpExecArray | null;
      if (sm) { severity = sm[1]; rule = rest.split(/\s/)[0]; msg = sm[2] || rest; }
    }
    const label = rule ? `${rule} ${msg}`.trim().slice(0, 300) : msg;
    if (f.startsWith(base + "/")) f = f.slice(base.length + 1);
    if (/^([A-Za-z]:\/|\/)/.test(f) && !f.startsWith(base)) {
      const idx = f.search(/(Tests|POM|Resources|Libraries|Utilities)\//);
      if (idx >= 0) f = f.slice(idx);
      else continue;
    }
    if (!/\.(robot|resource)$/i.test(f)) continue;
    let arr = byFile.get(f);
    if (!arr) { arr = []; byFile.set(f, arr); }
    if (arr.length < 100) arr.push({ message: label, line: ln, severity: severity || undefined, rule: rule || undefined });
    if (byFile.size >= 200) break;
  }
  return [...byFile.entries()].map(([file, diagnostics]) => ({ file, diagnostics })).sort((a, b) => a.file.localeCompare(b.file));
}

export function coverageUnrun(allSuites: string[], ranSuiteNames: string[], ranFiles: string[]): string[] {
  const ranNames = new Set(ranSuiteNames.map((s) => s.toLowerCase()));
  const ranF = new Set(ranFiles.map((s) => s.toLowerCase()));
  return allSuites.filter((f) => {
    const base = f.split("/").pop()?.replace(/\.robot$/i, "").toLowerCase() ?? "";
    return base && !ranNames.has(base) && !ranF.has(f.toLowerCase());
  }).slice(0, 100);
}
