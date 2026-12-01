// Locator builder helpers.
// Extracted from LocatorBuilder.tsx so LocatorBuilder.tsx only exports
// components (Fast Refresh: consistent-components-exports).

export type LocatorType =
  | "xpath" | "css" | "id" | "text" | "text-contains"
  | "test-id" | "name" | "placeholder" | "role" | "custom";

export type LocatorMode = "static" | "dynamic";

export function sanitizeLocatorName(s: string): string {
  return s
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");
}

/** File-stem prefix for locator names: `POM/.../Login.py` → `LOGIN`. */
export function filePrefixFor(path: string): string {
  const base = (path || "").replace(/\\/g, "/").split("/").pop() ?? "";
  const stem = base.replace(/\.[^.]+$/, "");
  return sanitizeLocatorName(stem);
}

/** Live input transform: "bla bla bla" → "BLA_BLA_BLA" as the user types. */
export function liveLocatorName(s: string): string {
  return s
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "");
}

export function composeSelector(
  type: LocatorType,
  raw: string,
  value: string,
  role: string,
): string {
  const v = value.trim();
  const r = raw.trim();
  switch (type) {
    case "xpath":
    case "css":
    case "custom":
      return r;
    case "id":
      return v ? `id=${v}` : "";
    case "text":
      return v ? `text="${v}"` : "";
    case "text-contains":
      return v ? `text=${v}` : "";
    case "test-id":
      return v ? `css=[data-testid="${v}"]` : "";
    case "name":
      return v ? `css=[name="${v}"]` : "";
    case "placeholder":
      return v ? `placeholder="${v}"` : "";
    case "role": {
      const rn = role.trim();
      if (!rn) return "";
      return v ? `role=${rn}[name="${v}"]` : `role=${rn}`;
    }
  }
}

/** Inverse of composeSelector: split a stored selector back into the
 *  builder's type/value/role/raw fields for editing. */
export function decomposeSelector(sel: string): { type: LocatorType; raw: string; value: string; role: string } {
  const s = sel.trim();
  const blank = { raw: "", value: "", role: "button" };
  let m: RegExpExecArray | null;
  if ((m = /^id=(.+)$/.exec(s))) return { type: "id", ...blank, value: m[1].trim() };
  if ((m = /^text="([\s\S]*)"$/.exec(s))) return { type: "text", ...blank, value: m[1] };
  if ((m = /^text=(.+)$/.exec(s))) return { type: "text-contains", ...blank, value: m[1].trim() };
  if ((m = /^placeholder="([\s\S]*)"$/.exec(s))) return { type: "placeholder", ...blank, value: m[1] };
  if ((m = /^role=([A-Za-z-]+)(?:\[name="([\s\S]*)"\])?$/.exec(s))) {
    return { type: "role", ...blank, value: m[2] ?? "", role: m[1] };
  }
  if ((m = /^css=\[data-testid="([\s\S]*)"\]$/.exec(s))) return { type: "test-id", ...blank, value: m[1] };
  if ((m = /^css=\[name="([\s\S]*)"\]$/.exec(s))) return { type: "name", ...blank, value: m[1] };
  if (/^(\/\/|\(\/\/|\.\/|\/|xpath=)/.test(s)) return { type: "xpath", raw: s, value: "", role: "button" };
  if (/^[\[.#]/.test(s)) return { type: "css", raw: s, value: "", role: "button" };
  return { type: "custom", raw: s, value: "", role: "button" };
}

/** Non-blocking sanity check: balanced brackets/parens and even quotes. */
export function validateBalance(sel: string): string {
  for (const [o, c] of [["[", "]"], ["(", ")"]] as const) {
    let depth = 0;
    for (const ch of sel) {
      if (ch === o) depth++;
      else if (ch === c) depth--;
      if (depth < 0) return `unbalanced ${o}${c} — a closing bracket has no opener`;
    }
    if (depth !== 0) return `unbalanced ${o}${c} — a bracket is never closed`;
  }
  if ((sel.match(/'/g) ?? []).length % 2 === 1) {
    return "unbalanced single quote — quoting may break at runtime";
  }
  return "";
}

/** Guess the strategy from a raw selector. Null when ambiguous. */
export function detectLocatorType(sel: string): LocatorType | null {
  const s = sel.trim();
  if (!s) return null;
  if (/^(xpath=)?(\/\/|\(\/\/|\.\/|\/)/.test(s)) return "xpath";
  if (/^id=/.test(s)) return "id";
  if (/^text="/.test(s)) return "text";
  if (/^text=/.test(s)) return "text-contains";
  if (/^css=/.test(s)) return "css";
  if (/^placeholder=/.test(s)) return "placeholder";
  if (/^role=/.test(s)) return "role";
  if (/^[\[.#]/.test(s)) return "css";
  if (!/^[\/(]/.test(s) && (/[>~+]/.test(s) || /:(nth|not|first|last|checked|disabled|empty|only)/.test(s) || /\[[^\]]+\]/.test(s))) {
    return "css";
  }
  return null;
}
