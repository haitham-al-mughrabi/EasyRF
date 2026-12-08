import { useEffect, useState } from "react";
import { MenuShell } from "./menu";
import {
  Box,
  Brush,
  ChevronRight,
  ClipboardPaste,
  Compass,
  Copy,
  Eye,
  Play,
  Plus,
  Scissors,
  Table,
  Wrench,
} from "lucide-react";

export type EdMenuItem = {
  id: string;
  label: string;
  order?: number;
  run: (ed: any) => void;
};

type SubKey = "navigate" | "refactor" | "run" | "cells" | "surround" | "new" | "view";

// Robot-only action ids (hidden for Python/plaintext files).
const RF_SUBS: Record<SubKey, string[]> = {
  navigate: [
    "easyrf.revealInExplorer",
    "easyrf.gotoTest",
    "easyrf.gotoSymbol",
    "easyrf.gotoNextTest",
    "easyrf.gotoPrevTest",
    "easyrf.gotoMatchingControl",
  ],
  refactor: [
    "easyrf.findUsages",
    "easyrf.renameKeyword",
    "easyrf.renameVariable",
    "easyrf.extractKeyword",
    "easyrf.extractVar",
    "easyrf.inlineVar",
    "easyrf.organizeImports",
    "easyrf.fixImports",
    "easyrf.removeUnusedImports",
    "easyrf.removeUnusedKeywords",
    "easyrf.modernizeFile",
  ],
  run: ["easyrf.runTestUnderCursor", "easyrf.rerunFailed"],
  cells: [
    "easyrf.alignCells",
    "easyrf.alignCellsPro",
    "easyrf.toPipe",
    "easyrf.toSpaces",
    "easyrf.joinContinuations",
    "easyrf.pasteTsv",
    "easyrf.logVariable",
    "easyrf.addDocStub",
    "easyrf.sortTests",
    "easyrf.sortKeywords",
    "easyrf.duplicateTest",
    "easyrf.duplicateKeyword",
    "easyrf.moveBlockUp",
    "easyrf.moveBlockDown",
  ],
  surround: [
    "easyrf.surroundFor",
    "easyrf.surroundIf",
    "easyrf.surroundTry",
    "easyrf.surroundWhile",
    "easyrf.surroundGroup",
  ],
  new: ["easyrf.newTestHere", "easyrf.newKeywordHere", "easyrf.newLocatorHere"],
  view: [
    "easyrf.toggleWordWrap",
    "easyrf.toggleMinimap",
    "easyrf.toggleCodeLens",
    "easyrf.toggleErrorLens",
    "easyrf.toggleGlyph",
  ],
};

// Extra hint labels for actions that carry keybindings.
const HINTS: Record<string, string> = {
  "editor.action.revealDefinition": "F12",
  "editor.action.goToReferences": "⌥F12",
  "editor.action.quickOutline": "⇧⌘O",
  "editor.action.rename": "F2",
  "editor.action.changeAll": "⌘F2",
  "editor.action.formatDocument": "⇧⌥F",
  "editor.action.clipboardCutAction": "⌘X",
  "editor.action.clipboardCopyAction": "⌘C",
  "editor.action.clipboardPasteAction": "⌘V",
  "easyrf.findUsages": "⌥⇧F12",
};

const SUB_META: { key: SubKey; label: string; Icon: any; rfOnly: boolean }[] = [
  { key: "navigate", label: "Navigate", Icon: Compass, rfOnly: false },
  { key: "refactor", label: "Refactor", Icon: Wrench, rfOnly: false },
  { key: "run", label: "Run", Icon: Play, rfOnly: true },
  { key: "cells", label: "Cells", Icon: Table, rfOnly: true },
  { key: "surround", label: "Surround With", Icon: Box, rfOnly: true },
  { key: "new", label: "New Here", Icon: Plus, rfOnly: true },
  { key: "view", label: "View", Icon: Eye, rfOnly: false },
];

function langLabel(file: string): string {
  if (/\.(robot)$/i.test(file)) return "Robot";
  if (/\.(resource)$/i.test(file)) return "Resource";
  if (/\.(py)$/i.test(file)) return "Python";
  const m = file.match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toUpperCase() : "Text";
}

export default function EditorContextMenu({ x, y, editor, file, isRobot, items, onClose }: {
  x: number;
  y: number;
  editor: any;
  file: string;
  isRobot: boolean;
  items: EdMenuItem[];
  onClose: () => void;
}) {
  const [sub, setSub] = useState<SubKey | null>(null);
  const [subAnchor, setSubAnchor] = useState<{ top: number; left: number; right: number } | null>(null);
  const byId = new Map(items.map((i) => [i.id, i]));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (sub) {
          setSub(null);
          setSubAnchor(null);
        } else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sub, onClose]);

  const fireNative = (actionId: string) => {
    try {
      editor?.focus?.();
      (editor?.getAction?.(actionId) as any)?.run?.();
    } catch { /* action unavailable — ignore */ }
    onClose();
  };
  const fireItem = (it: EdMenuItem) => {
    try {
      it.run(editor);
    } catch { /* ignore */ }
    onClose();
  };
  const openSub = (id: SubKey, el?: Element | null) => {
    setSub(id);
    if (el) {
      const r = el.getBoundingClientRect();
      setSubAnchor({ top: r.top, left: r.left, right: r.right });
    }
  };
  const clearSub = () => {
    setSub(null);
    setSubAnchor(null);
  };

  // Floating flyout geometry (fixed sibling — never clipped by the menu box).
  const SUB_W = 252;
  const anchorRight = subAnchor?.right ?? x + 264;
  const anchorLeft = subAnchor?.left ?? x;
  const anchorTop = subAnchor?.top ?? y;
  const opensRight = anchorRight + SUB_W + 8 <= window.innerWidth;
  const subX = opensRight
    ? Math.min(anchorRight + 4, window.innerWidth - SUB_W - 8)
    : Math.max(8, anchorLeft - SUB_W - 4);
  const subY = Math.max(8, Math.min(anchorTop - 6, window.innerHeight - 320));

  const mx = Math.max(8, Math.min(x, window.innerWidth - 290));
  const my = Math.max(8, Math.min(y, window.innerHeight - 480));

  const name = file.split("/").filter(Boolean).pop() ?? file;
  const subItems = (key: SubKey): EdMenuItem[] =>
    RF_SUBS[key].map((id) => byId.get(id)).filter((v): v is EdMenuItem => !!v);
  // Captured actions we don't categorise yet stay visible under "More".
  const known = new Set<string>(Object.values(RF_SUBS).flat());
  const extra = items.filter((i) => !known.has(i.id));
  const showSub = (key: SubKey): boolean => {
    const meta = SUB_META.find((s) => s.key === key);
    if (meta?.rfOnly && !isRobot) return false;
    if (key === "navigate" || key === "refactor" || key === "view") return true;
    return subItems(key).length > 0;
  };
  // Non-robot files: only generic entries inside mixed submenus.
  const navExtra = subItems("navigate").filter((i) => isRobot || i.id === "easyrf.revealInExplorer");
  const refactorExtra = isRobot ? subItems("refactor") : [];
  const showStructure = (["cells", "surround", "new"] as SubKey[]).some(showSub);

  const renderSubContent = (key: SubKey | null) => {
    if (key === "navigate") {
      return (
        <>
          <button className="ctx-item" onClick={() => fireNative("editor.action.revealDefinition")}>
            <span className="ctx-label">Go to Definition</span>
            <span className="ctx-hint">{HINTS["editor.action.revealDefinition"]}</span>
          </button>
          <button className="ctx-item" onClick={() => fireNative("editor.action.goToReferences")}>
            <span className="ctx-label">Go to References</span>
            <span className="ctx-hint">{HINTS["editor.action.goToReferences"]}</span>
          </button>
          <button className="ctx-item" onClick={() => fireNative("editor.action.quickOutline")}>
            <span className="ctx-label">Go to Symbol…</span>
            <span className="ctx-hint">{HINTS["editor.action.quickOutline"]}</span>
          </button>
          <button className="ctx-item" onClick={() => fireNative("editor.action.peekDefinition")}>
            <span className="ctx-label">Peek Definition</span>
          </button>
          {navExtra.length > 0 && (
            <>
              <div className="ctx-sep" />
              {navExtra.map((i) => (
                <button key={i.id} className="ctx-item" onClick={() => fireItem(i)}>
                  <span className="ctx-label">{i.label}</span>
                  {HINTS[i.id] && <span className="ctx-hint">{HINTS[i.id]}</span>}
                </button>
              ))}
            </>
          )}
        </>
      );
    }
    if (key === "refactor") {
      return (
        <>
          <button className="ctx-item" onClick={() => fireNative("editor.action.rename")}>
            <span className="ctx-label">Rename Symbol</span>
            <span className="ctx-hint">{HINTS["editor.action.rename"]}</span>
          </button>
          <button className="ctx-item" onClick={() => fireNative("editor.action.changeAll")}>
            <span className="ctx-label">Change All Occurrences</span>
            <span className="ctx-hint">{HINTS["editor.action.changeAll"]}</span>
          </button>
          {refactorExtra.length > 0 && (
            <>
              <div className="ctx-sep" />
              {refactorExtra.map((i) => (
                <button key={i.id} className="ctx-item" onClick={() => fireItem(i)}>
                  <span className="ctx-label">{i.label}</span>
                  {HINTS[i.id] && <span className="ctx-hint">{HINTS[i.id]}</span>}
                </button>
              ))}
            </>
          )}
        </>
      );
    }
    if (key && (key === "run" || key === "cells" || key === "surround" || key === "new" || key === "view")) {
      return (
        <>
          {subItems(key).map((i) => (
            <button key={i.id} className="ctx-item" onClick={() => fireItem(i)}>
              <span className="ctx-label">{i.label}</span>
              {HINTS[i.id] && <span className="ctx-hint">{HINTS[i.id]}</span>}
            </button>
          ))}
        </>
      );
    }
    return null;
  };

  return (
    <>
      <div
        className="ctx-veil"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <MenuShell
        className="ctx-menu"
        aria-label={name}
        style={{ left: mx, top: my, width: 272 }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="ctx-head" title={file}>
          <span className="ctx-head-tx">
            <b>{name}</b>
            <span className="ctx-head-sub">
              <span className="fdetails-pill" style={{ maxWidth: 120 }}>{langLabel(file)}</span>
              <span className="mono" title={file}>{file}</span>
            </span>
          </span>
        </div>
        <div className="ctx-sep" />

        <button className="ctx-item" onMouseEnter={clearSub} onClick={() => fireNative("editor.action.clipboardCutAction")}>
          <span className="ctx-ic"><Scissors size={14} /></span>
          <span className="ctx-label">Cut</span>
          <span className="ctx-hint">{HINTS["editor.action.clipboardCutAction"]}</span>
        </button>
        <button className="ctx-item" onMouseEnter={clearSub} onClick={() => fireNative("editor.action.clipboardCopyAction")}>
          <span className="ctx-ic"><Copy size={14} /></span>
          <span className="ctx-label">Copy</span>
          <span className="ctx-hint">{HINTS["editor.action.clipboardCopyAction"]}</span>
        </button>
        <button className="ctx-item" onMouseEnter={clearSub} onClick={() => fireNative("editor.action.clipboardPasteAction")}>
          <span className="ctx-ic"><ClipboardPaste size={14} /></span>
          <span className="ctx-label">Paste</span>
          <span className="ctx-hint">{HINTS["editor.action.clipboardPasteAction"]}</span>
        </button>
        <button className="ctx-item" onMouseEnter={clearSub} onClick={() => fireNative("editor.action.formatDocument")}>
          <span className="ctx-ic"><Brush size={14} /></span>
          <span className="ctx-label">Format Document</span>
          <span className="ctx-hint">{HINTS["editor.action.formatDocument"]}</span>
        </button>

        <div className="ctx-sep" />

        {SUB_META.filter((s) => ["navigate", "refactor", "run"].includes(s.key) && showSub(s.key)).map(({ key, label, Icon }) => (
          <div className="ctx-row" key={key}>
            <button
              className={`ctx-item${sub === key ? " open" : ""}`}
              aria-haspopup="true"
              aria-expanded={sub === key}
              onMouseEnter={(e) => openSub(key, e.currentTarget)}
              onFocus={(e) => openSub(key, e.currentTarget)}
              onClick={(e) => (sub === key ? clearSub() : openSub(key, e.currentTarget))}
            >
              <span className="ctx-ic"><Icon size={14} /></span>
              <span className="ctx-label">{label}</span>
              <span className="ctx-arrow"><ChevronRight size={14} /></span>
            </button>
          </div>
        ))}

        {showStructure && <div className="ctx-sep" />}

        {showStructure && SUB_META.filter((s) => ["cells", "surround", "new"].includes(s.key) && showSub(s.key)).map(({ key, label, Icon }) => (
          <div className="ctx-row" key={key}>
            <button
              className={`ctx-item${sub === key ? " open" : ""}`}
              aria-haspopup="true"
              aria-expanded={sub === key}
              onMouseEnter={(e) => openSub(key, e.currentTarget)}
              onFocus={(e) => openSub(key, e.currentTarget)}
              onClick={(e) => (sub === key ? clearSub() : openSub(key, e.currentTarget))}
            >
              <span className="ctx-ic"><Icon size={14} /></span>
              <span className="ctx-label">{label}</span>
              <span className="ctx-arrow"><ChevronRight size={14} /></span>
            </button>
          </div>
        ))}

        {extra.length > 0 && (
          <>
            <div className="ctx-sep" />
            {extra.map((i) => (
              <button key={i.id} className="ctx-item" onMouseEnter={clearSub} onClick={() => fireItem(i)}>
                <span className="ctx-label">{i.label}</span>
              </button>
            ))}
          </>
        )}

        <div className="ctx-sep" />

        {SUB_META.filter((s) => s.key === "view" && showSub(s.key)).map(({ key, label, Icon }) => (
          <div className="ctx-row" key={key}>
            <button
              className={`ctx-item${sub === key ? " open" : ""}`}
              aria-haspopup="true"
              aria-expanded={sub === key}
              onMouseEnter={(e) => openSub(key, e.currentTarget)}
              onFocus={(e) => openSub(key, e.currentTarget)}
              onClick={(e) => (sub === key ? clearSub() : openSub(key, e.currentTarget))}
            >
              <span className="ctx-ic"><Icon size={14} /></span>
              <span className="ctx-label">{label}</span>
              <span className="ctx-arrow"><ChevronRight size={14} /></span>
            </button>
          </div>
        ))}
      </MenuShell>

      {sub && (
        <MenuShell className="ctx-sub-floating" style={{ left: subX, top: subY, width: SUB_W }} onContextMenu={(e) => e.preventDefault()}>
          {renderSubContent(sub)}
        </MenuShell>
      )}
    </>
  );
}
