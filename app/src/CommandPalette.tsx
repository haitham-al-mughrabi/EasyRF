import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "./i18n";

export type PaletteCommand = { id: string; title: string; hint?: string; run: () => void };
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

export default function CommandPalette({ commands, files, keywords, onOpenFile, onGoto, onClose }: {
  commands: PaletteCommand[];
  files: PaletteFile[];
  keywords: PaletteKw[];
  onOpenFile: (path: string) => void;
  onGoto: (absPath: string, line: number) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const cmdHits = useMemo(() => (q ? commands.filter((c) => fuzzy(c.title, q)) : commands).slice(0, 8), [q, commands]);
  const fileHits = useMemo(() => (q ? files.filter((f) => fuzzy(f.path, q)) : []).slice(0, 8), [q, files]);
  const kwHits = useMemo(() => (q ? keywords.filter((k) => fuzzy(k.name, q)) : []).slice(0, 8), [q, keywords]);

  const rows: { kind: string; label: string; sub: string; act: () => void }[] = [
    ...cmdHits.map((c) => ({ kind: "cmd", label: c.title, sub: c.hint ?? "", act: c.run })),
    ...fileHits.map((f) => ({ kind: "file", label: f.name, sub: f.path, act: () => onOpenFile(f.path) })),
    ...kwHits.map((k) => ({ kind: "kw", label: k.name, sub: k.source, act: () => onGoto(k.source, k.line) })),
  ];

  useEffect(() => setSel(0), [q]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, rows.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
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
        <div className="palette-list">
          {!rows.length && <div className="muted" style={{ padding: 8 }}>{t("palette.empty")}</div>}
          {rows.map((r, i) => (
            <div key={`${r.kind}${r.label}${i}`} className={`palette-row${i === sel ? " sel" : ""}`}
              onMouseEnter={() => setSel(i)} onClick={() => { r.act(); onClose(); }}>
              <span>{r.kind === "cmd" ? "⚡" : r.kind === "file" ? "📄" : "🔧"} {r.label}</span>
              <span className="src">{r.sub}</span>
            </div>
          ))}
        </div>
        <div className="muted" style={{ padding: "4px 8px", fontSize: 11 }}>{t("palette.hint")}</div>
      </div>
    </div>
  );
}
