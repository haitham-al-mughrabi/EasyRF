import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { FlaskConical, Wrench } from "lucide-react";
import { joinRoot } from "./paths";

type Item = { kind: string; name: string; file: string; line: number };
type Coverage = { keywords_total: number; keywords_missing: Item[]; tests_total: number; tests_missing: Item[] };

function Bar({ pct }: { pct: number }) {
  const color = pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--yellow)" : "var(--red)";
  return (
    <div style={{ flex: 1, background: "var(--panel2)", borderRadius: 4, height: 10, minWidth: 80 }}>
      <div style={{ width: `${Math.round(pct)}%`, background: color, height: "100%", borderRadius: 4 }} />
    </div>
  );
}

// Docs Coverage: quality gate for [Documentation] — keywords and tests
// missing docs, per-group coverage bars, click to jump and fix. The export
// button renders a Markdown reference from the workspace index (names +
// docs + args) for wikis and reviews.
export default function DocsPanel({ root, onJump }: {
  root: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const { t } = useT();
  const [cov, setCov] = useState<Coverage | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<"keywords" | "tests">("keywords");
  const [exported, setExported] = useState("");

  async function exportDocs() {
    try {
      const idx = await api.indexWorkspace(root);
      const byFile = new Map<string, typeof idx.keywords>();
      for (const k of idx.keywords) {
        if (!byFile.has(k.source)) byFile.set(k.source, []);
        byFile.get(k.source)!.push(k);
      }
      const out = [`# ${t("docs.exportTitle")}`, ""];
      for (const [file, ks] of [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        out.push(`## \`${file}\``, "");
        for (const k of ks) {
          const args = k.args.length ? `(${k.args.join(", ")})` : "";
          out.push(`### ${k.name}${args}`, "");
          out.push(k.doc ? k.doc : `_${t("docs.noDoc")}_`, "");
        }
      }
      const blob = new Blob([out.join("\n")], { type: "text/markdown" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "easyrf-keywords.md";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setExported(t("docs.exported", { n: idx.keywords.length }));
      setTimeout(() => setExported(""), 2500);
    } catch (e: any) {
      setExported(String(e));
      setTimeout(() => setExported(""), 3000);
    }
  }

  useEffect(() => {
    if (!root) return;
    setErr("");
    setCov(null);
    api.projectDocs(root).then(setCov).catch((e) => setErr(String(e)));
  }, [root]);

  const list = useMemo(() => {
    if (!cov) return [];
    const f = filter.trim().toLowerCase();
    const src = tab === "keywords" ? cov.keywords_missing : cov.tests_missing;
    return f ? src.filter((x) => `${x.name}\n${x.file}`.toLowerCase().includes(f)) : src;
  }, [cov, tab, filter]);

  if (!root) return <div className="muted">{t("docs.openProject")}</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;
  if (!cov) return <div className="muted">{t("docs.computing")}</div>;

  const kwPct = cov.keywords_total ? ((cov.keywords_total - cov.keywords_missing.length) / cov.keywords_total) * 100 : 100;
  const tPct = cov.tests_total ? ((cov.tests_total - cov.tests_missing.length) / cov.tests_total) * 100 : 100;

  return (
    <div className="panel">
      <div className="panel-card" style={{ display: "flex", gap: 24, flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>
        <div style={{ flex: "1 1 160px", minWidth: 0 }}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <strong dir="auto">{t("docs.keywords")}</strong>
            <span className="muted" style={{ fontSize: 12 }} dir="ltr">
              {cov.keywords_total - cov.keywords_missing.length}/{cov.keywords_total} · {Math.round(kwPct)}%
            </span>
          </div>
          <div className="row" style={{ alignItems: "center", marginTop: 4 }}><Bar pct={kwPct} /></div>
        </div>
        <div style={{ flex: "1 1 160px", minWidth: 0 }}>
          <div className="row wrap" style={{ alignItems: "center" }}>
            <strong dir="auto">{t("docs.tests")}</strong>
            <span className="muted" style={{ fontSize: 12 }} dir="ltr">
              {cov.tests_total - cov.tests_missing.length}/{cov.tests_total} · {Math.round(tPct)}%
            </span>
          </div>
          <div className="row" style={{ alignItems: "center", marginTop: 4 }}><Bar pct={tPct} /></div>
        </div>
      </div>
      <div className="panel-card panel-toolbar">
        <button className={tab === "keywords" ? "active" : ""} onClick={() => setTab("keywords")}>
          {t("docs.keywords")} ({cov.keywords_missing.length})
        </button>
        <button className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}>
          {t("docs.tests")} ({cov.tests_missing.length})
        </button>
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("docs.filterPh")} style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <span style={{ flex: 1 }} />
        <button onClick={() => void exportDocs()} title={t("docs.exportHint")}>⤓ .md</button>
        <button onClick={() => {
          if (root) api.projectDocs(root).then(setCov).catch((e) => setErr(String(e)));
        }} title={t("common.refresh")}>{t("common.refresh")}</button>
      </div>
      {exported && <div className="muted" style={{ fontSize: 12, marginBottom: 6 }} dir="auto">{exported}</div>}
      <div className="panel-card docs-list">
      {!list.length && <div className="muted">{t("docs.clean")}</div>}
      {list.slice(0, 200).map((x, i) => (
        <div key={`${x.file}${x.line}${i}`} className="kwrow"
          onClick={() => onJump(joinRoot(root, x.file), x.line)}
          title={t("docs.jumpHint", { n: x.line })}>
          {tab === "keywords" ? <Wrench size={12} style={{ verticalAlign: "-2px" }} /> : <FlaskConical size={12} style={{ verticalAlign: "-2px" }} />} <span dir="auto">{x.name}</span>
          <div className="src" dir="ltr">{x.file}:{x.line}</div>
        </div>
      ))}
      {list.length > 200 && <div className="muted">{t("docs.andMore", { n: list.length - 200 })}</div>}
      </div>
    </div>
  );
}
