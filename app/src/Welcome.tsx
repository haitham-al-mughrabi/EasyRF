import type { RecentProject } from "./settings";

const STRUCTURE = [
  { dir: "POM/Keywords", kids: ["UI/Generic · UI/Pages · UI/Modules", "API/Calls · API/Actions", "DB/Commands · DB/Actions"] },
  { dir: "POM/Locators", kids: ["Shared · Training_Provider · …"] },
  { dir: "Libraries", kids: ["Keywords · Utilities · Variables · Scripts"] },
  { dir: "Resources", kids: ["Variables/* · Configurations · DataSources · Setup"] },
  { dir: "Tests · Results · robot.toml · easyrf.toml", kids: [] },
];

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
      <div className="welcome-bg" aria-hidden="true" />
      <div className="welcome-grid">
        <div className="welcome-left">
          <div className="brand big"><img className="brand-icon big" src="/app-icon.png" alt="EasyRF" />Easy<span>RF</span></div>
          <div className="welcome-title">Robot Framework workspace,<br />without the boilerplate.</div>
          <div className="tagline" style={{ textAlign: "left" }}>
            Browser-first UI automation with a layer-guarded POM — Generic → Pages → Modules,
            Calls → Actions. Imports stay root-relative. Validation runs on every save.
          </div>
          <div className="welcome-cta">
            <button className="primary big-btn" onClick={onNew}>✨ New from template</button>
            <button className="big-btn" onClick={onBrowse}>📁 Open project…</button>
          </div>
          <div className="welcome-chips">
            <span className="pill ok">Browser, not Selenium</span>
            <span className="pill">Root-relative imports</span>
            <span className="pill">Auto-indexed keywords</span>
          </div>
          <div className="feat-list">
            <div><b>⌘K</b> command palette — files, keywords, actions</div>
            <div><b>🧩 Builder</b> keywords with docs, args, returns + guaranteed imports</div>
            <div><b>🧪 Env</b> Python venvs, variable sets, Robot config per project</div>
            <div><b>▶ Run</b> suites with live picks, <b>📊 Results</b> from output.xml</div>
          </div>
          <div className="shortcuts" style={{ justifyContent: "flex-start" }}>
            <span><kbd>⌘K</kbd> commands</span>
            <span><kbd>⌘S</kbd> save</span>
            <span><kbd>drag</kbd> keywords → editor</span>
            <span><kbd>ctrl/cmd+click</kbd> jump to definition</span>
          </div>
        </div>

        <div className="welcome-right">
          <div className="welcome-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>Recent projects</strong>
              {recents.length > 0 && <button onClick={onClear} title="Clear list">clear</button>}
            </div>
            <div className="welcome-scroll">
              {!recents.length && <div className="muted">Nothing yet — scaffold the template or open a folder to get going.</div>}
              {recents.map((r) => (
                <div key={r.path} className="recent-row" onClick={() => onOpen(r.path)} title={r.path}>
                  <div style={{ minWidth: 0 }}>
                    <div className="recent-name">📁 {r.name}</div>
                    <div className="src">{r.path} · {new Date(r.openedAt).toLocaleString()}</div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); onRemove(r.path); }} title="Remove from list">✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="welcome-card">
            <strong>Template structure</strong>
            <div className="muted" style={{ margin: "2px 0 6px" }}>Every new project starts like your musaned layout.</div>
            <div className="struct-tree">
              {STRUCTURE.map((s) => (
                <div key={s.dir}>
                  <div className="tnode">📁 {s.dir}</div>
                  {s.kids.map((k) => (
                    <div key={k} className="tnode" style={{ paddingLeft: 26 }}>└ {k}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="welcome-foot">
        <span>EasyRF · Tauri + React · Windows / macOS / Linux</span>
        <span>Press <kbd>⌘K</kbd> anywhere to jump to files, keywords, or actions</span>
      </div>
    </div>
  );
}
