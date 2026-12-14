// File history popup: same timeline as the File history dock panel,
// focused on one file. The panel auto-follows the current file; use the
// popup from the toolbar / menus for a large side-by-side compare.
import FileHistoryView from "./FileHistoryView";
import { useT } from "./i18n";

export default function FileHistoryModal({ root, absPath, buffer, theme, onClose, onRestored, onOpenGit, onNotify, confirmRestore }: {
  root: string;
  absPath: string;
  /** Current editor buffer (unsaved edits included) for comparisons. */
  buffer: string;
  theme: string;
  onClose: () => void;
  /** Reload tree + editor + badges after init/restore. */
  onRestored: () => void;
  onOpenGit: (rel: string) => void;
  onNotify: (msg: string, kind?: "success" | "error" | "info" | "warning") => void;
  /** Ask before restoring a version. Undefined/false-off restores immediately. */
  confirmRestore?: boolean;
}) {
  const { t } = useT();
  const name = absPath.split("/").slice(-1)[0] || absPath;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal fh-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t("fh.title", { n: name })}>
        <FileHistoryView
          root={root}
          absPath={absPath}
          buffer={buffer}
          theme={theme}
          onRestored={onRestored}
          onOpenGit={(rel) => { onOpenGit(rel); onClose(); }}
          onNotify={onNotify}
          onClose={onClose}
          confirmRestore={confirmRestore}
        />
      </div>
    </div>
  );
}
