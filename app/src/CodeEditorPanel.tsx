import { useState } from "react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import type { EditorSettings } from "./settings";
import { useT } from "./i18n";

// Dock panel for code-editor feature switches (same store as
// Settings → Code editor). Tabs = feature groups (categories), each with
// per-feature enable/disable, live on/total counts and a group toggle.
export default function CodeEditorPanel({
  editor,
  onEditorChange,
}: {
  editor: EditorSettings;
  onEditorChange: (patch: Partial<EditorSettings>) => void;
}) {
  const { lang } = useT();
  const [groupId, setGroupId] = useState<string>(CODE_EDITOR_GROUPS[0]?.id ?? "completions");
  const [query, setQuery] = useState("");

  const onCount = (keys: string[]) => keys.filter((k) => (editor as any)[k] !== false).length;
  const group = CODE_EDITOR_GROUPS.find((g) => g.id === groupId) ?? CODE_EDITOR_GROUPS[0];
  if (!group) return <div className="muted">No editor groups.</div>;
  const q = query.trim().toLowerCase();
  const items = q
    ? group.items.filter((it) => `${it.label} ${it.doc} ${it.key}`.toLowerCase().includes(q))
    : group.items;
  const keys = group.items.map((i) => i.key as string);
  const on = onCount(keys);
  const allOn = on === keys.length;

  const setGroup = (value: boolean) => {
    const next: any = {};
    for (const it of group.items) next[it.key as string] = value;
    onEditorChange(next);
  };

  return (
    <div className="codeeditor-panel" style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>
      <div className="row" style={{ margin: 0 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === "ar" ? "بحث…" : "Search…"}
          style={{ flex: 1, minWidth: 0, fontSize: 12 }}
        />
        {query && <button onClick={() => setQuery("")}>{lang === "ar" ? "مسح" : "Clear"}</button>}
      </div>
      {/* Sub-tabs: one feature group (category) at a time */}
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }} role="tablist" aria-label="Code editor groups">
        {CODE_EDITOR_GROUPS.map((g) => {
          const ks = g.items.map((i) => i.key as string);
          const c = onCount(ks);
          const active = g.id === group.id;
          return (
            <button
              key={g.id}
              role="tab"
              aria-selected={active}
              onClick={() => setGroupId(g.id)}
              title={`${g.title} · ${c}/${ks.length} on\n${g.blurb}`}
              style={{
                padding: "4px 10px",
                borderRadius: 999,
                fontSize: 12,
                border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
                background: active ? "var(--accent-soft, var(--panel))" : "transparent",
                fontWeight: active ? 700 : 400,
                opacity: c === 0 ? 0.55 : 1,
                whiteSpace: "nowrap",
                flex: "none",
              }}
            >
              {g.title} · {c}/{ks.length}
            </button>
          );
        })}
      </div>
      <div key={group.id} className="theme-group" role="tabpanel">
        <div className="theme-group-head" style={{ cursor: "default" }}>
          <span style={{ fontWeight: 700 }}>{group.title}</span>
          <span className="muted">· {on}/{keys.length}</span>
          <span style={{ flex: 1 }} />
          <button
            onClick={() => setGroup(!allOn)}
            title={allOn ? (lang === "ar" ? "تعطيل المجموعة" : "Disable group") : (lang === "ar" ? "تفعيل المجموعة" : "Enable group")}
          >
            {allOn ? (lang === "ar" ? "تعطيل" : "Disable") : (lang === "ar" ? "تفعيل" : "Enable")}
          </button>
        </div>
        <div className="muted" style={{ fontSize: 12, margin: "2px 0 6px" }}>{group.blurb}</div>
        {q && items.length === 0 && (
          <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج في هذه المجموعة." : "No matches in this group."}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {items.map((it) => {
            const checked = (editor as any)[it.key] !== false;
            return (
              <label key={it.key as string} className="checkline" style={{ alignItems: "flex-start", gap: 8, padding: "5px 6px", border: "1px solid var(--border)", borderRadius: 8 }} title={it.doc}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onEditorChange({ [it.key]: e.target.checked } as Partial<EditorSettings>)}
                  style={{ marginTop: 3 }}
                />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 13 }}>{it.label}</span>
                  <span className="muted" style={{ display: "block", fontSize: 12, lineHeight: 1.5 }}>{it.doc}</span>
                  {it.requires && (
                    <span style={{ display: "block", fontSize: 11, marginTop: 2, color: "var(--yellow)" }}>⚠ {it.requires}</span>
                  )}
                  {!checked && (
                    <span className="muted" style={{ display: "block", fontSize: 11 }}>OFF</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
