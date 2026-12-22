import type { ReactNode } from "react";
import { CODE_EDITOR_GROUPS } from "./codeEditorConfig";
import type { CodeEditorGroup, CodeEditorItem } from "./codeEditorConfig";

export function isMasterItem(it: CodeEditorItem): boolean {
  return /master/i.test(it.label) || /^master\b/i.test(it.doc);
}

export function countOn(editor: Record<string, unknown>, keys: string[]): number {
  return keys.filter((k) => (editor as any)[k] !== false).length;
}

/** Keys declared in `requiresKeys` that are currently switched OFF. */
export function missingRequires(item: CodeEditorItem, editor: Record<string, unknown>): string[] {
  return (item.requiresKeys ?? []).filter((k) => (editor as any)[k] === false);
}

export function groupCounts(editor: Record<string, unknown>): Record<string, { on: number; total: number }> {
  const out: Record<string, { on: number; total: number }> = {};
  for (const g of CODE_EDITOR_GROUPS) {
    const keys = g.items.map((i) => i.key as string);
    out[g.id] = { on: countOn(editor, keys), total: keys.length };
  }
  return out;
}

export type GroupMatch = { group: CodeEditorGroup; items: CodeEditorItem[] };

export function matchGroups(query: string): GroupMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: GroupMatch[] = [];
  for (const g of CODE_EDITOR_GROUPS) {
    const items = g.items.filter((it) =>
      `${it.label} ${it.doc} ${it.key as string} ${it.requires ?? ""} ${g.title}`.toLowerCase().includes(q),
    );
    if (items.length) out.push({ group: g, items });
  }
  return out;
}

/** Case-insensitive highlight of `query` inside `text`. */
export function Hi({ text, query }: { text: string; query: string }): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = String(text).toLowerCase();
  const needle = q.toLowerCase();
  const parts: ReactNode[] = [];
  let i = 0;
  let k = 0;
  for (;;) {
    const at = lower.indexOf(needle, i);
    if (at < 0) {
      parts.push(<span key={k++}>{String(text).slice(i)}</span>);
      break;
    }
    if (at > i) parts.push(<span key={k++}>{String(text).slice(i, at)}</span>);
    parts.push(
      <mark key={k++} className="ce-hl">
        {String(text).slice(at, at + q.length)}
      </mark>,
    );
    i = at + q.length;
  }
  return <>{parts}</>;
}

export function CodeCategorySelect({
  value,
  onChange,
  counts,
  disabled,
  label,
  id,
}: {
  value: string;
  onChange: (id: string) => void;
  counts: Record<string, { on: number; total: number }>;
  disabled?: boolean;
  label: string;
  id?: string;
}) {
  return (
    <label className="ce-select-wrap" title={label}>
      <span className="ce-select-ic" aria-hidden>
        ▦
      </span>
      <select
        id={id}
        className="ce-select"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
      >
        {CODE_EDITOR_GROUPS.map((g) => {
          const c = counts[g.id] ?? { on: g.items.length, total: g.items.length };
          return (
            <option key={g.id} value={g.id} title={`${g.title}\n${g.blurb}`}>
              {g.title} · {c.on}/{c.total}
            </option>
          );
        })}
      </select>
      <span className="ce-select-chev" aria-hidden>
        ▾
      </span>
    </label>
  );
}

export function CodeFeatureCard({
  item,
  checked,
  query,
  onToggle,
  onText,
  offText,
  blocked = false,
}: {
  item: CodeEditorItem;
  checked: boolean;
  query: string;
  onToggle: (next: boolean) => void;
  onText: string;
  offText: string;
  /** True when a required switch (see `requiresKeys`) is OFF. */
  blocked?: boolean;
}) {
  const master = isMasterItem(item);
  return (
    <label
      className={`ce-card${checked ? " on" : " off"}${master ? " master" : ""}${blocked ? " blocked" : ""}`}
      title={`${item.label} (${item.key as string})\n${item.doc}`}
    >
      <span className="ce-toggle">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(e.target.checked)}
          aria-label={item.label}
        />
        <span className="ce-track" aria-hidden>
          <span className="ce-knob" />
        </span>
      </span>
      <span className="ce-body">
        <span className="ce-title-row">
          <span className="ce-title">
            <Hi text={item.label} query={query} />
          </span>
          {master && <span className="ce-badge">MASTER</span>}
          <span className={`ce-state${checked ? " on" : " off"}`}>{checked ? onText : offText}</span>
        </span>
        <span className="ce-doc">
          <Hi text={item.doc} query={query} />
        </span>
        {item.requires && (
          <span className={`ce-req${blocked ? "" : " met"}`}>
            <span aria-hidden>{blocked ? "⚠" : "✓"}</span> <Hi text={item.requires} query={query} />
          </span>
        )}
        <span className="ce-key-row">
          <code className="ce-key">
            <Hi text={String(item.key)} query={query} />
          </code>
          {!checked && <span className="ce-offhint">{offText}</span>}
        </span>
      </span>
    </label>
  );
}
