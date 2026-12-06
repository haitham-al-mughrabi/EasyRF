// Rich file previews: CSV tables, pretty JSON, XLSX sheets, DOCX documents,
// images, and a graceful fallback for formats with no in-app renderer.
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
  cellsToGrid,
  parseDocxDocument,
  renderMarkdown,
  colIndexToLetters,
  type DocxBlock,
  type XlsxCell,
} from "./datafmt";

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

// ---------------------------------------------------------------- CSV ----

export function CsvPreview({ text }: { text: string }) {
  const { t } = useT();
  const [headerRow, setHeaderRow] = useState(true);
  const [filter, setFilter] = useState("");
  const table = useMemo(() => parseCsv(text), [text]);
  const body = useMemo(() => {
    const rows = headerRow && table.rows.length ? table.rows.slice(1) : table.rows;
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.some((c) => c.toLowerCase().includes(q)));
  }, [table, headerRow, filter]);
  const header = headerRow && table.rows.length ? table.rows[0] : null;
  const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length), 0);
  if (!table.rows.length) return <div className="muted" style={{ padding: 16 }}>{t("preview.csvEmpty")}</div>;
  return (
    <TableShell
      note={`${table.rows.length} × ${cols}${table.truncated ? ` · ${t("preview.truncated")}` : ""}`}
      toggle={
        <>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("preview.csvFilter")}
            style={{ width: 160, fontSize: 12 }} />
          <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
            <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} /> {t("preview.headerRow")}
          </label>
        </>
      }
    >
      <table className="pv-table">
        <thead>
          <tr>
            {header
              ? header.map((h, i) => <th key={i}>{h || `Column ${i + 1}`}</th>)
              : Array.from({ length: cols }, (_, i) => <th key={i}>{colIndexToLetters(i)}</th>)}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>{Array.from({ length: cols }, (_, j) => <td key={j} title={r[j] ?? ""}>{r[j] ?? ""}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </TableShell>
  );
}

// --------------------------------------------------------------- JSON ----

export function JsonPreview({ text }: { text: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const parsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(text) };
    } catch (e: unknown) {
      return { ok: false as const, message: e instanceof Error ? e.message : String(e) };
    }
  }, [text]);
  if (!parsed.ok) {
    return (
      <div className="results-missing" style={{ margin: 16 }}>
        <div><strong>⚠ {t("preview.jsonInvalid")}</strong></div>
        <div className="src" dir="ltr">{parsed.message}</div>
      </div>
    );
  }
  const pretty = JSON.stringify(parsed.value, null, 2);
  const count = Array.isArray(parsed.value) ? parsed.value.length : Object.keys(parsed.value).length;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row">
        <span className="muted" style={{ fontSize: 12 }}>
          ✓ {t("preview.jsonValid")} · {Array.isArray(parsed.value) ? t("preview.jsonItems", { n: count }) : t("preview.jsonKeys", { n: count })}
        </span>
        <span style={{ flex: 1 }} />
        <button
          onClick={() => {
            void navigator.clipboard.writeText(pretty).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
        >{copied ? t("preview.copied") : t("preview.copy")}</button>
      </div>
      <pre className="log" style={{ flex: 1, overflow: "auto", margin: 0 }}>{pretty}</pre>
    </div>
  );
}

// --------------------------------------------------------------- XLSX ----

type XlsxDoc = {
  sheets: { name: string; cells: XlsxCell[] }[];
  date1904: boolean;
};

async function loadXlsx(bytes: Uint8Array): Promise<XlsxDoc> {
  const files = await unzipEntries(bytes, (n) => n.startsWith("xl/"));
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
    sheets: sheets.map((s) => {
      const target = rels.get(s.rid);
      if (!target) throw new Error(`sheet "${s.name}" has no worksheet part`);
      return { name: s.name || "Sheet", cells: parseXlsxSheet(text(target), shared, styles.cellIsDate, date1904) };
    }),
  };
}

export function XlsxPreview({ path }: { path: string }) {
  const { t } = useT();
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
  const sheet = doc.sheets[Math.min(sheetIdx, doc.sheets.length - 1)];
  const { grid, totalRows, totalCols, truncated } = cellsToGrid(sheet.cells);
  const shown = headerRow && grid.length ? grid.slice(1) : grid;
  const header = headerRow && grid.length ? grid[0] : null;
  const cols = Math.max(header?.length ?? 0, ...shown.map((r) => r.length), 0);
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 6, padding: 8, overflow: "hidden" }}>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {doc.sheets.map((s, i) => (
          <button key={`${i}:${s.name}`} className={i === sheetIdx ? "active" : ""} onClick={() => setSheetIdx(i)} title={s.name}>
            {s.name}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <span className="muted" style={{ fontSize: 12 }}>{totalRows} × {totalCols}{truncated ? ` · ${t("preview.truncated")}` : ""}</span>
        <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }}>
          <input type="checkbox" checked={headerRow} onChange={(e) => setHeaderRow(e.target.checked)} /> {t("preview.headerRow")}
        </label>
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
            {shown.map((r, i) => (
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

export function DocxPreview({ path }: { path: string }) {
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
        const files = await unzipEntries(data, (n) => n === "word/document.xml");
        const xml = files.get("word/document.xml");
        if (!xml) throw new Error("missing word/document.xml — not a Word document?");
        if (!dead) setBlocks(parseDocxDocument(new TextDecoder().decode(xml)));
      } catch (e: unknown) {
        if (!dead) setDocError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => { dead = true; };
  }, [data]);
  if (loading || (!blocks && !docError && !error)) return <LoadState loading error="" />;
  if (error || docError || !blocks) return <LoadState loading={false} error={error || docError} />;
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px" }}>
      <div className="pv-doc">
        {blocks.map((b, i) => <DocxBlockView key={i} block={b} />)}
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

export function MdPreview({ text }: { text: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 16px" }}>
      <div className="pv-doc pv-md" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

// -------------------------------------------------------------- image ----

export function ImagePreview({ path, nonce }: { path: string; nonce: number }) {
  const src = useMemo(() => {
    try {
      const base = convertFileSrc(path);
      return `${base}${base.includes("?") ? "&" : "?"}v=${nonce}`;
    } catch {
      return "";
    }
  }, [path, nonce]);
  if (!src) return <div className="muted" style={{ padding: 16 }}>{path}</div>;
  return (
    <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "flex", alignItems: "center", justifyContent: "center", padding: 12, background: "#fff" }}>
      <img key={`${path}:${nonce}`} src={src} alt={path} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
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
