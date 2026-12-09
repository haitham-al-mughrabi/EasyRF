// Rich file previews: CSV tables, pretty JSON/JSONL/XML/YAML, XLSX sheets,
// DOCX documents, Dockerfile/shell outlines, Markdown documents, images,
// and a graceful fallback for formats with no in-app renderer.
// Binary formats (xlsx/docx) are read as base64 and unzipped in-memory —
import { useEffect, useMemo, useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { api } from "./api";
import { useT } from "./i18n";
import { unzipEntries } from "./zip";
import {
  parseCsv,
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
  xmlToJson,
  parseJsonLines,
  parseJsonc,
  classifyLogLine,
  parseRequirements,
  parseOpenApi,
  parseIgnorePatterns,
  parseDiffStat,
  parseYamlOverview,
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
  parseMdFrontmatter,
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

function TableShell({ note, toggle, children }: {
  note: string;
  toggle?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{note}</span>
        <span style={{ flex: 1 }} />
        {toggle}
      </div>
      <div className="pv-table-wrap">{children}</div>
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
  const table = useMemo(() => parseCsv(text), [text]);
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
      note={`${table.rows.length} × ${cols}${table.truncated ? ` · ${t("preview.truncated")}` : ""}${saved ? ` · ✓ ${saved}` : ""}`}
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
        </>
      }
    >
      <table className="pv-table">
        <thead>
          <tr>
            <th className="pv-rownum" />
            {header
              ? header.map((h, i) => <th key={i}>{h || `Column ${i + 1}`}</th>)
              : Array.from({ length: cols }, (_, i) => <th key={i}>{colIndexToLetters(i)}</th>)}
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

type JsonView = "tree" | "pretty" | "raw";

/** Collapsible JSON tree with a pruning text filter and a node budget so
 *  multi-MB documents stay interactive (deeper nodes render as "…"). */
function JsonTree({ value, query }: { value: unknown; query: string }) {
  const { t } = useT();
  const budget = { n: 0 };
  const CAP = 3000;
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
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
    if (v === null) return <span className="pv-json-null">null</span>;
    switch (typeof v) {
      case "string": return <span className="pv-yaml-str">"{v}"</span>;
      case "number": return <span className="pv-yaml-num">{String(v)}</span>;
      case "boolean": return <span className="pv-yaml-bool">{String(v)}</span>;
      default: return <span className="pv-json-null">{String(v)}</span>;
    }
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
    return (
      <details open={depth < 2} className="pv-json-details">
        <summary>{head}<span className="muted">{Array.isArray(v) ? `Array[${entries.length}]` : `Object{${entries.length}}`}</span></summary>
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
  const [copiedApi, copyApi] = useCopied();
  const openapi = useMemo(() => (parsed.ok ? parseOpenApi(parsed.value) : null), [parsed]);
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
  const apiMd = openapi
    ? ["| Method | Path | Summary|", "|---|---|---|", ...openapi.endpoints.map((e) => `| ${e.method} | \`${e.path}\` | ${e.summary.replace(/\|/g, "\\|")} |`)].join("\n")
    : null;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.jsonValid")} · {Array.isArray(parsed.value) ? t("preview.jsonItems", { n: count }) : t("preview.jsonKeys", { n: count })}
        </span>
        <span style={{ flex: 1 }} />
        <span className="seg" role="group" aria-label={t("viewer.preview")}>
          {(["tree", "pretty", "raw"] as JsonView[]).map((v) => (
            <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
              {v === "tree" ? t("preview.tree") : v === "pretty" ? t("preview.pretty") : t("preview.raw")}
            </button>
          ))}
        </span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 130, fontSize: 12 }} />
        {editable && (
          <>
            <button title={t("preview.formatHint")} onClick={() => apply(jsonPretty)}>{t("preview.format")}</button>
            <button title={t("preview.minifyHint")} onClick={() => apply(jsonMinify)}>{t("preview.minify")}</button>
            <button title={t("preview.sortKeysHint")} onClick={() => apply(jsonSortKeys)}>{t("preview.sortKeys")}</button>
          </>
        )}
        <button onClick={() => copy(pretty)}>{copied ? t("preview.copied") : t("preview.copy")}</button>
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
      {view === "tree" ? (
        <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <JsonTree value={parsed.value} query={filter} />
        </div>
      ) : (
        <pre className="log" style={{ flex: 1, overflow: "auto", margin: 0 }}>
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
  const [saved, setSaved] = useState("");
  const [copiedMd, copyMd] = useCopied();
  const [copiedCsv, copyCsv] = useCopied();
  const [copiedJson, copyJson] = useCopied();
  const sheet = doc.sheets[Math.min(sheetIdx, doc.sheets.length - 1)];
  const { grid, totalRows, totalCols, truncated } = cellsToGrid(sheet.cells);
  const rows = headerRow && grid.length ? grid.slice(1) : grid;
  const header = headerRow && grid.length ? grid[0] : null;
  const cols = Math.max(header?.length ?? 0, ...rows.map((r) => r.length), 0);
  const q = filter.trim().toLowerCase();
  const shown = (q ? rows.map((r, i) => ({ r, i })).filter(({ r }) => r.some((c) => c.toLowerCase().includes(q))) : rows.map((r, i) => ({ r, i })));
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
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {doc.sheets.map((s, i) => (
          <button key={`${i}:${s.name}`} className={i === sheetIdx ? "active" : ""} onClick={() => setSheetIdx(i)} title={s.name}>
            {s.name}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <span className="muted" style={{ fontSize: 12 }}>{doc.format.toUpperCase()} · {totalRows} × {totalCols}{truncated ? ` · ${t("preview.truncated")}` : ""}{saved ? ` · ✓ ${saved}` : ""}{q ? ` · ${shown.length}/${rows.length}` : ""}</span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 130, fontSize: 12 }} />
        <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} /> {t("preview.headerRow")}
        </label>
        <button title={t("preview.exportCsvHint")} onClick={() => doExport("csv")}>{t("preview.exportCsv")}</button>
        <button title={t("preview.exportJsonHint")} onClick={() => doExport("json")}>{t("preview.exportJson")}</button>
        <button title={t("preview.saveMdHint")} onClick={() => doExport("md")}>{t("preview.saveMd")}</button>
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
      <div className="pv-table-wrap">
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
        <div className="pv-doc">
          {blocks.map((b, i) => <DocxBlockView key={i} block={b} />)}
        </div>
      </div>
    </div>
  );
}

function DocxBlockView({ block }: { block: DocxBlock }) {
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
    <Tag style={block.numbered ? { marginInlineStart: 8 + block.indent * 20 } : undefined}>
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
  const fm = useMemo(() => parseMdFrontmatter(text), [text]);
  const html = useMemo(() => renderMarkdown(fm ? fm.rest : text), [text, fm]);
  const words = useMemo(() => {
    const plain = mdToText(text) ?? text;
    return plain.split(/\s+/).filter(Boolean).length;
  }, [text]);
  const minutes = Math.max(1, Math.round(words / 200));
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 16px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{t("preview.words", { n: words })}{words >= 60 ? ` · ${t("preview.readMins", { n: minutes })}` : ""}</span>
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

export function XmlPreview({ text, onEdit, onError }: { text: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [raw, setRaw] = useState(false);
  const [copied, copy] = useCopied();
  const [copiedJson, copyJson] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const info = useMemo(() => analyzeXml(text), [text]);
  const shown = raw ? text : info.pretty;
  const html = useMemo(() => highlightXml(shown), [shown]);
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
          ✓ {t("preview.xmlValid")} · &lt;{info.root}&gt; · {t("preview.xmlElements", { n: info.elements })} · {t("preview.xmlAttrs", { n: info.attrs })}
        </span>
        <span style={{ flex: 1 }} />
        <button className={!raw ? "active" : ""} onClick={() => setRaw(false)}>{t("preview.pretty")}</button>
        <button className={raw ? "active" : ""} onClick={() => setRaw(true)}>{t("preview.raw")}</button>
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
      </div>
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
  return (
    <TableShell
      note={`${t("preview.jsonlLines", { n: parsed.rows.length })} · ✓ ${parsed.valid}${parsed.invalid ? ` · ✗ ${parsed.invalid}` : ""}${parsed.truncated ? ` · ${t("preview.truncated")}` : ""}${saved ? ` · ✓ ${saved}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
          <button title={t("preview.copyArrayHint")} onClick={doCopyArray}>{copiedArr ? t("preview.copied") : t("preview.copyArray")}</button>
          <button title={t("preview.copyCsvHint")} onClick={doCopyCsv}>{copiedCsv ? t("preview.copied") : t("preview.copyCsv")}</button>
          {path && <button title={t("preview.saveJsonHint")} onClick={doSaveJson}>{t("preview.saveJson")}</button>}
          {path && <button title={t("preview.saveCsvHint")} onClick={doSaveCsv}>{t("preview.saveCsv")}</button>}
        </>
      }
    >
      {tabular ? (
        <table className="pv-table">
          <thead>
            <tr>
              <th className="pv-rownum">#</th>
              {parsed.keys.map((k) => <th key={k}>{k}</th>)}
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
  const info = useMemo(() => parseYamlOverview(text), [text]);
  const html = useMemo(() => text.split(/\r?\n/).slice(0, 2000).map(highlightYamlLine).join("\n"), [text]);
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
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.topKeys.length > 0 && (
        <div className="row" style={{ flexWrap: "wrap", gap: 4 }}>
          {info.topKeys.slice(0, 24).map((k) => (
            <span key={`${k.key}:${k.line}`} className="pv-chip" title={`line ${k.line}`}>{k.key}</span>
          ))}
          {info.topKeys.length > 24 && <span className="muted" style={{ fontSize: 12 }}>+{info.topKeys.length - 24}</span>}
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

export function ShellPreview({ text, path, onEdit, onError }: { text: string; path: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const info = useMemo(() => parseShellScript(text), [text]);
  const [execState, setExecState] = useState("");
  const [copiedFns, copyFns] = useCopied();
  const base = path.replace(/\\/g, "/").split("/").pop() ?? path;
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
                {info.functions.map((f) => (
                  <tr key={`${f.name}:${f.line}`}>
                    <td className="pv-rownum">{f.line}</td>
                    <td dir="ltr"><code>{f.name}()</code></td>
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
                    <td dir="ltr">{s.path}</td>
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
      {info.functions.length === 0 && info.sources.length === 0 && info.todos.length === 0 && (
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
      {(info.exposes.length > 0 || info.workdirs.length > 0 || info.entrypoint || info.cmd) && (
        <div className="row" style={{ flexWrap: "wrap", gap: 6, fontSize: 12 }}>
          {info.exposes.length > 0 && <span className="pv-chip" dir="ltr">EXPOSE {info.exposes.join(", ")}</span>}
          {info.workdirs.map((w, i) => <span key={i} className="pv-chip" dir="ltr">WORKDIR {w}</span>)}
          {info.entrypoint && <span className="pv-chip" dir="ltr">ENTRYPOINT {info.entrypoint.slice(0, 80)}</span>}
          {info.cmd && <span className="pv-chip" dir="ltr">CMD {info.cmd.slice(0, 80)}</span>}
        </div>
      )}
      {info.envs.length > 0 && (
        <div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>ENV / ARG ({info.envs.length})</div>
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

export function TomlPreview({ text, onEdit, onError }: { text: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedJson, copyJson] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const info = useMemo(() => parseTomlOverview(text), [text]);
  const keyCount = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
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
  const shownSections = info.sections.slice(0, 200);
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.tomlSections", { n: info.sections.length })} · {t("preview.tomlKeys", { n: keyCount })}
          {info.sections.length > shownSections.length ? ` · ${t("preview.truncated")}` : ""}
        </span>
        <span style={{ flex: 1 }} />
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
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.rootKeys.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
          <table className="pv-table"><tbody>
            {info.rootKeys.map((p) => (
              <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr">{p.value}</td></tr>
            ))}
          </tbody></table>
        </div>
      )}
      {shownSections.map((s) => (
        <div key={`${s.name}:${s.line}`}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }} dir="ltr">
            <code>{s.array ? "[[" : "["}{s.name}{s.array ? "]]" : "]"}</code>
          </div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table"><tbody>
              {s.keys.map((p) => (
                <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr">{p.value}</td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- INI ----

export function IniPreview({ text, onEdit, onError }: { text: string; onEdit?: (next: string) => void; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [copiedJson, copyJson] = useCopied();
  const [copiedToml, copyToml] = useCopied();
  const [copiedYaml, copyYaml] = useCopied();
  const info = useMemo(() => parseIniOverview(text), [text]);
  const keyCount = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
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
      </div>
      {info.warnings.length > 0 && (
        <div className="results-missing" style={{ margin: 0, padding: "8px 10px" }}>
          {info.warnings.map((w) => <div key={w} className="src" dir="ltr">⚠ {w}</div>)}
        </div>
      )}
      {info.rootKeys.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
          <table className="pv-table"><tbody>
            {info.rootKeys.map((p) => (
              <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{p.value}</td></tr>
            ))}
          </tbody></table>
        </div>
      )}
      {info.sections.slice(0, 200).map((s) => (
        <div key={`${s.name}:${s.line}`}>
          <div className="muted" style={{ fontSize: 12, marginBottom: 4 }} dir="ltr"><code>[{s.name}]</code></div>
          <div className="pv-table-wrap" style={{ maxHeight: 220 }}>
            <table className="pv-table"><tbody>
              {s.keys.map((p) => (
                <tr key={p.line}><td className="pv-rownum">{p.line}</td><td dir="ltr"><code>{p.key}</code></td><td dir="ltr" style={{ whiteSpace: "normal", wordBreak: "break-word" }}>{p.value}</td></tr>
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

export function LogPreview({ text, onError }: { text: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState("");
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [copiedErr, copyErr] = useCopied();
  const [copiedProblems, copyProblems] = useCopied();
  const [copiedVisible, copyVisible] = useCopied();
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
    if (errorsOnly) out = out.filter((r) => r.sev === "err");
    return out;
  })();
  const truncated = body.length > LOG_CAP;
  const shown = truncated ? body.slice(-LOG_CAP) : body;
  return (
    <TableShell
      note={`${t("preview.logLines", { n: rows.length })} · ✗ ${errors.length}${warns.length ? ` · ⚠ ${warns.length}` : ""}${truncated ? ` · ${t("preview.truncated")}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} title={t("preview.regexHint")} style={{ width: 160, fontSize: 12 }} />
          <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={errorsOnly} onChange={(e) => setErrorsOnly(e.target.checked)} /> {t("preview.errorsOnly")}
          </label>
          <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("preview.wrap")}
          </label>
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
        </>
      }
    >
      <table className="pv-table pv-log">
        <tbody>
          {shown.map((r) => (
            <tr key={r.n} className={r.sev ? `pv-log-${r.sev}` : undefined}>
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
  const counts = `${t("preview.pyVars", { n: info.vars.length })} · ${t("preview.pyFuncs", { n: info.funcs.length })} · ${t("preview.pyClasses", { n: info.classes.length })}`;
  if (!text.trim()) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  if (!info.vars.length && !info.funcs.length && !info.classes.length) {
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
  if (loading || (!url && !error)) return <LoadState loading error="" />;
  if (error || !url) return <LoadState loading={false} error={error || "decode failed"} />;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="row" style={{ padding: "6px 12px 0", flexWrap: "wrap" }}>
        <span className="muted" style={{ fontSize: 12 }}>{dims ? t("preview.svgSize", { w: dims.split(" × ")[0] ?? "", h: dims.split(" × ")[1] ?? "" }) : path.split("/").pop() ?? path}</span>
        <span style={{ flex: 1 }} />
        <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} /> {dark ? t("preview.lightBg") : t("preview.darkBg")}
        </label>
      </div>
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
      {tgts.length > 0 && (
        <div className="pv-table-wrap" style={{ maxHeight: 320 }}>
          <table className="pv-table">
            <thead><tr><th className="pv-rownum">#</th><th>{t("preview.makeTarget")}</th><th>{t("preview.makeDeps")}</th></tr></thead>
            <tbody>
              {tgts.map((x) => (
                <tr key={`${x.name}:${x.line}`}>
                  <td className="pv-rownum">{x.line}</td>
                  <td dir="ltr"><code>{x.name}</code>{info.targets[0] === x && <span className="pv-chip" title={t("preview.makeDefaultHint")} style={{ marginInlineStart: 6 }}>{t("preview.makeDefault")}</span>}</td>
                  <td dir="ltr">{x.deps || <span className="muted">—</span>}</td>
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
  const rows = useMemo(() => text.split(/\r?\n/).map((line, i) => ({ n: i + 1, line, sev: classifyDiffLine(line) })), [text]);
  const stat = useMemo(() => parseDiffStat(text), [text]);
  const nonEmpty = rows.filter((r) => r.line.trim() !== "");
  if (!text.trim() || !nonEmpty.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  const q = filter.trim().toLowerCase();
  const body = q ? rows.filter((r) => r.line.toLowerCase().includes(q)) : rows;
  const truncated = body.length > DIFF_CAP;
  const shown = truncated ? body.slice(0, DIFF_CAP) : body;
  return (
    <TableShell
      note={`${t("preview.diffLines", { n: rows.length })} · +${stat.adds} −${stat.dels}${stat.files.length ? ` · ${t("preview.diffFiles", { n: stat.files.length })}` : ""}${truncated ? ` · ${t("preview.truncated")}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")} style={{ width: 160, fontSize: 12 }} />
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
  const info = useMemo(() => parseIgnorePatterns(text), [text]);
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
          </tr>
        </thead>
        <tbody>
          {body.map((r) => (
            <tr key={`${r.name}:${r.line}`}>
              <td className="pv-rownum">{r.line}</td>
              <td dir="ltr"><code>{r.name}</code></td>
              <td dir="ltr">{r.spec || <span className="muted">—</span>}</td>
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
          {path.split("/").pop() ?? path}{dims ? ` · ${t("preview.imgSize", { w: dims.w, h: dims.h })}` : ""}
        </span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, background: "#fff" }}>
        <img
          key={`${path}:${nonce}`}
          src={src}
          alt={path}
          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth) setDims({ w: el.naturalWidth, h: el.naturalHeight });
          }}
        />
      </div>
    </div>
  );
}

// --------------------------------------------------------- unsupported ----

export function UnsupportedPreview({ path, note, onError }: { path: string; note?: string; onError?: (msg: string) => void }) {
  const { t } = useT();
  const ext = (path.split(".").pop() ?? "").toLowerCase();
  return (
    <div className="results-missing" style={{ margin: 16 }}>
      <div><strong>{t("preview.unsupported", { ext })}</strong></div>
      <div className="muted">{note ?? t("preview.unsupportedHint")}</div>
      <div className="src" dir="ltr">{path}</div>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="primary" onClick={() => { void api.openPath(path).catch((e: any) => onError?.(String(e?.message ?? e))); }}>{t("preview.openExternal")}</button>
      </div>
    </div>
  );
}
