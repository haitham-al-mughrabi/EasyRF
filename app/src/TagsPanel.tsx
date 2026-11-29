import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { copyFallback } from "./dialog";

type TagEntry = { tag: string; count: number; files: { file: string; tests: string[] }[] };

// Tags Explorer: every `[Tags]` value in the project, aggregated with counts.
// Run by tag, copy `--include`, or jump to the defining test file.
export default function TagsPanel({ root, onJump, onRunTag }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
  onRunTag: (tag: string) => void;
}) {
  const { t } = useT();
  const [tags, setTags] = useState<TagEntry[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState("");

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
    <div>
      <div className="row wrap" style={{ marginBottom: 8 }}>
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("tags.filterPh")} style={{ width: 180 }} />
        <span className="muted" style={{ fontSize: 12 }}>
          {t("tags.summary", { t: tags.length, u: total })}
        </span>
        <span style={{ flex: 1 }} />
        <button onClick={() => { if (root) { setTags([]); setErr(""); api.projectTags(root).then(setTags).catch((e) => setErr(String(e))); } }}
          title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      {!shown.length && <div className="muted">{t("tags.empty")}</div>}
      {shown.map((x) => (
        <div key={x.tag} className="card" style={{ marginBottom: 6 }}>
          <div className="row" style={{ alignItems: "center" }}>
            <button className="pill" onClick={() => setOpen(open === x.tag ? null : x.tag)}
              title={t("tags.expandHint")} dir="ltr"
              style={{ fontFamily: "var(--mono)", fontSize: 12, cursor: "pointer" }}>
              {open === x.tag ? "▾ " : "▸ "}#{x.tag}
            </button>
            <span className="pill ok" title={t("tags.countHint")}>{x.count}</span>
            <span style={{ flex: 1 }} />
            <button onClick={() => onRunTag(x.tag)} title={t("tags.runHint", { n: x.tag })}>▶ {t("tags.run")}</button>
            <button onClick={() => void copy(`--include ${x.tag}`, x.tag)}
              title={t("tags.copyHint", { n: x.tag })}>{copied === x.tag ? t("tags.copied") : t("tags.copyInclude")}</button>
          </div>
          {open === x.tag && (
            <div style={{ marginTop: 6, paddingInlineStart: 8 }}>
              {x.files.map((f) => (
                <div key={f.file} style={{ marginBottom: 4 }}>
                  <span className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 12 }}
                    onClick={() => onJump(`${root.replace(/\/$/, "")}/${f.file}`, 1)}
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
