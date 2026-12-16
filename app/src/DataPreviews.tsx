// Rich file previews: CSV tables, pretty JSON/JSONL/XML/YAML, XLSX sheets,
// DOCX documents, Dockerfile/shell outlines, Robot overviews, Markdown
// documents, images, and a graceful fallback for formats with no in-app renderer.
// Binary formats (xlsx/docx) are read as base64 and unzipped in-memory —
import { useEffect, useMemo, useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { api } from "./api";
import { useT } from "./i18n";
import { unzipEntries } from "./zip";
import {
  parseCsv,
  csvColumnStats,
  parseXlsxSharedStrings,
  parseXlsxWorkbook,
  parseXlsxWorkbookRels,
  parseXlsxStyles,
  parseXlsxSheet,
  parseOdsSheets,
  cellsToGrid,
  parseDocxDocument,
  parseOdtDocument,
  renderMarkdown,
  colIndexToLetters,
  analyzeXml,
  parseXmlOutline,
  xmlToJson,
  parseJsonLines,
  parseJsonc,
  classifyLogLine,
  parseRequirements,
  parseOpenApi,
  parseGeoJson,
  parsePackageScripts,
  parseJsonSchemaOverview,
  parseNotebook,
  parseSvgOverview,
  parseHarOverview,
  testIgnorePath,
  parseIgnorePatterns,
  parseCodeowners,
  parseBrewfile,
  parseYarnLock,
  parseGemfile,
  parseGemfileLock,
  parseManifest,
  parseGraphql,
  parseProto,
  parseGradle,
  parseGoMod,
  parseHtaccess,
  parseTerraform,
  parsePodfile,
  parseCmake,
  parseDiffStat,
  parseYamlOverview,
  splitYamlDocs,
  yamlToJson,
  parseShellScript,
  parseDockerfile,
  lintDockerfile,
  parseComposeOverview,
  parseTomlOverview,
  tomlToJson,
  parseIniOverview,
  iniToJson,
  parsePyVariables,
  docxToMarkdown,
  parseMakefile,
  parseRobotOverview,
  parseMdFrontmatter,
  parseMdLinks,
  type DocxBlock,
  type XlsxCell,
} from "./datafmt";
import {
  siblingPath,
  sanitizeSheetName,
  csvToJson,
  csvToYaml,
  csvToMarkdownTable,
  csvSetDelimiter,
  csvSortByColumn,
  csvDedupeRows,
  csvRowsToText,
  jsonPretty,
  jsonMinify,
  jsonSortKeys,
  jsonlToJsonArray,
  jsonlToCsv,
  xmlMinify,
  xmlToYaml,
  yamlSortTopLevel,
  tomlSortTopLevel,
  tomlToYaml,
  iniSortTopLevel,
  iniToToml,
  iniToYaml,
  mdToc,
  mdInsertToc,
  mdToText,
  shellEnsureShebang,
  dockerSummary,
  dockerfileRunScript,
  dockerEnvToDotenv,
  composeSummary,
  composeImages,
  xlsxGridToCsv,
  xlsxGridToJson,
  xlsxGridToMarkdown,
  pyVarsToJson,
  pyVarsToRobot,
  pyVarsToEnv,
  requirementsInstallCmd,
} from "./dataActions";

function useBase64File(path: string): { data: Uint8Array | null; error: string; loading: boolean } {
  const [data, setData] = useState<Uint8Array | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let dead = false;
    setData(null);
    setError("");
    void api
      .readFileBase64(path)
      .then((b64) => {
        if (dead) return;
        try {
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          setData(bytes);
        } catch (e) {
          setError(`decode failed: ${e}`);
        }
      })
      .catch((e: unknown) => {
        if (!dead) setError(String(e));
      });
    return () => {
      dead = true;
    };
  }, [path]);
  return { data, error, loading: !data && !error };
}

function LoadState({ loading, error }: { loading: boolean; error: string }) {
  const { t } = useT();
  if (loading) return <div className="muted" style={{ padding: 16 }}>{t("preview.loading")}</div>;
  return (
    <div className="results-missing" style={{ margin: 16 }}>
      <div><strong>⚠ {t("preview.loadFailed")}</strong></div>
      <div className="src" dir="ltr">{error}</div>
    </div>
  );
}

function baseNameOf(p?: string): string {
  if (!p) return "";
  return p.replace(/\\/g, "/").split("/").pop() ?? p;
}

function extOf(p?: string): string {
  if (!p) return "";
  const base = baseNameOf(p);
  const i = base.lastIndexOf(".");
  return i > 0 ? base.slice(i + 1).toLowerCase() : "";
}

function TableShell({ note, toggle, children, path, wrap, onWrapChange }: {
  note: string;
  toggle?: React.ReactNode;
  children: React.ReactNode;
  path?: string;
  wrap?: boolean;
  onWrapChange?: (v: boolean) => void;
}) {
  const { t } = useT();
  const [innerWrap, setInnerWrap] = useState(false);
  const wrapped = wrap ?? innerWrap;
  const setWrapped = onWrapChange ?? setInnerWrap;
  const base = baseNameOf(path);
  const ext = extOf(path);
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      {path && base ? (
        <div className="pv-filehead" title={path}>
          <span className="pv-fileicon" aria-hidden>▦</span>
          <span className="pv-filename" dir="ltr">{base}</span>
          {ext ? <span className="pv-ext" dir="ltr">.{ext}</span> : null}
          <span className="pv-filepath muted" dir="ltr">{path}</span>
        </div>
      ) : null}
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{note}</span>
        <span style={{ flex: 1 }} />
        <label className="pv-wrap-toggle" style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={wrapped} onChange={(e) => setWrapped(e.target.checked)} /> {t("preview.wrap")}
        </label>
        {toggle}
      </div>
      <div className={`pv-table-wrap${wrapped ? " wrap" : ""}`}>{children}</div>
    </div>
  );
}

/** Clipboard copy with a transient "Copied" label. Returns [copied, run]. */
function useCopied(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  const run = (text: string) => {
    void navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => { /* clipboard unavailable — leave label unchanged */ },
    );
  };
  return [copied, run];
}

/** Relative link/image targets (fragment/query stripped) missing on disk.
 *  One batched `paths_exist` call per document+link-set; external links,
 *  anchors and root-absolute site paths are skipped (the latter need the
 *  project root, which previews don't resolve). Null while checking. */
function useBrokenLocalLinks(docPath: string | undefined, links: { url: string }[]): Set<string> | null {
  const [broken, setBroken] = useState<Set<string> | null>(null);
  const key = useMemo(
    () => links
      .filter((l) => !/^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|#|data:)/.test(l.url))
      .map((l) => l.url.split(/[#?]/)[0])
      .filter(Boolean)
      .join("\n"),
    [links],
  );
  useEffect(() => {
    setBroken(null);
    if (!docPath || !key) return;
    let dead = false;
    const dir = docPath.replace(/\\/g, "/").split("/").slice(0, -1).join("/");
    const urls = [...new Set(key.split("\n"))].filter((u) => !u.startsWith("/"));
    if (!urls.length) return;
    const cands: string[] = [];
    const idx: number[][] = [];
    urls.forEach((u) => {
      const raw = dir ? `${dir}/${u}` : u;
      const at: number[] = [cands.length];
      cands.push(raw);
      try {
        const dec = decodeURIComponent(raw);
        if (dec !== raw) {
          at.push(cands.length);
          cands.push(dec);
        }
      } catch { /* keep raw only */ }
    });
    void api.pathsExist(cands).then(
      (res) => {
        if (dead) return;
        const bad = new Set<string>();
        urls.forEach((u, i) => {
          if (!idx[i].some((j) => res[j])) bad.add(u);
        });
        setBroken(bad);
      },
      () => { if (!dead) setBroken(new Set()) },
    );
    return () => { dead = true; };
  }, [docPath, key]);
  return broken;
}

/** Click-to-copy inline value with a transient ⧉ marker. */
function ValCopy({ value, title }: { value: string; title: string }) {
  const [ok, setOk] = useState(false);
  const copy = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    try {
      void navigator.clipboard?.writeText(value).then(
        () => {
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        },
        () => {},
      );
    } catch { /* clipboard unavailable */ }
  };
  return (
    <span
      className="pv-valcopy"
      role="button"
      tabIndex={0}
      title={title}
      onClick={copy}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          copy(e);
        }
      }}
    >{ok ? "⧉ " : ""}{value}</span>
  );
}

/** Write `content` next to `sourcePath` with a new extension. Returns dest path.
 *  Never clobbers: data.json exists -> data.2.json. */
async function saveSibling(sourcePath: string, ext: string, content: string): Promise<string> {
  const base = siblingPath(sourcePath, ext);
  let dest = base;
  for (let i = 2; i < 100; i++) {
    let exists = false;
    try {
      exists = (await api.pathsExist([dest]))[0] ?? false;
    } catch { break; }
    if (!exists) break;
    const dot = base.lastIndexOf(".");
    dest = dot === -1 ? `${base}.${i}` : `${base.slice(0, dot)}.${i}${base.slice(dot)}`;
  }
  await api.writeFile(dest, content);
  return dest;
}

// ---------------------------------------------------------------- CSV ----

export function CsvPreview({ text, path, onEdit, onError }: { text: string; path?: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [headerRow, setHeaderRow] = useState(true);
  const [filter, setFilter] = useState("");
  const [copiedJson, copyJson] = useCopied();
  const [copiedMd, copyMd] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const [saved, setSaved] = useState("");
  const [sort, setSort] = useState<{ idx: number; desc: boolean } | null>(null);
  const [copiedCol, setCopiedCol] = useState<number | null>(null);
  const table = useMemo(() => parseCsv(text), [text]);
  const stats = useMemo(() => csvColumnStats(table.rows, headerRow), [table, headerRow]);
  const body = useMemo(() => {
    const rows = headerRow && table.rows.length ? table.rows.slice(1) : table.rows;
    const q = filter.trim().toLowerCase();
    const indexed = rows.map((r, i) => ({ r, i }));
    if (!q) return indexed;
    return indexed.filter(({ r }) => r.some((c) => c.toLowerCase().includes(q)));
  }, [table, headerRow, filter]);
  const header = headerRow && table.rows.length ? table.rows[0] : null;
  const cols = Math.max(header?.length ?? 0, ...body.map(({ r }) => r.length), 0);
  if (!table.rows.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const sortBy = (idx: number, label: string) => {
    if (onEdit == null) return;
    const desc = sort?.idx === idx ? !sort.desc : false;
    const next = csvSortByColumn(text, label, headerRow, desc);
    if (next == null) {
      onError?.(t("preview.alreadySorted"));
      return;
    }
    onEdit(next);
    setSort({ idx, desc });
  };
  const doSaveJson = () => {
    if (!path) return;
    const out = csvToJson(text, headerRow);
    if (out == null) {
      onError?.(t("preview.csvEmpty"));
      return;
    }
    void saveSibling(path, ".json", out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  const doSaveMd = () => {
    if (!path) return;
    const out = csvToMarkdownTable(text, headerRow);
    if (out == null) {
      onError?.(t("preview.csvEmpty"));
      return;
    }
    void saveSibling(path, ".md", out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  const doSaveYaml = () => {
    if (!path) return;
    const out = csvToYaml(text, headerRow);
    if (out == null) {
      onError?.(t("preview.csvEmpty"));
      return;
    }
    void saveSibling(path, ".yaml", out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  return (
    <TableShell
      path={path}
      note={`${table.rows.length} × ${cols} · ${t("preview.delimIs", { d: table.delimiter === "\t" ? "⇥" : table.delimiter })}${table.truncated ? ` · ${t("preview.truncated")}` : ""}${saved ? ` · ✓ ${saved}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")}
            style={{ width: 160, fontSize: 12 }} />
          <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} /> {t("preview.headerRow")}
          </label>
          <button
            title={t("preview.copyJsonHint")}
            onClick={() => {
              const out = csvToJson(text, headerRow);
              if (out == null) onError?.(t("preview.csvEmpty"));
              else copyJson(out);
            }}
          >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
          <button
            title={t("preview.copyMdHint")}
            onClick={() => {
              const out = csvToMarkdownTable(text, headerRow);
              if (out == null) onError?.(t("preview.csvEmpty"));
              else copyMd(out);
            }}
          >{copiedMd ? t("preview.copied") : t("preview.copyMd")}</button>
          <button
            title={t("preview.copyYamlHint")}
            onClick={() => {
              const out = csvToYaml(text, headerRow);
              if (out == null) onError?.(t("preview.csvEmpty"));
              else copyYaml(out);
            }}
          >{copiedYaml ? t("preview.copied") : t("preview.copyYaml")}</button>
          {onEdit && table.delimiter !== ";" && (
            <button
              title={t("preview.delimHint")}
              onClick={() => {
                const next = csvSetDelimiter(text, ";");
                if (next != null) onEdit(next);
              }}
            >→ ;</button>
          )}
          {onEdit && table.delimiter !== "," && (
            <button
              title={t("preview.delimHint")}
              onClick={() => {
                const next = csvSetDelimiter(text, ",");
                if (next != null) onEdit(next);
              }}
            >→ ,</button>
          )}
          {path && <button title={t("preview.saveJsonHint")} onClick={doSaveJson}>{t("preview.saveJson")}</button>}
          {path && <button title={t("preview.saveMdHint")} onClick={doSaveMd}>{t("preview.saveMd")}</button>}
          {path && <button title={t("preview.saveYamlHint")} onClick={doSaveYaml}>{t("preview.saveYaml")}</button>}
          {path && filter.trim() && (
            <button
              title={t("preview.saveFilteredHint")}
              onClick={() => {
                const grid = [...(headerRow && header ? [header] : []), ...body.map(({ r }) => r)];
                const out = csvRowsToText(grid, table.delimiter);
                if (out == null) {
                  onError?.(t("preview.noVisible"));
                  return;
                }
                void saveSibling(path, ".filtered.csv", out).then(
                  (dest) => {
                    setSaved(dest.split("/").pop() ?? dest);
                    setTimeout(() => setSaved(""), 2500);
                  },
                  (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
                );
              }}
            >{t("preview.saveFiltered")}</button>
          )}
        </>
      }
    >
      {stats.length > 0 && (
        <details style={{ marginBottom: 6 }}>
          <summary style={{ cursor: "pointer" }}>
            <span className="muted" style={{ fontSize: 12 }}>{t("preview.csvStats", { n: stats.length })}</span>
          </summary>
          <div className="pv-table-wrap" style={{ maxHeight: 160, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>{t("preview.csvColName")}</th><th>{t("preview.csvColValues")}</th><th>Min</th><th>Max</th><th>{t("preview.csvUnique")}</th><th aria-label={t("preview.copy")} /></tr></thead>
              <tbody>
                {stats.map((s, j) => (
                  <tr key={s.name}>
                    <td dir="ltr"><code>{s.name}</code></td>
                    <td dir="ltr">{s.total}{s.numeric ? ` (${t("preview.csvNumeric")})` : ""}</td>
                    <td dir="ltr">{s.min ?? <span className="muted">—</span>}</td>
                    <td dir="ltr">{s.max ?? <span className="muted">—</span>}</td>
                    <td dir="ltr">{s.distinct}</td>
                    <td>
                      <button
                        title={t("preview.copyColumnHint")}
                        style={{ fontSize: 11 }}
                        onClick={() => {
                          const out = csvRowsToText(body.map(({ r }) => [r[j] ?? ""]), table.delimiter);
                          if (out == null) {
                            onError?.(t("preview.noVisible"));
                            return;
                          }
                          try {
                            void navigator.clipboard?.writeText(out).then(
                              () => {
                                setCopiedCol(j);
                                setTimeout(() => setCopiedCol((c) => (c === j ? null : c)), 1200);
                              },
                              () => {},
                            );
                          } catch { /* clipboard unavailable */ }
                        }}
                      >{copiedCol === j ? t("preview.copied") : "⧉"}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum" />
            {header
              ? header.map((h, i) => (
                <th key={i} title={onEdit ? t("preview.sortColHint") : (h || `Column ${i + 1}`)}>
                  {onEdit ? (
                    <button className="pv-linklike" onClick={() => sortBy(i, h.trim() || String(i + 1))}>
                      {h || `Column ${i + 1}`}{sort?.idx === i ? (sort.desc ? " ▼" : " ▲") : ""}
                    </button>
                  ) : (h || `Column ${i + 1}`)}
                </th>
              ))
              : Array.from({ length: cols }, (_, i) => (
                <th key={i} title={onEdit ? t("preview.sortColHint") : colIndexToLetters(i)}>
                  {onEdit ? (
                    <button className="pv-linklike" onClick={() => sortBy(i, colIndexToLetters(i))}>
                      {colIndexToLetters(i)}{sort?.idx === i ? (sort.desc ? " ▼" : " ▲") : ""}
                    </button>
                  ) : colIndexToLetters(i)}
                </th>
              ))}
          </tr>
        </thead>
        <tbody>
          {body.map(({ r, i }) => (
            <tr key={i}>
              <td className="pv-rownum">{i + (header ? 2 : 1)}</td>
              {Array.from({ length: cols }, (_, j) => <td key={j} title={r[j] ?? ""}>{r[j] ?? ""}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// --------------------------------------------------------------- JSON ----

type JsonView = "tree" | "table" | "pretty" | "raw";

/** Collapsible JSON tree with a pruning text filter and a node budget so
 *  multi-MB documents stay interactive (deeper nodes render as "…"). */
function JsonTree({ value, query }: { value: unknown; query: string }) {
  const { t } = useT();
  const budget = { n: 0 };
  const CAP = 3000;
  const [expandAll, setExpandAll] = useState<boolean | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [copiedVal, setCopiedVal] = useState<string | null>(null);
  const [copiedSub, setCopiedSub] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const matches = (v: unknown, key?: string): boolean => {
    if (!q) return true;
    if (key !== undefined && key.toLowerCase().includes(q)) return true;
    if (v === null) return "null".includes(q);
    const t = typeof v;
    if (t === "string" || t === "number" || t === "boolean") return String(v).toLowerCase().includes(q);
    if (Array.isArray(v)) return v.some((x) => matches(x));
    if (t === "object") return Object.entries(v as Record<string, unknown>).some(([k, x]) => matches(x, k));
    return false;
  };
  const copyPath = (path: string) => {
    try {
      void navigator.clipboard?.writeText(path).then(
        () => {
          setCopiedPath(path);
          setTimeout(() => setCopiedPath((c) => (c === path ? null : c)), 1500);
        },
        () => {},
      );
    } catch { /* clipboard unavailable */ }
  };
  // JSONPath-ish display path: `$`, `$.store.book`, `$[0].title`.
  const childPath = (base: string | null, key: string, parentIsArray: boolean): string => {
    if (parentIsArray) return `${base ?? "$"}[${key}]`;
    return /^[A-Za-z_$][\w$]*$/.test(key) ? `${base ?? "$"}.${key}`.replace(/^\$\./, "$.") : `${base ?? "$"}[${JSON.stringify(key)}]`;
  };
  const keyLabel = (name: string, path: string): React.ReactNode => (
    <span
      className="pv-json-key pv-clickable"
      role="button"
      tabIndex={0}
      title={t("preview.copyPath")}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        copyPath(path);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          copyPath(path);
        }
      }}
    >{name}</span>
  );
  const scalar = (v: unknown): React.ReactNode => {
    const raw = v === null ? "null" : typeof v === "string" ? v : String(v);
    const label = v === null ? "null" : typeof v === "string" ? `"${v}"` : String(v);
    const cls = v === null ? "pv-json-null" : typeof v === "string" ? "pv-yaml-str" : typeof v === "number" ? "pv-yaml-num" : typeof v === "boolean" ? "pv-yaml-bool" : "pv-json-null";
    return (
      <span
        className={`${cls} pv-clickable`}
        role="button"
        tabIndex={0}
        title={t("preview.copyValue")}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            void navigator.clipboard?.writeText(raw).then(
              () => {
                setCopiedVal(raw.slice(0, 80));
                setTimeout(() => setCopiedVal((c) => (c === raw.slice(0, 80) ? null : c)), 1500);
              },
              () => {},
            );
          } catch { /* clipboard unavailable */ }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            try { void navigator.clipboard?.writeText(raw); } catch { /* ignore */ }
          }
        }}
      >{label}</span>
    );
  };
  const render = (v: unknown, name: string | null, path: string | null, depth: number): React.ReactNode => {
    if (budget.n++ > CAP) return <span className="muted">…</span>;
    if (v === null || typeof v !== "object") {
      return (
        <span>
          {name != null && <>{keyLabel(name, path ?? name)}<span>: </span></>}
          {scalar(v)}
        </span>
      );
    }
    const entries: [string, unknown][] = Array.isArray(v)
      ? v.map((x, i) => [String(i), x] as [string, unknown])
      : Object.entries(v);
    const shown = q ? entries.filter(([k, x]) => matches(x, k)) : entries;
    const empty = entries.length === 0;
    const head = name == null
      ? null
      : <>{keyLabel(name, path ?? name)}<span className="muted">: {Array.isArray(v) ? `[${entries.length}]` : `{${entries.length}}`}</span> </>;
    if (empty || !shown.length) {
      return <span>{head}<span className="muted">{Array.isArray(v) ? "[]" : "{}"}</span></span>;
    }
    const copySubtree = (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        const s = JSON.stringify(v, null, 2) ?? "";
        if (!s) return;
        void navigator.clipboard?.writeText(s).then(
          () => {
            setCopiedSub(path ?? "$");
            setTimeout(() => setCopiedSub((c) => (c === (path ?? "$") ? null : c)), 1500);
          },
          () => {},
        );
      } catch { /* clipboard unavailable */ }
    };
    return (
      <details open={depth < (expandAll === null ? 2 : expandAll ? 99 : 1)} className="pv-json-details">
        <summary>{head}<button
          className="pv-linklike"
          title={t("preview.copySubtree")}
          onClick={copySubtree}
          style={{ fontSize: 11 }}
        >⧉</button><span className="muted">{Array.isArray(v) ? `Array[${entries.length}]` : `Object{${entries.length}}`}</span></summary>
        <ul className="pv-json-tree">
          {shown.map(([k, x]) => (
            <li key={k}>{render(x, Array.isArray(v) ? `[${k}]` : k, childPath(path, k, Array.isArray(v)), depth + 1)}</li>
          ))}
        </ul>
        {shown.length < entries.length && <div className="muted" style={{ fontSize: 11 }}>+{entries.length - shown.length} hidden by filter</div>}
      </details>
    );
  };
  if (value === null || typeof value !== "object") return <pre className="log" style={{ margin: 0 }}>{JSON.stringify(value)}</pre>;
  const entries: [string, unknown][] = Array.isArray(value)
    ? value.map((x, i) => [String(i), x] as [string, unknown])
    : Object.entries(value as Record<string, unknown>);
  const shown = q ? entries.filter(([k, x]) => matches(x, k)) : entries;
  return (
    <>
      {copiedPath && <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>⧉ {copiedPath}</div>}
      {!copiedPath && copiedVal && <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>⧉ {copiedVal}</div>}
      {!copiedPath && !copiedVal && copiedSub && <div className="muted" style={{ fontSize: 11, marginBottom: 4 }}>⧉ {copiedSub}</div>}
      <div className="row" style={{ marginBottom: 4 }}>
        <button className="pv-linklike" style={{ fontSize: 11 }} onClick={() => setExpandAll(true)}>{t("preview.expandAll")}</button>
        <span className="muted">·</span>
        <button className="pv-linklike" style={{ fontSize: 11 }} onClick={() => setExpandAll(false)}>{t("preview.collapseAll")}</button>
      </div>
      <ul className="pv-json-tree" style={{ margin: 0 }}>
        {shown.map(([k, x]) => (
          <li key={k}>{render(x, Array.isArray(value) ? `[${k}]` : k, childPath("$", k, Array.isArray(value)), 1)}</li>
        ))}
        {!shown.length && <span className="muted">{q ? "No matches" : Array.isArray(value) ? "[]" : "{}"}</span>}
      </ul>
    </>
  );
}

export function JsonPreview({ text, onEdit, tolerant }: { text: string; onEdit?: (next: string) => void; tolerant?: boolean }) {
  const { t } = useT();
  const [copied, copy] = useCopied();
  const [filter, setFilter] = useState("");
  const parsed = useMemo(() => {
    if (tolerant) return parseJsonc(text);
    try {
      return { ok: true as const, value: JSON.parse(text) };
    } catch (e: unknown) {
      return { ok: false as const, message: e instanceof Error ? e.message : String(e) };
    }
  }, [text, tolerant]);
  const [view, setView] = useState<JsonView>(() =>
    !parsed.ok ? "pretty"
    : parsed.value !== null && typeof parsed.value === "object" && text.length < 200000 ? "tree"
    : "pretty",
  );
  const [wrap, setWrap] = useState(false);
  const [copiedApi, copyApi] = useCopied();
  const [copiedShown, copyShown] = useCopied();
  const [copiedGeo, copyGeo] = useCopied();
  const [copiedPkg, copyPkg] = useCopied();
  const [copiedSchema, copySchema] = useCopied();
  const [copiedNb, copyNb] = useCopied();
  const [copiedHar, copyHar] = useCopied();
  const openapi = useMemo(() => (parsed.ok ? parseOpenApi(parsed.value) : null), [parsed]);
  const geo = useMemo(() => (parsed.ok ? parseGeoJson(parsed.value) : null), [parsed]);
  const pkg = useMemo(() => (parsed.ok ? parsePackageScripts(parsed.value) : null), [parsed]);
  const schema = useMemo(() => (parsed.ok ? parseJsonSchemaOverview(parsed.value) : null), [parsed]);
  const nb = useMemo(() => (parsed.ok ? parseNotebook(parsed.value) : null), [parsed]);
  const har = useMemo(() => (parsed.ok ? parseHarOverview(parsed.value) : null), [parsed]);
  // Uniform object arrays also read well as a table (array-of-flat-objects,
  // like the JSONL tabular view). Null when ragged or key-heavy.
  const tabular = useMemo(() => {
    if (!parsed.ok || !Array.isArray(parsed.value) || !parsed.value.length) return null;
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const v of parsed.value.slice(0, 500)) {
      if (!v || typeof v !== "object" || Array.isArray(v)) return null;
      for (const k of Object.keys(v)) {
        if (!seen.has(k)) {
          seen.add(k);
          keys.push(k);
          if (keys.length > 50) return null;
        }
      }
    }
    return keys.length ? keys : null;
  }, [parsed]);
  const [copiedTable, copyTable] = useCopied();
  if (!parsed.ok) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>⚠ {t("preview.jsonInvalid")}</strong></div>
        <div className="src" dir="ltr">{"message" in parsed ? parsed.message : parsed.error}</div>
      </div>
    );
  }
  const pretty = JSON.stringify(parsed.value, null, 2);
  const count = Array.isArray(parsed.value) ? parsed.value.length : Object.keys(parsed.value).length;
  // JSONC display is tolerant (comments/trailing commas), but in-place edits
  // stay strict so formatting can never silently strip comments.
  const editable = onEdit != null && !tolerant;
  const apply = (fn: (src: string) => string | null) => {
    if (!editable || onEdit == null) return;
    const next = fn(text);
    if (next != null) onEdit(next);
  };
  const q = filter.trim().toLowerCase();
  const shownText = view === "raw" ? text : pretty;
  const shownLines = q ? shownText.split("\n").filter((l) => l.toLowerCase().includes(q)) : null;
  const tableRows: { v: Record<string, unknown>; i: number }[] = (() => {
    if (!parsed.ok || !tabular || !Array.isArray(parsed.value)) return [];
    const rows = (parsed.value as Record<string, unknown>[]).map((v, i) => ({ v, i }));
    const qq = filter.trim().toLowerCase();
    return (qq ? rows.filter(({ v }) => JSON.stringify(v).toLowerCase().includes(qq)) : rows).slice(0, 500);
  })();
  const doCopyTable = () => {
    if (!tabular || !tableRows.length) return;
    const cellText = (val: unknown): string => (val == null ? "" : typeof val === "object" ? JSON.stringify(val) : String(val));
    const out = csvRowsToText([tabular, ...tableRows.map(({ v }) => tabular.map((k) => cellText(v[k])))], ",");
    if (out != null) copyTable(out);
  };
  const apiMd = openapi
    ? ["| Method | Path | Summary|", "|---|---|---|", ...openapi.endpoints.map((e) => `| ${e.method} | \`${e.path}\` | ${e.summary.replace(/\|/g, "\\|")} |`)].join("\n")
    : null;
  const geoMd = geo
    ? ["| Name | Type |", "|---|---|", ...geo.geomTypes.map((gt) => `| ${geo.kind} | \`${gt}\` |`)].join("\n")
    : null;
  const pkgMd = pkg
    ? ["| Script | Command |", "|---|---|", ...pkg.scripts.map((s) => `| \`${s.name}\` | \`${s.cmd.replace(/\|/g, "\\|").replace(/`/g, "")}\` |`)].join("\n")
    : null;
  const schemaMd = schema
    ? ["| Property | Type | Description |", "|---|---|---|", ...schema.props.map((p) => `| \`${p.name}\` | ${p.type.replace(/\|/g, "\\|")} | ${p.desc.replace(/\|/g, "\\|")} |`)].join("\n")
    : null;
  const nbMd = nb
    ? ["| Cell | Kind | Preview |", "|---|---|---|", ...nb.cells.map((c) => `| ${c.index} | ${c.kind} | ${c.preview.replace(/\|/g, "\\|")} |`)].join("\n")
    : null;
  const harMd = har
    ? ["| Method | Status | Host | Path |", "|---|---|---|---|", ...har.entries.map((e) => `| ${e.method} | ${e.status < 0 ? "—" : e.status} | ${e.host.replace(/\|/g, "\\|")} | \`${e.path.replace(/\|/g, "\\|").replace(/`/g, "")}\` |`)].join("\n")
    : null;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.jsonValid")} · {Array.isArray(parsed.value) ? t("preview.jsonItems", { n: count }) : t("preview.jsonKeys", { n: count })}
        </span>
        <span style={{ flex: 1 }} />
        <span className="seg" role="group" aria-label={t("viewer.preview")}>
          {(["tree", ...(tabular ? ["table"] : []), "pretty", "raw"] as JsonView[]).map((v) => (
            <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
              {v === "tree" ? t("preview.tree") : v === "table" ? t("preview.table") : v === "pretty" ? t("preview.pretty") : t("preview.raw")}
            </button>
          ))}
        </span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 130, fontSize: 12 }} />
        {view !== "tree" && shownLines && (
          <button
            title={t("preview.copyMatchingHint")}
            onClick={() => copyShown(shownLines.join("\n"))}
          >{copiedShown ? t("preview.copied") : t("preview.copyMatching", { n: shownLines.length })}</button>
        )}
        {editable && (
          <>
            <button title={t("preview.formatHint")} onClick={() => apply(jsonPretty)}>{t("preview.format")}</button>
            <button title={t("preview.minifyHint")} onClick={() => apply(jsonMinify)}>{t("preview.minify")}</button>
            <button title={t("preview.sortKeysHint")} onClick={() => apply(jsonSortKeys)}>{t("preview.sortKeys")}</button>
          </>
        )}
        <button onClick={() => copy(pretty)}>{copied ? t("preview.copied") : t("preview.copy")}</button>
        {view !== "tree" && (
          <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("preview.wrap")}
          </label>
        )}
        {view === "table" && tabular && tableRows.length > 0 && (
          <button
            title={t("preview.copyCsvHint")}
            onClick={doCopyTable}
          >{copiedTable ? t("preview.copied") : t("preview.copyCsv")}</button>
        )}
      </div>
      {openapi && openapi.endpoints.length > 0 && (
        <details className="pv-api" open={openapi.endpoints.length <= 40}>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.apiEndpoints", { n: openapi.endpoints.length })} · {openapi.title || openapi.version}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span style={{ flex: 1 }} />
            {apiMd && <button title={t("preview.copyMdHint")} onClick={() => copyApi(apiMd)}>{copiedApi ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>{t("preview.apiMethod")}</th><th>{t("preview.apiPath")}</th><th>{t("preview.apiSummary")}</th></tr></thead>
              <tbody>
                {openapi.endpoints.slice(0, 500).map((e, i) => (
                  <tr key={`${e.method}:${e.path}:${i}`}>
                    <td dir="ltr"><code>{e.method}</code></td>
                    <td dir="ltr"><code>{e.path}</code></td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.summary || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {geo && (
        <details className="pv-api" open>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.geoFeatures", { n: geo.features })} · {geo.kind}{geo.name ? ` · ${geo.name}` : ""}{geo.bbox ? ` · [${geo.bbox.map((v) => v.toFixed(4)).join(", ")}]` : ""}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>{geo.geomTypes.join(", ") || "—"}</span>
            <span style={{ flex: 1 }} />
            {geoMd && <button title={t("preview.copyMdHint")} onClick={() => copyGeo(geoMd)}>{copiedGeo ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
        </details>
      )}
      {pkg && (
        <details className="pv-api" open={pkg.scripts.length <= 40}>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.pkgScripts", { n: pkg.scripts.length })}{pkg.name ? ` · ${pkg.name}` : ""}{pkg.depCount || pkg.devDepCount ? ` · ${t("preview.pkgDeps", { n: pkg.depCount + pkg.devDepCount })}` : ""}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span style={{ flex: 1 }} />
            {pkgMd && <button title={t("preview.copyMdHint")} onClick={() => copyPkg(pkgMd)}>{copiedPkg ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>{t("preview.pkgScript")}</th><th>{t("preview.pkgCommand")}</th></tr></thead>
              <tbody>
                {pkg.scripts.slice(0, 200).map((s) => (
                  <tr key={s.name}>
                    <td dir="ltr"><code>npm run {s.name}</code></td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={s.cmd}>{s.cmd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {schema && schema.props.length > 0 && (
        <details className="pv-api" open={schema.props.length <= 40}>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.schemaProps", { n: schema.props.length })}{schema.title ? ` · ${schema.title}` : ""}{schema.required ? ` · ${t("preview.schemaRequired", { n: schema.required })}` : ""}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span style={{ flex: 1 }} />
            {schemaMd && <button title={t("preview.copyMdHint")} onClick={() => copySchema(schemaMd)}>{copiedSchema ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>{t("preview.schemaProp")}</th><th>{t("preview.schemaType")}</th><th>{t("preview.apiSummary")}</th></tr></thead>
              <tbody>
                {schema.props.slice(0, 300).map((p) => (
                  <tr key={p.name}>
                    <td dir="ltr"><code>{p.name}</code></td>
                    <td dir="ltr"><code>{p.type}</code></td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{p.desc || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {nb && (
        <details className="pv-api" open={nb.cells.length <= 40}>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.nbCells", { n: nb.total })}{nb.kernel ? ` · ${nb.kernel}` : ""}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span style={{ flex: 1 }} />
            {nbMd && <button title={t("preview.copyMdHint")} onClick={() => copyNb(nbMd)}>{copiedNb ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>#</th><th>{t("preview.nbKind")}</th><th>{t("preview.nbPreview")}</th><th>{t("preview.nbOutputs")}</th></tr></thead>
              <tbody>
                {nb.cells.slice(0, 300).map((c) => (
                  <tr key={c.index}>
                    <td className="pv-rownum">{c.index}</td>
                    <td dir="ltr"><code>{c.kind}</code>{c.exec !== "—" && <span className="muted"> · {c.exec}</span>}</td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={c.preview}>{c.preview || <span className="muted">—</span>}</td>
                    <td dir="ltr">{c.outputs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {har && (
        <details className="pv-api" open={har.entries.length <= 40}>
          <summary>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.harRequests", { n: har.total })}{har.failed ? ` · ✗ ${t("preview.harFailed", { n: har.failed })}` : ""}
            </span>
          </summary>
          <div className="row" style={{ marginTop: 4 }}>
            <span style={{ flex: 1 }} />
            {harMd && <button title={t("preview.copyMdHint")} onClick={() => copyHar(harMd)}>{copiedHar ? t("preview.copied") : t("preview.copyMd")}</button>}
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220, marginTop: 4 }}>
            <table className="pv-table">
              <thead><tr><th>{t("preview.apiMethod")}</th><th>Status</th><th>Host</th><th>{t("preview.apiPath")}</th></tr></thead>
              <tbody>
                {har.entries.slice(0, 300).map((e, i) => (
                  <tr key={i} className={e.status >= 400 ? "pv-row-bad" : undefined}>
                    <td dir="ltr"><code>{e.method}</code></td>
                    <td dir="ltr">{e.status < 0 ? <span className="muted">—</span> : <code>{e.status}</code>}</td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.host || <span className="muted">—</span>}</td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={e.path}>{e.path}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {view === "tree" ? (
        <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <JsonTree value={parsed.value} query={filter} />
        </div>
      ) : view === "table" && tabular && Array.isArray(parsed.value) ? (
        <div className="pv-table-wrap" style={{ flex: 1, minHeight: 0 }}>
          <table className="pv-table">
            <thead>
              <tr>
                <th className="pv-rownum">#</th>
                {tabular.map((k) => <th key={k}>{k}</th>)}
              </tr>
            </thead>
            <tbody>
              {tableRows.map(({ v, i }) => (
                <tr key={i}>
                  <td className="pv-rownum">{i + 1}</td>
                  {tabular.map((k) => {
                    const val = v[k];
                    const s = val == null ? "" : typeof val === "object" ? JSON.stringify(val) : String(val);
                    return <td key={k} title={s}>{s.slice(0, 500)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="log" style={{ flex: 1, overflow: "auto", margin: 0, ...(wrap ? { whiteSpace: "pre-wrap", wordBreak: "break-word" } : null) }}>
          {(shownLines ?? shownText.split("\n")).join("\n")}{shownLines ? `\n… ${shownLines.length} matching lines` : ""}
        </pre>
      )}
    </div>
  );
}

// --------------------------------------------------------------- XLSX ----

type XlsxDoc = {
  sheets: { name: string; cells: XlsxCell[] }[];
  date1904: boolean;
  format: "xlsx" | "ods";
};

async function loadXlsx(bytes: Uint8Array): Promise<XlsxDoc> {
  const files = await unzipEntries(bytes, (n) => n.startsWith("xl/") || n === "content.xml");
  if (files.has("xl/workbook.xml")) {
    const text = (n: string): string => {
      const b = files.get(n);
      if (!b) throw new Error(`missing ${n} in workbook`);
      return new TextDecoder().decode(b);
    };
    const wbXml = text("xl/workbook.xml");
    const sheets = parseXlsxWorkbook(wbXml);
    if (!sheets.length) throw new Error("no sheets in workbook");
    const rels = parseXlsxWorkbookRels(text("xl/_rels/workbook.xml.rels"));
    const sstBytes = files.get("xl/sharedStrings.xml");
    const shared = sstBytes ? parseXlsxSharedStrings(new TextDecoder().decode(sstBytes)) : [];
    let styles = { cellIsDate: (_: number) => false };
    const stylesBytes = files.get("xl/styles.xml");
    if (stylesBytes) styles = parseXlsxStyles(new TextDecoder().decode(stylesBytes));
    const date1904 = /date1904="1"/.test(wbXml);
    return {
      date1904,
      format: "xlsx",
      sheets: sheets.map((s) => {
        const target = rels.get(s.rid);
        if (!target) throw new Error(`sheet "${s.name}" has no worksheet part`);
        return { name: s.name || "Sheet", cells: parseXlsxSheet(text(target), shared, styles.cellIsDate, date1904) };
      }),
    };
  }
  const odsBytes = files.get("content.xml");
  if (odsBytes) {
    const sheets = parseOdsSheets(new TextDecoder().decode(odsBytes));
    if (!sheets.length) throw new Error("no tables in spreadsheet");
    return { date1904: false, format: "ods", sheets };
  }
  throw new Error("not a spreadsheet (missing workbook/content)");
}

export function XlsxPreview({ path, onError }: { path: string; onError?: (msg: string) => void }) {
  const { data, error, loading } = useBase64File(path);
  const [doc, setDoc] = useState<XlsxDoc | null>(null);
  const [docError, setDocError] = useState("");
  const [sheetIdx, setSheetIdx] = useState(0);
  const [headerRow, setHeaderRow] = useState(true);
  useEffect(() => {
    setDoc(null);
    setDocError("");
    setSheetIdx(0);
    if (!data) return;
    let dead = false;
    void loadXlsx(data)
      .then((d) => { if (!dead) setDoc(d); })
      .catch((e: unknown) => { if (!dead) setDocError(e instanceof Error ? e.message : String(e)); });
    return () => { dead = true; };
  }, [data]);
  if (loading || (!doc && !docError && !error)) return <LoadState loading error="" />;
  if (error || docError || !doc) return <LoadState loading={false} error={error || docError} />;
  return <XlsxGridView doc={doc} sheetIdx={sheetIdx} setSheetIdx={setSheetIdx} headerRow={headerRow} setHeaderRow={setHeaderRow} path={path} onError={onError} />;
}

function XlsxGridView({ doc, sheetIdx, setSheetIdx, headerRow, setHeaderRow, path, onError }: {
  doc: XlsxDoc;
  sheetIdx: number;
  setSheetIdx: (i: number) => void;
  headerRow: boolean;
  setHeaderRow: (v: boolean) => void;
  path: string;
  onError?: (msg: string) => void;
}) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [wrap, setWrap] = useState(false);
  const [saved, setSaved] = useState("");
  const [copiedMd, copyMd] = useCopied();
  const [copiedCsv, copyCsv] = useCopied();
  const [copiedJson, copyJson] = useCopied();
  const [copiedFiltered, copyFiltered] = useCopied();
  const sheet = doc.sheets[Math.min(sheetIdx, doc.sheets.length - 1)];
  const { grid, totalRows, totalCols, truncated } = cellsToGrid(sheet.cells);  const rows = headerRow && grid.length ? grid.slice(1) : grid;
  const header = headerRow && grid.length ? grid[0] : null;
  const cols = Math.max(header?.length ?? 0, ...rows.map((r) => r.length), 0);
  const q = filter.trim().toLowerCase();
  const shown = (q ? rows.map((r, i) => ({ r, i })).filter(({ r }) => r.some((c) => c.toLowerCase().includes(q))) : rows.map((r, i) => ({ r, i })));
  const tabCounts = useMemo(() => {
    if (!q) return null;
    return doc.sheets.map((s) => {
      let n = 0;
      for (const c of s.cells) {
        if (n >= 5000) break;
        if (c.text.toLowerCase().includes(q)) n++;
      }
      return n;
    });
  }, [doc, q]);
  const doExport = (kind: "csv" | "json" | "md") => {
    const out = kind === "json" ? xlsxGridToJson(grid, headerRow) : kind === "md" ? xlsxGridToMarkdown(grid, headerRow) : xlsxGridToCsv(grid);
    if (out == null) {
      onError?.(t("preview.emptySheet"));
      return;
    }
    const safe = sanitizeSheetName(sheet.name);
    void saveSibling(path, `.${safe}.${kind}`, out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  const doExportAll = () => {
    const jobs = doc.sheets
      .map((s) => {
        let g: { grid: string[][]; totalRows: number };
        try {
          g = cellsToGrid(s.cells);
        } catch {
          return null;
        }
        if (!g.totalRows) return null;
        const out = xlsxGridToCsv(g.grid);
        return out == null ? null : { name: s.name, out };
      })
      .filter((j): j is { name: string; out: string } => j !== null);
    if (!jobs.length) {
      onError?.(t("preview.emptySheet"));
      return;
    }
    void (async () => {
      let n = 0;
      for (const j of jobs) {
        try {
          await saveSibling(path, `.${sanitizeSheetName(j.name)}.csv`, j.out);
          n++;
        } catch (e: unknown) {
          onError?.(e instanceof Error ? e.message : String(e));
          return;
        }
      }
      setSaved(t("preview.exportedSheets", { n }));
      setTimeout(() => setSaved(""), 2500);
    })();
  };
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="pv-filehead" title={path}>
        <span className="pv-fileicon" aria-hidden>▦</span>
        <span className="pv-filename" dir="ltr">{baseNameOf(path)}</span>
        {extOf(path) ? <span className="pv-ext" dir="ltr">.{extOf(path)}</span> : null}
        <span className="pv-filepath muted" dir="ltr">{path}</span>
      </div>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {doc.sheets.map((s, i) => (
          <button
            key={`${i}:${s.name}`}
            className={i === sheetIdx ? "active" : ""}
            onClick={() => setSheetIdx(i)}
            title={tabCounts ? `${s.name} · ${t("preview.xlsxMatches", { n: tabCounts[i] ?? 0 })}` : s.name}
          >
            {s.name}{tabCounts && (tabCounts[i] ?? 0) > 0 ? ` ·${tabCounts[i]}` : ""}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <span className="muted" style={{ fontSize: 12 }}>{doc.format.toUpperCase()} · {totalRows} × {totalCols}{truncated ? ` · ${t("preview.truncated")}` : ""}{saved ? ` · ✓ ${saved}` : ""}{q ? ` · ${shown.length}/${rows.length}` : ""}</span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 130, fontSize: 12 }} />
        <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} /> {t("preview.headerRow")}
        </label>
        <label className="pv-wrap-toggle" style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("preview.wrap")}
        </label>
        <button title={t("preview.exportCsvHint")} onClick={() => doExport("csv")}>{t("preview.exportCsv")}</button>
        <button title={t("preview.exportJsonHint")} onClick={() => doExport("json")}>{t("preview.exportJson")}</button>
        <button title={t("preview.saveMdHint")} onClick={() => doExport("md")}>{t("preview.saveMd")}</button>
        {doc.sheets.length > 1 && (
          <button title={t("preview.exportAllHint")} onClick={doExportAll}>{t("preview.exportAll")}</button>
        )}
        {q && (
          <button
            title={t("preview.copyVisibleHint")}
            onClick={() => {
              if (!shown.length) {
                onError?.(t("preview.noVisible"));
                return;
              }
              const out = xlsxGridToCsv([...(headerRow && header ? [header] : []), ...shown.map(({ r }) => r)]);
              if (out == null) onError?.(t("preview.noVisible"));
              else copyFiltered(out);
            }}
          >{copiedFiltered ? t("preview.copied") : t("preview.copyVisible")}</button>
        )}
        <button
          title={t("preview.sheetCsvHint")}
          onClick={() => {
            const out = xlsxGridToCsv(grid);
            if (out == null) onError?.(t("preview.emptySheet"));
            else copyCsv(out);
          }}
        >{copiedCsv ? t("preview.copied") : t("preview.copyCsv")}</button>
        <button
          title={t("preview.sheetJsonHint")}
          onClick={() => {
            const out = xlsxGridToJson(grid, headerRow);
            if (out == null) onError?.(t("preview.emptySheet"));
            else copyJson(out);
          }}
        >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
        <button
          title={t("preview.copyMdHint")}
          onClick={() => {
            const out = xlsxGridToMarkdown(grid, headerRow);
            if (out == null) onError?.(t("preview.emptySheet"));
            else copyMd(out);
          }}
        >{copiedMd ? t("preview.copied") : t("preview.copyMd")}</button>
      </div>
      <div className={`pv-table-wrap${wrap ? " wrap" : ""}`}>
        <table className="pv-table">
          <thead>
            <tr>
              <th className="pv-rownum" />
              {Array.from({ length: cols }, (_, j) => (
                <th key={j}>{header?.[j] || colIndexToLetters(j)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map(({ r, i }) => (
              <tr key={i}>
                <td className="pv-rownum">{i + (header ? 2 : 1)}</td>
                {Array.from({ length: cols }, (_, j) => <td key={j} title={r[j] ?? ""}>{r[j] ?? ""}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --------------------------------------------------------------- DOCX ----

export function DocxPreview({ path, onError }: { path: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedMd, copyMd] = useCopied();
  const [saved, setSaved] = useState("");
  const { data, error, loading } = useBase64File(path);
  const [blocks, setBlocks] = useState<DocxBlock[] | null>(null);
  const [docError, setDocError] = useState("");
  useEffect(() => {
    setBlocks(null);
    setDocError("");
    if (!data) return;
    let dead = false;
    void (async () => {
      try {
        const files = await unzipEntries(data, (n) => n === "word/document.xml" || n === "content.xml");
        const docxXml = files.get("word/document.xml");
        const odtXml = files.get("content.xml");
        if (docxXml) {
          if (!dead) setBlocks(parseDocxDocument(new TextDecoder().decode(docxXml)));
        } else if (odtXml) {
          if (!dead) setBlocks(parseOdtDocument(new TextDecoder().decode(odtXml)));
        } else {
          throw new Error("missing word/document.xml — not a Word document?");
        }
      } catch (e: unknown) {
        if (!dead) setDocError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { dead = true; };
  }, [data]);
  if (loading || (!blocks && !docError && !error)) return <LoadState loading error="" />;
  if (error || docError || !blocks) return <LoadState loading={false} error={error || docError} />;
  const words = blocks.flatMap((b) => {
    if (b.kind === "table") return b.rows.flat(2).map((c) => ("runs" in c ? c.runs.map((r) => r.text).join(" ") : ""));
    return [b.runs.map((r) => r.text).join(" ")];
  }).join(" ").split(/\s+/).filter(Boolean).length;
  const outline = blocks
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.kind !== "table" && b.heading > 0)
    .map(({ b, i }) => ({
      idx: i,
      level: (b as { heading: number }).heading,
      text: (b as { runs: { text: string }[] }).runs.map((r) => r.text).join(" ").trim().slice(0, 80),
    }))
    .filter((h) => h.text);
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 16px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{t("preview.words", { n: words })}{saved ? ` · ✓ ${saved}` : ""}</span>
        <span style={{ flex: 1 }} />
        <button
          title={t("preview.copyMdHint")}
          onClick={() => {
            const out = docxToMarkdown(blocks);
            if (out == null) onError?.(t("preview.docxEmpty"));
            else copyMd(out);
          }}
        >{copiedMd ? t("preview.copied") : t("preview.copyMd")}</button>
        <button
          title={t("preview.saveMdHint")}
          onClick={() => {
            const out = docxToMarkdown(blocks);
            if (out == null) {
              onError?.(t("preview.docxEmpty"));
              return;
            }
            void saveSibling(path, ".md", out).then(
              (dest) => {
                setSaved(dest.split("/").pop() ?? dest);
                setTimeout(() => setSaved(""), 2500);
              },
              (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
            );
          }}
        >{t("preview.saveMd")}</button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "6px 16px 12px" }}>
        {outline.length > 1 && (
          <div className="row" style={{ flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
            {outline.slice(0, 40).map((h) => (
              <button
                key={h.idx}
                className="pv-chip"
                title={t("preview.docJump")}
                style={{ cursor: "pointer", font: "inherit", color: "inherit" }}
                onClick={() => document.getElementById(`pv-doc-${h.idx}`)?.scrollIntoView()}
              >{"▪".repeat(Math.min(h.level, 3))} {h.text}</button>
            ))}
            {outline.length > 40 && <span className="muted" style={{ fontSize: 12 }}>+{outline.length - 40}</span>}
          </div>
        )}
        <div className="pv-doc">
          {blocks.map((b, i) => <DocxBlockView key={i} block={b} idx={i} />)}
        </div>
      </div>
    </div>
  );
}

function DocxBlockView({ block, idx }: { block: DocxBlock; idx?: number }) {
  if (block.kind === "table") {
    return (
      <table className="pv-table" style={{ margin: "8px 0" }}>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} style={{ verticalAlign: "top", whiteSpace: "normal" }}>
                  {cell.map((b, k) => <DocxBlockView key={k} block={b} />)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const Tag = (block.heading === 1 ? "h1" : block.heading === 2 ? "h2" : block.heading >= 3 ? "h3" : "p") as "h1" | "h2" | "h3" | "p";
  return (
    <Tag
      id={block.heading > 0 && idx !== undefined ? `pv-doc-${idx}` : undefined}
      style={block.numbered ? { marginInlineStart: 8 + block.indent * 20, scrollMarginTop: 8 } : { scrollMarginTop: 8 }}
    >
      {block.numbered && <span className="pv-bullet">• </span>}
      {block.runs.map((r, k) => (
        <span key={k} style={{
          fontWeight: r.bold ? 700 : undefined,
          fontStyle: r.italic ? "italic" : undefined,
          textDecoration: [r.underline ? "underline" : "", r.strike ? "line-through" : ""].filter(Boolean).join(" ") || undefined,
          whiteSpace: "pre-wrap",
        }}>{r.text}</span>
      ))}
    </Tag>
  );
}

// ------------------------------------------------------------ Markdown ----

export function MdPreview({ text, path, onEdit, onError }: { text: string; path?: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedHtml, copyHtml] = useCopied();
  const [copiedToc, copyToc] = useCopied();
  const [copiedText, copyText] = useCopied();
  const [saved, setSaved] = useState("");
  const [copiedLinks, copyLinks] = useCopied();
  const [linkFilter, setLinkFilter] = useState("");
  const fm = useMemo(() => parseMdFrontmatter(text), [text]);
  const links = useMemo(() => parseMdLinks(fm ? fm.rest : text), [text, fm]);
  const linkQ = linkFilter.trim().toLowerCase();
  const shownLinks = linkQ ? links.filter((l) => `${l.text} ${l.url}`.toLowerCase().includes(linkQ)) : links;
  const html = useMemo(() => renderMarkdown(fm ? fm.rest : text), [text, fm]);
  const broken = useBrokenLocalLinks(path, links);
  const words = useMemo(() => {
    const plain = mdToText(text) ?? text;
    return plain.split(/\s+/).filter(Boolean).length;
  }, [text]);
  const minutes = Math.max(1, Math.round(words / 200));
  const tasks = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const m of text.matchAll(/^\s*[-*+]\s+\[([ xX])\]/gm)) {
      total++;
      if (m[1].toLowerCase() === "x") done++;
    }
    return { done, total };
  }, [text]);
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 16px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{t("preview.words", { n: words })}{words >= 60 ? ` · ${t("preview.readMins", { n: minutes })}` : ""}{tasks.total ? ` · ☑ ${tasks.done}/${tasks.total}` : ""}</span>
        <span style={{ flex: 1 }} />
        {onEdit && (
          <button
            title={t("preview.insertTocHint")}
            onClick={() => {
              const next = mdInsertToc(text);
              if (next != null) onEdit(next);
              else onError?.(t("preview.noHeadings"));
            }}
          >{t("preview.insertToc")}</button>
        )}
        <button
          title={t("preview.copyTextHint")}
          onClick={() => {
            const out = mdToText(text);
            if (out == null) onError?.(t("preview.plainNone"));
            else copyText(out);
          }}
        >{copiedText ? t("preview.copied") : t("preview.copyText")}</button>
        <button
          title={t("preview.copyTocHint")}
          onClick={() => {
            const toc = mdToc(text);
            if (toc == null) onError?.(t("preview.noHeadings"));
            else copyToc(toc);
          }}
        >{copiedToc ? t("preview.copied") : t("preview.copyToc")}</button>
        <button title={t("preview.copyHtmlHint")} onClick={() => copyHtml(html)}>{copiedHtml ? t("preview.copied") : t("preview.copyHtml")}</button>
        {path && (
          <button
            title={t("preview.saveHtmlHint")}
            onClick={() => {
              const doc = `<!doctype html>\n<html>\n<head><meta charset="utf-8\">\n<title>${escapeHtmlLocal((path.split("/").pop() ?? path).replace(/\.md$/i, ""))}</title>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;
              void saveSibling(path, ".html", doc).then(
                (dest) => {
                  setSaved(dest.split("/").pop() ?? dest);
                  setTimeout(() => setSaved(""), 2500);
                },
                (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
              );
            }}
          >{saved ? `✓ ${saved}` : t("preview.saveHtml")}</button>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "6px 16px 12px" }}>
        {fm && (
          <div className="pv-table-wrap" style={{ maxHeight: 200, marginBottom: 10 }}>
            <table className="pv-table"><tbody>
              {fm.data.map(([k, v]) => (
                <tr key={k}>
                  <td dir="ltr"><code>{k}</code></td>
                  <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{v}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        )}
        <div className="pv-doc pv-md" dangerouslySetInnerHTML={{ __html: html }} />
        {links.length > 0 && (
          <details style={{ marginTop: 10 }}>
            <summary style={{ cursor: "pointer" }}>
              <span className="muted" style={{ fontSize: 12 }}>{t("preview.mdLinks", { n: links.length })}{linkQ ? ` · ${shownLinks.length}` : ""}{broken && broken.size > 0 ? ` · ⚠ ${t("preview.mdBroken", { n: broken.size })}` : ""}</span>
            </summary>
            <div className="row" style={{ marginTop: 4 }}>
              <input
                value={linkFilter}
                onChange={(e) => setLinkFilter(e.target.value)}
                placeholder={t("preview.csvFilter")}
                style={{ width: 160, fontSize: 12 }}
              />
              <span style={{ flex: 1 }} />
              <button
                title={t("preview.copyLinksHint")}
                style={{ fontSize: 12 }}
                onClick={() => copyLinks(shownLinks.map((l) => `${l.image ? "! " : ""}${l.text ? `${l.text} — ` : ""}${l.url}`).join("\n"))}
              >{copiedLinks ? t("preview.copied") : t("preview.copyLinks")}</button>
            </div>
            <div className="pv-table-wrap" style={{ maxHeight: 200, marginTop: 4 }}>
              <table className="pv-table">
                <thead><tr><th className="pv-rownum">#</th><th>{t("preview.mdLinkText")}</th><th>URL</th></tr></thead>
                <tbody>
                  {shownLinks.slice(0, 300).map((l, i) => {
                    const base = l.url.split(/[#?]/)[0];
                    const missing = !/^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|#|data:)/.test(l.url) && !base.startsWith("/") && broken?.has(base);
                    return (
                      <tr key={`${l.line}:${i}`}>
                        <td className="pv-rownum">{l.line}</td>
                        <td dir="auto" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{l.image ? "🖼 " : ""}{l.text || <span className="muted">—</span>}</td>
                        <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-all" }} title={missing ? t("preview.mdBrokenHint") : l.url}>{missing ? "⚠ " : ""}{l.url}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- XML ----

function escapeHtmlLocal(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function highlightXml(pretty: string): string {
  // pretty is raw text -> escape, then wrap escaped tags with spans.
  let h = escapeHtmlLocal(pretty);
  // Comments / declarations first (they contain &lt; too).
  h = h
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="pv-xml-com">$1</span>')
    .replace(/(&lt;\?[\s\S]*?\?&gt;)/g, '<span class="pv-xml-decl">$1</span>')
    .replace(/(&lt;!DOCTYPE[\s\S]*?&gt;)/g, '<span class="pv-xml-decl">$1</span>');
  // Tags: &lt;[/]name attrs... [/]&gt;
  h = h.replace(/(&lt;\/?)([A-Za-z_][\w:.-]*)/g, '$1<span class="pv-xml-tag">$2</span>');
  h = h.replace(/([\w:.-]+)(=)("[^"]*"|'[^']*')/g, '<span class="pv-xml-attr">$1</span>$2<span class="pv-xml-str">$3</span>');
  return h;
}

export function XmlPreview({ text, path, onEdit, onError }: { text: string; path?: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [raw, setRaw] = useState(false);
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const [copiedJson, copyJson] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const [saved, setSaved] = useState("");
  const info = useMemo(() => analyzeXml(text), [text]);
  const outline = useMemo(() => parseXmlOutline(text.slice(0, 2000000)), [text]);
  const shown = raw ? text : info.pretty;
  const fq = filter.trim().toLowerCase();
  const lines = shown.split("\n");
  const kept = fq ? lines.filter((l) => l.toLowerCase().includes(fq)) : lines;
  const keptText = kept.join("\n");
  const html = useMemo(() => highlightXml(keptText), [keptText]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.ok) {
    return (
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
        <div className="results-missing" style={{ margin: 0 }}>
          <div><strong>⚠ {t("preview.xmlInvalid")}</strong></div>
          <div className="src" dir="ltr">{info.error}</div>
        </div>
        <pre className="log" style={{ flex: 1, overflow: "auto", margin: 0 }}>{text.slice(0, 20000)}</pre>
      </div>
    );
  }
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.xmlValid")} · &lt;{info.root}&gt; · {t("preview.xmlElements", { n: info.elements })} · {t("preview.xmlAttrs", { n: info.attrs })}{fq ? ` · ${kept.length}/${lines.length}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <button className={!raw ? "active" : ""} onClick={() => setRaw(false)}>{t("preview.pretty")}</button>
        <button className={raw ? "active" : ""} onClick={() => setRaw(true)}>{t("preview.raw")}</button>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 130, fontSize: 12 }} />
        {onEdit && (
          <>
            <button title={t("preview.formatHint")} onClick={() => { if (info.pretty !== text) onEdit(info.pretty); }}>{t("preview.format")}</button>
            <button
              title={t("preview.minifyHint")}
              onClick={() => {
                const next = xmlMinify(text);
                if (next != null) onEdit(next);
              }}
            >{t("preview.minify")}</button>
          </>
        )}
        <button onClick={() => copy(shown)}>{copied ? t("preview.copied") : t("preview.copy")}</button>
        <button
          title={t("preview.copyJsonHint")}
          onClick={() => {
            const out = xmlToJson(text);
            if (out == null) onError?.(t("preview.xmlInvalid"));
            else copyJson(out);
          }}
        >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
        <button
          title={t("preview.copyYamlHint")}
          onClick={() => {
            const out = xmlToYaml(text);
            if (out == null) onError?.(t("preview.xmlInvalid"));
            else copyYaml(out);
          }}
        >{copiedYaml ? t("preview.copied") : t("preview.copyYaml")}</button>
        {path && (
          <button
            title={t("preview.saveJsonHint")}
            onClick={() => {
              const out = xmlToJson(text);
              if (out == null) {
                onError?.(t("preview.xmlInvalid"));
                return;
              }
              void saveSibling(path, ".json", out).then(
                (dest) => {
                  setSaved(dest.split("/").pop() ?? dest);
                  setTimeout(() => setSaved(""), 2500);
                },
                (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
              );
            }}
          >{saved ? `✓ ${saved}` : t("preview.saveJson")}</button>
        )}
      </div>
      {outline && outline.tags.length > 0 && (
        <details>
          <summary style={{ cursor: "pointer" }}>
            <span className="muted" style={{ fontSize: 12 }}>
              {t("preview.xmlTags", { n: outline.tags.length })} · {t("preview.xmlDepth", { n: outline.maxDepth })} · {outline.tags.slice(0, 4).map((tg) => `<${tg.name}>×${tg.count}`).join(" · ")}
            </span>
          </summary>
          <div className="pv-table-wrap" style={{ maxHeight: 160, marginTop: 4 }}>
            <table className="pv-table"><tbody>
              {outline.tags.map((tg) => (
                <tr key={tg.name}>
                  <td dir="ltr"><code>&lt;{tg.name}&gt;</code></td>
                  <td dir="ltr">×{tg.count}</td>
                  <td dir="ltr" className="muted">depth {tg.depth}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
          {outline.attrs.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.xmlAttrsList")}</div>
              <div className="pv-table-wrap" style={{ maxHeight: 120 }}>
                <table className="pv-table"><tbody>
                  {outline.attrs.map((a) => (
                    <tr key={a.name}>
                      <td dir="ltr"><code>{a.name}</code></td>
                      <td dir="ltr">×{a.count}</td>
                    </tr>
                  ))}
                </tbody></table>
              </div>
            </div>
          )}
        </details>
      )}
      <pre className="log pv-xml" style={{ flex: 1, overflow: "auto", margin: 0 }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

// -------------------------------------------------------------- JSONL ----

export function JsonlPreview({ text, path, onError }: { text: string; path?: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedArr, copyArr] = useCopied();
  const [copiedCsv, copyCsv] = useCopied();
  const [saved, setSaved] = useState("");
  const parsed = useMemo(() => parseJsonLines(text), [text]);
  const colTypes = useMemo(() => {
    const m: Record<string, string> = {};
    for (const r of parsed.rows) {
      if (!r.ok || !r.value || typeof r.value !== "object" || Array.isArray(r.value)) continue;
      for (const [k, v] of Object.entries(r.value as Record<string, unknown>)) {
        if (m[k]) continue;
        m[k] = v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
      }
    }
    return m;
  }, [parsed]);
  const body = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return parsed.rows;
    return parsed.rows.filter((r) => r.raw.toLowerCase().includes(q));
  }, [parsed, filter]);
  if (!parsed.rows.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const tabular = parsed.keys.length > 0 && parsed.rows.some((r) => r.ok);
  const doCopyArray = () => {
    const out = jsonlToJsonArray(text);
    if (out == null) onError?.(t("preview.jsonlEmpty"));
    else copyArr(out);
  };
  const doSaveJson = () => {
    if (!path) return;
    const out = jsonlToJsonArray(text);
    if (out == null) {
      onError?.(t("preview.jsonlEmpty"));
      return;
    }
    void saveSibling(path, ".json", out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  const doCopyCsv = () => {
    const out = jsonlToCsv(text);
    if (out == null) onError?.(t("preview.jsonlEmpty"));
    else copyCsv(out);
  };
  const doSaveCsv = () => {
    if (!path) return;
    const out = jsonlToCsv(text);
    if (out == null) {
      onError?.(t("preview.jsonlEmpty"));
      return;
    }
    void saveSibling(path, ".csv", out).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  const doSaveFiltered = () => {
    if (!path) return;
    if (!body.length) {
      onError?.(t("preview.noVisible"));
      return;
    }
    void saveSibling(path, ".filtered.jsonl", body.map((r) => r.raw).join("\n")).then(
      (dest) => {
        setSaved(dest.split("/").pop() ?? dest);
        setTimeout(() => setSaved(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  return (
    <TableShell
      path={path}
      note={`${t("preview.jsonlLines", { n: parsed.rows.length })} · ✓ ${parsed.valid}${parsed.invalid ? ` · ✗ ${parsed.invalid}` : ""}${parsed.truncated ? ` · ${t("preview.truncated")}` : ""}${saved ? ` · ✓ ${saved}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          <button title={t("preview.copyArrayHint")} onClick={doCopyArray}>{copiedArr ? t("preview.copied") : t("preview.copyArray")}</button>
          <button title={t("preview.copyCsvHint")} onClick={doCopyCsv}>{copiedCsv ? t("preview.copied") : t("preview.copyCsv")}</button>
          {path && <button title={t("preview.saveJsonHint")} onClick={doSaveJson}>{t("preview.saveJson")}</button>}
          {path && <button title={t("preview.saveCsvHint")} onClick={doSaveCsv}>{t("preview.saveCsv")}</button>}
          {path && filter.trim() && <button title={t("preview.saveFilteredHint")} onClick={doSaveFiltered}>{t("preview.saveFiltered")}</button>}
        </>
      }
    >
      {tabular ? (
        <table className="pv-table">
          <thead>
            <tr>
              <th className="pv-rownum">#</th>
              {parsed.keys.map((k) => <th key={k} title={colTypes[k] ?? ""}>{k}</th>)}
            </tr>
          </thead>
          <tbody>
            {body.map((r) => (
              <tr key={r.line} className={r.ok ? undefined : "pv-row-bad"}>
                <td className="pv-rownum">{r.line}</td>
                {r.ok && r.value && typeof r.value === "object" && !Array.isArray(r.value)
                  ? parsed.keys.map((k) => {
                      const v = (r.value as Record<string, unknown>)[k];
                      const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
                      return <td key={k} title={s}>{s}</td>;
                    })
                  : <td colSpan={parsed.keys.length} title={r.ok ? r.raw : r.error}>{r.ok ? r.raw.slice(0, 500) : `✗ ${r.error}`}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table className="pv-table">
          <tbody>
            {body.map((r) => (
              <tr key={r.line} className={r.ok ? undefined : "pv-row-bad"}>
                <td className="pv-rownum">{r.line}</td>
                <td title={r.ok ? r.raw : r.error} style={{ whiteSpace: "normal", wordBreak: "break-word" }}>
                  {r.ok ? r.raw.slice(0, 1000) : `✗ ${r.error}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </TableShell>
  );
}

// --------------------------------------------------------------- YAML ----

function highlightYamlLine(raw: string): string {
  const esc = escapeHtmlLocal(raw);
  if (/^\s*#/.test(raw)) return `<span class="pv-yaml-com">${esc}</span>`;
  // Key: value — highlight the key part only.
  const m = /^(\s*)([A-Za-z0-9_][A-Za-z0-9_.-]*)(\s*:)/.exec(raw);
  if (m) {
    const after = esc.slice((m[1] + m[2] + m[3]).length);
    const hi = after
      .replace(/("[^"]*"|'[^']*')/g, '<span class="pv-yaml-str">$1</span>')
      .replace(/\b(true|false|null|yes|no|on|off)\b/gi, '<span class="pv-yaml-bool">$1</span>')
      .replace(/\b(\d[\d_]*(\.\d+)?)\b/g, '<span class="pv-yaml-num">$1</span>');
    return `${escapeHtmlLocal(m[1])}<span class="pv-yaml-key">${escapeHtmlLocal(m[2])}</span>${escapeHtmlLocal(m[3])}${hi}`;
  }
  return esc
    .replace(/("[^"]*"|'[^']*')/g, '<span class="pv-yaml-str">$1</span>')
    .replace(/(#.*)$/, '<span class="pv-yaml-com">$1</span>');
}

export function YamlPreview({ text, onEdit }: { text: string; onEdit?: (next: string) => void }) {
  const { t } = useT();
  const [copied, copy] = useCopied();
  const [chipFilter, setChipFilter] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedDoc, setCopiedDoc] = useState<number | null>(null);
  const info = useMemo(() => parseYamlOverview(text), [text]);
  const html = useMemo(() => text.split(/\r?\n/).slice(0, 2000).map(highlightYamlLine).join("\n"), [text]);
  const [copiedJson, copyJson] = useCopied();
  const jsonOut = useMemo(() => yamlToJson(text), [text]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          {t("preview.yamlKeys", { n: info.topKeys.length })} · {t("preview.yamlLines", { n: info.lines })}{info.docs > 1 ? ` · ${t("preview.yamlDocs", { n: info.docs })}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        {onEdit && (
          <button
            title={t("preview.sortKeysHint")}
            onClick={() => {
              const next = yamlSortTopLevel(text);
              if (next != null) onEdit(next);
            }}
          >{t("preview.sortKeys")}</button>
        )}
        <button onClick={() => copy(text)}>{copied ? t("preview.copied") : t("preview.copy")}</button>
        {jsonOut != null && (
          <button
            title={t("preview.copyJsonHint")}
            onClick={() => copyJson(jsonOut)}
          >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
        )}
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.topKeys.length > 0 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4, alignItems: "center" }}>
          {info.topKeys.length > 8 && (
            <input
              value={chipFilter}
              onChange={(e) => setChipFilter(e.target.value)}
              placeholder={t("preview.yamlKeyFilter")}
              title={t("preview.yamlKeyFilter")}
              style={{ width: 120, fontSize: 12 }}
            />
          )}
          {(chipFilter.trim()
            ? info.topKeys.filter((k) => k.key.toLowerCase().includes(chipFilter.trim().toLowerCase()))
            : info.topKeys
          ).slice(0, 24).map((k) => (
            <button
              key={`${k.key}:${k.line}`}
              className="pv-chip"
              title={`${t("preview.copyKey")}: line ${k.line}`}
              style={{ cursor: "pointer", font: "inherit", color: "inherit" }}
              onClick={() => {
                try {
                  void navigator.clipboard?.writeText(k.key).then(
                    () => {
                      setCopiedKey(k.key);
                      setTimeout(() => setCopiedKey((c) => (c === k.key ? null : c)), 1200);
                    },
                    () => {},
                  );
                } catch { /* clipboard unavailable */ }
              }}
            >{copiedKey === k.key ? `✓ ${k.key}` : k.key}</button>
          ))}
          {info.topKeys.length > 24 && !chipFilter.trim() && <span className="muted" style={{ fontSize: 12 }}>+{info.topKeys.length - 24}</span>}
        </div>
      )}
      {info.docs > 1 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4, alignItems: "center" }}>
          <span className="muted" style={{ fontSize: 12 }}>{t("preview.yamlDocs", { n: info.docs })}:</span>
          {splitYamlDocs(text).map((d, i) => (
            <button
              key={i}
              className="pv-chip"
              title={`${t("preview.copyDoc")}: lines ${d.line}–${d.line + d.text.split("\n").length - 1}`}
              style={{ cursor: "pointer", font: "inherit", color: "inherit" }}
              onClick={() => {
                try {
                  void navigator.clipboard?.writeText(d.text).then(
                    () => {
                      setCopiedDoc(i);
                      setTimeout(() => setCopiedDoc((c) => (c === i ? null : c)), 1200);
                    },
                    () => {},
                  );
                } catch { /* clipboard unavailable */ }
              }}
            >{copiedDoc === i ? `✓ doc ${i + 1}` : `doc ${i + 1}`}</button>
          ))}
        </div>
      )}
      <pre className="log pv-yaml" style={{ flex: 1, overflow: "auto", margin: 0 }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

// ------------------------------------------------------------- Compose ----

export function ComposePreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedSum, copySum] = useCopied();
  const [copiedImgs, copyImgs] = useCopied();
  const [copiedPull, copyPull] = useCopied();
  const info = useMemo(() => parseComposeOverview(text), [text]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const summary = composeSummary(text);
  if (!info.services.length) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.composeNoServices")}</strong></div>
        <div className="muted">{t("preview.composeNoServicesHint")}</div>
      </div>
    );
  }
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          {t("preview.composeServices", { n: info.services.length })}
          {info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        {summary && (
          <button
            title={t("preview.copySummaryHint")}
            onClick={() => copySum(summary)}
          >{copiedSum ? t("preview.copied") : t("preview.copySummary")}</button>
        )}
        <button
          title={t("preview.copyImagesHint")}
          onClick={() => {
            const out = composeImages(text);
            if (out == null) onError?.(t("preview.composeNoImages"));
            else copyImgs(out);
          }}
        >{copiedImgs ? t("preview.copied") : t("preview.copyImages")}</button>
        <button
          title={t("preview.copyPullHint")}
          onClick={() => {
            const out = composeImages(text);
            if (out == null) onError?.(t("preview.composeNoImages"));
            else copyPull(out.split("\n").filter((l) => l.trim()).map((img) => `docker pull ${img.trim()}`).join("\n"));
          }}
        >{copiedPull ? t("preview.copied") : t("preview.copyPull")}</button>
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <div className="pv-table-wrap" style={{ maxHeight: 320 }}>
        <table className="pv-table">
          <thead><tr><th className="pv-rownum">#</th><th>{t("preview.composeService")}</th><th>{t("preview.composeImage")}</th><th>{t("preview.composePorts")}</th><th>{t("preview.composeDepends")}</th></tr></thead>
          <tbody>
            {info.services.map((s) => (
              <tr key={`${s.name}:${s.line}`}>
                <td className="pv-rownum">{s.line}</td>
                <td dir="ltr"><code>{s.name}</code></td>
                <td dir="ltr">{s.image || s.build || <span className="muted">—</span>}</td>
                <td dir="ltr">{s.ports.join(", ") || <span className="muted">—</span>}</td>
                <td dir="ltr">{s.depends.join(", ") || <span className="muted">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(info.volumes.length > 0 || info.networks.length > 0) && (
        <div className="row" style={{ flexWrap: "wrap", gap: 6, fontSize: 12 }}>
          {info.volumes.length > 0 && <span className="pv-chip" dir="ltr">volumes: {info.volumes.join(", ")}</span>}
          {info.networks.length > 0 && <span className="pv-chip" dir="ltr">networks: {info.networks.join(", ")}</span>}
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------------- Shell ----

export function ShellPreview({ text, path, onEdit, onError, onOpen }: { text: string; path: string; onEdit?: (next: string) => void; onError?: (msg: string) => void; onOpen?: (relPath: string) => void }) {
  const { t } = useT();
  const info = useMemo(() => parseShellScript(text), [text]);
  const [execState, setExecState] = useState("");
  const [copiedFns, copyFns] = useCopied();
  const [copiedFn, setCopiedFn] = useState<string | null>(null);
  const base = path.replace(/\\/g, "/").split("/").pop() ?? path;
  const fnBody = (idx: number): string | null => {
    const f = info.functions[idx];
    if (!f) return null;
    const lines = text.split(/\r?\n/);
    const nextStart = idx + 1 < info.functions.length ? info.functions[idx + 1].line - 1 : lines.length;
    const slice = lines.slice(f.line - 1, Math.min(nextStart, f.line + 119));
    while (slice.length && !slice[slice.length - 1].trim()) slice.pop();
    return slice.length ? slice.join("\n") : null;
  };
  const copyFnBody = (idx: number) => {
    const src = fnBody(idx);
    if (src == null) {
      onError?.(t("preview.shellFnEmpty"));
      return;
    }
    try {
      void navigator.clipboard?.writeText(src).then(
        () => {
          setCopiedFn(info.functions[idx].name);
          setTimeout(() => setCopiedFn((c) => (c === info.functions[idx].name ? null : c)), 1500);
        },
        () => {},
      );
    } catch { /* clipboard unavailable */ }
  };
  const shellWarns = useMemo(() => {
    const out: string[] = [];
    const strict = /^\s*set\s+-[a-z]*e/m.test(text) || /set\s+-[a-z]*u/m.test(text) || /set\s+-o\s+pipefail/m.test(text);
    if (text.trim() && !strict) out.push(t("preview.shellWarnNoStrict"));
    if (/(curl|wget)[^\n]*\|\s*(bash|sh)\b/.test(text)) out.push(t("preview.shellWarnPipe"));
    if (/(^|\s)sudo\b/m.test(text)) out.push(t("preview.shellWarnSudo"));
    if (/rm\s+-rf?\s+\//.test(text)) out.push(t("preview.shellWarnRmRf"));
    return { list: out, strict };
  }, [text, t]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const doShebang = () => {
    if (onEdit == null) return;
    const next = shellEnsureShebang(text, "bash");
    if (next != null) onEdit(next);
  };
  const doExec = () => {
    void api.makeExecutable(path).then(
      () => {
        setExecState(t("preview.madeExec"));
        setTimeout(() => setExecState(""), 2500);
      },
      (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
    );
  };
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <strong dir="ltr">{base}</strong>
        <span className="muted" style={{ fontSize: 12 }} dir="ltr">
          {info.shebang || t("preview.shellNoShebang")} · {t("preview.shellLines", { n: info.lines })} · {t("preview.shellFuncs", { n: info.functions.length })}{execState ? ` · ✓ ${execState}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        {info.functions.length > 0 && (
          <button
            title={t("preview.copyFunctionsHint")}
            onClick={() => copyFns(info.functions.map((f) => `${f.name}() — line ${f.line}`).join("\n"))}
          >{copiedFns ? t("preview.copied") : t("preview.copyFunctions")}</button>
        )}
        {onEdit && !info.shebang && <button title={t("preview.addShebangHint")} onClick={doShebang}>{t("preview.addShebang")}</button>}
        {onEdit && !shellWarns.strict && text.trim() && (
          <button
            title={t("preview.shellStrictHint")}
            onClick={() => {
              const withShebang = info.shebang ? text : shellEnsureShebang(text, "bash") ?? text;
              const lines = withShebang.split("\n");
              if (/^\s*set\s+-euo\s+pipefail\s*$/.test(lines[1] ?? "")) return;
              lines.splice(1, 0, "set -euo pipefail");
              onEdit(lines.join("\n"));
            }}
          >{t("preview.shellStrict")}</button>
        )}
        <button title={t("preview.makeExecHint")} onClick={doExec}>{t("preview.makeExec")}</button>
      </div>
      {shellWarns.list.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {shellWarns.list.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.functions.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.shellFunctions")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table">
              <tbody>
                {info.functions.map((f, fi) => (
                  <tr key={`${f.name}:${f.line}`}>
                    <td className="pv-rownum">{f.line}</td>
                    <td dir="ltr"><code>{f.name}()</code></td>
                    <td>
                      <button
                        title={t("preview.copyFnBodyHint")}
                        onClick={() => copyFnBody(fi)}
                        style={{ fontSize: 11 }}
                      >{copiedFn === f.name ? t("preview.copied") : t("preview.copyFnBody")}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {info.sources.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.shellSources")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 160 }}>
            <table className="pv-table">
              <tbody>
                {info.sources.map((s) => (
                  <tr key={`${s.path}:${s.line}`}>
                    <td className="pv-rownum">{s.line}</td>
                    <td dir="ltr" title={onOpen ? `${t("preview.diffOpenFile")}: ${s.path}` : s.path}>
                      {onOpen && !/^(~|\/|[A-Za-z]:|\$)/.test(s.path)
                        ? <button className="pv-linklike" onClick={() => onOpen(s.path)} title={t("preview.diffOpenFile")}>{s.path}</button>
                        : s.path}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {info.exports.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.shellExports")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 160 }}>
            <table className="pv-table">
              <tbody>
                {info.exports.map((e) => (
                  <tr key={`${e.name}:${e.line}`}>
                    <td className="pv-rownum">{e.line}</td>
                    <td dir="ltr"><code>export {e.name}</code></td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={e.value}>{e.value || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {info.todos.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>TODO</div>
          {info.todos.map((td) => (
            <div key={td.line} className="src" dir="auto"><span className="muted">{td.line}:</span> {td.text}</div>
          ))}
        </div>
      )}
      {info.functions.length === 0 && info.sources.length === 0 && info.exports.length === 0 && info.todos.length === 0 && (
        <div className="muted" style={{ fontSize: 12 }}>{t("preview.shellPlain")}</div>
      )}
    </div>
  );
}

// -------------------------------------------------------------- Docker ----

function DockerSummaryRow({ text, path, onError }: { text: string; path: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copied, copy] = useCopied();
  const [copiedRuns, copyRuns] = useCopied();
  const summary = useMemo(() => dockerSummary(text, path), [text, path]);
  if (summary == null) return null;
  return (
    <div className="row" style={{ flexWrap: "wrap" }}>
      <span className="muted" style={{ fontSize: 12 }} dir="ltr">{summary}</span>
      <span style={{ flex: 1 }} />
      <button
        title={t("preview.copyRunsHint")}
        onClick={() => {
          const out = dockerfileRunScript(text, path);
          if (out == null) onError?.(t("preview.dockerNoInstr"));
          else copyRuns(out);
        }}
      >{copiedRuns ? t("preview.copied") : t("preview.copyRuns")}</button>
      <button title={t("preview.copySummaryHint")} onClick={() => copy(summary)}>{copied ? t("preview.copied") : t("preview.copySummary")}</button>
    </div>
  );
}

export function DockerPreview({ text, path, onError }: { text: string; path: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const info = useMemo(() => parseDockerfile(text, path), [text, path]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (info.isIgnoreFile) {
    return (
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
        <div className="row">
          <span className="muted" style={{ fontSize: 12 }}>{t("preview.dockerIgnore", { n: info.patterns.length })}</span>
        </div>
        <div className="pv-table-wrap">
          <table className="pv-table">
            <tbody>
              {info.patterns.map((p) => (
                <tr key={p.line}>
                  <td className="pv-rownum">{p.line}</td>
                  <td dir="ltr">{p.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  if (!info.stages.length && !info.runs.length && !info.copies.length) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.dockerNoInstr")}</strong></div>
        <div className="muted">{t("preview.dockerNoInstrHint")}</div>
      </div>
    );
  }
  return (
    <DockerPreviewBody text={text} path={path} onError={onError} />
  );
}

function DockerPreviewBody({ text, path, onError }: { text: string; path: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const info = useMemo(() => parseDockerfile(text, path), [text, path]);
  const lint = useMemo(() => lintDockerfile(text, path), [text, path]);
  const [copiedEnv, copyEnv] = useCopied();
  const [copiedPorts, copyPorts] = useCopied();
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <DockerSummaryRow text={text} path={path} onError={onError} />
      {lint.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {lint.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.stages.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.dockerStages", { n: info.stages.length })}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table">
              <thead><tr><th className="pv-rownum">#</th><th>{t("preview.dockerBase")}</th><th>{t("preview.dockerStage")}</th></tr></thead>
              <tbody>
                {info.stages.map((s, i) => (
                  <tr key={`${s.line}:${i}`}>
                    <td className="pv-rownum">{s.line}</td>
                    <td dir="ltr"><code>{s.base}</code></td>
                    <td dir="ltr">{s.name || <span className="muted">stage {i + 1}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {(info.exposes.length > 0 || info.workdirs.length > 0 || info.entrypoint || info.cmd || info.user || info.volumes.length > 0 || info.healthcheck) && (
        <div className="row" style={{ flexWrap: "wrap", gap: 6, fontSize: 12 }}>
          {info.exposes.length > 0 && <span className="pv-chip" dir="ltr">EXPOSE {info.exposes.join(", ")}</span>}
          {info.exposes.length > 0 && (
            <button
              title={t("preview.copyPortsHint")}
              style={{ fontSize: 12 }}
              onClick={() => copyPorts(info.exposes.join("\n"))}
            >{copiedPorts ? t("preview.copied") : t("preview.copyPorts")}</button>
          )}
          {info.workdirs.map((w, i) => <span key={i} className="pv-chip" dir="ltr">WORKDIR {w}</span>)}
          {info.entrypoint && <span className="pv-chip" dir="ltr">ENTRYPOINT {info.entrypoint.slice(0, 80)}</span>}
          {info.cmd && <span className="pv-chip" dir="ltr">CMD {info.cmd.slice(0, 80)}</span>}
          {info.user && <span className="pv-chip" dir="ltr">USER {info.user}</span>}
          {info.volumes.map((v, i) => <span key={i} className="pv-chip" dir="ltr">VOLUME {v}</span>)}
          {info.healthcheck && <span className="pv-chip" dir="ltr" title={info.healthcheck}>HEALTHCHECK {info.healthcheck.slice(0, 80)}</span>}
        </div>
      )}
      {info.envs.length > 0 && (
        <div>
          <div className="row" style={{ marginBottom: 4 }}>
            <span className="muted" style={{ fontSize: 12 }}>ENV / ARG ({info.envs.length})</span>
            <span style={{ flex: 1 }} />
            <button
              title={t("preview.copyEnvHint")}
              onClick={() => {
                const out = dockerEnvToDotenv(text);
                if (out == null) onError?.(t("preview.dockerNoEnv"));
                else copyEnv(out);
              }}
              style={{ fontSize: 12 }}
            >{copiedEnv ? t("preview.copied") : t("preview.copyEnv")}</button>
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 160 }}>
            <table className="pv-table"><tbody>
              {info.envs.slice(0, 100).map((e) => (
                <tr key={e.line}><td className="pv-rownum">{e.line}</td><td dir="ltr">{e.text}</td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      {info.copies.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>COPY / ADD ({info.copies.length})</div>
          <div className="pv-table-wrap" style={{ maxHeight: 160 }}>
            <table className="pv-table"><tbody>
              {info.copies.slice(0, 100).map((c) => (
                <tr key={c.line}><td className="pv-rownum">{c.line}</td><td dir="ltr">{c.text}</td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      {info.runs.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>RUN ({info.runs.length})</div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table"><tbody>
              {info.runs.slice(0, 100).map((r) => (
                <tr key={r.line}><td className="pv-rownum">{r.line}</td><td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{r.text}</td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------------- TOML ----

export function TomlPreview({ text, path, onEdit, onError }: { text: string; path?: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedJson, copyJson] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const [saved, setSaved] = useState("");
  const [filter, setFilter] = useState("");
  const info = useMemo(() => parseTomlOverview(text), [text]);
  const keyCount = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
  const q = filter.trim().toLowerCase();
  const rootKeys = q ? info.rootKeys.filter((p) => `${p.key} ${p.value}`.toLowerCase().includes(q)) : info.rootKeys;
  const shownSections = (q
    ? info.sections
      .filter((s) => s.name.toLowerCase().includes(q) || s.keys.some((p) => `${p.key} ${p.value}`.toLowerCase().includes(q)))
      .map((s) => (s.name.toLowerCase().includes(q) ? s : { ...s, keys: s.keys.filter((p) => `${p.key} ${p.value}`.toLowerCase().includes(q)) }))
    : info.sections
  ).slice(0, 200);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.valid) {
    return (
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
        <div className="results-missing" style={{ margin: 0 }}>
          <div><strong>⚠ {t("preview.tomlInvalid")}</strong></div>
          <div className="src" dir="ltr">{info.error}</div>
        </div>
        <pre className="log" style={{ flex: 1, overflow: "auto", margin: 0 }}>{text.slice(0, 20000)}</pre>
      </div>
    );
  }
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.tomlSections", { n: info.sections.length })} · {t("preview.tomlKeys", { n: keyCount })}
          {info.sections.length > shownSections.length ? ` · ${t("preview.truncated")}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
        {onEdit && (
          <button
            title={t("preview.sortHint")}
            onClick={() => {
              const next = tomlSortTopLevel(text);
              if (next != null) onEdit(next);
            }}
          >{t("preview.sortKeys")}</button>
        )}
        <button
          title={t("preview.copyJsonHint")}
          onClick={() => {
            const out = tomlToJson(text);
            if (out == null) onError?.(t("preview.tomlInvalid"));
            else copyJson(out);
          }}
        >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
        <button
          title={t("preview.copyYamlHint")}
          onClick={() => {
            const out = tomlToYaml(text);
            if (out == null) onError?.(t("preview.tomlInvalid"));
            else copyYaml(out);
          }}
        >{copiedYaml ? t("preview.copied") : t("preview.copyYaml")}</button>
        {path && (
          <button
            title={t("preview.saveJsonHint")}
            onClick={() => {
              const out = tomlToJson(text);
              if (out == null) {
                onError?.(t("preview.tomlInvalid"));
                return;
              }
              void saveSibling(path, ".json", out).then(
                (dest) => {
                  setSaved(dest.split("/").pop() ?? dest);
                  setTimeout(() => setSaved(""), 2500);
                },
                (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
              );
            }}
          >{saved ? `✓ ${saved}` : t("preview.saveJson")}</button>
        )}
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {rootKeys.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
          <table className="pv-table"><tbody>
            {rootKeys.map((p) => (
              <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr"><ValCopy value={p.value} title={t("preview.copyValue")} /></td></tr>
            ))}
          </tbody></table>
        </div>
      )}
      {shownSections.length > 1 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
          {shownSections.slice(0, 40).map((s) => (
            <button
              key={`${s.name}:${s.line}`}
              className="pv-chip"
              title={`line ${s.line}`}
              style={{ cursor: "pointer", font: "inherit", color: "inherit" }}
              onClick={() => document.getElementById(`pv-toml-${s.line}`)?.scrollIntoView()}
            >{s.name}</button>
          ))}
          {shownSections.length > 40 && <span className="muted" style={{ fontSize: 12 }}>+{shownSections.length - 40}</span>}
        </div>
      )}
      {shownSections.map((s) => (
        <div key={`${s.name}:${s.line}`} id={`pv-toml-${s.line}`} style={{ scrollMarginTop: 8 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }} dir="ltr">
            <code>{s.array ? "[[" : "["}{s.name}{s.array ? "]]" : "]"}</code>
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table"><tbody>
              {s.keys.map((p) => (
                <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr"><ValCopy value={p.value} title={t("preview.copyValue")} /></td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- INI ----

export function IniPreview({ text, path, onEdit, onError }: { text: string; path?: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedJson, copyJson] = useCopied();
  const [copiedToml, copyToml] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const [saved, setSaved] = useState("");
  const [filter, setFilter] = useState("");
  const info = useMemo(() => parseIniOverview(text), [text]);
  const keyCount = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
  const iq = filter.trim().toLowerCase();
  const iniRootKeys = iq ? info.rootKeys.filter((p) => `${p.key} ${p.value}`.toLowerCase().includes(iq)) : info.rootKeys;
  const iniSections = iq
    ? info.sections
      .filter((s) => s.name.toLowerCase().includes(iq) || s.keys.some((p) => `${p.key} ${p.value}`.toLowerCase().includes(iq)))
      .map((s) => (s.name.toLowerCase().includes(iq) ? s : { ...s, keys: s.keys.filter((p) => `${p.key} ${p.value}`.toLowerCase().includes(iq)) }))
    : info.sections;
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!keyCount) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.iniEmpty")}</strong></div>
        <div className="muted">{t("preview.iniEmptyHint")}</div>
      </div>
    );
  }
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.iniSections", { n: info.sections.length })} · {t("preview.iniKeys", { n: keyCount })}
        </span>
        <span style={{ flex: 1 }} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
        {onEdit && (
          <button
            title={t("preview.sortHint")}
            onClick={() => {
              const next = iniSortTopLevel(text);
              if (next != null) onEdit(next);
            }}
          >{t("preview.sortKeys")}</button>
        )}
        <button
          title={t("preview.copyJsonHint")}
          onClick={() => {
            const out = iniToJson(text);
            if (out == null) onError?.(t("preview.iniEmpty"));
            else copyJson(out);
          }}
        >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
        <button
          title={t("preview.copyTomlHint")}
          onClick={() => {
            const out = iniToToml(text);
            if (out == null) onError?.(t("preview.iniEmpty"));
            else copyToml(out);
          }}
        >{copiedToml ? t("preview.copied") : t("preview.copyToml")}</button>
        <button
          title={t("preview.copyYamlHint")}
          onClick={() => {
            const out = iniToYaml(text);
            if (out == null) onError?.(t("preview.iniEmpty"));
            else copyYaml(out);
          }}
        >{copiedYaml ? t("preview.copied") : t("preview.copyYaml")}</button>
        {path && (
          <button
            title={t("preview.saveJsonHint")}
            onClick={() => {
              const out = iniToJson(text);
              if (out == null) {
                onError?.(t("preview.iniEmpty"));
                return;
              }
              void saveSibling(path, ".json", out).then(
                (dest) => {
                  setSaved(dest.split("/").pop() ?? dest);
                  setTimeout(() => setSaved(""), 2500);
                },
                (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
              );
            }}
          >{saved ? `✓ ${saved}` : t("preview.saveJson")}</button>
        )}
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {iniRootKeys.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
          <table className="pv-table"><tbody>
            {iniRootKeys.map((p) => (
              <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}><ValCopy value={p.value} title={t("preview.copyValue")} /></td></tr>
            ))}
          </tbody></table>
        </div>
      )}
      {iniSections.length > 1 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
          {iniSections.slice(0, 40).map((s) => (
            <button
              key={`${s.name}:${s.line}`}
              className="pv-chip"
              title={`line ${s.line}`}
              style={{ cursor: "pointer", font: "inherit", color: "inherit" }}
              onClick={() => document.getElementById(`pv-ini-${s.line}`)?.scrollIntoView()}
            >{s.name}</button>
          ))}
          {iniSections.length > 40 && <span className="muted" style={{ fontSize: 12 }}>+{iniSections.length - 40}</span>}
        </div>
      )}
      {iniSections.slice(0, 200).map((s) => (
        <div key={`${s.name}:${s.line}`} id={`pv-ini-${s.line}`} style={{ scrollMarginTop: 8 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }} dir="ltr"><code>[{s.name}]</code></div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table"><tbody>
              {s.keys.map((p) => (
                <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}><ValCopy value={p.value} title={t("preview.copyValue")} /></td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      ))}
    </div>
  );
}

// ----------------------------------------------------------------- log ----

// (classifyLogLine + LogSev live in datafmt so editor actions share them.)

const LOG_CAP = 5000;

export function LogPreview({ text, path, onError }: { text: string; path?: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [sev, setSev] = useState<"all" | "err" | "warn" | "problems">("all");
  const [wrap, setWrap] = useState(false);
  const [copiedErr, copyErr] = useCopied();
  const [copiedProblems, copyProblems] = useCopied();
  const [copiedVisible, copyVisible] = useCopied();
  const [saved, setSaved] = useState("");
  const [errPos, setErrPos] = useState(-1);
  const rows = useMemo(() => text.split(/\r?\n/).map((line, i) => ({ n: i + 1, line, sev: classifyLogLine(line) })), [text]);
  const errors = useMemo(() => rows.filter((r) => r.sev === "err"), [rows]);
  const warns = useMemo(() => rows.filter((r) => r.sev === "warn"), [rows]);
  const problems = useMemo(() => rows.filter((r) => r.sev === "err" || r.sev === "warn"), [rows]);
  const nonEmpty = rows.filter((r) => r.line.trim() !== "");
  if (!nonEmpty.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const matchesQuery = (line: string, rawQ: string): boolean => {
    const q = rawQ.trim();
    if (!q) return true;
    if (q.startsWith("re:")) {
      try {
        return new RegExp(q.slice(3), "i").test(line);
      } catch {
        return line.toLowerCase().includes(q.toLowerCase());
      }
    }
    return line.toLowerCase().includes(q);
  };
  const body = (() => {
    const q = filter.trim();
    let out = q ? rows.filter((r) => matchesQuery(r.line, q)) : rows;
    if (sev === "err") out = out.filter((r) => r.sev === "err");
    else if (sev === "warn") out = out.filter((r) => r.sev === "warn");
    else if (sev === "problems") out = out.filter((r) => r.sev === "err" || r.sev === "warn");
    return out;
  })();
  const truncated = body.length > LOG_CAP;
  const shown = truncated ? body.slice(-LOG_CAP) : body;
  const shownErrs = useMemo(() => shown.filter((r) => r.sev === "err").map((r) => r.n), [shown]);
  useEffect(() => { setErrPos(-1); }, [filter, sev, text]);
  const jumpErr = (dir: 1 | -1) => {
    if (!shownErrs.length) {
      onError?.(t("preview.noErrors"));
      return;
    }
    const next = (((errPos + dir) % shownErrs.length) + shownErrs.length) % shownErrs.length;
    setErrPos(next);
    requestAnimationFrame(() => {
      document.getElementById(`pv-log-${shownErrs[next]}`)?.scrollIntoView({ block: "center" });
    });
  };
  return (
    <TableShell
      path={path}
      wrap={wrap}
      onWrapChange={setWrap}
      note={`${t("preview.logLines", { n: rows.length })} · ✗ ${errors.length}${warns.length ? ` · ⚠ ${warns.length}` : ""}${truncated ? ` · ${t("preview.truncated")}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} title={t("preview.regexHint")} style={{ width: 160, fontSize: 12 }} />
          <select value={sev} onChange={(e) => setSev(e.target.value as typeof sev)} title={t("preview.sevHint")} style={{ fontSize: 12 }}>
            <option value="all">{t("preview.sevAll")}</option>
            <option value="err">{t("preview.sevErrors")}</option>
            <option value="warn">{t("preview.sevWarnings")}</option>
            <option value="problems">{t("preview.sevProblems")}</option>
          </select>
          <button
            title={t("preview.copyErrorsHint")}
            onClick={() => {
              if (!errors.length) {
                onError?.(t("preview.noErrors"));
                return;
              }
              copyErr(errors.map((r) => r.line).join("\n"));
            }}
          >{copiedErr ? t("preview.copied") : t("preview.copyErrors")}</button>
          <button
            title={t("preview.copyProblemsHint")}
            onClick={() => {
              if (!problems.length) {
                onError?.(t("preview.noProblems"));
                return;
              }
              copyProblems(problems.map((r) => r.line).join("\n"));
            }}
          >{copiedProblems ? t("preview.copied") : t("preview.copyProblems")}</button>
          <button
            title={t("preview.copyVisibleHint")}
            onClick={() => {
              if (!shown.length) {
                onError?.(t("preview.noVisible"));
                return;
              }
              copyVisible(shown.map((r) => r.line).join("\n"));
            }}
          >{copiedVisible ? t("preview.copied") : t("preview.copyVisible")}</button>
          {path && (filter.trim() || sev !== "all") && (
            <button
              title={t("preview.saveFilteredHint")}
              onClick={() => {
                if (!shown.length) {
                  onError?.(t("preview.noVisible"));
                  return;
                }
                void saveSibling(path, ".filtered.log", shown.map((r) => r.line).join("\n")).then(
                  (dest) => {
                    setSaved(dest.split("/").pop() ?? dest);
                    setTimeout(() => setSaved(""), 2500);
                  },
                  (e: unknown) => onError?.(e instanceof Error ? e.message : String(e)),
                );
              }}
            >{saved ? `✓ ${saved}` : t("preview.saveFiltered")}</button>
          )}
          <button
            title={t("preview.prevErrorHint")}
            disabled={!shownErrs.length}
            onClick={() => jumpErr(-1)}
          >{t("preview.prevError")}</button>
          <button
            title={t("preview.nextErrorHint")}
            disabled={!shownErrs.length}
            onClick={() => jumpErr(1)}
          >{t("preview.nextError")}{errPos >= 0 && shownErrs.length > 0 ? ` ${errPos + 1}/${shownErrs.length}` : ""}</button>
        </>
      }
    >
      <table className="pv-table pv-log">
        <tbody>
          {shown.map((r) => (
            <tr key={r.n} id={`pv-log-${r.n}`} className={r.sev ? `pv-log-${r.sev}` : undefined}>
              <td className="pv-rownum">{r.n}</td>
              <td dir="ltr" style={wrap ? { whiteSpace: "normal", wordBreak: "break-word" } : undefined} title={wrap ? undefined : r.line}>{r.line}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// ----------------------------------------------------------- Python ----

export function PyVarsPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedJson, copyJson] = useCopied();
  const [copiedRobot, copyRobot] = useCopied();
  const [copiedEnv, copyEnv] = useCopied();
  const info = useMemo(() => parsePyVariables(text), [text]);
  const hasMain = useMemo(() => /^\s*if\s+__name__\s*==\s*["']__main__["']\s*:/m.test(text), [text]);
  const counts = `${t("preview.pyVars", { n: info.vars.length })} · ${t("preview.pyFuncs", { n: info.funcs.length })} · ${t("preview.pyClasses", { n: info.classes.length })}${info.imports.length ? ` · ${t("preview.pyImports", { n: info.imports.length })}` : ""}${hasMain ? ` · ${t("preview.pyMain")}` : ""}`;
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.vars.length && !info.funcs.length && !info.classes.length && !info.imports.length) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.pyNoVars")}</strong></div>
        <div className="muted">{counts}</div>
        <div className="muted">{t("preview.pyNoVarsHint")}</div>
      </div>
    );
  }
  const q = filter.trim().toLowerCase();
  const body = q
    ? info.vars.filter((v) => `${v.name} ${v.value} ${v.vtype}`.toLowerCase().includes(q))
    : info.vars;
  const funcs = q
    ? info.funcs.filter((f) => f.name.toLowerCase().includes(q))
    : info.funcs;
  const classes = q
    ? info.classes.filter((c) => c.name.toLowerCase().includes(q))
    : info.classes;
  const imports = q
    ? info.imports.filter((m) => m.name.toLowerCase().includes(q))
    : info.imports;
  return (
    <TableShell
      note={`${counts}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          <button
            title={t("preview.copyJsonHint")}
            onClick={() => {
              const out = pyVarsToJson(text);
              if (out == null) onError?.(t("preview.pyNoVars"));
              else copyJson(out);
            }}
          >{copiedJson ? t("preview.copied") : t("preview.copyJson")}</button>
          <button
            title={t("preview.copyRobotHint")}
            onClick={() => {
              const out = pyVarsToRobot(text);
              if (out == null) onError?.(t("preview.pyNoVars"));
              else copyRobot(out);
            }}
          >{copiedRobot ? t("preview.copied") : t("preview.copyRobot")}</button>
          <button
            title={t("preview.copyEnvHint")}
            onClick={() => {
              const out = pyVarsToEnv(text);
              if (out == null) onError?.(t("preview.pyNoVars"));
              else copyEnv(out);
            }}
          >{copiedEnv ? t("preview.copied") : t("preview.copyEnv")}</button>
        </>
      }
    >
      {info.doc && <div className="muted" style={{ padding: "8px 10px", fontSize: 12 }} dir="auto">{info.doc}</div>}
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.imports.length > 0 && imports.length > 0 && (
        <div style={{ marginBottom: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.pyImportsTitle")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 160 }}>
            <table className="pv-table"><tbody>
              {imports.slice(0, 100).map((m) => (
                <tr key={`${m.name}:${m.line}`}>
                  <td className="pv-rownum">{m.line}</td>
                  <td dir="ltr"><code>import {m.name}</code></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.pyName")}</th>
            <th>{t("preview.pyType")}</th>
            <th>{t("preview.pyValue")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((v) => (
            <tr key={`${v.name}:${v.line}`}>
              <td className="pv-rownum">{v.line}</td>
              <td dir="ltr"><code>{v.name}</code></td>
              <td dir="ltr"><span className="pv-chip">{v.vtype}</span></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={v.value}>{v.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {info.funcs.length > 0 && funcs.length > 0 && (
        <div style={{ marginTop: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.pyFunctions")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 200 }}>
            <table className="pv-table"><tbody>
              {funcs.map((f) => (
                <tr key={`${f.name}:${f.line}`}>
                  <td className="pv-rownum">{f.line}</td>
                  <td dir="ltr"><code>{f.name}()</code></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      {info.classes.length > 0 && classes.length > 0 && (
        <div style={{ marginTop: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.pyClassesTitle")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 200 }}>
            <table className="pv-table"><tbody>
              {classes.map((c) => (
                <tr key={`${c.name}:${c.line}`}>
                  <td className="pv-rownum">{c.line}</td>
                  <td dir="ltr"><code>{c.name}</code></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
    </TableShell>
  );
}

// ----------------------------------------------------------------- SVG ----

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(s);
}

export function SvgPreview({ path }: { path: string }) {
  const { t } = useT();
  const [dark, setDark] = useState(false);
  const [copiedSrc, copySrc] = useCopied();
  const { data, error, loading } = useBase64File(path);
  const url = useMemo(() => {
    if (!data) return "";
    try {
      return `data:image/svg+xml;base64,${bytesToB64(data)}`;
    } catch {
      return "";
    }
  }, [data]);
  const dims = useMemo(() => {
    if (!data) return null;
    try {
      const xml = new TextDecoder().decode(data);
      const tag = xml.match(/<svg\b[^>]*>/i)?.[0] ?? "";
      const attr = (n: string): string | null => {
        const m = tag.match(new RegExp(`${n}\\s*=\\s*["']([^"']+)["']`, "i"));
        return m ? m[1] : null;
      };
      const w = attr("width");
      const h = attr("height");
      const vb = attr("viewBox");
      if (w || h) return `${w ?? "?"} × ${h ?? "?"}`;
      if (vb) {
        const p = vb.trim().split(/[\s,]+/).map(Number);
        if (p.length === 4 && p.every(Number.isFinite)) return `${p[2]} × ${p[3]}`;
      }
      return null;
    } catch {
      return null;
    }
  }, [data]);
  const stats = useMemo(() => {
    if (!data) return null;
    try {
      return parseSvgOverview(new TextDecoder().decode(data).slice(0, 2000000));
    } catch {
      return null;
    }
  }, [data]);
  const fullText = useMemo(() => {
    if (!data) return "";
    try {
      return new TextDecoder().decode(data);
    } catch {
      return "";
    }
  }, [data]);
  if (loading || (!url && !error)) return <LoadState loading error="" />;
  if (error || !url) return <LoadState loading={false} error={error || "decode failed"} />;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 12px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{dims ? t("preview.svgSize", { w: dims.split(" × ")[0] ?? "", h: dims.split(" × ")[1] ?? "" }) : path.split("/").pop() ?? path}{stats ? ` · ${t("preview.svgElements", { n: stats.total })}` : ""}</span>
        <span style={{ flex: 1 }} />
        {fullText && (
          <button title={t("preview.copyMarkupHint")} onClick={() => copySrc(fullText)} style={{ fontSize: 12 }}>
            {copiedSrc ? t("preview.copied") : t("preview.copyMarkup")}
          </button>
        )}
        <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /> {dark ? t("preview.lightBg") : t("preview.darkBg")}
        </label>
      </div>
      {stats && stats.tags.length > 0 && (
        <details style={{ padding: "2px 12px 0" }}>
          <summary style={{ cursor: "pointer" }}><span className="muted" style={{ fontSize: 12 }}>{stats.tags.slice(0, 5).map((tg) => `${tg.name}×${tg.count}`).join(" · ")}{stats.ids ? ` · ${t("preview.svgIds", { n: stats.ids })}` : ""}</span></summary>
          <div className="pv-table-wrap" style={{ maxHeight: 140, marginTop: 4 }}>
            <table className="pv-table"><tbody>
              {stats.tags.map((tg) => (
                <tr key={tg.name}>
                  <td dir="ltr"><code>&lt;{tg.name}&gt;</code></td>
                  <td dir="ltr">×{tg.count}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
          {stats.idNames.length > 0 && (
            <div className="row" style={{ flexWrap: "wrap", gap: 4, marginTop: 6 }}>
              {stats.idNames.map((id) => <span key={id} className="pv-chip" dir="ltr" title={`#${id}`}>#{id}</span>)}
            </div>
          )}
        </details>
      )}
      <div
        className="image-canvas fit"
        style={{
          flex: 1,
          minHeight: 0,
          background: dark ? "#1e1e1e" : undefined,
          backgroundImage: dark
            ? undefined
            : "repeating-conic-gradient(#f0f0f0 0% 25%, #fff 0% 50%)",
          backgroundSize: dark ? undefined : "16px 16px",
        }}
      >
        <img key={path} src={url} alt={path} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Makefile ----

export function MakefilePreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedTgts, copyTgts] = useCopied();
  const [copiedVars, copyVars] = useCopied();
  const [copiedRecipe, setCopiedRecipe] = useState<string | null>(null);
  const info = useMemo(() => parseMakefile(text), [text]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.targets.length && !info.vars.length) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.makeNoTargets")}</strong></div>
        <div className="muted">{t("preview.makeNoTargetsHint")}</div>
      </div>
    );
  }
  const q = filter.trim().toLowerCase();
  const tgts = q ? info.targets.filter((x) => `${x.name} ${x.deps}`.toLowerCase().includes(q)) : info.targets;
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          {t("preview.makeTargets", { n: info.targets.length })}{info.vars.length ? ` · ${t("preview.makeVars", { n: info.vars.length })}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
        {info.targets.length > 0 && (
          <button
            title={t("preview.copyTargetsHint")}
            onClick={() => copyTgts(info.targets.map((x) => x.name).join("\n"))}
          >{copiedTgts ? t("preview.copied") : t("preview.copyTargets")}</button>
        )}
        {info.vars.length > 0 && (
          <button
            title={t("preview.copyVarsHint")}
            onClick={() => copyVars(info.vars.map((v) => `${v.name}=${v.value}`).join("\n"))}
          >{copiedVars ? t("preview.copied") : t("preview.copyVars")}</button>
        )}
      </div>
      {info.phony.length > 0 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>{t("preview.makePhony")}:</span>
          {info.phony.slice(0, 40).map((p) => <span key={p} className="pv-chip" dir="ltr">{p}</span>)}
          {info.phony.length > 40 && <span className="muted" style={{ fontSize: 12 }}>+{info.phony.length - 40}</span>}
        </div>
      )}
      {tgts.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 320 }}>
          <table className="pv-table">
            <thead><tr><th className="pv-rownum">#</th><th>{t("preview.makeTarget")}</th><th>{t("preview.makeDeps")}</th><th>{t("preview.makeRecipe")}</th></tr></thead>
            <tbody>
              {tgts.map((x) => (
                <tr key={`${x.name}:${x.line}`}>
                  <td className="pv-rownum">{x.line}</td>
                  <td dir="ltr"><code>{x.name}</code>{info.targets[0] === x && <span className="pv-chip" title={t("preview.makeDefaultHint")} style={{ marginInlineStart: 6 }}>{t("preview.makeDefault")}</span>}</td>
                  <td dir="ltr">{x.deps || <span className="muted">—</span>}</td>
                  <td dir="ltr">
                    {x.recipe.length > 0 ? (
                      <button
                        title={`${t("preview.copyRecipeHint")}: ${x.recipe[0]}`}
                        style={{ fontSize: 11 }}
                        onClick={() => {
                          try {
                            void navigator.clipboard?.writeText(x.recipe.join("\n")).then(
                              () => {
                                setCopiedRecipe(x.name);
                                setTimeout(() => setCopiedRecipe((c) => (c === x.name ? null : c)), 1500);
                              },
                              () => {},
                            );
                          } catch { /* clipboard unavailable */ }
                        }}
                      >{copiedRecipe === x.name ? t("preview.copied") : `⧉ ${x.recipe.length}`}</button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {info.vars.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.makeVarsTitle")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 200 }}>
            <table className="pv-table"><tbody>
              {info.vars.slice(0, 200).map((v) => (
                <tr key={`${v.name}:${v.line}`}>
                  <td className="pv-rownum">{v.line}</td>
                  <td dir="ltr"><code>{v.name}</code></td>
                  <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{v.value}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------- diff ----

type DiffSev = "hunk" | "file" | "add" | "del" | "";

function classifyDiffLine(line: string): DiffSev {
  if (/^@@/.test(line)) return "hunk";
  if (/^(diff --git|Index:|--- |\+\+\+ |Only in |Binary files )/.test(line)) return "file";
  if (/^\+/.test(line) && !/^\+\+\+/.test(line)) return "add";
  if (/^-/.test(line) && !/^---/.test(line)) return "del";
  return "";
}

const DIFF_CAP = 5000;

export function DiffPreview({ text, onError, onOpen }: { text: string; onError?: (msg: string) => void; onOpen?: (relPath: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedFiles, copyFiles] = useCopied();
  const [copiedAdded, copyAdded] = useCopied();
  const [copiedDeleted, copyDeleted] = useCopied();
  const rows = useMemo(() => text.split(/\r?\n/).map((line, i) => ({ n: i + 1, line, sev: classifyDiffLine(line) })), [text]);
  const stat = useMemo(() => parseDiffStat(text), [text]);
  const [fileSel, setFileSel] = useState("all");
  // Nearest enclosing file per row (mirrors parseDiffStat header handling).
  const fileOf = useMemo(() => {
    const arr: (string | null)[] = new Array(rows.length).fill(null);
    let cur: string | null = null;
    let pendingOld: string | null = null;
    rows.forEach((r, i) => {
      const line = r.line;
      const m = /^diff --git a\/(\S+)\s+b\/(\S+)/.exec(line);
      if (m) {
        cur = m[2];
        pendingOld = null;
      } else if (line.startsWith("Index: ")) {
        cur = line.slice("Index: ".length).trim() || "unknown";
        pendingOld = null;
      } else if (line.startsWith("--- ")) {
        const n = line.slice(4).trim().split(/[\t ]/)[0];
        pendingOld = n === "/dev/null" ? null : n.replace(/^a\//, "");
      } else if (line.startsWith("+++ ")) {
        const n = line.slice(4).trim().split(/[\t ]/)[0];
        if (n === "/dev/null") {
          if (pendingOld) cur = pendingOld;
        } else {
          cur = n.replace(/^b\//, "");
        }
        pendingOld = null;
      }
      arr[i] = cur;
    });
    return arr;
  }, [rows]);
  const nonEmpty = rows.filter((r) => r.line.trim() !== "");
  if (!text.trim() || !nonEmpty.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const inFile = (idx: number): boolean => fileSel === "all" || fileOf[idx] === fileSel;
  const body = rows.filter((r, i) => inFile(i) && (!q || r.line.toLowerCase().includes(q)));
  const truncated = body.length > DIFF_CAP;
  const shown = truncated ? body.slice(0, DIFF_CAP) : body;
  return (
    <TableShell
      note={`${t("preview.diffLines", { n: rows.length })} · +${stat.adds} −${stat.dels}${stat.files.length ? ` · ${t("preview.diffFiles", { n: stat.files.length })}` : ""}${truncated ? ` · ${t("preview.truncated")}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {stat.files.length > 1 && (
            <select value={fileSel} onChange={(e) => setFileSel(e.target.value)} title={t("preview.diffFileHint")} style={{ fontSize: 12, maxWidth: 200 }}>
              <option value="all">{t("preview.diffAllFiles")}</option>
              {stat.files.map((f) => (
                <option key={f.name} value={f.name}>{f.name}</option>
              ))}
            </select>
          )}
          {stat.files.length > 0 && (
            <button
              title={t("preview.copyFilesHint")}
              onClick={() => {
                const out = stat.files.map((f) => f.name).join("\n");
                if (!out) onError?.(t("preview.diffNoFiles"));
                else copyFiles(out);
              }}
            >{copiedFiles ? t("preview.copied") : t("preview.copyFiles")}</button>
          )}
          {stat.adds > 0 && (
            <button
              title={t("preview.copyAddedHint")}
              onClick={() => {
                const out = rows.filter((r) => r.sev === "add").map((r) => r.line.replace(/^\+/, "")).join("\n");
                if (!out) onError?.(t("preview.noAdded"));
                else copyAdded(out);
              }}
            >{copiedAdded ? t("preview.copied") : t("preview.copyAdded")}</button>
          )}
          {stat.dels > 0 && (
            <button
              title={t("preview.copyDeletedHint")}
              onClick={() => {
                const out = rows.filter((r) => r.sev === "del").map((r) => r.line.replace(/^-/, "")).join("\n");
                if (!out) onError?.(t("preview.noDeleted"));
                else copyDeleted(out);
              }}
            >{copiedDeleted ? t("preview.copied") : t("preview.copyDeleted")}</button>
          )}
        </>
      }
    >
      {stat.files.length > 1 && (
        <div style={{ marginBottom: 6 }}>
          <table className="pv-table"><tbody>
            {stat.files.slice(0, 200).map((f) => (
              <tr key={f.name}>
                <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={onOpen ? `${t("preview.diffOpenFile")}: ${f.name}` : f.name}>
                  {onOpen
                    ? <button className="pv-linklike" onClick={() => onOpen(f.name)} title={t("preview.diffOpenFile")}>{f.name}</button>
                    : f.name}
                </td>
                <td dir="ltr" style={{ whiteSpace: "nowrap" }}><span className="pv-diff-add">+{f.adds}</span> <span className="pv-diff-del">−{f.dels}</span></td>
              </tr>
            ))}
          </tbody></table>
        </div>
      )}
      <table className="pv-table pv-log">
        <tbody>
          {shown.map((r) => (
            <tr key={r.n} className={r.sev ? `pv-diff-${r.sev}` : undefined}>
              <td className="pv-rownum">{r.n}</td>
              <td dir="ltr" style={{ whiteSpace: "pre" }}>{r.line}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// ------------------------------------------------------------------ ignore ----

export function IgnorePreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const [testPath, setTestPath] = useState("");
  const info = useMemo(() => parseIgnorePatterns(text), [text]);
  const testRes = useMemo(
    () => (testPath.trim() ? testIgnorePath(info.rules, testPath) : null),
    [info, testPath],
  );
  if (!info.rules.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.rules.filter((r) => r.text.toLowerCase().includes(q)) : info.rules;
  const negated = info.rules.filter((r) => r.negated).length;
  return (
    <TableShell
      note={`${t("preview.ignoreRules", { n: info.rules.length })}${negated ? ` · ${t("preview.ignoreNegated", { n: negated })}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.rules.length > 0 && (
            <button
              title={t("preview.copyPatternsHint")}
              onClick={() => copy(info.rules.map((r) => (r.negated ? "!" : "") + r.text).join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyPatterns")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <div className="row" style={{ margin: "0 0 6px", flexWrap: "wrap", gap: 6 }}>
        <input
          value={testPath}
          onChange={(e) => setTestPath(e.target.value)}
          placeholder={t("preview.ignoreTestHint")}
          title={t("preview.ignoreTestHint")}
          style={{ width: 220, fontSize: 12 }}
          dir="ltr"
        />
        {testRes && (
          <span className="muted" style={{ fontSize: 12 }} dir="ltr">
            {testRes.rule == null
              ? t("preview.ignoreNoMatch")
              : testRes.ignored
                ? `✗ ${t("preview.ignoreIgnored", { n: testRes.rule.line })}: ${(testRes.rule.negated ? "!" : "") + testRes.rule.text}`
                : `✓ ${t("preview.ignoreKept", { n: testRes.rule.line })}: !${testRes.rule.text}`}
          </span>
        )}
      </div>
      <table className="pv-table">
        <tbody>
          {body.map((r) => (
            <tr key={r.line} className={r.negated ? "pv-ignore-neg" : undefined}>
              <td className="pv-rownum">{r.line}</td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={r.text}>
                {r.negated && <span className="pv-ignore-mark">! </span>}
                <code>{r.text}</code>
                {r.dirOnly && <span className="pv-chip" style={{ marginInlineStart: 6 }}>dir</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// ----------------------------------------------------- codeowners ----

export function CodeownersPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const [testPath, setTestPath] = useState("");
  const info = useMemo(() => parseCodeowners(text), [text]);
  const testRes = useMemo(
    () => (testPath.trim() ? testIgnorePath(info.rules.map((r) => ({ line: r.line, text: r.pattern, negated: false, dirOnly: r.pattern.endsWith("/") })), testPath) : null),
    [info, testPath],
  );
  if (!info.rules.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q
    ? info.rules.filter((r) => `${r.pattern} ${r.owners.join(" ")}`.toLowerCase().includes(q))
    : info.rules;
  const owners = [...new Set(info.rules.flatMap((r) => r.owners))];
  return (
    <TableShell
      note={`${t("preview.coRules", { n: info.rules.length })} · ${t("preview.coOwners", { n: owners.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {owners.length > 0 && (
            <button
              title={t("preview.coCopyOwnersHint")}
              onClick={() => copy(owners.join("\n"))}
            >{copied ? t("preview.copied") : t("preview.coCopyOwners")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <div className="row" style={{ margin: "0 0 6px", flexWrap: "wrap", gap: 6 }}>
        <input
          value={testPath}
          onChange={(e) => setTestPath(e.target.value)}
          placeholder={t("preview.coTestHint")}
          title={t("preview.coTestHint")}
          style={{ width: 220, fontSize: 12 }}
          dir="ltr"
        />
        {testRes && (
          <span className="muted" style={{ fontSize: 12 }} dir="ltr">
            {testRes.rule == null
              ? t("preview.coNoOwner")
              : `✓ ${info.rules.find((r) => r.line === testRes.rule!.line)?.owners.join(" ") ?? ""} · ${t("preview.coMatchLine", { n: testRes.rule.line })}`}
          </span>
        )}
      </div>
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.coPattern")}</th>
            <th>{t("preview.coOwners")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((r) => (
            <tr key={r.line}>
              <td className="pv-rownum">{r.line}</td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={r.pattern}><code>{r.pattern}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{r.owners.join(" ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function BrewPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseBrewfile(text), [text]);
  if (!info.entries.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.type} ${e.name}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.brewPkgs", { n: info.entries.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy(info.entries.map((e) => e.name).join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.brewType")}</th>
            <th>{t("preview.brewName")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((e, i) => (
            <tr key={`${e.type}:${e.name}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.type}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function YarnPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseYarnLock(text), [text]);
  if (!info.entries.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.name} ${e.spec} ${e.version}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.yarnPkgs", { n: info.entries.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.entries.map((e) => e.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.yarnName")}</th>
            <th>{t("preview.yarnSpec")}</th>
            <th>{t("preview.yarnVersion")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((e, i) => (
            <tr key={`${e.name}:${e.spec}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.name}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.spec || <span className="muted">—</span>}</td>
              <td dir="ltr"><code>{e.version || <span className="muted">—</span>}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function GemPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseGemfile(text), [text]);
  if (!info.entries.length && !info.sources.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.name} ${e.spec} ${e.group}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.gemPkgs", { n: info.entries.length })}${info.ruby ? ` · ruby ${info.ruby}` : ""}${info.sources.length ? ` · ${info.sources.length} source${info.sources.length === 1 ? "" : "s"}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.entries.map((e) => e.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.sources.length > 0 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
          {info.sources.map((s) => <span key={s} className="pv-chip" dir="ltr">source {s}</span>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.gemName")}</th>
            <th>{t("preview.gemSpec")}</th>
            <th>{t("preview.gemGroup")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((e, i) => (
            <tr key={`${e.name}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.name}</code></td>
              <td dir="ltr">{e.spec || <span className="muted">—</span>}</td>
              <td dir="ltr">{e.group || <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function GemLockPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseGemfileLock(text), [text]);
  if (!info.entries.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.name} ${e.version}`.toLowerCase().includes(q)) : info.entries;
  const direct = info.entries.filter((e) => e.direct).length;
  return (
    <TableShell
      note={`${t("preview.gemPkgs", { n: info.entries.length })}${direct ? ` · ${t("preview.gemDirect", { n: direct })}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.entries.map((e) => e.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.gemName")}</th>
            <th>{t("preview.gemVersion")}</th>
            <th>{t("preview.gemDirect")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((e, i) => (
            <tr key={`${e.name}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.name}</code>{e.direct && <span className="pv-chip" style={{ marginInlineStart: 6 }}>{t("preview.gemDirectShort")}</span>}</td>
              <td dir="ltr"><code>{e.version}</code></td>
              <td dir="ltr">{e.direct ? "✓" : <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function GraphqlPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseGraphql(text), [text]);
  if (!info.defs.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.defs.filter((d) => `${d.kind} ${d.name}`.toLowerCase().includes(q)) : info.defs;
  return (
    <TableShell
      note={`${t("preview.gqlDefs", { n: info.defs.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.defs.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.defs.map((d) => d.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.defKind")}</th>
            <th>{t("preview.defName")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 1000).map((d, i) => (
            <tr key={`${d.kind}:${d.name}:${d.line}:${i}`}>
              <td className="pv-rownum">{d.line}</td>
              <td dir="ltr"><code>{d.kind}</code></td>
              <td dir="ltr"><code>{d.name}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function ProtoPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseProto(text), [text]);
  if (!info.defs.length && !info.imports.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.defs.filter((d) => `${d.kind} ${d.name}`.toLowerCase().includes(q)) : info.defs;
  return (
    <TableShell
      note={`${t("preview.protoDefs", { n: info.defs.length })}${info.package ? ` · ${info.package}` : ""}${info.syntax ? ` · ${info.syntax}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.defs.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.defs.filter((d) => d.kind !== "rpc").map((d) => d.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.imports.length > 0 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
          {info.imports.map((m) => <span key={m} className="pv-chip" dir="ltr">import {m}</span>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.defKind")}</th>
            <th>{t("preview.defName")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 1000).map((d, i) => (
            <tr key={`${d.kind}:${d.name}:${d.line}:${i}`}>
              <td className="pv-rownum">{d.line}</td>
              <td dir="ltr"><code>{d.kind}</code>{d.depth > 0 ? <span className="muted"> · L{d.depth + 1}</span> : null}</td>
              <td dir="ltr" style={{ paddingInlineStart: 8 + d.depth * 12 }}><code>{d.name}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function GradlePreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedPlugins, copyPlugins] = useCopied();
  const [copiedDeps, copyDeps] = useCopied();
  const info = useMemo(() => parseGradle(text), [text]);
  if (!info.plugins.length && !info.deps.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const plugins = q ? info.plugins.filter((p) => `${p.id} ${p.version}`.toLowerCase().includes(q)) : info.plugins;
  const deps = q ? info.deps.filter((d) => `${d.config} ${d.notation}`.toLowerCase().includes(q)) : info.deps;
  return (
    <TableShell
      note={`${t("preview.gradlePlugins", { n: info.plugins.length })} · ${t("preview.gradleDeps", { n: info.deps.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.plugins.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copyPlugins([...new Set(info.plugins.map((p) => p.id))].join("\n"))}
            >{copiedPlugins ? t("preview.copied") : t("preview.copyPlugins")}</button>
          )}
          {info.deps.length > 0 && (
            <button
              title={t("preview.copyDepsHint")}
              onClick={() => copyDeps([...new Set(info.deps.map((d) => d.notation))].join("\n"))}
            >{copiedDeps ? t("preview.copied") : t("preview.copyDeps")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {plugins.length > 0 && (
        <div style={{ marginBottom: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.gradlePluginsTitle")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 200 }}>
            <table className="pv-table"><tbody>
              {plugins.slice(0, 500).map((p, i) => (
                <tr key={`${p.id}:${p.line}:${i}`}>
                  <td className="pv-rownum">{p.line}</td>
                  <td dir="ltr"><code>{p.id}</code></td>
                  <td dir="ltr">{p.version || <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.gradleConfig")}</th>
            <th>{t("preview.gradleNotation")}</th>
          </tr>
        </thead>
        <tbody>
          {deps.slice(0, 2000).map((d, i) => (
            <tr key={`${d.config}:${d.notation}:${d.line}:${i}`}>
              <td className="pv-rownum">{d.line}</td>
              <td dir="ltr"><code>{d.config}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-all" }}>{d.notation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function ManifestPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseManifest(text), [text]);
  if (!info.entries.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.cmd} ${e.args}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.manifestRules", { n: info.entries.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyPatternsHint")}
              onClick={() => copy(info.entries.map((e) => `${e.cmd} ${e.args}`).join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyPatterns")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.manifestCmd")}</th>
            <th>{t("preview.manifestArgs")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((e, i) => (
            <tr key={`${e.cmd}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.cmd}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.args}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function GoModPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseGoMod(text), [text]);
  if (!info.module && !info.requires.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.requires.filter((r) => `${r.path} ${r.version}`.toLowerCase().includes(q)) : info.requires;
  const direct = info.requires.filter((r) => !r.indirect).length;
  return (
    <TableShell
      note={`${info.module ? `${info.module} · ` : ""}${info.go ? `go ${info.go} · ` : ""}${t("preview.goRequires", { n: info.requires.length })}${direct < info.requires.length ? ` · ${t("preview.goDirect", { n: direct })}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.requires.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.requires.map((r) => r.path))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.directives.length > 0 && (
        <div style={{ marginBottom: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.goDirectives")}</div>
          <div className="pv-table-wrap" style={{ maxHeight: 140 }}>
            <table className="pv-table"><tbody>
              {info.directives.map((d) => (
                <tr key={`${d.kind}:${d.line}`}>
                  <td className="pv-rownum">{d.line}</td>
                  <td dir="ltr"><code>{d.kind}</code></td>
                  <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{d.text}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.goModule")}</th>
            <th>{t("preview.goVersion")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={`${r.path}:${r.line}:${i}`}>
              <td className="pv-rownum">{r.line}</td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-all" }}><code>{r.path}</code>{r.indirect ? null : <span className="pv-chip" style={{ marginInlineStart: 6 }}>{t("preview.goDirectShort")}</span>}</td>
              <td dir="ltr"><code>{r.version || <span className="muted">—</span>}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function HtaccessPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const info = useMemo(() => parseHtaccess(text), [text]);
  if (!info.entries.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.section} ${e.directive} ${e.args}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.htDirectives", { n: info.entries.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.htSection")}</th>
            <th>{t("preview.htDirective")}</th>
            <th>{t("preview.htArgs")}</th>
          </tr>
        </thead>
        <tbody>
          {body.map((e, i) => (
            <tr key={`${e.directive}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr">{e.section ? <code>&lt;{e.section}&gt;</code> : <span className="muted">—</span>}</td>
              <td dir="ltr"><code>{e.directive}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-all" }}>{e.args || <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function TfPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseTerraform(text), [text]);
  if (!info.blocks.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.blocks.filter((b) => `${b.type} ${b.labels.join(" ")}`.toLowerCase().includes(q)) : info.blocks;
  return (
    <TableShell
      note={`${t("preview.tfBlocks", { n: info.blocks.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.blocks.length > 0 && (
            <button
              title={t("preview.copyBlocksHint")}
              onClick={() => copy([...new Set(info.blocks.map((b) => `${b.type}${b.labels.length ? ` "${b.labels.join('" "')}"` : ""}`))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyBlocks")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.defKind")}</th>
            <th>{t("preview.defName")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((b, i) => (
            <tr key={`${b.type}:${b.line}:${i}`}>
              <td className="pv-rownum">{b.line}</td>
              <td dir="ltr"><code>{b.type}</code></td>
              <td dir="ltr">{b.labels.length ? b.labels.map((l) => <code key={l} style={{ marginInlineEnd: 6 }}>"{l}"</code>) : <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function PodPreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parsePodfile(text), [text]);
  if (!info.entries.length && !info.warnings.length && !info.sources.length && !info.platform) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.name} ${e.version} ${e.target}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.podPkgs", { n: info.entries.length })}${info.platform ? ` · ${info.platform}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.entries.map((e) => e.name))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {(info.sources.length > 0 || info.platform) && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4, marginBottom: 6 }}>
          {info.sources.map((s) => <span key={s} className="pv-chip" dir="ltr">source {s}</span>)}
          {info.platform && <span className="pv-chip" dir="ltr">platform {info.platform}</span>}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.podName")}</th>
            <th>{t("preview.podVersion")}</th>
            <th>{t("preview.podTarget")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((e, i) => (
            <tr key={`${e.name}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.name}</code></td>
              <td dir="ltr">{e.version || <span className="muted">—</span>}</td>
              <td dir="ltr">{e.target || <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

export function CmakePreview({ text }: { text: string }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copied, copy] = useCopied();
  const info = useMemo(() => parseCmake(text), [text]);
  if (!info.entries.length && !info.warnings.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? info.entries.filter((e) => `${e.cmd} ${e.args}`.toLowerCase().includes(q)) : info.entries;
  return (
    <TableShell
      note={`${t("preview.cmakeCmds", { n: info.entries.length })}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.entries.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copy([...new Set(info.entries.map((e) => e.cmd))].join("\n"))}
            >{copied ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.cmakeCmd")}</th>
            <th>{t("preview.cmakeArgs")}</th>
          </tr>
        </thead>
        <tbody>
          {body.slice(0, 2000).map((e, i) => (
            <tr key={`${e.cmd}:${e.line}:${i}`}>
              <td className="pv-rownum">{e.line}</td>
              <td dir="ltr"><code>{e.cmd}</code></td>
              <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{e.args || <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// ------------------------------------------------------ requirements ----

export function RequirementsPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [copiedNames, copyNames] = useCopied();
  const [copiedInstall, copyInstall] = useCopied();
  const info = useMemo(() => parseRequirements(text), [text]);
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.reqs.length && !info.directives.length) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>{t("preview.reqNoReqs")}</strong></div>
        <div className="muted">{t("preview.reqNoReqsHint")}</div>
      </div>
    );
  }
  const q = filter.trim().toLowerCase();
  const body = q
    ? info.reqs.filter((r) => `${r.name} ${r.spec}`.toLowerCase().includes(q))
    : info.reqs;
  const pinned = info.reqs.filter((r) => /==/.test(r.spec)).length;
  const hasMarkers = info.reqs.some((r) => r.marker);
  return (
    <TableShell
      note={`${t("preview.reqPkgs", { n: info.reqs.length })} · ${t("preview.reqPinned", { n: pinned })}${info.directives.length ? ` · ${t("preview.reqIncludes", { n: info.directives.length })}` : ""}${info.warnings.length ? ` · ⚠ ${info.warnings.length}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          {info.reqs.length > 0 && (
            <button
              title={t("preview.copyNamesHint")}
              onClick={() => copyNames(info.reqs.map((r) => r.name).join("\n"))}
            >{copiedNames ? t("preview.copied") : t("preview.copyNames")}</button>
          )}
          {info.reqs.length > 0 && (
            <button
              title={t("preview.copyInstallHint")}
              onClick={() => {
                const out = requirementsInstallCmd(text);
                if (out == null) onError?.(t("preview.reqNoReqs"));
                else copyInstall(out);
              }}
            >{copiedInstall ? t("preview.copied") : t("preview.copyInstall")}</button>
          )}
        </>
      }
    >
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: "0 0 6px", padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum">#</th>
            <th>{t("preview.reqPackage")}</th>
            <th>{t("preview.reqSpec")}</th>
            {hasMarkers && <th>{t("preview.reqMarker")}</th>}
          </tr>
        </thead>
        <tbody>
          {body.map((r) => (
            <tr key={`${r.name}:${r.line}`}>
              <td className="pv-rownum">{r.line}</td>
              <td dir="ltr"><code>{r.name}</code>{r.extras ? <span className="pv-chip" style={{ marginInlineStart: 6 }}>{r.extras}</span> : null}</td>
              <td dir="ltr">{r.spec || <span className="muted">—</span>}</td>
              {hasMarkers && <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{r.marker || <span className="muted">—</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {info.directives.length > 0 && (
        <div style={{ marginTop: 6 }}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.reqIncludesTitle")}</div>
          <table className="pv-table"><tbody>
            {info.directives.map((d) => (
              <tr key={d.line}>
                <td className="pv-rownum">{d.line}</td>
                <td dir="ltr">{d.text}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
      )}
    </TableShell>
  );
}

// -------------------------------------------------------------- image ----

export function ImagePreview({ path, nonce }: { path: string; nonce: number }) {
  const { t } = useT();
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [fit, setFit] = useState(true);
  const [openErr, setOpenErr] = useState("");
  const src = useMemo(() => {
    try {
      const base = convertFileSrc(path);
      return `${base}${base.includes("?") ? "&" : "?"}v=${nonce}`;
    } catch {
      return "";
    }
  }, [path, nonce]);
  useEffect(() => {
    setDims(null);
  }, [src]);
  if (!src) return <div className="muted" style={{ padding: 16 }}>{path}</div>;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 12px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }} dir="ltr">
          {path.split("/").pop() ?? path}{dims ? ` · ${t("preview.imgSize", { w: dims.w, h: dims.h })}` : ""}{openErr ? ` · ⚠ ${openErr}` : ""}
        </span>
        <span style={{ flex: 1 }} />
        <button title={t("preview.openExternal")} onClick={() => { void api.openPath(path).catch((e: unknown) => setOpenErr(String((e as Error)?.message ?? e))); }} style={{ fontSize: 12 }}>
          {t("preview.openExternal")}
        </button>
        <button title={t("preview.imgZoomHint")} onClick={() => setFit((v) => !v)} style={{ fontSize: 12 }}>
          {fit ? t("preview.imgActual") : t("preview.imgFit")}
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, background: "#fff" }}>
        <img
          key={`${path}:${nonce}`}
          src={src}
          alt={path}
          style={fit ? { maxWidth: "100%", maxHeight: "100%", objectFit: "contain" } : undefined}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth) setDims({ w: el.naturalWidth, h: el.naturalHeight });
          }}
        />
      </div>
    </div>
  );
}

// -------------------------------------------------------------- Robot ----

// Small building blocks for the Robot overview: arg chips, expandable docs,
// step-count badges and per-row copy buttons. Kept local — only used here.
function RobotArgChip({ arg, doc }: { arg: string; doc?: { type: string; desc: string } }) {
  const eq = arg.indexOf("=");
  const name = eq === -1 ? arg : arg.slice(0, eq);
  const def = eq === -1 ? "" : arg.slice(eq + 1);
  const title = doc
    ? `${name}${doc.type ? ` (${doc.type})` : ""}${doc.desc ? `: ${doc.desc}` : ""}${def !== "" ? ` — default ${def}` : ""}`
    : arg;
  return (
    <code className="pv-rf-arg" dir="ltr" title={title}>
      {name}
      {def !== "" && <span className="pv-rf-argdef">={def}</span>}
    </code>
  );
}

/** Per-argument reference parsed out of `[Documentation]` (`name (type): desc`). */
function RobotArgDocs({ argDocs }: { argDocs: { name: string; type: string; desc: string }[] }) {
  if (!argDocs.length) return null;
  return (
    <div className="pv-rf-argdocs">
      {argDocs.map((a) => (
        <div key={a.name} className="pv-rf-argdoc" dir="auto">
          <code className="pv-rf-argdocname" dir="ltr" title={a.desc || a.name}>{a.name}</code>
          {!!a.type && <span className="pv-chip pv-rf-argdoctype" dir="ltr">{a.type}</span>}
          {!!a.desc && <span className="pv-rf-argdocdesc" title={a.desc}>{a.desc}</span>}
        </div>
      ))}
    </div>
  );
}

/** Normalize `${alert_title}` / `@{X}` → `alert_title` / `X` for doc lookups. */
function robotVarInner(name: string): string {
  const m = /^\s*[$@&%]\{([^}]*)\}\s*$/.exec(name);
  return m ? (m[1] ?? name) : name;
}

/** Split a recorded call (`Kw  arg  k=v`) into keyword + highlighted args. */
function RobotCallText({ text }: { text: string }) {
  const parts = text.split(/  +/).filter(Boolean);
  const [kw, ...args] = parts;
  const isCtrl = !!kw && /^(IF|ELSE IF|ELSE|END|FOR|WHILE|TRY|EXCEPT|FINALLY|GROUP|BREAK|CONTINUE|RETURN|VAR)$/i.test(kw);
  return (
    <span className="pv-rf-callbody">
      <span className={isCtrl ? "pv-rf-callkw ctrl" : "pv-rf-callkw"}>{kw}</span>
      {args.map((a, i) => {
        const eq = a.indexOf("=");
        if (eq > 0 && /^[A-Za-z_]/.test(a)) {
          return (
            <span key={i} className="pv-rf-callarg">
              <span className="muted">{a.slice(0, eq)}=</span>
              {a.slice(eq + 1)}
            </span>
          );
        }
        return <span key={i} className="pv-rf-callarg">{a}</span>;
      })}
    </span>
  );
}

function RobotDoc({ doc, docName, docType, docModule, docDescription, itemName }: { doc: string; docName?: string; docType?: string; docModule?: string; docDescription?: string; itemName?: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const type = (docType ?? "").trim();
  const name = (docName ?? "").trim();
  const mod = (docModule ?? "").trim();
  const desc = (docDescription ?? "").trim();
  const summary = (doc ?? "").trim();
  if (!summary && !desc && !type && !name && !mod) return null;
  const showName = !!name && name.toLowerCase() !== (itemName ?? "").trim().toLowerCase();
  const LONG = 140;
  const descLong = desc.length > LONG;
  const shownDesc = open || !descLong ? desc : `${desc.slice(0, LONG)}…`;
  const sumLong = summary.length > LONG;
  const shownSum = open || !sumLong ? summary : `${summary.slice(0, LONG)}…`;
  const isLong = descLong || sumLong;
  const fullTitle = [name ? `Name: ${name}` : "", mod ? `Module: ${mod}` : "", type ? `Type: ${type}` : "", desc || summary].filter(Boolean).join("\n");
  return (
    <div className="pv-rf-docwrap" dir="auto" title={fullTitle}>
      {(!!type || !!mod) && (
        <div className="pv-rf-badges" dir="ltr">
          {!!type && (
            <span className="pv-chip pv-rf-doctype" data-tone={docTypeTone(type)} title={`Type: ${type}`}>
              {type}
            </span>
          )}
          {!!mod && (
            <span className="pv-chip pv-rf-module" title={`Module: ${mod}`}>
              {mod}
            </span>
          )}
        </div>
      )}
      {showName && (
        <div className="pv-rf-docname" dir="auto">
          <span className="muted">Name: </span>
          <b dir="auto">{name}</b>
        </div>
      )}
      {!!shownDesc && (
        <div className="pv-rf-docdesc" dir="auto">
          {shownDesc}
        </div>
      )}
      {!!shownSum && shownSum !== shownDesc && (
        <div className="pv-rf-doc" dir="auto">
          {shownSum}
        </div>
      )}
      {isLong && (
        <button className="pv-linklike pv-rf-more" onClick={() => setOpen((v) => !v)}>
          {open ? t("preview.robotShowLess") : t("preview.robotShowMore")}
        </button>
      )}
    </div>
  );
}

/** Color-code a structured `Type:` value by keyword layer. */
function docTypeTone(type: string): string {
  const s = String(type ?? "").toLowerCase();
  if (!s) return "default";
  if (s.includes("generic")) return "generic";
  if (s.includes("module")) return "module";
  if (s.includes("api-action") || (s.includes("api") && s.includes("action"))) return "api-action";
  if (s.includes("single-action")) return "single";
  if (s.includes("provision")) return "provision";
  if (s.includes("db")) return "db";
  if (s.includes("page")) return "page";
  return "default";
}

function robotCallKeyword(callText: string): string {
  const parts = String(callText ?? "").split(/  +/).map((s) => s.trim()).filter(Boolean);
  if (parts.length) return parts[0] ?? "";
  return String(callText ?? "").trim().split(/\s+/)[0] ?? "";
}

function isRobotControlKw(name: string): boolean {
  return /^(IF|ELSE IF|ELSE|END|FOR|WHILE|TRY|EXCEPT|FINALLY|GROUP|BREAK|CONTINUE|RETURN|VAR)$/i.test(String(name ?? "").trim());
}

type RobotStepEntry = { text: string; line: number };
type RobotKwLookup = Map<string, { name: string; line: number; steps: number; stepPreview: RobotStepEntry[] }>;

function RobotStepNode({ call, lookup, depth, visited, onGoto, onGotoKeyword }: {
  call: RobotStepEntry;
  lookup: RobotKwLookup;
  depth: number;
  visited: string[];
  onGoto?: (line: number) => void;
  onGotoKeyword?: (name: string) => void;
}) {
  const { t } = useT();
  const [expanded, setExpanded] = useState(false);
  const kw = robotCallKeyword(call.text);
  const key = kw.toLowerCase();
  const target = !isRobotControlKw(kw) && key ? lookup.get(key) : undefined;
  const cyclic = !!key && visited.includes(key);
  const canExpand = !!target && !cyclic && depth < 4;
  const idx = `${call.line}`;
  return (
    <div className="pv-rf-node" data-depth={depth}>
      <span className={`pv-rf-call${canExpand ? " is-kw" : ""}${expanded && canExpand ? " is-open" : ""}`}>
        {canExpand ? (
          <button
            className="pv-rf-expander"
            title={expanded ? t("preview.robotCollapse") : t("preview.robotExpand", { n: kw })}
            aria-label={expanded ? t("preview.robotCollapse") : t("preview.robotExpand", { n: kw })}
            aria-expanded={expanded}
            onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
          >{expanded ? "▾" : "▸"}</button>
        ) : (
          <span className="pv-rf-expander spacer" aria-hidden> </span>
        )}
        <button
          className="pv-rf-callmain"
          title={`${call.text} — ${t("preview.robotGotoLine", { n: call.line })}`}
          onClick={() => onGoto?.(call.line)}
        >
          <span className="pv-rf-callline">{idx}</span>
          <RobotCallText text={call.text} />
        </button>
        {!!kw && onGotoKeyword && (
          <button
            className="pv-rf-callgo"
            title={`${t("preview.robotGoToDef", { n: kw })} — ${t("preview.robotGotoLine", { n: call.line })}`}
            aria-label={t("preview.robotGoToDef", { n: kw })}
            onClick={(e) => { e.stopPropagation(); onGotoKeyword(kw); }}
          >⤴</button>
        )}
      </span>
      {expanded && canExpand && target && (
        <div className="pv-rf-subcalls" dir="ltr">
          <div className="pv-rf-subhead">
            <button className="pv-linklike pv-rf-subname" onClick={() => onGoto?.(target.line)} title={t("preview.robotGotoLine", { n: target.line })}>
              {target.name}
            </button>
            <span className="pv-chip pv-rf-subcount" title={t("preview.robotColSteps")}>
              {target.steps} {target.steps === 1 ? t("preview.robotStepOne") : t("preview.robotStepsMany")}
            </span>
            <button className="pv-linklike pv-rf-subhide" onClick={() => setExpanded(false)} title={t("preview.robotCollapse")}>
              {t("preview.robotHideCalls")}
            </button>
          </div>
          <RobotStepList
            calls={target.stepPreview}
            total={target.steps}
            lookup={lookup}
            depth={depth + 1}
            visited={[...visited, key]}
            onGoto={onGoto}
            onGotoKeyword={onGotoKeyword}
          />
        </div>
      )}
    </div>
  );
}

function RobotStepList({ calls, total, lookup, depth, visited, onGoto, onGotoKeyword }: {
  calls: RobotStepEntry[];
  total: number;
  lookup: RobotKwLookup;
  depth: number;
  visited: string[];
  onGoto?: (line: number) => void;
  onGotoKeyword?: (name: string) => void;
}) {
  const { t } = useT();
  if (!calls.length) return <span className="muted">—</span>;
  return (
    <span className="pv-rf-calls" dir="ltr" data-depth={depth}>
      {calls.map((c, i) => (
        <RobotStepNode
          key={`${c.line}:${i}:${depth}`}
          call={c}
          lookup={lookup}
          depth={depth}
          visited={visited}
          onGoto={onGoto}
          onGotoKeyword={onGotoKeyword}
        />
      ))}
      {total > calls.length && (
        <span className="muted pv-rf-more-steps" dir="ltr">
          +{total - calls.length} {t("preview.robotMoreSteps")}
        </span>
      )}
    </span>
  );
}

function RobotSteps({ steps, preview, lookup, parentName, onGoto, onGotoKeyword }: {
  steps: number;
  preview: { text: string; line: number }[];
  lookup?: RobotKwLookup;
  parentName?: string;
  onGoto?: (line: number) => void;
  onGotoKeyword?: (name: string) => void;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  if (!steps) return <span className="muted">—</span>;
  const map: RobotKwLookup = lookup ?? new Map();
  const visited = parentName ? [parentName.toLowerCase()] : [];
  return (
    <span className="pv-rf-steps">
      <span className="pv-rf-stepshead" dir="ltr">
        <span className="pv-chip" dir="ltr" title={t("preview.robotColSteps")}>
          {steps} {steps === 1 ? t("preview.robotStepOne") : t("preview.robotStepsMany")}
        </span>
        {!!preview.length && (
          <button
            className={`pv-linklike pv-rf-more${open ? " is-open" : ""}`}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            title={open ? t("preview.robotCollapseSteps") : t("preview.robotExpandSteps")}
          >
            {open ? `▾ ${t("preview.robotHideCalls")}` : `▸ ${t("preview.robotShowCalls")}`}
          </button>
        )}
      </span>
      {open && !!preview.length && (
        <RobotStepList
          calls={preview}
          total={steps}
          lookup={map}
          depth={0}
          visited={visited}
          onGoto={onGoto}
          onGotoKeyword={onGotoKeyword}
        />
      )}
    </span>
  );
}

function RobotCopyBtn({ text, title }: { text: string; title: string }) {
  const { t } = useT();
  const [ok, setOk] = useState(false);
  return (
    <button
      className="pv-rf-copy"
      title={title}
      aria-label={title}
      onClick={(e) => {
        e.stopPropagation();
        try {
          void navigator.clipboard?.writeText(text).then(
            () => {
              setOk(true);
              setTimeout(() => setOk(false), 1200);
            },
            () => {},
          );
        } catch { /* clipboard unavailable */ }
      }}
    >{ok ? t("preview.copied") : "⧉"}</button>
  );
}

function RobotMeta({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="pv-rf-meta" dir="ltr">
      <span className="muted">{label}: </span>
      <code title={value}>{value}</code>
    </div>
  );
}

function RobotCollapsibleRow({ name, line, defaultOpen, onGoto, title, trailing, children }: {
  name: string;
  line: number;
  defaultOpen?: boolean;
  onGoto: (line: number) => void;
  title: string;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useT();
  const [collapsed, setCollapsed] = useState(!defaultOpen);
  return (
    <>
      <div className="pv-rf-titlerow">
        <button
          className={`pv-rf-fold${collapsed ? " is-collapsed" : ""}`}
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? t("preview.robotExpandSection", { n: name }) : t("preview.robotCollapseSection", { n: name })}
          aria-label={collapsed ? t("preview.robotExpandSection", { n: name }) : t("preview.robotCollapseSection", { n: name })}
          aria-expanded={!collapsed}
        >{collapsed ? "▸" : "▾"}</button>
        <button className="pv-linklike pv-rf-name" onClick={() => onGoto(line)} title={title}>{name}</button>
        {trailing}
      </div>
      {!collapsed && <>{children}</>}
      {collapsed && (
        <button className="pv-linklike pv-rf-collapsedhint" onClick={() => setCollapsed(false)} title={t("preview.robotExpandSection", { n: name })}>
          {t("preview.robotCollapsedHint")}
        </button>
      )}
    </>
  );
}

export function RobotPreview({ text, path, onGotoLine, onRunTest, onError, onOpenFile, onFindUsages }: {
  text: string;
  path: string;
  onGotoLine?: (line: number) => void;
  onRunTest?: (name: string) => void;
  onError?: (msg: string) => void;
  onOpenFile?: (absPath: string, line?: number) => void;
  onFindUsages?: (name: string) => void;
}) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [wrap, setWrap] = useState(false);
  const [tab, setTab] = useState<"all" | "tests" | "keywords" | "variables" | "imports">("all");
  const [copiedTests, copyTests] = useCopied();
  const [copiedKws, copyKws] = useCopied();
  const info = useMemo(() => parseRobotOverview(text ?? ""), [text]);
  const base = (path ?? "").replace(/\\/g, "/").split("/").pop() ?? path;
  const ext = (() => { const i = base.lastIndexOf("."); return i > 0 ? base.slice(i + 1).toLowerCase() : ""; })();
  const wrapCls = wrap ? " wrap" : "";
  const q = filter.trim().toLowerCase();
  const matchQ = (s: string) => !q || s.toLowerCase().includes(q);
  const tests = info.tests.filter((x) => (tab === "all" || tab === "tests") && matchQ(`${x.name} ${x.tags.join(" ")} ${x.doc} ${x.docName ?? ""} ${x.docType ?? ""} ${(x as any).docModule ?? ""} ${x.docDescription ?? ""}`));
  const keywords = info.keywords.filter((x) => (tab === "all" || tab === "keywords") && matchQ(`${x.name} ${x.args.join(" ")} ${x.doc} ${x.docName ?? ""} ${x.docType ?? ""} ${(x as any).docModule ?? ""} ${x.docDescription ?? ""} ${x.argDocs.map((a) => `${a.name} ${a.type} ${a.desc}`).join(" ")}`));
  const variables = info.variables.filter((x) => (tab === "all" || tab === "variables") && matchQ(`${x.name} ${x.value}`));
  const imports = info.imports.filter((x) => (tab === "all" || tab === "imports") && matchQ(`${x.kind} ${x.path}`));
  const kwLookup = useMemo<RobotKwLookup>(() => {
    const m: RobotKwLookup = new Map();
    for (const k of info.keywords) {
      const key = k.name.toLowerCase();
      if (!m.has(key)) m.set(key, { name: k.name, line: k.line, steps: k.steps, stepPreview: k.stepPreview });
    }
    return m;
  }, [info.keywords]);
  const total = info.tests.length + info.keywords.length + info.variables.length + info.imports.length;
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const goto = (line: number) => {
    if (onGotoLine) onGotoLine(line);
    else onError?.(t("preview.robotNoGoto"));
  };
  const gotoKeyword = (name: string) => {
    const clean = String(name ?? "").trim();
    if (!clean) return;
    if (/^(IF|ELSE IF|ELSE|END|FOR|WHILE|TRY|EXCEPT|FINALLY|GROUP|BREAK|CONTINUE|RETURN|VAR)$/i.test(clean)) {
      onError?.(t("preview.robotKeywordBuiltin", { n: clean }));
      return;
    }
    const foundKw = info.keywords.find((k) => k.name.toLowerCase() === clean.toLowerCase());
    if (foundKw) {
      goto(foundKw.line);
      return;
    }
    const foundTest = info.tests.find((x) => x.name.toLowerCase() === clean.toLowerCase());
    if (foundTest) {
      goto(foundTest.line);
      return;
    }
    onError?.(t("preview.robotKeywordNotFound", { n: clean }));
  };
  const doFindUsages = (name: string) => {
    const clean = String(name ?? "").trim();
    if (!clean) return;
    if (onFindUsages) onFindUsages(clean);
    else onError?.(t("preview.robotNoGoto"));
  };
  const openImport = (importPath: string) => {
    const p = String(importPath ?? "").trim();
    if (!p) {
      onError?.(t("preview.robotImportNotFound", { n: importPath ?? "" }));
      return;
    }
    void api.resolveImportFile(path, p).then(
      (resolved) => {
        if (!resolved) {
          onError?.(t("preview.robotImportNotFound", { n: p }));
          return;
        }
        if (onOpenFile) onOpenFile(resolved, 1);
        else onError?.(t("preview.robotNoGoto"));
      },
      (e: unknown) => onError?.(String((e as Error)?.message ?? e) || t("preview.robotImportNotFound", { n: p })),
    );
  };
  const tabDefs = [
    { id: "all" as const, label: t("preview.robotAll"), n: total },
    { id: "tests" as const, label: t("preview.robotTests"), n: info.tests.length },
    { id: "keywords" as const, label: t("preview.robotKeywords"), n: info.keywords.length },
    { id: "variables" as const, label: t("preview.robotVariables"), n: info.variables.length },
    { id: "imports" as const, label: t("preview.robotImports"), n: info.imports.length },
  ];
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="pv-rf-head">
        <div className="pv-filehead" title={path}>
          <span className="pv-fileicon" aria-hidden>▦</span>
          <strong className="pv-filename" dir="ltr" title={path}>{base}</strong>
          {ext ? <span className="pv-ext" dir="ltr">.{ext}</span> : null}
          <span className="pv-filepath muted" dir="ltr">{path}</span>
        </div>
        <div className="pv-rf-titlerow2">
          <span className="muted" dir="ltr">{t("preview.robotLines", { n: info.totalLines })}</span>
          <span style={{ flex: 1 }} />
          <label className="pv-wrap-toggle" style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("preview.wrap")}
          </label>
          <input className="pv-rf-filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} />
        </div>
        <div className="pv-rf-toolbar">
          <span className="seg" role="group" aria-label={base}>
            {tabDefs.map((d) => (
              <button key={d.id} className={tab === d.id ? "on" : ""} onClick={() => setTab(d.id)} title={`${d.label} (${d.n})`}>
                {d.label} <span className="pv-rf-tabcount">{d.n}</span>
              </button>
            ))}
          </span>
          <span style={{ flex: 1 }} />
          {info.tests.length > 0 && (
            <button
              title={t("preview.robotCopyTestsHint")}
              onClick={() => copyTests(info.tests.map((x) => x.name).join("\n"))}
            >{copiedTests ? t("preview.copied") : t("preview.robotCopyTests")}</button>
          )}
          {info.keywords.length > 0 && (
            <button
              title={t("preview.robotCopyKeywordsHint")}
              onClick={() => copyKws(info.keywords.map((x) => (x.args.length ? `${x.name}    ${x.args.join("    ")}` : x.name)).join("\n"))}
            >{copiedKws ? t("preview.copied") : t("preview.robotCopyKeywords")}</button>
          )}
        </div>
      </div>
      {!tests.length && !keywords.length && !variables.length && !imports.length && (
        <div className="results-missing" style={{ margin: 0 }}>
          <div><strong>{q ? t("preview.noMatches") : t("preview.robotEmpty")}</strong></div>
          <div className="muted">{q ? t("preview.robotEmptyHintFilter") : t("preview.robotEmptyHint")}</div>
        </div>
      )}
      {(tab === "all" || tab === "imports") && imports.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.robotImports")} ({imports.length})</div>
          <div className={`pv-table-wrap pv-rf-grow${wrapCls}`}>
            <table className="pv-table">
              <thead>
                <tr>
                  <th className="pv-rownum">{t("preview.robotColLine")}</th>
                  <th>{t("preview.robotColKind")}</th>
                  <th>{t("preview.robotColPath")}</th>
                  <th>{t("preview.robotColActions")}</th>
                </tr>
              </thead>
              <tbody>
                {imports.slice(0, 300).map((m) => (
                  <tr key={`${m.kind}:${m.path}:${m.line}`}>
                    <td className="pv-rownum">
                      <button className="pv-linklike" onClick={() => goto(m.line)} title={t("preview.robotGotoLine", { n: m.line })}>{m.line}</button>
                    </td>
                    <td dir="ltr"><span className="pv-chip">{m.kind}</span></td>
                    <td dir="ltr" title={m.raw}>
                      <button className="pv-linklike pv-rf-importlink" onClick={() => openImport(m.path)} title={t("preview.robotOpenImportHint", { n: m.path })}>
                        <code>{m.path}</code>
                      </button>
                    </td>
                    <td dir="ltr">
                      <div className="pv-rf-actions">
                        <button className="pv-rf-actbtn" onClick={() => goto(m.line)} title={t("preview.robotGotoLine", { n: m.line })}>⌖</button>
                        <button className="pv-rf-actbtn" onClick={() => openImport(m.path)} title={t("preview.robotOpenImportHint", { n: m.path })}>↗</button>
                        <RobotCopyBtn text={m.path} title={t("preview.robotCopyPath")} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {(tab === "all" || tab === "tests") && tests.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.robotTests")} ({tests.length})</div>
          <div className={`pv-table-wrap pv-rf-grow${wrapCls}`}>
            <table className="pv-table pv-robot-table">
              <thead>
                <tr>
                  <th className="pv-rownum">{t("preview.robotColLine")}</th>
                  <th>{t("preview.robotColTest")}</th>
                  <th className="pv-rf-stepscol">{t("preview.robotColSteps")}</th>
                  {onRunTest && <th>{t("preview.robotColRun")}</th>}
                </tr>
              </thead>
              <tbody>
                {tests.slice(0, 500).map((x) => (
                  <tr key={`${x.name}:${x.line}`}>
                    <td className="pv-rownum">
                      <button className="pv-linklike" onClick={() => goto(x.line)} title={t("preview.robotGotoLine", { n: x.line })}>{x.line}</button>
                    </td>
                    <td dir="auto" className="pv-rf-main">
                      <RobotCollapsibleRow name={x.name} line={x.line} defaultOpen onGoto={goto} title={(x as any).docDescription || x.doc || x.name} trailing={<RobotCopyBtn text={x.name} title={t("preview.robotCopyTestName")} />}>
                      <div className="pv-rf-actions" dir="ltr">
                        <button className="pv-rf-actbtn" onClick={() => goto(x.line)} title={t("preview.robotGotoLine", { n: x.line })}>⌖ {t("preview.robotGoTo")}</button>
                        <button className="pv-rf-actbtn" onClick={() => doFindUsages(x.name)} title={t("preview.robotFindUsagesHint", { n: x.name })}>≋ {t("preview.robotFindUsages")}</button>
                      </div>
                      {!!x.tags.length && (
                        <div className="pv-rf-tags">
                          {x.tags.map((tag) => <span key={tag} className="pv-chip" dir="ltr">{tag}</span>)}
                        </div>
                      )}
                      <RobotDoc doc={x.doc} docName={(x as any).docName} docType={(x as any).docType} docModule={(x as any).docModule} docDescription={(x as any).docDescription} itemName={x.name} />
                      {(x.setup || x.teardown || x.timeout || x.template) && (
                        <div className="pv-rf-metalist">
                          <RobotMeta label={t("preview.robotSetup")} value={x.setup} />
                          <RobotMeta label={t("preview.robotTeardown")} value={x.teardown} />
                          <RobotMeta label={t("preview.robotTimeout")} value={x.timeout} />
                          <RobotMeta label={t("preview.robotTemplate")} value={x.template} />
                        </div>
                      )}
                      </RobotCollapsibleRow>
                    </td>
                    <td dir="ltr" className="pv-rf-stepscol"><RobotSteps steps={x.steps} preview={x.stepPreview} lookup={kwLookup} parentName={x.name} onGoto={goto} onGotoKeyword={gotoKeyword} /></td>
                    {onRunTest && (
                      <td>
                        <button onClick={() => onRunTest(x.name)} title={t("preview.robotRunTest", { n: x.name })} style={{ fontSize: 11 }}>▶</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {(tab === "all" || tab === "keywords") && keywords.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.robotKeywords")} ({keywords.length})</div>
          <div className={`pv-table-wrap pv-rf-grow${wrapCls}`}>
            <table className="pv-table pv-robot-table">
              <thead>
                <tr>
                  <th className="pv-rownum">{t("preview.robotColLine")}</th>
                  <th>{t("preview.robotColKeyword")}</th>
                  <th className="pv-rf-stepscol">{t("preview.robotColSteps")}</th>
                </tr>
              </thead>
              <tbody>
                {keywords.slice(0, 500).map((x) => {
                  const call = x.args.length ? `${x.name}    ${x.args.join("    ")}` : x.name;
                  const docByArg = new Map(x.argDocs.map((a) => [a.name.toLowerCase(), a]));
                  const orderedDocs = [
                    ...x.args
                      .map((a) => docByArg.get(robotVarInner(a.split("=")[0] ?? "").toLowerCase()))
                      .filter((d): d is { name: string; type: string; desc: string } => !!d),
                    ...x.argDocs.filter((a) => !x.args.some((arg) => robotVarInner(arg.split("=")[0] ?? "").toLowerCase() === a.name.toLowerCase())),
                  ];
                  return (
                    <tr key={`${x.name}:${x.line}`}>
                      <td className="pv-rownum">
                        <button className="pv-linklike" onClick={() => goto(x.line)} title={t("preview.robotGotoLine", { n: x.line })}>{x.line}</button>
                      </td>
                      <td dir="auto" className="pv-rf-main">
                        <RobotCollapsibleRow name={x.name} line={x.line} defaultOpen onGoto={goto} title={(x as any).docDescription || x.doc || x.name} trailing={<RobotCopyBtn text={call} title={t("preview.robotCopyCall")} />}>
                        <div className="pv-rf-actions" dir="ltr">
                          <button className="pv-rf-actbtn" onClick={() => goto(x.line)} title={t("preview.robotGotoLine", { n: x.line })}>⌖ {t("preview.robotGoTo")}</button>
                          <button className="pv-rf-actbtn" onClick={() => doFindUsages(x.name)} title={t("preview.robotFindUsagesHint", { n: x.name })}>≋ {t("preview.robotFindUsages")}</button>
                        </div>
                        {!!x.tags.length && (
                          <div className="pv-rf-tags">
                            {x.tags.map((tag) => <span key={tag} className="pv-chip" dir="ltr">{tag}</span>)}
                          </div>
                        )}
                        {!!x.args.length && (
                          <div className="pv-rf-args" dir="ltr" title={x.args.join("    ")}>
                            <span className="muted pv-rf-argslabel">{t("preview.robotArgs")}:</span>
                            {x.args.map((a, i) => {
                              const inner = robotVarInner(a.split("=")[0] ?? "");
                              return <RobotArgChip key={`${a}:${i}`} arg={a} doc={docByArg.get(inner.toLowerCase())} />;
                            })}
                          </div>
                        )}
                        <RobotDoc doc={x.doc} docName={(x as any).docName} docType={(x as any).docType} docModule={(x as any).docModule} docDescription={(x as any).docDescription} itemName={x.name} />
                        {!!orderedDocs.length && <RobotArgDocs argDocs={orderedDocs} />}
                        {!!x.timeout && (
                          <div className="pv-rf-metalist">
                            <RobotMeta label={t("preview.robotTimeout")} value={x.timeout} />
                          </div>
                        )}
                        </RobotCollapsibleRow>
                      </td>
                      <td dir="ltr" className="pv-rf-stepscol"><RobotSteps steps={x.steps} preview={x.stepPreview} lookup={kwLookup} parentName={x.name} onGoto={goto} onGotoKeyword={gotoKeyword} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {(tab === "all" || tab === "variables") && variables.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>{t("preview.robotVariables")} ({variables.length})</div>
          <div className={`pv-table-wrap pv-rf-grow${wrapCls}`}>
            <table className="pv-table">
              <thead>
                <tr>
                  <th className="pv-rownum">{t("preview.robotColLine")}</th>
                  <th>{t("preview.robotColName")}</th>
                  <th>{t("preview.robotColValue")}</th>
                </tr>
              </thead>
              <tbody>
                {variables.slice(0, 500).map((v) => (
                  <tr key={`${v.name}:${v.line}`}>
                    <td className="pv-rownum">
                      <button className="pv-linklike" onClick={() => goto(v.line)} title={t("preview.robotGotoLine", { n: v.line })}>{v.line}</button>
                    </td>
                    <td dir="ltr"><code>{v.name}</code></td>
                    <td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }} title={v.value}>{v.value || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------- unsupported ----

export function UnsupportedPreview({ path, note, onError }: { path: string; note?: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const base = baseNameOf(path);
  const ext = extOf(path);
  return (
    <div className="pv-unsupported" style={{ margin: 16 }}>
      <div className="pv-filehead" title={path}>
        <span className="pv-fileicon" aria-hidden>▦</span>
        <strong className="pv-filename" dir="ltr">{base || path}</strong>
        {ext ? <span className="pv-ext" dir="ltr">.{ext}</span> : null}
      </div>
      <div className="pv-unsupported-title">{t("preview.unsupported", { ext })}</div>
      <div className="muted pv-unsupported-hint">{note ?? t("preview.unsupportedHint")}</div>
      <div className="pv-filepath muted" dir="ltr" title={path}>{path}</div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="primary" onClick={() => { void api.openPath(path).catch((e: any) => onError?.(String(e?.message ?? e))); }}>{t("preview.openExternal")}</button>
      </div>
    </div>
  );
}
