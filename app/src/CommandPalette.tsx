import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "./i18n";
import { Package, Wrench, Zap } from "lucide-react";
import { FileIcon } from "./icons";

export type PaletteCommand = { id: string; title: string; hint?: string; shortcut?: string; run: () => void };
export type PaletteFile = { path: string; name: string };
export type PaletteKw = { name: string; source: string; line: number };

function fuzzy(hay: string, needle: string): boolean {
  hay = hay.toLowerCase();
  needle = needle.toLowerCase();
  let i = 0;
  for (const ch of needle) {
    i = hay.indexOf(ch, i);
    if (i === -1) return false;
    i++;
  }
  return true;
}

function matchesCmd(title: string, hint: string | undefined, shortcut: string | undefined, q: string): boolean {
  if (!q) return true;
  return fuzzy(`${title} ${hint ?? ""} ${shortcut ?? ""}`, q);
}

type Row = { kind: "cmd" | "file" | "kw" | "var"; label: string; sub: string; shortcut?: string; act: () => void };

export default function CommandPalette({ commands, files, keywords, variables, iconPack = "emoji", onOpenFile, onGoto, onClose }: {
  commands: PaletteCommand[];
  files: PaletteFile[];
  keywords: PaletteKw[];
  variables?: PaletteKw[];
  iconPack?: string;
  onOpenFile: (path: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const query = q.trim();
  const cmdHits = useMemo(
    () => (query ? commands.filter((c) => matchesCmd(c.title, c.hint, c.shortcut, query)) : commands).slice(0, 30),
    [query, commands],
  );
  const fileHits = useMemo(
    () => (query ? files.filter((f) => fuzzy(`${f.name} ${f.path}`, query)) : []).slice(0, 10),
    [query, files],
  );
  const kwHits = useMemo(
    () => (query ? keywords.filter((k) => fuzzy(`${k.name} ${k.source}`, query)) : []).slice(0, 10),
    [query, keywords],
  );
  const varHits = useMemo(
    () => (query && (variables ?? []).length ? (variables ?? []).filter((v) => fuzzy(`${v.name} ${v.source}`, query)) : []).slice(0, 10),
    [query, variables],
  );

  const rows: Row[] = useMemo(() => [
    ...cmdHits.map((c) => ({ kind: "cmd" as const, label: c.title, sub: c.hint ?? "", shortcut: c.shortcut, act: c.run })),
    ...fileHits.map((f) => ({ kind: "file" as const, label: f.name, sub: f.path, act: () => onOpenFile(f.path) })),
    ...kwHits.map((k) => ({ kind: "kw" as const, label: k.name, sub: k.source, act: () => onGoto(k.source, k.line) })),
    ...varHits.map((v) => ({ kind: "var" as const, label: v.name, sub: v.source, act: () => onGoto(v.source, v.line) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [cmdHits, fileHits, kwHits, varHits]);

  useEffect(() => setSel(0), [q]);

  // Keep the selected row visible while navigating a long list.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${sel}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  function sectionOf(i: number): string | null {
    const cmdN = cmdHits.length;
    const fileN = fileHits.length;
    const kwN = kwHits.length;
    if (i === 0 && cmdN > 0) return t("palette.groupActions");
    if (i === cmdN && fileN > 0) return t("palette.groupFiles");
    if (i === cmdN + fileN && kwN > 0) return t("palette.groupKeywords");
    if (i === cmdN + fileN + kwN && varHits.length > 0) return t("palette.groupVariables");
    return null;
  }

  function move(d: number) {
    setSel((s) => Math.max(0, Math.min(s + d, rows.length - 1)));
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); move(5); }
    else if (e.key === "PageUp") { e.preventDefault(); move(-5); }
    else if (e.key === "Home") { e.preventDefault(); setSel(0); }
    else if (e.key === "End") { e.preventDefault(); setSel(rows.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); rows[sel]?.act(); onClose(); }
    else if (e.key === "Escape") onClose();
  }

  return (
    <div className="modal-back" onClick={onClose} style={{ alignItems: "flex-start", paddingTop: "12vh" }}>
      <div className="palette" onClick={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="palette-head">
          <img className="brand-icon" src="/app-icon.png" alt="" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={t("palette.placeholder")} />
        </div>
        <div className="palette-list" ref={listRef}>
          {!rows.length && <div className="muted" style={{ padding: 8 }}>{t("palette.empty")}</div>}
          {rows.map((r, i) => {
            const section = sectionOf(i);
            return (
              <div key={`${r.kind}${r.label}${i}`}>
                {section && (
                  <div className="muted" style={{ padding: "8px 12px 2px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {section}
                  </div>
                )}
                <div data-idx={i}
                  className={`palette-row${i === sel ? " sel" : ""}`}
                  onMouseEnter={() => setSel(i)} onClick={() => { r.act(); onClose(); }}>
                  <span className="palette-label">{r.kind === "cmd" ? <Zap size={12} /> : r.kind === "file" ? <FileIcon packId={iconPack} path={r.sub || r.label} size={14} /> : r.kind === "kw" ? <Wrench size={12} /> : <Package size={12} />} {r.label}</span>
                  {r.shortcut
                    ? <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><span className="src">{r.sub}</span><kbd className="kbd">{r.shortcut}</kbd></span>
                    : <span className="src">{r.sub}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="muted" style={{ padding: "4px 8px", fontSize: 11 }}>{t("palette.hint")}</div>
      </div>
    </div>
  );
}
