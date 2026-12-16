import { useMemo, useState } from "react";
import { useT } from "./i18n";
import {
  SHORTCUT_DEFS,
  SHORTCUT_GROUPS,
  findConflicts,
  formatBinding,
  isMacPlatform,
  normalizeBinding,
  type ShortcutId,
  type ShortcutMap,
} from "./shortcuts";
import { DEFAULT_SHORTCUTS } from "./shortcuts";

function eventToBinding(e: React.KeyboardEvent): string | null {
  if (e.key === "Escape") return null;
  const mac = isMacPlatform();
  const parts: string[] = [];
  if (e.metaKey) parts.push(mac ? "mod" : "meta");
  if (e.ctrlKey) parts.push(mac ? "ctrl" : "mod");
  if (e.shiftKey) parts.push("shift");
  if (e.altKey) parts.push("alt");
  const k = e.key;
  if (["Control", "Shift", "Alt", "Meta"].includes(k)) return null;
  let key = k.length === 1 ? k.toLowerCase() : k.toLowerCase();
  if (key === " ") key = "space";
  // dedupe mod when both meta+ctrl pressed on win (meta->meta, ctrl->mod): keep both, fine.
  // dedupe identical (e.g. shouldn't happen)
  const deduped = [...new Set(parts)];
  // order canonical: mod, ctrl, meta, shift, alt
  const order = ["mod", "ctrl", "meta", "shift", "alt"];
  deduped.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return normalizeBinding([...deduped, key].join("+"));
}

function titleFor(def: (typeof SHORTCUT_DEFS)[number], t: (k: any, v?: any) => string, lang: string): string {
  const v = t(def.titleKey as any);
  if (v && v !== def.titleKey) return v;
  return lang === "ar" ? def.defaultTitleAr : def.defaultTitle;
}

/** Read-only searchable cheatsheet (F1 / palette). */
export function ShortcutsHelpModal({ shortcuts, onClose, onEdit }: {
  shortcuts: ShortcutMap; onClose: () => void; onEdit?: () => void;
}) {
  const { t, lang } = useT();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const groups = useMemo(() => {
    return SHORTCUT_GROUPS.map((g) => ({
      ...g,
      items: SHORTCUT_DEFS.filter((d) => d.group === g.id).filter((d) => {
        if (!query) return true;
        const title = (lang === "ar" ? d.defaultTitleAr : d.defaultTitle).toLowerCase();
        return title.includes(query) || d.id.includes(query) || (shortcuts[d.id] ?? "").includes(query);
      }),
    })).filter((g) => g.items.length);
  }, [query, shortcuts, lang]);

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px" }}>{t("sc.helpTitle" as any)}</h3>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
          {t("sc.helpSub" as any)}
        </div>
        <div className="row" style={{ marginBottom: 8 }}>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("sc.searchPh" as any)}
            style={{ flex: 1 }}
          />
          {onEdit && <button onClick={onEdit}>{t("sc.edit" as any)}</button>}
        </div>
        <div className="shortcuts-help-list">
          {groups.map((g) => (
            <div key={g.id} className="theme-group">
              <div className="theme-group-head" style={{ cursor: "default" }}>
                <span>{lang === "ar" ? g.ar : g.en}</span>
                <span className="muted">· {g.items.length}</span>
              </div>
              <div>
                {g.items.map((d) => (
                  <div key={d.id} className="shortcut-row">
                    <span className="shortcut-label">{titleFor(d, t, lang)}</span>
                    <span style={{ flex: 1 }} />
                    {shortcuts[d.id]
                      ? <kbd className="kbd">{formatBinding(shortcuts[d.id])}</kbd>
                      : <span className="muted" style={{ fontSize: 11 }}>{t("sc.unbound" as any)}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {!groups.length && <div className="muted">{t("sc.noMatch" as any)}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, gap: 8 }}>
          <button className="primary" onClick={onClose}>{t("common.done")}</button>
        </div>
      </div>
    </div>
  );
}

/** Editable list used inside Settings → Shortcuts. */
export default function ShortcutsEditor({ value, onChange }: {
  value: ShortcutMap; onChange: (next: ShortcutMap) => void;
}) {
  const { t, lang } = useT();
  const [q, setQ] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>(SHORTCUT_GROUPS[0]?.id ?? "general");
  const [capturing, setCapturing] = useState<ShortcutId | null>(null);
  const [captureError, setCaptureError] = useState("");
  const query = q.trim().toLowerCase();
  const conflicts = useMemo(() => findConflicts(value), [value]);
  const conflictIds = useMemo(() => {
    const s = new Set<ShortcutId>();
    for (const ids of conflicts.values()) ids.forEach((id) => s.add(id));
    return s;
  }, [conflicts]);

  const groups = useMemo(() => {
    return SHORTCUT_GROUPS.map((g) => ({
      ...g,
      items: SHORTCUT_DEFS.filter((d) => d.group === g.id).filter((d) => {
        if (!query) return true;
        const title = (lang === "ar" ? d.defaultTitleAr : d.defaultTitle).toLowerCase();
        return title.includes(query) || d.id.includes(query) || (value[d.id] ?? "").includes(query);
      }),
    })).filter((g) => g.items.length);
  }, [query, value, lang]);
  // When searching, show all matching groups; otherwise show active tab only.
  const visibleGroups = query ? groups : groups.filter((g) => g.id === activeGroup);

  function setOne(id: ShortcutId, binding: string) {
    onChange({ ...value, [id]: normalizeBinding(binding) });
  }

  return (
    <div>
      <div className="s-head">
        <span className="s-head-ic" aria-hidden>⌨</span>
        <div className="tx">
          <div className="ttl">{t("settings.tab.shortcuts" as any)} <span className="s-count">{SHORTCUT_DEFS.length}</span></div>
          <div className="sub">{t("sc.editorHint" as any)}</div>
        </div>
        <div className="acts">
          <button className="s-reset" onClick={() => onChange({ ...DEFAULT_SHORTCUTS })} title={t("sc.resetHint" as any)}>↺ {t("sc.reset" as any)}</button>
        </div>
      </div>
      <div className="sc-top-card">
        <div className="sc-search-row">
          <div className="sc-search-wrap">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("sc.searchPh" as any)}
              aria-label={t("sc.searchPh" as any)}
            />
          </div>
          {q && <button onClick={() => setQ("")}>{t("common.clear")}</button>}
          {!q && (
            <button
              className="sc-reset-all"
              onClick={() => onChange({ ...DEFAULT_SHORTCUTS })}
              title={t("sc.resetHint" as any)}
            >
              ↺ {t("sc.reset" as any)}
            </button>
          )}
        </div>
        {conflicts.size > 0 && (
          <div className="sc-conflict">
            <span aria-hidden style={{ flex: "none" }}>⚠</span>
            <span><strong>{t("sc.conflict" as any)}:</strong> {[...conflicts.entries()].map(([b, ids]) => (
              <span key={b} style={{ marginInlineEnd: 8 }}>
                <kbd className="kbd">{formatBinding(b)}</kbd> → {ids.join(", ")}
              </span>
            ))}</span>
          </div>
        )}
        {!query && (
          <div className="sc-groups" role="tablist" aria-label="Shortcut groups">
            {SHORTCUT_GROUPS.map((g) => {
              const count = SHORTCUT_DEFS.filter((d) => d.group === g.id).length;
              const isActive = g.id === activeGroup;
              return (
                <button
                  key={g.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveGroup(g.id)}
                  title={`${lang === "ar" ? g.ar : g.en} · ${count}`}
                >
                  {lang === "ar" ? g.ar : g.en} <span className="sc-count">· {count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {visibleGroups.map((g) => (
        <div key={g.id} className="theme-group">
          <div className="theme-group-head" style={{ cursor: "default" }}>
            <span>{lang === "ar" ? g.ar : g.en}</span>
            <span className="muted">· {g.items.length}</span>
          </div>
          <div>
            {g.items.map((d) => {
              const cur = value[d.id] ?? "";
              const isDup = conflictIds.has(d.id);
              const isCap = capturing === d.id;
              return (
                <div key={d.id} className={`shortcut-row${isDup ? " dup" : ""}`}>
                  <span className="shortcut-label" title={d.id}>{titleFor(d, t, lang)}</span>
                  <span style={{ flex: 1 }} />
                  {isCap ? (
                    <input
                      autoFocus
                      className="shortcut-capture"
                      placeholder={t("sc.pressKeys" as any)}
                      onKeyDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.key === "Escape") { setCapturing(null); setCaptureError(""); return; }
                        if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
                        const b = eventToBinding(e);
                        if (b) {
                          setOne(d.id, b);
                          setCapturing(null);
                          setCaptureError("");
                        } else {
                          setCaptureError(t("sc.pressKeys" as any));
                        }
                      }}
                      onBlur={() => { setCapturing(null); setCaptureError(""); }}
                    />
                  ) : (
                    <>
                      {cur
                        ? <button className="kbd-btn" onClick={() => { setCapturing(d.id); setCaptureError(""); }} title={t("sc.clickToRemap" as any)}><kbd className="kbd">{formatBinding(cur)}</kbd></button>
                        : <button className="kbd-btn muted" onClick={() => { setCapturing(d.id); setCaptureError(""); }} title={t("sc.clickToRemap" as any)}>—</button>}
                      {cur && (
                        <button onClick={() => setOne(d.id, "")} title={t("sc.clear" as any)} style={{ marginInlineStart: 4 }}>✕</button>
                      )}
                      {cur !== d.default && (
                        <button onClick={() => setOne(d.id, d.default)} title={t("sc.restoreDefault" as any)} style={{ marginInlineStart: 4 }}>↺</button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {!groups.length && <div className="muted">{t("sc.noMatch" as any)}</div>}
      {captureError && <div className="muted" style={{ marginTop: 4 }}>{captureError} · Esc {t("common.cancel")}</div>}
    </div>
  );
}
