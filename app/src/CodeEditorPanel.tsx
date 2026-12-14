import { useState } from "react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import type { EditorSettings } from "./settings";
import { sectionDefaults } from "./settings";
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
  const { lang, t } = useT();
  const [groupId, setGroupId] = useState<string>(CODE_EDITOR_GROUPS[0]?.id ?? "completions");
  const [query, setQuery] = useState("");
  const [pendingGroupReset, setPendingGroupReset] = useState<null | { title: string; items: string[] }>(null);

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
    <div className="codeeditor-panel" style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0, minWidth: 0, maxWidth: "100%" }}>
      <div className="row wrap" style={{ margin: 0 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === "ar" ? "بحث…" : "Search…"}
          style={{ flex: "1 1 140px", minWidth: 0, fontSize: 12, maxWidth: "100%" }}
        />
        {query && <button onClick={() => setQuery("")} style={{ flex: "none" }}>{lang === "ar" ? "مسح" : "Clear"}</button>}
      </div>
      {/* Sub-tabs: one feature group (category) at a time */}
      <div className="codeeditor-tabs" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, minWidth: 0, maxWidth: "100%" }} role="tablist" aria-label="Code editor groups">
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
                minHeight: 28,
                padding: "5px 12px",
                borderRadius: 999,
                fontSize: 12,
                lineHeight: 1.4,
                border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
                background: active ? "var(--accent-soft, var(--panel))" : "transparent",
                fontWeight: active ? 700 : 500,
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
      <div key={group.id} className="theme-group codeeditor-group" role="tabpanel" style={{ minWidth: 0, maxWidth: "100%" }}>
        <div className="theme-group-head codeeditor-group-head" style={{ cursor: "default", flexWrap: "wrap", rowGap: 6, minWidth: 0 }}>
          <span style={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere", flex: "1 1 auto" }}>{group.title}</span>
          <span className="muted" style={{ flex: "none" }}>· {on}/{keys.length}</span>
          <span className="codeeditor-head-spacer" style={{ flex: "1 1 auto", minWidth: 8 }} />
          <span className="codeeditor-head-actions" style={{ display: "flex", gap: 6, flexWrap: "wrap", minWidth: 0 }}>
          <button
            onClick={() => {
              setPendingGroupReset({
                title: group.title,
                items: group.items.map((it) => `${it.label} (${it.key as string})`),
              });
            }}
            title={(t as any)("settings.resetSectionHint")}
            style={{ flex: "none", whiteSpace: "nowrap", maxWidth: "100%" }}
          >
            ↺ {(t as any)("settings.resetGroup")}
          </button>
          <button
            onClick={() => setGroup(!allOn)}
            title={allOn ? (lang === "ar" ? "تعطيل المجموعة" : "Disable group") : (lang === "ar" ? "تفعيل المجموعة" : "Enable group")}
            style={{ flex: "none", whiteSpace: "nowrap", maxWidth: "100%" }}
          >
            {allOn ? (lang === "ar" ? "تعطيل" : "Disable") : (lang === "ar" ? "تفعيل" : "Enable")}
          </button>
          </span>
        </div>
        <div className="muted" style={{ fontSize: 12, margin: "2px 0 6px", overflowWrap: "break-word", minWidth: 0 }}>{group.blurb}</div>
        {q && items.length === 0 && (
          <div className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "لا نتائج في هذه المجموعة." : "No matches in this group."}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          {items.map((it) => {
            const checked = (editor as any)[it.key] !== false;
            return (
              <label key={it.key as string} className="checkline" style={{ alignItems: "flex-start", gap: 8, padding: "5px 6px", border: "1px solid var(--border)", borderRadius: 8, minWidth: 0, maxWidth: "100%" }} title={it.doc}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onEditorChange({ [it.key]: e.target.checked } as Partial<EditorSettings>)}
                  style={{ marginTop: 3 }}
                />
                <span style={{ flex: 1, minWidth: 0, maxWidth: "100%" }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 13, overflowWrap: "break-word" }}>{it.label}</span>
                  <span className="muted" style={{ display: "block", fontSize: 12, lineHeight: 1.5, overflowWrap: "break-word" }}>{it.doc}</span>
                  {it.requires && (
                    <span style={{ display: "block", fontSize: 11, marginTop: 2, color: "var(--yellow)", overflowWrap: "break-word" }}>⚠ {it.requires}</span>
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
      {pendingGroupReset && (
        <div className="modal-back" style={{ zIndex: 60 }} onClick={() => setPendingGroupReset(null)}>
          <div className="modal reset-modal" onClick={(e) => e.stopPropagation()}>
            <div className="reset-head">
              <span className="reset-ic" aria-hidden>↺</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="reset-ttl">{pendingGroupReset.title} <span className="reset-count">{pendingGroupReset.items.length}</span></div>
                <div className="reset-sub">{(t as any)("settings.confirmSectionReset")} {(t as any)("settings.noResetWithoutConfirm")}</div>
              </div>
            </div>
            <div className="reset-body">
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--muted)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
                {(t as any)("settings.willReset")}
              </div>
              <div className="reset-list" dir="auto">
                {pendingGroupReset.items.map((k) => {
                  const m = String(k).match(/^(.*)\s\(([^()]+)\)\s*$/);
                  const label = m ? m[1].trim() : String(k);
                  const key = m ? m[2].trim() : null;
                  return (
                    <div key={k} className="reset-item">
                      <span className="reset-dot" aria-hidden />
                      <span className="reset-label" title={String(k)}>{label}</span>
                      {key && <code className="reset-key">{key}</code>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="reset-foot">
              <span className="reset-note">{(t as any)("settings.resetPreviewNote")}</span>
              <button onClick={() => setPendingGroupReset(null)}>{(t as any)("common.cancel") ?? "Cancel"}</button>
              <button
                className="danger"
                style={{ color: "var(--red)" }}
                onClick={() => {
                  const defEd = sectionDefaults("editor") as any;
                  const next: any = {};
                  for (const it of group.items) next[it.key as string] = defEd[it.key as string];
                  onEditorChange(next);
                  setPendingGroupReset(null);
                }}
              >
                ↺ {(t as any)("settings.resetIt")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
