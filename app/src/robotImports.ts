// Single source of truth for Robot import insertion (frontend).
// Backend (`easyrf-core::imports`) owns the authoritative Settings rewrite;
// these helpers only compute the file-relative path + insertion anchor for
// Monaco quick-fixes / completions / drag-drop so all three call sites agree.
import { matchSectionHeader } from "./robotLanguage";

export type ImportKind = "Resource" | "Library" | "Variables";

export type SettingsAnchor = {
  /** 1-based line of `*** Settings ***`, -1 when missing. */
  header: number;
  /** 1-based line of the last import inside Settings, -1 when none. */
  lastImport: number;
  /** 1-based line of the next section after Settings (lines.length+1 when none). */
  nextSection: number;
  /** True when existing Settings imports use pipe style. */
  piped: boolean;
};

/**
 * Root-relative target (`POM/...`) → path relative to the importing file.
 * `a/b` vs `a\\b`, trailing slashes and `./` prefixes are normalized.
 * Comparison is case-insensitive (Windows drives) but output keeps the
 * target's original case.
 */
export function relativeImportPath(
  fromAbsFile: string,
  rootAbs: string,
  targetRootRel: string,
): string {
  const norm = (p: string) => String(p ?? "").replace(/\\/g, "/").replace(/\/+$/, "");
  const stripDot = (s: string) => {
    let out = String(s ?? "").replace(/\\/g, "/").replace(/^\/+/, "");
    while (out.startsWith("./")) out = out.slice(2);
    return out;
  };
  const root = norm(rootAbs);
  const fromNorm = norm(fromAbsFile);
  const targetRel = stripDot(targetRootRel);
  if (!targetRel) return "";
  const slash = fromNorm.lastIndexOf("/");
  const fromDir = slash >= 0 ? fromNorm.slice(0, slash) : "";
  // Relative caller (no dir to resolve against): already root-relative.
  if (!fromDir) return targetRel;
  const targetAbs = `${root}/${targetRel}`;
  const a = fromDir.split("/").filter(Boolean);
  const b = targetAbs.split("/").filter(Boolean);
  const al = a.map((s) => s.toLowerCase());
  const bl = b.map((s) => s.toLowerCase());
  let i = 0;
  while (i < a.length && i < b.length && al[i] === bl[i]) i++;
  const up = a.length - i;
  const parts = [...Array(up).fill(".."), ...b.slice(i)];
  const rel = parts.join("/");
  if (!rel) return targetRel;
  if (!rel.startsWith(".")) return rel;
  return rel.replace(/^\.\//, "");
}

/** `| Kind | path |` vs `Kind    path` for the file's own style. */
export function formatImportLine(piped: boolean, kind: ImportKind, rel: string): string {
  return piped ? `| ${kind} | ${rel} |` : `${kind}    ${rel}`;
}

/**
 * Locate `*** Settings ***` + last import. Piped detection is scoped to real
 * import rows (not any `|` body row) plus a piped Settings header.
 */
export function findSettingsAnchor(lines: string[]): SettingsAnchor {
  let header = -1;
  let lastImport = -1;
  let nextSection = lines.length + 1;
  const importRePipe = /^\s*\|\s*(Resource|Library|Variables)\s*\|/i;
  const importReSpace = /^\s*(Resource|Library|Variables)\s+\S+/i;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i] ?? "";
    const sec = matchSectionHeader(ln);
    if (sec != null) {
      if (header === -1 && /settings/i.test(sec)) {
        header = i + 1;
      } else if (header !== -1) {
        nextSection = i + 1;
        break;
      }
      continue;
    }
    if (header !== -1 && (importRePipe.test(ln) || importReSpace.test(ln))) {
      lastImport = i + 1;
    }
  }
  let piped = false;
  if (header !== -1) {
    const end = Math.min(nextSection - 1, lines.length);
    for (let i = header; i < end; i++) {
      if (importRePipe.test(lines[i] ?? "")) {
        piped = true;
        break;
      }
    }
    if (!piped) {
      piped = /^\s*\|/.test(lines[header - 1] ?? "");
    }
  }
  return { header, lastImport, nextSection, piped };
}

/**
 * Path from a generated `Kind<spaces>Path` / `| Kind | path |` statement.
 * Mirrors `easyrf-core::imports::stmt_path_of`: keeps single spaces inside
 * quoted names (`"POM/Quoted Name.resource"`) intact.
 */
export function extractStatementPath(statement: string): string {
  const t = String(statement ?? "").trim();
  if (!t) return "";
  if (t.startsWith("|")) {
    const cells = t
      .split("|")
      .map((c) => c.trim().replace(/^["']|["']$/g, "").trim())
      .filter(Boolean);
    // ["Resource", "POM/A.resource"] — kind first, path second.
    return cells.length >= 2 ? cells[1] : "";
  }
  const idx = t.search(/[ \t]/);
  if (idx === -1) return "";
  const rest = t.slice(idx).trim();
  // 2+ spaces / tab separate cells; single spaces stay inside quoted names.
  const cells: string[] = [];
  let cur = "";
  let pendingSpace = false;
  const flush = () => {
    const v = cur.trim().replace(/^["']|["']$/g, "").trim();
    if (v) cells.push(v);
    cur = "";
  };
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (c === "\t") {
      flush();
      pendingSpace = false;
    } else if (c === " ") {
      if (pendingSpace) {
        flush();
        while (rest[i + 1] === " " || rest[i + 1] === "\t") i++;
        pendingSpace = false;
      } else {
        pendingSpace = true;
        cur += c;
      }
    } else {
      pendingSpace = false;
      cur += c;
    }
  }
  flush();
  return cells[0] ?? "";
}

/**
 * Insertion point + text for a missing import. Caller builds the Monaco
 * range; `line` is 1-based. When `header === -1`, insert at 1:1.
 */
export function getImportInsert(
  lines: string[],
  kind: ImportKind,
  rel: string,
): { line: number; col: number; text: string; anchor: SettingsAnchor } {
  const anchor = findSettingsAnchor(lines);
  const stmtLine = formatImportLine(anchor.piped, kind, rel);
  if (anchor.header === -1) {
    const headerLine = anchor.piped ? `| *** Settings *** |` : `*** Settings ***`;
    return { line: 1, col: 1, text: `${headerLine}\n${stmtLine}\n\n`, anchor };
  }
  const at = anchor.lastImport !== -1 ? anchor.lastImport : anchor.header;
  const col = (lines[at - 1] ?? "").length + 1;
  return { line: at, col, text: `\n${stmtLine}`, anchor };
}
