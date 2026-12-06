import type { RecentProject } from "./settings";
import { useT } from "./i18n";
import { formatDateTime } from "./format";
import { Folder, FolderPlus, FlaskConical, Play, Puzzle, Sparkles, X } from "lucide-react";
import { TEMPLATE_ORDER, TEMPLATE_ICONS, TEMPLATE_TITLE_KEYS, TEMPLATE_DESC_KEYS, type TemplateId } from "./ProjectWizard";

export default function Welcome({ recents, onOpen, onBrowse, onBrowseNew, onNew, onRemove, onClear }: {
  recents: RecentProject[];
  onOpen: (path: string) => void;
  onBrowse: () => void;
  onBrowseNew: () => void;
  onNew: (template?: TemplateId) => void;
  onRemove: (path: string) => void;
  onClear: () => void;
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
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
            <button className="primary big-btn btn-ic" onClick={() => onNew()}><Sparkles size={15} />{t("welcome.new")}</button>
            <button className="big-btn btn-ic" onClick={onBrowse}><Folder size={15} />{t("welcome.open")}</button>
            <button className="big-btn btn-ic" onClick={onBrowseNew} title={t("welcome.openNewHint")}><FolderPlus size={15} />{t("welcome.openNew")}</button>
          </div>
          <div className="welcome-chips">
            <span className="pill ok">{t("welcome.chip1")}</span>
            <span className="pill">{t("welcome.chip2")}</span>
            <span className="pill">{t("welcome.chip3")}</span>
          </div>
          <div className="feat-grid">
            <div className="feat-card"><span className="feat-ic">⌘K</span><div><b>{t("welcome.c1t")}</b><span>{t("welcome.c1d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic"><Puzzle size={19} /></span><div><b>{t("welcome.c2t")}</b><span>{t("welcome.c2d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic"><FlaskConical size={19} /></span><div><b>{t("welcome.c3t")}</b><span>{t("welcome.c3d")}</span></div></div>
            <div className="feat-card"><span className="feat-ic"><Play size={19} /></span><div><b>{t("welcome.c4t")}</b><span>{t("welcome.c4d")}</span></div></div>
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
                    <div className="recent-name"><Folder size={13} /> {r.name}</div>
                    <div className="src">{r.path} · {formatDateTime(new Date(r.openedAt), prefs)}</div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); onRemove(r.path); }} title={t("welcome.recent.remove")}><X size={13} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="welcome-card">
            <strong>{t("welcome.templates")}</strong>
            <div className="muted" style={{ margin: "2px 0 8px" }}>{t("welcome.templatesSub")}</div>
            <div className="tpl-pick-grid">
              {TEMPLATE_ORDER.map((id) => {
                const TplIcon = TEMPLATE_ICONS[id];
                return (
                <button key={id} className="tpl-pick-card" onClick={() => onNew(id)} title={t(TEMPLATE_DESC_KEYS[id])}>
                  <span className="tpl-pick-ic" aria-hidden="true"><TplIcon size={17} /></span>
                  <span className="tpl-pick-tx">
                    <b>{t(TEMPLATE_TITLE_KEYS[id])}</b>
                    <span className="muted">{t(TEMPLATE_DESC_KEYS[id])}</span>
                  </span>
                  <span className="tpl-pick-go" aria-hidden="true">→</span>
                </button>
                );
              })}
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
