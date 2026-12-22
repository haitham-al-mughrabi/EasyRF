// Minimal, pure EditorConfig parser + path matcher for the editor's per-file
// indent/trim overrides. We deliberately never mutate persisted settings:
// `.editorconfig` is a workspace file, so its values apply per matched file
// (editor options + explicit-save cleanup) and disappear when the project
// changes or EditorConfig support is turned off.

export type EditorConfigProperties = Record<string, string>;

export type ParsedEditorConfigSection = {
  pattern: string;
  props: EditorConfigProperties;
};

export type ParsedEditorConfig = {
  root: boolean;
  /** Properties outside any section (tolerated; applied before sections). */
  base: EditorConfigProperties;
  sections: ParsedEditorConfigSection[];
};

export type EditorConfigOverrides = {
  tabSize?: number;
  insertSpaces?: boolean;
  trimTrailingWhitespace?: boolean;
};

function normalizeProps(props: EditorConfigProperties): EditorConfigProperties {
  const out: EditorConfigProperties = {};
  for (const [key, rawValue] of Object.entries(props)) {
    const value = rawValue.trim();
    if (!value || value.toLowerCase() === "unset") continue;
    out[key] = value;
  }
  return out;
}

export function parseEditorConfig(text: string): ParsedEditorConfig {
  const parsed: ParsedEditorConfig = { root: false, base: {}, sections: [] };
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  let current: ParsedEditorConfigSection | null = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Full-line comments (# or ;). Inline `#` is part of a glob/value.
    if (line.startsWith("#") || line.startsWith(";")) continue;
    if (line.startsWith("[")) {
      const end = line.lastIndexOf("]");
      if (end > 0) {
        const pattern = line.slice(1, end).trim();
        if (pattern) {
          current = { pattern, props: {} };
          parsed.sections.push(current);
          continue;
        }
      }
    }
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().toLowerCase();
    const value = line.slice(eq + 1).trim();
    if (!key) continue;
    if (!current) {
      if (key === "root" && value.toLowerCase() === "true") parsed.root = true;
      else parsed.base[key] = value;
    } else {
      current.props[key] = value;
    }
  }
  return parsed;
}

function splitTopLevel(inner: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === "\\") {
      i++;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));
  return parts;
}

function escapeRegexChar(c: string): string {
  return /[.*+?^${}()|[\]\\]/.test(c) ? `\\${c}` : c;
}

function globSource(pattern: string): string {
  let out = "";
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") {
      if (i + 1 < pattern.length) out += escapeRegexChar(pattern[++i]);
      else out += "\\\\";
    } else if (c === "*") {
      let stars = 0;
      while (pattern[i] === "*") {
        stars++;
        i++;
      }
      i--;
      if (stars >= 2) {
        if (pattern[i + 1] === "/") {
          i++;
          // `**/` matches zero or more directories.
          out += "(?:.*/)?";
        } else {
          out += ".*";
        }
      } else {
        out += "[^/]*";
      }
    } else if (c === "?") {
      out += "[^/]";
    } else if (c === "[") {
      let j = i + 1;
      if (pattern[j] === "!" || pattern[j] === "^") j++;
      if (pattern[j] === "]") j++;
      while (j < pattern.length && pattern[j] !== "]") j++;
      if (j >= pattern.length) {
        out += "\\[";
      } else {
        let inner = pattern.slice(i + 1, j);
        if (inner.startsWith("!")) inner = `^${inner.slice(1)}`;
        out += `[${inner.replace(/\\/g, "\\\\")}]`;
        i = j;
      }
    } else if (c === "{") {
      let depth = 1;
      let j = i + 1;
      while (j < pattern.length && depth > 0) {
        if (pattern[j] === "\\") {
          j += 2;
          continue;
        }
        if (pattern[j] === "{") depth++;
        else if (pattern[j] === "}") depth--;
        if (depth > 0) j++;
      }
      if (depth !== 0) {
        out += "\\{";
      } else {
        const inner = pattern.slice(i + 1, j);
        const parts = splitTopLevel(inner);
        if (parts.length > 1) {
          out += `(?:${parts.map((p) => globSource(p)).join("|")})`;
        } else if (/^-?\d+\.\.-?\d+$/.test(inner)) {
          // Numeric range: match any integer (range bounds are validated by consumers).
          out += "(?:-?\\d+)";
        } else {
          out += `\\{${globSource(inner)}\\}`;
        }
        i = j;
      }
    } else {
      out += escapeRegexChar(c);
    }
  }
  return out;
}

/** EditorConfig glob match against a project-relative POSIX path. */
export function editorConfigGlobMatch(pattern: string, relPath: string): boolean {
  const rawPat = String(pattern ?? "").replace(/\\/g, "/").trim();
  if (!rawPat) return false;
  const rel = String(relPath ?? "").replace(/\\/g, "/").replace(/^\.?\//, "");
  const anchored = rawPat.startsWith("/");
  const pat = anchored ? rawPat.replace(/^\/+/, "") : rawPat;
  if (!pat) return false;
  const re = new RegExp(`^${globSource(pat)}$`);
  if (anchored || pat.includes("/")) return re.test(rel);
  const base = rel.split("/").pop() ?? rel;
  return re.test(base);
}

function parsePositiveInt(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return Math.min(16, Math.max(1, Math.round(n)));
}

/**
 * Resolve effective editor overrides for one project-relative file from a
 * `.editorconfig` text. Only the properties this editor consumes are returned.
 */
export function editorConfigForFile(text: string, relPath: string): EditorConfigOverrides {
  if (!text || !relPath) return {};
  const parsed = parseEditorConfig(text);
  const raw: EditorConfigProperties = { ...parsed.base };
  for (const section of parsed.sections) {
    if (!editorConfigGlobMatch(section.pattern, relPath)) continue;
    for (const [key, value] of Object.entries(section.props)) {
      if (value.trim().toLowerCase() === "unset") delete raw[key];
      else raw[key] = value;
    }
  }
  const props = normalizeProps(raw);
  const out: EditorConfigOverrides = {};
  const style = (props.indent_style ?? "").toLowerCase();
  if (style === "space") out.insertSpaces = true;
  else if (style === "tab") out.insertSpaces = false;

  const sizeRaw = (props.indent_size ?? "").toLowerCase();
  const tabWidth = parsePositiveInt(props.tab_width);
  const indentSize = sizeRaw === "tab" ? tabWidth : parsePositiveInt(sizeRaw);
  const tabSize = tabWidth ?? indentSize;
  if (tabSize) out.tabSize = tabSize;

  const trim = (props.trim_trailing_whitespace ?? "").toLowerCase();
  if (trim === "true") out.trimTrailingWhitespace = true;
  else if (trim === "false") out.trimTrailingWhitespace = false;
  return out;
}
