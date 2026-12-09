import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Copy, Diamond, ExternalLink, FlaskConical, Play } from "lucide-react";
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
            <span title={t("common.findUsages")} onClick={(e) => { e.stopPropagation(); onUsages(k.name); }} style={{ fontSize: 12, lineHeight: 1 }}>⌕</span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className="ex-outline">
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
