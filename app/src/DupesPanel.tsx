import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { FlaskConical, Wrench } from "lucide-react";
import { copyFallback } from "./dialog";
import { joinRoot } from "./paths";

type Dupe = { kind: string; name: string; defs: { file: string; line: number }[] };

// Duplicates: the same keyword defined in more than one place
// (case-insensitive — Robot resolves by import order, so collisions are a
// correctness risk) or the same test name twice in one suite file.
export default function DupesPanel({ root, onJump }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const { t } = useT();
  const [dupes, setDupes] = useState<Dupe[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState<"all" | "keyword" | "test">("all");

  useEffect(() => {
    if (!root) return;
    setErr("");
    api.projectDuplicates(root).then(setDupes).catch((e) => setErr(String(e)));
  }, [root]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return dupes
      .filter((g) => kind === "all" || g.kind === kind)
      .filter((g) => !f || `${g.name}\n${g.defs.map((d) => d.file).join("\n")}`.toLowerCase().includes(f));
  }, [dupes, filter, kind]);

  const kwCount = dupes.filter((g) => g.kind === "keyword").length;
  const tCount = dupes.filter((g) => g.kind === "test").length;

  if (!root) return <div className="muted">{t("dupes.openProject")}</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("dupes.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} title={t("dupes.kindHint")} style={{ fontSize: 12 }}>
          <option value="all">{t("dupes.kind.all")}</option>
          <option value="keyword">{t("dupes.kind.keyword", { n: kwCount })}</option>
          <option value="test">{t("dupes.kind.test", { n: tCount })}</option>
        </select>
        <span className="muted" style={{ fontSize: 12 }}>{t("dupes.summary", { n: dupes.length })}</span>
        <span style={{ flex: 1 }} />
        <button onClick={() => {
          if (root) api.projectDuplicates(root).then(setDupes).catch((e) => setErr(String(e)));
        }} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      {!dupes.length && <div className="muted">{t("dupes.clean")}</div>}
      {dupes.length > 0 && !shown.length && <PanelEmpty id="dupes" title={t("dupes.empty")} />}
      {shown.map((g) => (
        <div key={`${g.kind}${g.name}`} className="panel-card">
          <div className="row wrap" style={{ alignItems: "center" }}>
            <span title={g.kind === "keyword" ? t("dupes.isKeyword") : t("dupes.isTest")}>
              {g.kind === "keyword" ? <Wrench size={12} style={{ verticalAlign: "-2px" }} /> : <FlaskConical size={12} style={{ verticalAlign: "-2px" }} />}
            </span>
            <b dir="auto" style={{ overflowWrap: "anywhere" }}>{g.name}</b>
            <span className="pill" style={{ background: "var(--red-soft)", color: "var(--red)" }}
              title={t("dupes.defsHint")}>×{g.defs.length}</span>
            <span style={{ flex: 1 }} />
            <button onClick={() => {
              try {
                void navigator.clipboard.writeText(g.name);
              } catch {
                copyFallback(g.name);
              }
            }} title={t("dupes.copyHint")}>⧉</button>
          </div>
          <div style={{ marginTop: 4, paddingInlineStart: 8 }}>
            {g.defs.map((d, i) => (
              <div key={`${d.file}${d.line}${i}`} className="git-row">
                <span className="git-path" dir="ltr" style={{ cursor: "pointer" }}
                  onClick={() => onJump(joinRoot(root, d.file), d.line)}
                  title={t("dupes.jumpHint", { n: d.line })}>
                  {d.file}:{d.line}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
