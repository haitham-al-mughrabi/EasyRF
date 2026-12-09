import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";

export default function UsagesModal({ name, hits, onJump, onClose, root }: {
  name: string;
  hits: { file: string; line: number; preview: string }[];
  onJump: (absFile: string, line: number) => void;
  onClose: () => void;
  root?: string;
}) {
  const { t } = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const byFile = useMemo(() => {
    const m = new Map<string, { file: string; lines: number[]; previews: string[] }>();
    for (const h of hits) {
      let e = m.get(h.file);
      if (!e) { e = { file: h.file, lines: [], previews: [] }; m.set(h.file, e); }
      e.lines.push(h.line);
      if (e.previews.length < 3) e.previews.push(h.preview);
    }
    return [...m.values()].sort((a, b) => b.lines.length - a.lines.length);
  }, [hits]);
  const robotFiles = useMemo(() => byFile.filter((f) => f.file.endsWith(".robot")), [byFile]);
  const resourceFiles = useMemo(() => byFile.filter((f) => !f.file.endsWith(".robot")), [byFile]);
  const [affected, setAffected] = useState<{ file: string; tests: { name: string; line: number }[] }[] | null>(null);
  const [affBusy, setAffBusy] = useState(false);
  const [level2, setLevel2] = useState<{ keyword: string; files: { file: string; line: number }[] }[] | null>(null);
  const [l2Busy, setL2Busy] = useState(false);
  async function loadLevel2() {
    if (!root || l2Busy) return;
    setL2Busy(true);
    try {
      // Level 2: keywords defined in the using resource files -> who uses THEM.
      // Capped: 8 files x 5 keywords x 50 hits to stay fast on big projects.
      const out: { keyword: string; files: { file: string; line: number }[] }[] = [];
      for (const f of resourceFiles.slice(0, 8)) {
        let kws: { name: string }[] = [];
        try {
          const parsed = await api.parseFile(f.file);
          kws = (parsed.keywords ?? []).slice(0, 5);
        } catch { continue; }
        for (const k of kws) {
          if (!k.name || k.name === name) continue;
          try {
            const hits2 = await api.findUsages(root, k.name);
            if (hits2.length) out.push({ keyword: k.name, files: hits2.slice(0, 20).map((h: any) => ({ file: h.file, line: h.line })) });
          } catch { /* ignore */ }
          if (out.length >= 15) break;
        }
        if (out.length >= 15) break;
      }
      setLevel2(out);
    } finally { setL2Busy(false); }
  }
  async function loadAffected() {
    if (!robotFiles.length) { setAffected([]); return; }
    setAffBusy(true);
    try {
      const out: { file: string; tests: { name: string; line: number }[] }[] = [];
      for (const f of robotFiles.slice(0, 20)) {
        try {
          const ts = await api.listTests(f.file);
          // Heuristic: tests defined after the first hit line in the file are likely affected;
          // without test-body parsing we list all tests in affected files (conservative).
          out.push({ file: f.file, tests: ts.slice(0, 50) });
        } catch { /* ignore */ }
      }
      setAffected(out);
    } finally { setAffBusy(false); }
  }
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" style={{ width: 640 }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px" }}>{t("usages.title", { n: name })} <span className="pill">{hits.length}</span></h3>
        <div className="muted" style={{ marginBottom: 8 }}>{t("usages.sub")} · {byFile.length} {t("usages.files")} ({robotFiles.length} suites, {resourceFiles.length} resources)</div>
        <div className="row wrap" style={{ marginBottom: 8 }}>
          <button onClick={() => void loadAffected()} disabled={affBusy || !robotFiles.length} title="List tests in the affected suite files (conservative: all tests in files that use this keyword)">
            {affBusy ? "…" : `Affected tests${affected ? ` (${affected.reduce((a, x) => a + x.tests.length, 0)})` : ""}`}
          </button>
          {!!root && !!resourceFiles.length && (
            <button onClick={() => void loadLevel2()} disabled={l2Busy} title="Level 2: keywords defined in the using files → who uses them (transitive callers, capped)">
              {l2Busy ? "…" : `Transitive${level2 ? ` (${level2.reduce((a, x) => a + x.files.length, 0)})` : ""}`}
            </button>
          )}
        </div>
        {!!affected && (
          <div style={{ maxHeight: 160, overflow: "auto", border: "1px solid var(--border)", borderRadius: 8, padding: 6, marginBottom: 8 }}>
            {!affected.length && <div className="muted">No suite files use this directly — check resource parents.</div>}
            {affected.map((a) => (
              <div key={a.file} style={{ marginBottom: 6 }}>
                <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>{a.file} ({a.tests.length})</div>
                {a.tests.slice(0, 10).map(( tst) => (
                  <div key={tst.name} className="kwrow" onClick={() => { onJump(a.file, tst.line); onClose(); }} title={`${a.file}:${tst.line}`}>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{tst.name}</span>
                  </div>
                ))}
                {a.tests.length > 10 && <div className="muted" style={{ fontSize: 11 }}>+{a.tests.length - 10} more</div>}
              </div>
            ))}
          </div>
        )}
        {!!level2 && (
          <div style={{ maxHeight: 140, overflow: "auto", border: "1px dashed var(--border)", borderRadius: 8, padding: 6, marginBottom: 8 }}>
            {!level2.length && <div className="muted">No transitive callers found (level 2).</div>}
            {level2.map((l) => (
              <div key={l.keyword} style={{ marginBottom: 6 }}>
                <div className="muted" dir="ltr" style={{ fontSize: 11, fontFamily: "var(--mono)", overflowWrap: "anywhere" }}>→ {l.keyword} ({l.files.length})</div>
                {l.files.slice(0, 6).map((ff, j) => (
                  <div key={`${ff.file}${ff.line}${j}`} className="kwrow" onClick={() => { onJump(ff.file, ff.line); onClose(); }} title={`${ff.file}:${ff.line}`}>
                    <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{ff.file}:{ff.line}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        <div style={{ maxHeight: 280, overflow: "auto" }}>
          {!hits.length && <div className="muted">{t("usages.empty")}</div>}
          {hits.map((h, i) => (
            <div key={`${h.file}${h.line}${i}`} className="kwrow" onClick={() => { onJump(h.file, h.line); onClose(); }} title={`${h.file}:${h.line}`}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{h.preview || "(empty line)"}</span>
              <div className="src">{h.file}:{h.line}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>{t("common.close")}</button>
        </div>
      </div>
    </div>
  );
}
