import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { copyFallback } from "./dialog";
import { joinRoot } from "./paths";

type TagEntry = { tag: string; count: number; files: { file: string; tests: string[] }[] };

// Tags Explorer: every `[Tags]` value in the project, aggregated with counts.
// Run one tag — or tick several and run them together — copy `--include`,
// or jump to the defining test file.
export default function TagsPanel({ root, onJump, onRunTags, onRunTagsExclude, filterSignal }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onRunTags: (tags: string[]) => void;
  onRunTagsExclude: (tags: string[]) => void;
  filterSignal?: { text: string; nonce: number } | null;
}) {
  const { t } = useT();
  const [tags, setTags] = useState<TagEntry[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [sel, setSel] = useState<string[]>([]);

  // Cross-panel jump (e.g. outline tag pill): focus the matching tag.
  useEffect(() => {
    if (filterSignal && filterSignal.text) {
      setFilter(filterSignal.text);
      setOpen(filterSignal.text);
    }
  }, [filterSignal]);

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.projectTags(root).then(setTags).catch((e) => setErr(String(e)));
  }, [root]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? tags.filter((x) => x.tag.toLowerCase().includes(f)) : tags;
    return [...list].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [tags, filter]);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copyFallback(text);
    }
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  }

  if (!root) return <div className="muted">{t("tags.openProject")}</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  const total = tags.reduce((a, x) => a + x.count, 0);

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("tags.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <span className="muted" style={{ fontSize: 12 }}>
          {t("tags.summary", { t: tags.length, u: total })}
        </span>
        {sel.length > 0 && (
          <>
            <button className="primary" onClick={() => { onRunTags(sel); setSel([]); }}
              title={t("tags.runSelectedHint")}>▶ {t("tags.runSelected", { n: sel.length })}</button>
            <button onClick={() => setSel([])} title={t("tags.clearSelHint")}>{t("tags.clearSel")}</button>
          </>
        )}
        <span style={{ flex: 1 }} />
        <button onClick={() => { if (root) { setTags([]); setErr(""); api.projectTags(root).then(setTags).catch((e) => setErr(String(e))); } }}
          title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      {!shown.length && <PanelEmpty id="tags" title={t("tags.empty")} />}
      {shown.map((x) => (
        <div key={x.tag} className="panel-card" style={{ minWidth: 0, maxWidth: "100%" }}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <input type="checkbox" checked={sel.includes(x.tag)} title={t("tags.selectHint", { n: x.tag })}
              onChange={() => setSel((s) => (s.includes(x.tag) ? s.filter((y) => y !== x.tag) : [...s, x.tag]))} />
            <button className="pill" onClick={() => setOpen(open === x.tag ? null : x.tag)}
              title={t("tags.expandHint")} dir="ltr"
              style={{ fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer", minWidth: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>
              {open === x.tag ? "▾ " : "▸ "}#{x.tag}
            </button>
            <span className="pill ok" title={t("tags.countHint")} style={{ flex: "none" }}>{x.count}</span>
            <span style={{ flex: "1 0 auto", minWidth: 8 }} />
            <button onClick={() => onRunTags([x.tag])} title={t("tags.runHint", { n: x.tag })}>▶ {t("tags.run")}</button>
            <button onClick={() => onRunTagsExclude([x.tag])} title={t("tags.excludeHint", { n: x.tag })}>⃠</button>
            <button onClick={() => void copy(`--include ${x.tag}`, x.tag)}
              title={t("tags.copyHint", { n: x.tag })}>{copied === x.tag ? t("tags.copied") : t("tags.copyInclude")}</button>
          </div>
          {open === x.tag && (
            <div style={{ marginTop: 6, paddingInlineStart: 8 }}>
              {x.files.map((f) => (
                <div key={f.file} style={{ marginBottom: 4 }}>
                  <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 12 }}
                    onClick={() => onJump(joinRoot(root, f.file), 1)}
                    title={t("tags.jumpHint", { n: f.file })}>
                    {f.file}
                  </span>
                  {f.tests.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 2 }}>
                      {f.tests.slice(0, 12).map((nm) => (
                        <span key={nm} className="pill" dir="auto" style={{ fontSize: 11 }}>{nm}</span>
                      ))}
                      {f.tests.length > 12 && <span className="muted" style={{ fontSize: 11 }}>+{f.tests.length - 12}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
