import { useState } from "react";
import { api } from "./api";

// Right panel: Keywords + Variables trees (from backend index scan).
// Each row is draggable; drop target is the editor (App.onDropInsert).
// For the shell: browse project files, list .resource keywords and ${VARS}.
export default function RightPanel({ projectRoot, onInsert }: { projectRoot: string; onInsert: (text: string, source?: string, hint?: string) => void }) {
  const [tab, setTab] = useState<"kw" | "vars">("kw");
  const [items, setItems] = useState<{ label: string; source: string; hint?: string }[]>([]);

  async function scan(kind: "kw" | "vars") {
    setTab(kind);
    if (!projectRoot) return;
    const tree: any = await api.listTree(projectRoot);
    const out: { label: string; source: string; hint?: string }[] = [];
    const walk = (n: any) => {
      if (!n.is_dir) {
        if (kind === "kw" && (n.path.endsWith(".resource") || (n.path.endsWith(".py") && n.path.includes("Libraries/Keywords")))) {
          out.push({ label: `${n.name}`, source: n.path });
        }
        if (kind === "vars" && (n.path.endsWith(".py") || n.path.includes("Endpoints") || n.path.includes("Constants"))) {
          out.push({ label: `${n.name}`, source: n.path });
        }
      }
      (n.children ?? []).forEach(walk);
    };
    walk(tree);
    setItems(out.slice(0, 500));
  }

  return (
    <div style={{ padding: 8 }}>
      <div style={{ display: "flex", gap: 4 }}>
        <button onClick={() => scan("kw")} style={{ fontWeight: tab === "kw" ? "bold" : undefined }}>Keywords</button>
        <button onClick={() => scan("vars")} style={{ fontWeight: tab === "vars" ? "bold" : undefined }}>Variables</button>
      </div>
      <div style={{ fontSize: 11, color: "#666", margin: "4px 0" }}>
        Drag into editor. Import auto-added from root (Resource/Variables/Library).
      </div>
      <div>
        {items.map((it) => (
          <div
            key={it.source}
            draggable
            onDragEnd={() => {
              const text = tab === "kw" ? it.label.replace(/\.resource$|\.py$/, "") : `\${${it.label.replace(/\W+/g, "_").toUpperCase()}}`;
              onInsert(text, it.source);
            }}
            style={{ cursor: "grab", padding: "2px 4px", borderBottom: "1px solid #eee", fontSize: 12 }}
            title={it.source}
          >
            {tab === "kw" ? "🔧 " : "📦 "}{it.label}
            <div style={{ fontSize: 10, color: "#999" }}>{it.source.replace(projectRoot, "").replace(/^[/\\]/, "")}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
