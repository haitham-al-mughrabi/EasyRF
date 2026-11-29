import type { RecentProject } from "./settings";
import { useT } from "./i18n";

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
  const { t, lang } = useT();
  return (
    <div className="welcome">
      <div className="welcome-bg" aria-hidden="true" />
      <div className="welcome-grid">
        <div className="welcome-left">
          <div className="brand big"><img className="brand-icon big" src="/app-icon.png" alt="EasyRF" />Easy<span>RF</span></div>
          <div className="welcome-title">{t("welcome.title")}<br />{t("welcome.title2")}</div>
          <div className="tagline">
            {t("welcome.tagline")}
          </div>
          <div className="layer-strip">
            <span className="lbl">{t("welcome.layersTitle")}</span>
            <code className="term" dir="ltr">Generic → Pages → Modules</code>
            <code className="term" dir="ltr">Calls → Actions</code>
          </div>
          <div className="welcome-cta">
            <button className="primary big-btn" onClick={onNew}>{t("welcome.new")}</button>
            <button className="big-btn" onClick={onBrowse}>{t("welcome.open")}</button>
          </div>
          <div className="welcome-chips">
            <span className="pill ok">{t("welcome.chip1")}</span>
            <span className="pill">{t("welcome.chip2")}</span>
            <span className="pill">{t("welcome.chip3")}</span>
          </div>
          <div className="feat-grid">
            <div className="feat-card"><span className="feat-ic">⌘K</span><div><b>{t("welcome.c1t")}</b><span>{t("welcome.c1d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic">🧩</span><div><b>{t("welcome.c2t")}</b><span>{t("welcome.c2d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic">🧪</span><div><b>{t("welcome.c3t")}</b><span>{t("welcome.c3d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic">▶</span><div><b>{t("welcome.c4t")}</b><span>{t("welcome.c4d")}</span></div></div>
          </div>
          <div className="shortcuts">
            <span><kbd>⌘K</kbd> {t("welcome.shortcuts.commands")}</span>
            <span><kbd>⌘S</kbd> {t("welcome.shortcuts.save")}</span>
            <span><kbd>{t("welcome.shortcuts.dragKey")}</kbd> {t("welcome.shortcuts.drag")}</span>
            <span><kbd>ctrl/cmd+click</kbd> {t("welcome.shortcuts.jump")}</span>
          </div>
        </div>

        <div className="welcome-right">
          <div className="welcome-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <strong>{t("welcome.recent")}</strong>
              {recents.length > 0 && <button onClick={onClear} title={t("tip.clearList")}>{t("common.clear")}</button>}
            </div>
            <div className="welcome-scroll">
              {!recents.length && <div className="muted">{t("welcome.recent.empty")}</div>}
              {recents.map((r) => (
                <div key={r.path} className="recent-row" onClick={() => onOpen(r.path)} title={r.path}>
                  <div style={{ minWidth: 0 }}>
                    <div className="recent-name">📁 {r.name}</div>
                    <div className="src">{r.path} · {new Date(r.openedAt).toLocaleString()}</div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); onRemove(r.path); }} title={t("welcome.recent.remove")}>✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="welcome-card">
            <strong>{t("welcome.structure")}</strong>
            <div className="muted" style={{ margin: "2px 0 6px" }}>{t("welcome.structure.sub")}</div>
            <div className="struct-tree">
              {STRUCTURE.map((s) => (
                <div key={s.dir}>
                  <div className="tnode">📁 {s.dir}</div>
                  {s.kids.map((k) => (
                    <div key={k} className="tnode" style={{ paddingInlineStart: 26 }}>{lang === "ar" ? "┘" : "└"} {k}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="welcome-foot">
        <span>{t("welcome.footer")}</span>
        <span>{t("welcome.footer.keys")}</span>
      </div>
    </div>
  );
}
