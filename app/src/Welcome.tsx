import type { RecentProject } from "./settings";

export default function Welcome({ recents, onOpen, onBrowse, onNew, onRemove, onClear }: {
  recents: RecentProject[];
  onOpen: (path: string) => void;
  onBrowse: () => void;
  onNew: () => void;
  onRemove: (path: string) => void;
  onClear: () => void;
}) {
  return (
    <div className="welcome">
      <div className="welcome-hero">
        <div className="brand big">Easy<span>RF</span></div>
        <div className="tagline">Robot Framework workspace — Browser-first, layer-aware, cross-platform.</div>
        <div className="row" style={{ justifyContent: "center", marginTop: 16 }}>
          <button className="primary" onClick={onBrowse}>📁 Open project…</button>
          <button onClick={onNew}>✨ New from template</button>
        </div>
        <div className="shortcuts">
          <span><kbd>⌘K</kbd> commands</span>
          <span><kbd>⌘S</kbd> save (autosaves anyway)</span>
          <span><kbd>drag</kbd> keywords → editor</span>
        </div>
      </div>
      <div className="welcome-recents">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong>Recent projects</strong>
          {recents.length > 0 && <button onClick={onClear} title="Clear list">clear</button>}
        </div>
        {!recents.length && <div className="muted">Nothing yet — open a project or scaffold one from the musaned template.</div>}
        {recents.map((r) => (
          <div key={r.path} className="recent-row" onClick={() => onOpen(r.path)} title={r.path}>
            <div>
              <div className="recent-name">📁 {r.name}</div>
              <div className="src">{r.path} · {new Date(r.openedAt).toLocaleString()}</div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); onRemove(r.path); }} title="Remove from list">✕</button>
          </div>
        ))}
        <div className="muted" style={{ marginTop: 12 }}>
          Layers: UI Generic → Pages → Modules · API Calls → Actions · Tests use Modules/Actions only.<br />
          Imports are always root-relative. Validation runs on every save.
        </div>
      </div>
    </div>
  );
}
