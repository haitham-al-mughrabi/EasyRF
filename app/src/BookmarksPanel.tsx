import { useEffect, useMemo, useState } from "react";
import { useT } from "./i18n";
import PanelEmpty from "./PanelEmpty";
import { confirmNative } from "./dialog";
import { formatDateTime } from "./format";
import { stripRootPrefix } from "./paths";

type Bookmark = { id: string; label: string; file: string; line: number; updated: number };

const LS_KEY = "easyrf.bookmarks.v1";

function loadAll(root: string): Bookmark[] {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, Bookmark[]>;
    const list = all[root];
    if (!Array.isArray(list)) return [];
    return list
      .filter((b) => b && typeof b.file === "string" && b.file)
      .map((b) => ({
        id: String((b as any).id ?? Date.now()),
        label: String((b as any).label ?? ""),
        file: String((b as any).file),
        line: Math.max(1, Math.floor(Number((b as any).line) || 1)),
        updated: Number((b as any).updated ?? Date.now()),
      }))
      .slice(0, 500);
  } catch {
    return [];
  }
}

function storeAll(root: string, list: Bookmark[]) {
  try {
    const all = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}") as Record<string, Bookmark[]>;
    all[root] = list.slice(0, 500);
    localStorage.setItem(LS_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
}

function relOf(root: string, abs: string) {
  return stripRootPrefix(root, abs);
}

// Bookmarks: pin files + lines per project, jump back in one click.
// Pure frontend (localStorage) — no backend round-trip.
export default function BookmarksPanel({ root, currentFile, onJump }: {
  root: string;
  currentFile: string;
  onJump: (absPath: string, line: number) => void;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
  const [items, setItems] = useState<Bookmark[]>([]);
  const [filter, setFilter] = useState("");
  const [label, setLabel] = useState("");
  const [line, setLine] = useState("1");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (root) setItems(loadAll(root));
    else setItems([]);
    setEditingId(null);
    setLabel("");
    setLine("1");
  }, [root]);

  function save(next: Bookmark[]) {
    setItems(next);
    if (root) storeAll(root, next);
  }

  function addCurrent() {
    if (!currentFile) return;
    const ln = Math.max(1, Math.floor(Number(line) || 1));
    const b: Bookmark = {
      id: `${Date.now()}`,
      label: label.trim() || `${relOf(root, currentFile)}:${ln}`,
      file: currentFile,
      line: ln,
      updated: Date.now(),
    };
    save([b, ...items]);
    setLabel("");
  }

  function saveEdit() {
    if (!editingId) return;
    const ln = Math.max(1, Math.floor(Number(line) || 1));
    save(items.map((b) => (b.id === editingId
      ? { ...b, label: label.trim() || b.label, line: ln, updated: Date.now() }
      : b)));
    setEditingId(null);
    setLabel("");
    setLine("1");
  }

  function importFile(f: File) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const arr = JSON.parse(String(r.result ?? "[]"));
        if (!Array.isArray(arr)) throw new Error("bad file");
        const fresh: Bookmark[] = arr
          .filter((b: any) => b && typeof b.file === "string" && b.file)
          .slice(0, 100)
          .map((b: any, i: number) => ({
            id: `${Date.now()}-${i}`,
            label: String(b.label ?? b.file ?? "").slice(0, 120) || String(b.file),
            file: String(b.file),
            line: Math.max(1, Math.floor(Number(b.line) || 1)),
            updated: Date.now(),
          }));
        if (fresh.length) save([...fresh, ...items].slice(0, 500));
      } catch { /* ignore bad file */ }
    };
    r.readAsText(f);
  }

  function exportMd() {
    const body = [`# ${t("bookmarks.exportTitle")}`, ""]
      .concat(items.map((b) => `- [ ] **${b.label}** — \`${relOf(root, b.file)}\` :${b.line}`))
      .join("\n");
    const blob = new Blob([body], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-bookmarks-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? items.filter((b) => `${b.label}\n${b.file}`.toLowerCase().includes(f)) : items;
    return [...list].sort((a, b) => b.updated - a.updated);
  }, [items, filter]);

  if (!root) return <div className="muted">{t("bookmarks.openProject")}</div>;

  return (
    <div className="panel">
      <div className="panel-card panel-toolbar">
        <input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={t("bookmarks.filterPh")} style={{ flex: "0 1 150px", minWidth: 0, maxWidth: "100%" }} />
        <input value={label} onChange={(e) => setLabel(e.target.value)}
          placeholder={t("bookmarks.labelPh")} style={{ flex: "0 1 150px", minWidth: 0, maxWidth: "100%" }} />
        <input value={line} onChange={(e) => setLine(e.target.value)} inputMode="numeric"
          placeholder={t("bookmarks.linePh")} dir="ltr" style={{ width: 64, fontFamily: "var(--mono)" }} />
        {editingId ? (
          <>
            <button className="primary" onClick={saveEdit} title={t("bookmarks.saveHint")}>✓ {t("common.save")}</button>
            <button onClick={() => { setEditingId(null); setLabel(""); setLine("1"); }}>{t("common.cancel")}</button>
          </>
        ) : (
          <button className="primary" disabled={!currentFile} onClick={addCurrent}
            title={currentFile ? t("bookmarks.addHint", { n: relOf(root, currentFile) }) : t("bookmarks.noFile")}>
            + {t("bookmarks.add")}
          </button>
        )}
        <span style={{ flex: 1 }} />
        <button onClick={() => void exportMd()} disabled={!items.length} title={t("bookmarks.exportHint")}>⤓ .md</button>
        <label className="pill" style={{ cursor: "pointer" }} title={t("bookmarks.importHint")}>
          {t("bookmarks.import")}
          <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) importFile(f);
          }} />
        </label>
      </div>
      {!currentFile && <div className="muted" style={{ marginBottom: 6 }}>{t("bookmarks.noFile")}</div>}
      <div className="panel-card bookmarks-list">
      {!shown.length && <PanelEmpty id="bookmarks" title={t("bookmarks.empty")} />}
      {shown.map((b) => (
        <div key={b.id} className="git-row">
          <span style={{ color: "var(--yellow)" }} title={t("bookmarks.pin")}>★</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span dir="auto" style={{ overflowWrap: "anywhere" }}>{b.label}</span>
            <span className="git-path" dir="ltr" style={{ marginInlineStart: 8, cursor: "pointer" }}
              onClick={() => onJump(b.file, b.line)} title={t("bookmarks.jumpHint", { n: b.line })}>
              {relOf(root, b.file)}:{b.line}
            </span>
            <div className="muted" style={{ fontSize: 11 }}>{formatDateTime(new Date(b.updated), prefs)}</div>
          </span>
          <button onClick={() => onJump(b.file, b.line)} title={t("bookmarks.jumpHint", { n: b.line })}>↖</button>
          <button onClick={() => { setEditingId(b.id); setLabel(b.label); setLine(String(b.line)); }} title={t("bookmarks.editHint")}>✎</button>
          <button onClick={() => {
            void confirmNative(t("bookmarks.confirmDelete")).then((ok) => {
              if (ok) save(items.filter((x) => x.id !== b.id));
            });
          }} title={t("common.delete")} style={{ color: "var(--red)" }}>✕</button>
        </div>
      ))}
      </div>
    </div>
  );
}
