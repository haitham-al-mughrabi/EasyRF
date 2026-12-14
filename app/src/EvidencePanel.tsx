import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { joinRoot } from "./paths";
import { Image as ImageIcon } from "lucide-react";
import PanelEmpty from "./PanelEmpty";

const IMG_RE = /\.(png|jpe?g|gif|webp|bmp|svg)$/i;

// Evidence: screenshots + logs under Results/ (or anywhere list_results
// returns). Thumbnails open in the main viewer; failures surface first by
// name match (fail screenshots usually embed the test name + timestamp).
export default function EvidencePanel({ root, onView }: {
  root: string;
  onView: (absPath: string) => void;
}) {
  const [files, setFiles] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("");
  const [onlyImg, setOnlyImg] = useState(true);

  async function load() {
    if (!root) return;
    setErr("");
    try {
      setFiles(await api.listResults(root));
    } catch (e: any) {
      setErr(String(e?.message ?? e));
    }
  }
  useEffect(() => { void load(); }, [root]);

  const f = filter.trim().toLowerCase();
  const shown = useMemo(() => {
    let list = onlyImg ? files.filter((x) => IMG_RE.test(x)) : files;
    if (f) list = list.filter((x) => x.toLowerCase().includes(f));
    const score = (x: string) => (/fail/i.test(x) ? 0 : /screenshot|embed/i.test(x) ? 1 : 2);
    return [...list].sort((a, b) => score(a) - score(b) || b.localeCompare(a)).slice(0, 300);
  }, [files, filter, onlyImg, f]);

  const imgs = files.filter((x) => IMG_RE.test(x)).length;

  if (!root) return <div className="muted">Open a project to browse evidence.</div>;
  if (err) return <div style={{ color: "var(--red)" }}>{err}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <ImageIcon size={13} />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter name…" style={{ flex: "1 1 140px", minWidth: 0, maxWidth: "100%" }} />
        <label className="muted" style={{ fontSize: 12 }}>
          <input type="checkbox" checked={onlyImg} onChange={(e) => setOnlyImg(e.target.checked)} /> images only ({imgs})
        </label>
        <span style={{ flex: 1 }} />
        <button onClick={() => void load()} title="Refresh">↻</button>
      </div>
      {!shown.length && <PanelEmpty id="evidence" title="No evidence files yet — run a suite with screenshots enabled." />}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(160px, 100%), 1fr))", gap: 8, minWidth: 0 }}>
        {shown.map((rel) => (
          <div key={rel} className="panel-card" style={{ padding: 6 }}>
            <div className="git-path" dir="ltr" style={{ cursor: "pointer", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              onClick={() => onView(joinRoot(root, rel))} title={`${rel} — click to view`}>
              {/fail/i.test(rel) ? "✗ " : ""}{rel.split("/").slice(-1)[0]}
            </div>
            <div className="muted" dir="ltr" style={{ fontSize: 10, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={rel}>
              {rel.split("/").slice(0, -1).join("/")}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
