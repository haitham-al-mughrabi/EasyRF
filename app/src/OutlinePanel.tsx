import { useMemo, useState } from "react";
import { FlaskConical, ListTree, Package, Play, Search, Wrench } from "lucide-react";

type Sym = { kind: "section" | "test" | "keyword" | "var"; name: string; line: number; tags?: string[] };

function parseOutline(text: string): Sym[] {
  const out: Sym[] = [];
  const lines = text.split("\n");
  let section = "";
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? "";
    const sec = raw.match(/^\s*\*\*\*\s*(.+?)\s*\*{0,3}\s*$/);
    if (sec) {
      const n = (sec[1] ?? "").trim();
      section = n.toLowerCase();
      out.push({ kind: "section", name: n || "Section", line: i + 1 });
      continue;
    }
    if (/^\s*(#|$)/.test(raw)) continue;
    // Top-level cells (no leading whitespace) start a test / keyword / variable.
    if (/^\S/.test(raw)) {
      const name = raw.split(/\s{2,}|\t|\|/)[0]?.trim() ?? "";
      if (!name) continue;
      const ln = i + 1;
      if (section.includes("test") || section.includes("task")) {
        // Collect [Tags] from the following indented block (cap 30 lines).
        const tags: string[] = [];
        for (let j = i + 1; j < Math.min(lines.length, i + 30); j++) {
          const l = lines[j] ?? "";
          if (/^\S/.test(l) && l.trim()) break;
          const m = l.match(/^\s*\[Tags\]\s*(.+)$/i);
          if (m) tags.push(...m[1].split(/\s{2,}|\t|\s+/).map((s) => s.trim()).filter(Boolean));
        }
        out.push({ kind: "test", name, line: ln, tags });
      } else if (section.includes("keyword")) {
        out.push({ kind: "keyword", name, line: ln });
      } else if (section.includes("variable")) {
        const v = name.match(/^([$@&%]\{[^}]+\})/)?.[1] ?? name;
        out.push({ kind: "var", name: v, line: ln });
      }
    }
  }
  return out;
}

// Outline: structure of the current file — sections, tests, keywords,
// variables. Click to jump, Play icon to run a test, Search icon for usages.
export default function OutlinePanel({ file, content, onJump, onRunTest, onUsages }: {
  file: string;
  content: string;
  onJump: (line: number) => void;
  onRunTest: (name: string) => void;
  onUsages: (name: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [kind, setKind] = useState<"all" | "test" | "keyword" | "var">("all");
  const syms = useMemo(() => parseOutline(content ?? ""), [content]);
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return syms.filter((s) => s.kind !== "section")
      .filter((s) => kind === "all" || s.kind === kind)
      .filter((s) => !f || s.name.toLowerCase().includes(f));
  }, [syms, filter, kind]);
  const tests = syms.filter((s) => s.kind === "test").length;
  const kws = syms.filter((s) => s.kind === "keyword").length;

  if (!file) return <div className="muted">Open a file to see its outline.</div>;
  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <span title="Current file outline" style={{ flex: "none" }}><ListTree size={13} /></span>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter symbols…" style={{ flex: "1 1 auto", minWidth: 0, maxWidth: "100%" }} />
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} style={{ fontSize: 12, flex: "1 1 auto", minWidth: 0, maxWidth: "100%" }}>
          <option value="all">All ({tests + kws})</option>
          <option value="test">Tests ({tests})</option>
          <option value="keyword">Keywords ({kws})</option>
          <option value="var">Variables</option>
        </select>
      </div>
      {!shown.length && <div className="muted">No symbols match.</div>}
      {shown.map((s, i) => (
        <div key={`${s.line}-${i}`} className="git-row" style={{ alignItems: "center" }}>
          <span style={{ flex: "none" }}>
            {s.kind === "test" ? <FlaskConical size={12} /> : s.kind === "keyword" ? <Wrench size={12} /> : <Package size={12} />}
          </span>
          <span className="git-path" dir="auto" style={{ cursor: "pointer", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
            onClick={() => onJump(s.line)} title={`Line ${s.line} — click to jump`}>
            {s.name}
          </span>
          <span className="muted" style={{ fontSize: 11, flex: "none" }}>:{s.line}</span>
          {s.kind === "test" && (
            <button
              className="outline-icon-btn"
              onClick={() => onRunTest(s.name)}
              title={`Run "${s.name}"`}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 28, minHeight: 28, padding: 4, borderRadius: 7 }}
            >
              <Play size={14} />
            </button>
          )}
          {s.kind === "keyword" && (
            <button
              className="outline-icon-btn"
              onClick={() => onUsages(s.name)}
              title="Find usages"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 28, minHeight: 28, padding: 4, borderRadius: 7 }}
            >
              <Search size={15} />
            </button>
          )}
        </div>
      ))}
      <div className="muted" style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
        <Search size={11} /> {syms.length} symbols · <span dir="ltr">{file.split(/[/\\]/).slice(-1)[0]}</span>
      </div>
    </div>
  );
}
