// Project-root path helpers. Extracted from copy-paste across App, panels
// and builders: every `root.replace(...)` / `abs.replace(root, ...)` site now
// funnels through here. The old strip used `String.replace(root, "")`, which
// removes the FIRST OCCURRENCE ANYWHERE (`/proj` vs `/proj-backup/f` mangled
// to `-backup/f`); these are prefix-only.
export function normalizeSlashes(p: string): string {
  return String(p ?? "").replace(/\\/g, "/");
}

/** Join `root` + segments with single forward slashes (tolerates trailing/leading slashes). */
export function joinRoot(root: string, ...segs: string[]): string {
  const base = normalizeSlashes(root).replace(/\/+$/, "");
  const rest = segs
    .map((s) => normalizeSlashes(s).replace(/^\/+/, ""))
    .filter((s) => s !== "");
  return rest.length ? `${base}/${rest.join("/")}` : base;
}

/**
 * Strip a root prefix for display; prefix-only, never mid-string.
 * Returns "" for the root itself and the input unchanged when outside.
 */
export function stripRootPrefix(root: string, abs: string): string {
  const b = normalizeSlashes(root).replace(/\/+$/, "");
  if (!b) return abs;
  const s = normalizeSlashes(abs);
  if (s === b) return "";
  if (s.startsWith(`${b}/`)) return s.slice(b.length + 1);
  return abs;
}

/**
 * Absolute-tolerant join: POSIX (`/...`) and drive (`C:/...`) paths pass
 * through normalized, everything else joins onto `root`.
 */
export function resolveRooted(root: string, p: string): string {
  const s = normalizeSlashes(p);
  if (s.startsWith("/") || /^[A-Za-z]:\//.test(s)) return s;
  return joinRoot(root, s);
}
