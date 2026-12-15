import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import {
  ArrowUpRight,
  CornerDownRight,
  FileText,
  FlaskConical,
  Layers,
  Package,
  Search,
  X,
} from "lucide-react";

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

  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<"all" | "robot" | "resource">("all");

  function rel(file: string): string {
    if (root && file.startsWith(root)) {
      const s = file.slice(root.length).replace(/^[/\\]+/, "");
      if (s) return s;
    }
    return file;
  }
  function base(file: string): string {
    const r = rel(file);
    const parts = r.split(/[/\\]/);
    return parts[parts.length - 1] || r;
  }
  function dir(file: string): string {
    const r = rel(file);
    const i = Math.max(r.lastIndexOf("/"), r.lastIndexOf("\\"));
    return i > 0 ? r.slice(0, i) : "";
  }

  const byFile = useMemo(() => {
    const m = new Map<string, { file: string; hits: { line: number; preview: string }[] }>();
    for (const h of hits) {
      let e = m.get(h.file);
      if (!e) { e = { file: h.file, hits: [] }; m.set(h.file, e); }
      e.hits.push({ line: h.line, preview: h.preview });
    }
    for (const e of m.values()) e.hits.sort((a, b) => a.line - b.line);
    return [...m.values()].sort((a, b) => b.hits.length - a.hits.length || a.file.localeCompare(b.file));
  }, [hits]);

  const robotFiles = useMemo(() => byFile.filter((f) => f.file.endsWith(".robot")), [byFile]);
  const resourceFiles = useMemo(() => byFile.filter((f) => !f.file.endsWith(".robot")), [byFile]);

  const f = filter.trim().toLowerCase();
  const visible = useMemo(() => {
    let list = byFile;
    if (tab === "robot") list = robotFiles;
    if (tab === "resource") list = resourceFiles;
    if (!f) return list;
    return list
      .map((g) => ({
        ...g,
        hits: g.hits.filter(
          (h) =>
            h.preview.toLowerCase().includes(f) ||
            String(h.line).includes(f) ||
            rel(g.file).toLowerCase().includes(f),
        ),
      }))
      .filter((g) => g.hits.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byFile, robotFiles, resourceFiles, tab, f]);

  const [affected, setAffected] = useState<{ file: string; tests: { name: string; line: number }[] }[] | null>(null);
  const [affBusy, setAffBusy] = useState(false);
  const [level2, setLevel2] = useState<{ keyword: string; files: { file: string; line: number }[] }[] | null>(null);
  const [l2Busy, setL2Busy] = useState(false);

  async function loadLevel2() {
    if (!root || l2Busy) return;
    setL2Busy(true);
    try {
      const out: { keyword: string; files: { file: string; line: number }[] }[] = [];
      for (const fl of resourceFiles.slice(0, 8)) {
        let kws: { name: string }[] = [];
        try {
          const parsed = await api.parseFile(fl.file);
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
      for (const fl of robotFiles.slice(0, 20)) {
        try {
          const ts = await api.listTests(fl.file);
          out.push({ file: fl.file, tests: ts.slice(0, 50) });
        } catch { /* ignore */ }
      }
      setAffected(out);
    } finally { setAffBusy(false); }
  }

  const totalAffected = affected ? affected.reduce((a, x) => a + x.tests.length, 0) : 0;
  const totalL2 = level2 ? level2.reduce((a, x) => a + x.files.length, 0) : 0;

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal usages-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={String(t("usages.title", { n: name }))}>
        {/* Header */}
        <div className="usages-head">
          <span className="usages-ic" aria-hidden><Search size={18} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="usages-ttl">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t("usages.title", { n: name })}</span>
              <span className="usages-count">{hits.length}</span>
            </div>
            <div className="usages-sub">
              {t("usages.sub")} · {byFile.length} {t("usages.files")} ({robotFiles.length} suites, {resourceFiles.length} resources)
            </div>
            <div className="usages-stats">
              <span className="usages-stat"><Layers size={12} /> {byFile.length} {t("usages.files")}</span>
              <span className="usages-stat"><FlaskConical size={12} /> {robotFiles.length} suites</span>
              <span className="usages-stat"><Package size={12} /> {resourceFiles.length} resources</span>
            </div>
          </div>
          <button className="usages-x" onClick={onClose} title={String(t("common.close"))} aria-label={String(t("common.close"))}>
            <X size={15} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="usages-toolbar">
          <div className="usages-filter">
            <Search size={13} />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter by file, line or text…"
              aria-label="Filter usages"
            />
            {filter && (
              <button className="usages-filter-clear" onClick={() => setFilter("")} title="Clear">✕</button>
            )}
          </div>
          <div className="usages-seg" role="tablist" aria-label="File type">
            <button className={tab === "all" ? "on" : ""} onClick={() => setTab("all")}>All · {hits.length}</button>
            <button className={tab === "robot" ? "on" : ""} onClick={() => setTab("robot")}>Suites · {robotFiles.reduce((a, x) => a + x.hits.length, 0)}</button>
            <button className={tab === "resource" ? "on" : ""} onClick={() => setTab("resource")}>Resources · {resourceFiles.reduce((a, x) => a + x.hits.length, 0)}</button>
          </div>
          <div className="usages-tools">
            <button
              className="usages-tool"
              onClick={() => void loadAffected()}
              disabled={affBusy || !robotFiles.length}
              title="List tests in the affected suite files (conservative: all tests in files that use this keyword)"
            >
              <FlaskConical size={13} /> {affBusy ? "…" : `Affected tests${affected ? ` (${totalAffected})` : ""}`}
            </button>
            {!!root && !!resourceFiles.length && (
              <button
                className="usages-tool"
                onClick={() => void loadLevel2()}
                disabled={l2Busy}
                title="Level 2: keywords defined in the using files → who uses them (transitive callers, capped)"
              >
                <CornerDownRight size={13} /> {l2Busy ? "…" : `Transitive${level2 ? ` (${totalL2})` : ""}`}
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="usages-body">
          {!!affected && (
            <div className="usages-card">
              <div className="usages-card-head"><FlaskConical size={13} /> Affected tests <span className="usages-count sm">{totalAffected}</span></div>
              {!affected.length && <div className="muted" style={{ fontSize: 12 }}>No suite files use this directly — check resource parents.</div>}
              {affected.map((a) => (
                <div key={a.file} style={{ marginBottom: 8 }}>
                  <div className="usages-filepath" dir="ltr" title={a.file}>{rel(a.file)} <span className="usages-count sm">{a.tests.length}</span></div>
                  {a.tests.slice(0, 10).map((tst) => (
                    <div key={tst.name} className="usages-hit" onClick={() => { onJump(a.file, tst.line); onClose(); }} title={`${a.file}:${tst.line}`}>
                      <span className="usages-hit-txt">{tst.name}</span>
                      <span className="usages-line">:{tst.line}</span>
                      <ArrowUpRight size={13} className="usages-go" />
                    </div>
                  ))}
                  {a.tests.length > 10 && <div className="muted" style={{ fontSize: 11 }}>+{a.tests.length - 10} more</div>}
                </div>
              ))}
            </div>
          )}
          {!!level2 && (
            <div className="usages-card dashed">
              <div className="usages-card-head"><CornerDownRight size={13} /> Transitive callers <span className="usages-count sm">{totalL2}</span></div>
              {!level2.length && <div className="muted" style={{ fontSize: 12 }}>No transitive callers found (level 2).</div>}
              {level2.map((l) => (
                <div key={l.keyword} style={{ marginBottom: 8 }}>
                  <div className="usages-filepath" dir="ltr">→ {l.keyword} <span className="usages-count sm">{l.files.length}</span></div>
                  {l.files.slice(0, 6).map((ff, j) => (
                    <div key={`${ff.file}${ff.line}${j}`} className="usages-hit" onClick={() => { onJump(ff.file, ff.line); onClose(); }} title={`${ff.file}:${ff.line}`}>
                      <span className="usages-hit-txt mono">{rel(ff.file)}:{ff.line}</span>
                      <ArrowUpRight size={13} className="usages-go" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {!hits.length && <div className="usages-empty">{t("usages.empty")}</div>}
          {!!hits.length && !visible.length && (
            <div className="usages-empty">No matches for “{filter}” in this tab.</div>
          )}
          {visible.map((g) => {
            const isRobot = g.file.endsWith(".robot");
            return (
              <section key={g.file} className="usages-file">
                <header className="usages-file-head" title={g.file}>
                  <span className={`usages-kind ${isRobot ? "suite" : "res"}`}>
                    {isRobot ? <FlaskConical size={13} /> : <FileText size={13} />}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="usages-filename" dir="ltr">{base(g.file)} <span className="usages-count sm">{g.hits.length}</span></div>
                    {!!dir(g.file) && <div className="usages-filepath" dir="ltr">{dir(g.file)}</div>}
                  </div>
                  <span className="usages-badge">{isRobot ? "suite" : "resource"}</span>
                </header>
                <div className="usages-hits">
                  {g.hits.map((h, i) => (
                    <div
                      key={`${h.line}-${i}`}
                      className="usages-hit"
                      onClick={() => { onJump(g.file, h.line); onClose(); }}
                      title={`${rel(g.file)}:${h.line} — click to jump`}
                    >
                      <span className="usages-line">:{h.line}</span>
                      <span className="usages-hit-txt mono" dir="auto">{h.preview || "(empty line)"}</span>
                      <ArrowUpRight size={13} className="usages-go" />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <div className="usages-foot">
          <span className="usages-hint">Click any row to jump · <kbd>Esc</kbd> to close</span>
          <button className="usages-close" onClick={onClose}>{t("common.close")}</button>
        </div>
      </div>
    </div>
  );
}
