import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Copy, Diamond, ExternalLink, FlaskConical, GripHorizontal, Play, Search } from "lucide-react";
import { useT } from "./i18n";

export type ExplorerSymbol = {
  kind: "kw" | "test";
  name: string;
  docType?: string;
  line: number;
  tags?: string[];
  args?: string[];
};

const LS_KEY = "easyrf.explorer.outline.v1";
const LS_H_KEY = "easyrf.explorer.outline.h";
const DEFAULT_H = 264;
const MIN_H = 140;
const MAX_H = 640;

function clampH(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_H;
  return Math.min(MAX_H, Math.max(MIN_H, Math.round(v)));
}

function loadH(): number {
  try {
    const raw = localStorage.getItem(LS_H_KEY);
    if (raw == null) return DEFAULT_H;
    return clampH(Number(raw));
  } catch { return DEFAULT_H; }
}

// Explorer outline: the bottom block of the file tree for the open file.
// Groups (Tests / Keywords) with counts, a filter, collapse toggle,
// current-symbol highlight (follows the editor cursor), hover actions and
// a jump to the full Outline panel.
export default function ExplorerOutline({ outline, isRobot, cursorLine, onReveal, onRunTest, onDuplicateTest, onDuplicateKw, onUsages, onOpenTag, onOpenPanel }: {
  outline: ExplorerSymbol[];
  isRobot: boolean;
  cursorLine: number;
  onReveal: (line: number) => void;
  onRunTest: (name: string) => void;
  onDuplicateTest: (name: string) => void;
  onDuplicateKw: (name: string) => void;
  onUsages: (name: string) => void;
  onOpenTag: (tag: string) => void;
  onOpenPanel: () => void;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(LS_KEY) !== "0"; } catch { return true; }
  });
  const [filter, setFilter] = useState("");
  const [boxH, setBoxH] = useState<number>(() => loadH());
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);

  function onResizerDown(e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { startY: e.clientY, startH: boxH };
    document.body.classList.add("docking-h");
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      // Outline sits at the bottom: dragging up grows it.
      setBoxH(clampH(d.startH + (d.startY - ev.clientY)));
    };
    const up = () => {
      dragRef.current = null;
      document.body.classList.remove("docking-h");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    window.addEventListener("pointercancel", up, { once: true });
  }

  // Persist after drag settles (avoids writing on every pixel).
  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(LS_H_KEY, String(clampH(boxH))); } catch { /* ignore */ }
    }, 150);
    return () => clearTimeout(id);
  }, [boxH]);

  function toggle() {
    setOpen((v) => {
      try { localStorage.setItem(LS_KEY, v ? "0" : "1"); } catch { /* ignore */ }
      return !v;
    });
  }

  const f = filter.trim().toLowerCase();
  const match = (k: ExplorerSymbol) =>
    !f || k.name.toLowerCase().includes(f) || (k.tags ?? []).some((tg) => tg.toLowerCase().includes(f));

  const tests = useMemo(
    () => outline.filter((k) => k.kind === "test").filter(match).sort((a, b) => a.line - b.line),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [outline, f],
  );
  const kws = useMemo(
    () => outline.filter((k) => k.kind === "kw").filter(match).sort((a, b) => a.line - b.line),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [outline, f],
  );

  // The symbol containing the cursor: last symbol (by line) at or above it.
  const currentKey = useMemo(() => {
    const byLine = [...outline].sort((a, b) => a.line - b.line);
    let cur: ExplorerSymbol | null = null;
    for (const s of byLine) {
      if (s.line <= cursorLine) cur = s;
      else break;
    }
    return cur ? `${cur.kind}${cur.name}${cur.line}` : null;
  }, [outline, cursorLine]);

  const totalTests = outline.filter((k) => k.kind === "test").length;
  const totalKws = outline.filter((k) => k.kind === "kw").length;

  function rowTitle(k: ExplorerSymbol): string {
    const head = k.kind === "kw" && k.args?.length ? `${k.name}(${k.args.join(", ")})` : k.name;
    const doc = k.docType ?? (k.kind === "test" ? "Test case" : "");
    return `${head} — line ${k.line}${doc ? ` · ${doc}` : ""}`;
  }

  function row(k: ExplorerSymbol) {
    const key = `${k.kind}${k.name}${k.line}`;
    const isCur = key === currentKey;
    return (
      <div key={key} className={`tnode ex-outline-row${isCur ? " active" : ""}`}
        title={rowTitle(k)} onClick={() => onReveal(k.line)}>
        <span className="ex-outline-icon">
          {k.kind === "test"
            ? <FlaskConical size={13} style={{ verticalAlign: "-2px" }} />
            : <Diamond size={11} style={{ verticalAlign: "-1px" }} />}
        </span>
        <span className="ex-outline-name" dir="auto">{k.name}</span>
        {k.kind === "kw" && !!k.args?.length && <span className="muted ex-outline-args">({k.args.length})</span>}
        {k.kind === "test" && (k.tags ?? []).length > 0 && (
          <span className="ex-outline-tags" dir="ltr" onClick={(e) => e.stopPropagation()}>
            {(k.tags ?? []).slice(0, 2).map((tg) => (
              <span key={tg} className="pill" title={t("tags.openInExplorer", { n: tg })} onClick={() => onOpenTag(tg)}>#{tg}</span>
            ))}
            {(k.tags ?? []).length > 2 && <span className="muted" style={{ fontSize: 10 }}>+{(k.tags ?? []).length - 2}</span>}
          </span>
        )}
        <span className="muted ex-outline-line" dir="ltr">:{k.line}</span>
        <span className="ex-outline-actions">
          {k.kind === "test" && (
            <span title={t("tip.runTest", { n: k.name })} onClick={(e) => { e.stopPropagation(); onRunTest(k.name); }}><Play size={12} /></span>
          )}
          <span title={k.kind === "test" ? t("tip.duplicateTest", { n: k.name }) : t("tip.duplicateKeyword", { n: k.name })}
            onClick={(e) => { e.stopPropagation(); (k.kind === "test" ? onDuplicateTest : onDuplicateKw)(k.name); }}><Copy size={12} /></span>
          {k.kind === "kw" && (
            <span title={t("common.findUsages")} onClick={(e) => { e.stopPropagation(); onUsages(k.name); }} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 24, minHeight: 24, padding: 3 }}><Search size={14} /></span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="ex-outline" style={open ? { height: boxH } : undefined}>
      <div
        className="ex-outline-resizer"
        title="Drag to resize outline height · double-click to reset"
        onPointerDown={onResizerDown}
        onDoubleClick={() => setBoxH(DEFAULT_H)}
        onClick={(e) => e.stopPropagation()}
      >
        <GripHorizontal size={14} />
      </div>
      <div className="ex-outline-head" onClick={toggle} title={open ? "Collapse outline" : "Expand outline"}>
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <span className="ex-outline-title">{t("explorer.outline")}</span>
        <span className="pill ex-outline-count" title={`${totalTests} tests · ${totalKws} keywords`}>
          {totalTests > 0 && totalKws > 0 ? `${totalTests}T ${totalKws}K` : totalTests > 0 ? `${totalTests}T` : `${totalKws}K`}
        </span>
        <span style={{ flex: 1 }} />
        {isRobot && <span className="muted hide-narrow" style={{ fontSize: 10 }}>{t("explorer.outline.tests")}</span>}
        <span title={(t as any)("explorer.outline.full") ?? "Open full outline panel"}
          onClick={(e) => { e.stopPropagation(); onOpenPanel(); }} style={{ display: "inline-flex", cursor: "pointer" }}>
          <ExternalLink size={12} />
        </span>
      </div>
      {open && (
        <>
          {(outline.length > 6 || f) && (
            <input value={filter} onChange={(e) => setFilter(e.target.value)}
              placeholder={(t as any)("explorer.outline.filter") ?? "Filter symbols…"}
              className="ex-outline-filter" />
          )}
          <div className="ex-outline-list">
            {tests.length > 0 && (
              <>
                <div className="ex-outline-group">{(t as any)("explorer.outline.testsGroup") ?? "Tests"} ({tests.length}{f ? `/${totalTests}` : ""})</div>
                {tests.map(row)}
              </>
            )}
            {kws.length > 0 && (
              <>
                <div className="ex-outline-group">{(t as any)("explorer.outline.kwsGroup") ?? "Keywords"} ({kws.length}{f ? `/${totalKws}` : ""})</div>
                {kws.map(row)}
              </>
            )}
            {f && !tests.length && !kws.length && <div className="muted" style={{ fontSize: 11, padding: "2px 6px" }}>No symbols match.</div>}
          </div>
        </>
      )}
    </div>
  );
}
