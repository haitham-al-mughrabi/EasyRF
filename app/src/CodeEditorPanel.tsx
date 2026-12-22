import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import type { EditorSettings } from "./settings";
import { sectionDefaults } from "./settings";
import { useT } from "./i18n";
import {
  CodeCategorySelect,
  CodeFeatureCard,
  countOn,
  groupCounts,
  matchGroups,
  missingRequires,
} from "./codeEditorUI";

// Dock panel for code-editor feature switches (same store as
// Settings → Code editor). Dropdown picks one category at a time;
// search looks across ALL categories.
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

  const counts = useMemo(() => groupCounts(editor as any), [editor]);
  const group = CODE_EDITOR_GROUPS.find((g) => g.id === groupId) ?? CODE_EDITOR_GROUPS[0];
  const searching = query.trim().length > 0;
  const matches = useMemo(() => matchGroups(query), [query]);
  const totalMatches = matches.reduce((n, m) => n + m.items.length, 0);

  if (!group) return <div className="muted">No editor groups.</div>;
  const keys = group.items.map((i) => i.key as string);
  const on = counts[group.id]?.on ?? countOn(editor as any, keys);
  const allOn = on === keys.length;
  const allOff = on === 0;

  const setGroupKeys = (g: typeof group, value: boolean) => {
    const next: any = {};
    for (const it of g.items) next[it.key as string] = value;
    onEditorChange(next);
  };

  const onText = lang === "ar" ? "مفعّل" : "ON";
  const offText = "OFF";
  const resetLabel = (t as any)("settings.resetGroup") ?? (lang === "ar" ? "إعادة" : "Reset");
  const enableLabel = lang === "ar" ? "تفعيل" : "Enable";
  const disableLabel = lang === "ar" ? "تعطيل" : "Disable";

  const openReset = (g: typeof group) => {
    setPendingGroupReset({
      title: g.title,
      items: g.items.map((it) => `${it.label} (${it.key as string})`),
    });
  };

  return (
    <div className="codeeditor-panel ce" style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0, minWidth: 0, maxWidth: "100%" }}>
      {/* Global search — across all categories, not just the open one */}
      <div className="ce-search">
        <span className="ce-search-ic" aria-hidden>
          <Search size={16} />
        </span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === "ar" ? "بحث في كل الفئات…" : "Search all categories…"}
          aria-label={lang === "ar" ? "بحث في كل الفئات" : "Search all categories"}
        />
        {query && (
          <button className="ce-clear" onClick={() => setQuery("")} title={lang === "ar" ? "مسح" : "Clear"}>
            ✕
          </button>
        )}
      </div>

      {/* Two rows: category dropdown on top, group actions share the row below */}
      <div className="ce-bar" role="toolbar" aria-label={lang === "ar" ? "الفئة وإجراءاتها" : "Category and actions"}>
        <CodeCategorySelect
          value={group.id}
          onChange={setGroupId}
          counts={counts}
          label={lang === "ar" ? "فئة ميزات المحرر" : "Code editor category"}
        />
        <div className="ce-actions">
          <button
            className="btn-sm"
            onClick={() => openReset(group)}
            title={`${(t as any)("settings.resetSectionHint") ?? ""}\n${group.title}`}
          >
            ↺ <span className="ce-btn-txt">{resetLabel}</span>
          </button>
          <button
            className="btn-sm"
            onClick={() => setGroupKeys(group, true)}
            disabled={allOn}
            title={lang === "ar" ? "تفعيل كل عناصر هذه الفئة" : "Enable every switch in this category"}
          >
            ✓ <span className="ce-btn-txt">{enableLabel}</span>
          </button>
          <button
            className="btn-sm"
            onClick={() => setGroupKeys(group, false)}
            disabled={allOff}
            title={lang === "ar" ? "تعطيل كل عناصر هذه الفئة" : "Disable every switch in this category"}
          >
            ✕ <span className="ce-btn-txt">{disableLabel}</span>
          </button>
        </div>
      </div>

      {searching ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <div className="ce-result-summary">
            <span>
              {lang === "ar"
                ? `${totalMatches} نتيجة في ${matches.length} فئات`
                : `${totalMatches} match${totalMatches === 1 ? "" : "es"} in ${matches.length} categor${matches.length === 1 ? "y" : "ies"}`}
            </span>
            <span style={{ flex: 1 }} />
            {totalMatches > 0 && (
              <>
                <button
                  className="btn-sm"
                  onClick={() => {
                    const next: any = {};
                    for (const m of matches) for (const it of m.items) next[it.key as string] = true;
                    onEditorChange(next);
                  }}
                >
                  ✓ {enableLabel}
                </button>
                <button
                  className="btn-sm"
                  onClick={() => {
                    const next: any = {};
                    for (const m of matches) for (const it of m.items) next[it.key as string] = false;
                    onEditorChange(next);
                  }}
                >
                  ✕ {disableLabel}
                </button>
              </>
            )}
          </div>
          {matches.length === 0 && (
            <div className="ce-empty">
              {lang === "ar" ? "لا نتائج في أي فئة." : "No matches in any category."}
            </div>
          )}
          {matches.map(({ group: g, items }) => {
            const gkeys = g.items.map((i) => i.key as string);
            const gon = counts[g.id]?.on ?? countOn(editor as any, gkeys);
            return (
              <div key={g.id} className="ce-result">
                <div className="ce-result-head">
                  <button className="ce-result-title" onClick={() => { setGroupId(g.id); }} title={g.blurb}>
                    {g.title}
                  </button>
                  <span className="pill">
                    {items.length}/{g.items.length} · {gon}/{gkeys.length} {onText}
                  </span>
                  <span style={{ flex: 1 }} />
                  <button className="btn-sm" onClick={() => setGroupId(g.id)} title={g.blurb}>
                    {lang === "ar" ? "فتح" : "Open"}
                  </button>
                </div>
                <div className="ce-list">
                  {items.map((it) => {
                    const checked = (editor as any)[it.key] !== false;
                    return (
                      <CodeFeatureCard
                        key={it.key as string}
                        item={it}
                        checked={checked}
                        query={query}
                        onText={onText}
                        offText={offText}
                        blocked={missingRequires(it, editor as any).length > 0}
                        onToggle={(next) => onEditorChange({ [it.key]: next } as Partial<EditorSettings>)}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div key={group.id} className="theme-group ce-group" role="tabpanel" style={{ minWidth: 0, maxWidth: "100%" }}>
          <div className="ce-meta">
            <div className="ce-meta-top">
              <span className="ce-meta-title">{group.title}</span>
              <span className="pill">
                {on}/{keys.length} {onText}
              </span>
            </div>
            <div className="ce-prog" aria-hidden>
              <i style={{ width: `${keys.length ? Math.round((on / keys.length) * 100) : 0}%` }} />
            </div>
            <div className="muted ce-blurb">{group.blurb}</div>
          </div>
          <div className="ce-list">
            {group.items.map((it) => {
              const checked = (editor as any)[it.key] !== false;
              return (
                <CodeFeatureCard
                  key={it.key as string}
                  item={it}
                  checked={checked}
                  query=""
                  onText={onText}
                  offText={offText}
                  blocked={missingRequires(it, editor as any).length > 0}
                  onToggle={(next) => onEditorChange({ [it.key]: next } as Partial<EditorSettings>)}
                />
              );
            })}
          </div>
        </div>
      )}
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
