import { memo, useMemo, useRef } from "react";
import Editor from "@monaco-editor/react";
import { useT } from "./i18n";
import { defineRobot, languageForFile } from "./robotLanguage";
import { LIMITS } from "./limits";
import { editorConfigForFile } from "./editorconfig";
import { stripRootPrefix } from "./paths";
import type { EditorSettings } from "./settings";

export { languageForFile };

const TRIPLE_QUOTE_LANGS = new Set(["python", "robotframework", "toml"]);

// Triple-quote docstring completion: typing the 3rd `"` of an opening `""`
// appends the closing `"""` and leaves the caret inside:
//
//     """|"""
//
// Implemented post-hoc (onDidChangeModelContent) instead of intercepting
// keydown so it never races Monaco's built-in quote auto-closing — which
// inserts the 3rd keystroke as a `""` pair — and never breaks typing: any
// unexpected shape is ignored, and own edits are guarded so they can never
// retrigger the handler (the appended quotes always sit next to a quote,
// which the guards reject).
export function attachTripleQuoteCompletion(editor: any) {
  if (!editor || (editor as any).__easyrfTripleQuote) return;
  (editor as any).__easyrfTripleQuote = true;
  let ownEdit = false;
  editor.onDidChangeModelContent((e: any) => {
    if (ownEdit) return;
    try {
      const changes = e?.changes;
      if (!Array.isArray(changes) || changes.length !== 1) return;
      const ch = changes[0];
      if (ch.text !== '"' && ch.text !== '""') return;
      const r = ch.range;
      if (!r || r.startLineNumber !== r.endLineNumber || r.startColumn !== r.endColumn) return;
      const model = editor.getModel?.();
      if (!model || !TRIPLE_QUOTE_LANGS.has(model.getLanguageId?.())) return;
      const line: string = model.getLineContent(r.startLineNumber);
      const col: number = r.startColumn; // 1-based insertion column
      const before = line.slice(0, col - 1);
      // Exactly two quotes before the insertion (a third would mean the
      // user is closing an existing triple).
      if (!/(^|[^"])""$/.test(before)) return;
      ownEdit = true;
      try {
        if (ch.text === '"') {
          // Built-in auto-close is off (or the quote was overtyped in):
          // the inserted char sits at 0-idx col-1, so text after it starts
          // at slice(col) — bail if it's already a quote.
          if (line.slice(col).startsWith('"')) return;
          editor.executeEdits("easyrf.triple-quote", [
            { range: { startLineNumber: r.startLineNumber, startColumn: col + 1, endLineNumber: r.startLineNumber, endColumn: col + 1 }, text: '"""' },
          ]);
          editor.setPosition({ lineNumber: r.startLineNumber, column: col + 1 });
        } else {
          // Built-in auto-close inserted a pair occupying cols col..col+1;
          // require the char after the pair not to be another quote.
          if (line[col + 1] === '"') return;
          editor.executeEdits("easyrf.triple-quote", [
            { range: { startLineNumber: r.startLineNumber, startColumn: col, endLineNumber: r.startLineNumber, endColumn: col }, text: '""' },
          ]);
          editor.setPosition({ lineNumber: r.startLineNumber, column: col + 1 });
        }
      } finally {
        ownEdit = false;
      }
    } catch { /* typing must never break */ }
  });
}

// Multi-cursor OFF: Monaco has no "none" option for multiCursorModifier, so
// keep "alt" but swallow Alt+LeftClick in the text area (glyph margin stays
// free for Alt+Click breakpoint toggle).
export function attachMultiCursorGuard(editor: any, getSettings: () => EditorSettings | undefined) {
  if (!editor || (editor as any).__easyrfMultiCursorGuard) return;
  (editor as any).__easyrfMultiCursorGuard = true;
  try {
    const dom = editor.getDomNode?.() as HTMLElement | null;
    if (!dom) return;
    dom.addEventListener("mousedown", (ev: MouseEvent) => {
      try {
        if (!ev.altKey || ev.button !== 0) return;
        if (getSettings()?.multiCursor !== false) return;
        const target = editor.getTargetAtClientPoint?.(ev.clientX, ev.clientY);
        if (target?.type === 2) return; // GUTTER_GLYPH_MARGIN — breakpoint toggle
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
      } catch { /* never break the editor */ }
    }, true);
  } catch { /* never break the editor */ }
}

type Props = {
  file: string;
  content: string;
  theme: string;
  settings: EditorSettings;
  /** Root .editorconfig text (per-file overrides are matched locally). */
  editorConfigText?: string;
  /** Project root used to derive the project-relative path for matching. */
  projectRoot?: string;
  // Owning split pane id. Monaco keys its text model by the `path` URI, so
  // two panes showing the same file MUST use different URIs: sharing one
  // model means the pane that switches files first disposes the model out
  // from under the other pane (blank editor while the tab still names the
  // file). The language is still derived from the real `file`.
  paneId: string;
  // Legacy individual props (kept for compat, settings wins when present).
  fontSize?: number;
  minimap?: boolean;
  wordWrap?: boolean;
  inlayHints?: boolean;
  onChange: (v: string) => void;
  onMount: (e: any, mon: any) => void;
};

// Per-pane model URI: distinct for every (pane, file) pair, stable across
// re-renders so tab switches keep remounting (via key) while typing keeps
// the same model. The real path is encoded into a single segment so `?`/`#`
// in file names can never split or merge URIs.
export function modelPathFor(paneId: string, file: string): string {
  return `inmemory://easyrf/${paneId}/${encodeURIComponent(file)}`;
}

function EditorPaneComp({ file, content, theme, settings, editorConfigText, projectRoot, paneId, fontSize, minimap, wordWrap, inlayHints, onChange, onMount }: Props) {
  const { t } = useT();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const modelPath = modelPathFor(paneId || "main", file);
  const tooLarge = content.length > LIMITS.editorPlaintextChars;
  const language = tooLarge ? "plaintext" : languageForFile(file);
  // Per-file .editorconfig overrides (indent_style/size, trim). Applied on top
  // of per-language/settings defaults; never persisted into settings.
  const editorConfig = useMemo(() => {
    if (!editorConfigText || settings?.useEditorconfig === false) return undefined;
    const rel = projectRoot ? stripRootPrefix(projectRoot, file) : file;
    return editorConfigForFile(editorConfigText, rel);
  }, [editorConfigText, projectRoot, file, settings?.useEditorconfig]);
  // Per-language tab size: RF 4, Python 4, YAML 2, others default.
  const langTabSize = editorConfig?.tabSize ?? (() => {
    if (settings?.perLangTabSize === false) return settings?.tabSize ?? fontSize ?? 4;
    if (language === "yaml") return 2;
    if (language === "python") return 4;
    if (language === "robotframework") return 4;
    return settings?.tabSize ?? 4;
  })();
  const effFontSize = settings?.fontSize ?? fontSize ?? 13;
  const effMinimap = settings?.minimap ?? minimap ?? false;
  const effWrap = settings?.wordWrap ?? wordWrap ?? true;
  const effInlay = settings?.inlayHints ?? inlayHints ?? true;
  const effFamily = settings?.fontFamily?.trim() ? settings.fontFamily : undefined;
  const effLineHeight = settings?.lineHeight || 20;
  const effCursorStyle = (settings?.cursorStyle as any) || "line";
  const effBlinking = (settings?.cursorBlinking as any) || "smooth";
  const effWhitespace = (settings?.renderWhitespace as any) || "selection";
  const effRulers = Array.isArray(settings?.rulers) ? settings.rulers : [];
  const effGlyph = settings?.glyphMargin !== false;
  const effCodeLens = (settings as any)?.codeLens !== false && !tooLarge;
  const effLigatures = settings?.fontLigatures !== false;
  const effSticky = (settings?.stickyScroll !== false) && !tooLarge;
  const effBracketColor = settings?.bracketColorization !== false;
  const effGuides = settings?.indentGuides !== false;
  const effTabSize = langTabSize || 4;
  const effInsertSpaces = editorConfig?.insertSpaces ?? (settings?.insertSpaces !== false);
  const effFolding = (settings as any)?.folding !== false;
  const effFormatOnType = (settings as any)?.formatOnType !== false;
  const effFormatOnPaste = (settings as any)?.formatOnPaste !== false;
  const effAutoIndent = (settings as any)?.autoIndent !== false ? "full" as const : "none" as const;
  const effAutoBrackets = (settings as any)?.autoClosingBrackets !== false ? "always" as const : "never" as const;
  const effAutoQuotes = (settings as any)?.autoClosingQuotes !== false ? "always" as const : "never" as const;
  const effAutoSurround = (settings as any)?.autoSurround !== false ? "languageDefined" as const : "never" as const;
  const effTabCompletion = (settings as any)?.tabCompletion !== false ? "on" as const : "off" as const;
  const effMatchBrackets = (settings as any)?.matchBrackets !== false ? "always" as const : "never" as const;
  const effOccurrences = (settings as any)?.occurrencesHighlight === false || tooLarge ? "off" as const : "singleFile" as const;
  const effLightbulb = (settings as any)?.lightbulb !== false;
  const effCopyRich = (settings as any)?.copyWithSyntaxHighlighting !== false;
  const effColumnSel = (settings as any)?.columnSelection === true;
  const effLineHighlight = (settings as any)?.renderLineHighlight !== false ? "all" as const : "none" as const;
  const effSmoothCaret = (settings as any)?.cursorSmoothCaret !== false ? "on" as const : "off" as const;
  const effQuickSuggest = (settings as any)?.quickSuggestions === false || (settings as any)?.completion === false || tooLarge ? false : true;
  const effSuggestTrigger = (settings as any)?.suggestOnTrigger === false || (settings as any)?.completion === false || tooLarge ? false : true;
  const effWordBased = (settings as any)?.wordBasedSuggestions === false || (settings as any)?.completion === false ? "off" as const : (language === "robotframework" ? "off" as const : "matchingDocuments" as const);
  const effSuggestPreview = (settings as any)?.suggestPreview !== false && (settings as any)?.completion !== false && !tooLarge;
  const effAutoLayout = (settings as any)?.automaticLayout !== false;
  const effLargeFileOpt = (settings as any)?.largeFileOptimizations !== false;
  const effScrollBeyond = (settings as any)?.scrollBeyondLastLine === true;
  const effLineHlFocusOnly = (settings as any)?.renderLineHighlightOnlyWhenFocus === true;
  const effHideCursorRuler = (settings as any)?.hideCursorInOverviewRuler === true;
  const effOverviewRuler = (settings as any)?.overviewRuler !== false;
  const effScrollbarShadows = (settings as any)?.scrollbarShadows === true;
  const effPaddingTop = (settings as any)?.editorPadding !== false ? 8 : 0;
  const effFixedOverflow = (settings as any)?.fixedOverflowWidgets !== false;
  const effAccessibility = (settings as any)?.accessibilitySupport !== false ? "auto" as const : "off" as const;
  const effDetectIndent = (settings as any)?.detectIndentation === true;
  const effAutoClosingDelete = (["always", "auto", "never"] as string[]).includes(String((settings as any)?.autoClosingDelete)) ? ((settings as any).autoClosingDelete as any) : "auto" as const;
  const effAutoClosingOvertype = (["always", "auto", "never"] as string[]).includes(String((settings as any)?.autoClosingOvertype)) ? ((settings as any).autoClosingOvertype as any) : "auto" as const;
  const effHoverDelay = (() => {
    const n = Number((settings as any)?.hoverDelay ?? 300);
    return Number.isFinite(n) ? Math.min(2000, Math.max(0, Math.round(n))) : 300;
  })();
  const effHoverSticky = (settings as any)?.hoverSticky !== false;
  const effDefLinkPeek = (settings as any)?.definitionLinkOpensInPeek === true;
  const effLineDecoWidth = (() => {
    const n = Number((settings as any)?.lineDecorationsWidth ?? 10);
    return Number.isFinite(n) ? Math.min(30, Math.max(0, Math.round(n))) : 10;
  })();
  const effSuggestSelection = (["first", "recentlyUsed", "recentlyUsedByPrefix"] as string[]).includes(String((settings as any)?.suggestSelection)) ? ((settings as any).suggestSelection as any) : "first" as const;
  const effFindAutoSel = (["never", "multiline", "always"] as string[]).includes(String((settings as any)?.findAutoFindInSelection)) ? ((settings as any).findAutoFindInSelection as any) : "never" as const;
  const effFoldingControls = (settings as any)?.foldingShowControls === "mouseover" ? "mouseover" as const : "always" as const;
  const effUnfoldOnClick = (settings as any)?.unfoldOnClickAfterEndOfLine === true;
  const effFoldingStrategy = (settings as any)?.foldingStrategy === "indentation" ? "indentation" as const : "auto" as const;
  const effBracketHoriz = (settings as any)?.bracketPairsHorizontal !== false ? "active" as const : false as const;
  const effCodeLensFontSize = (() => {
    const n = Number((settings as any)?.codeLensFontSize ?? 0);
    return Number.isFinite(n) ? Math.min(24, Math.max(0, Math.round(n))) : 0;
  })();
  const effStickyModel = (["outlineModel", "foldingProviderModel", "indentationModel"] as string[]).includes(String((settings as any)?.stickyScrollModel)) ? (settings as any).stickyScrollModel : "outlineModel";
  const effMinimapSide = (settings as any)?.minimapSide === "left" ? "left" as const : "right" as const;
  const effMinimapMaxCol = (() => {
    const n = Number((settings as any)?.minimapMaxColumn ?? 100);
    return Number.isFinite(n) ? Math.min(300, Math.max(50, Math.round(n))) : 100;
  })();
  const effLetterSpacing = (() => {
    const n = Number((settings as any)?.letterSpacing ?? 0);
    return Number.isFinite(n) ? Math.min(10, Math.max(0, Math.round(n))) : 0;
  })();
  const effFontWeight = (settings as any)?.fontWeight === "bold" ? "bold" as const : "normal" as const;
  const effSelectionHighlight = (settings as any)?.selectionHighlight !== false;
  const effFoldingHighlight = (settings as any)?.foldingHighlight !== false;
  const effEditorLinks = (settings as any)?.editorLinks !== false;
  const effScrollbarSize = (() => {
    const n = Number((settings as any)?.scrollbarSize ?? 12);
    return Number.isFinite(n) ? Math.min(20, Math.max(8, Math.round(n))) : 12;
  })();
  const effAcceptOnEnter = (["on", "smart", "off"] as string[]).includes(String((settings as any)?.acceptSuggestionOnEnter)) ? ((settings as any).acceptSuggestionOnEnter as any) : "on" as const;
  const effAcceptOnCommit = (settings as any)?.acceptSuggestionOnCommit !== false;
  const effSnippetSuggestions = (["top", "inline", "bottom", "none"] as string[]).includes(String((settings as any)?.snippetSuggestions)) ? ((settings as any).snippetSuggestions as any) : "inline" as const;
  const effColorPickerOn = (["clickAndHover", "click", "hover"] as string[]).includes(String((settings as any)?.colorPickerActivation)) ? ((settings as any).colorPickerActivation as any) : "clickAndHover" as const;
  const effRulerLanes = (() => {
    const n = Number((settings as any)?.overviewRulerLanes ?? 3);
    return Number.isFinite(n) ? Math.min(7, Math.max(0, Math.round(n))) : 3;
  })();
  const effMinimapAutohide = (["none", "mouseover", "scroll"] as string[]).includes(String((settings as any)?.minimapAutohide)) ? ((settings as any).minimapAutohide as any) : "none" as const;
  const effMinimapSize = (["proportional", "fill", "fit"] as string[]).includes(String((settings as any)?.minimapSize)) ? ((settings as any).minimapSize as any) : "proportional" as const;
  const effDragDrop = (settings as any)?.editorDragAndDrop !== false;
  const effScrollbarVis = (["auto", "visible", "hidden"] as string[]).includes(String((settings as any)?.scrollbarVisibility)) ? ((settings as any).scrollbarVisibility as any) : "auto" as const;
  const effWordSeps = typeof (settings as any)?.wordSeparators === "string" && (settings as any).wordSeparators.length > 0 ? String((settings as any).wordSeparators) : "`~!@#$%^&*()-=+[{]}\\|;:'\",.<>/?";
  const effCursorWidth = (() => {
    const n = Number((settings as any)?.cursorWidth ?? 0);
    return Number.isFinite(n) ? Math.min(5, Math.max(0, Math.round(n))) : 0;
  })();
  const effMinimapSlider = (settings as any)?.minimapSlider === "always" ? "always" as const : "mouseover" as const;
  const effMinimapChars = (settings as any)?.minimapRenderCharacters === true;
  const effWrappingIndent = (["none", "same", "indent", "deepIndent"] as string[]).includes(String((settings as any)?.wrappingIndent)) ? ((settings as any).wrappingIndent as any) : "same" as const;
  const effMultiCursorPaste = (settings as any)?.multiCursorPaste === "full" ? "full" as const : "spread" as const;
  const effEmptySelClip = (settings as any)?.emptySelectionClipboard !== false;
  const effQuickSuggestDelay = (() => {
    const n = Number((settings as any)?.quickSuggestionsDelay ?? 10);
    return Number.isFinite(n) ? Math.min(2000, Math.max(0, Math.round(n))) : 10;
  })();
  const effColorDecorators = (settings as any)?.colorDecorators !== false;
  const effMinimapScale = (() => {
    const n = Number((settings as any)?.minimapScale ?? 1);
    return Number.isFinite(n) ? Math.min(3, Math.max(1, Math.round(n))) : 1;
  })();
  const effStickyMax = (() => {
    const n = Number((settings as any)?.stickyMaxLines ?? 5);
    return Number.isFinite(n) ? Math.min(10, Math.max(1, Math.round(n))) : 5;
  })();
  const effWrapCol = (() => {
    const n = Number((settings as any)?.wordWrapColumn ?? 0);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(300, Math.max(40, Math.round(n)));
  })();
  const effBracketGuides = ((settings as any)?.bracketPairGuides !== false) && effGuides;
  return (
    <div className="editorwrap">
      {settings?.trustedWorkspace === false && (
        <div className="muted" style={{ padding: "4px 12px", fontSize: 11, background: "var(--yellow-soft)", color: "var(--yellow)" }}>
          Untrusted workspace — AI ghost completions disabled. Enable in Settings → Editor.
        </div>
      )}
      {tooLarge && (
        <div className="muted" style={{ padding: "4px 12px", fontSize: 11 }}>
          {t("editor.largeFile", { kb: Math.round(content.length / 1024) })}
        </div>
      )}
      <Editor
        key={modelPath}
        path={modelPath}
        height="100%"
        theme={theme}
        language={language}
        defaultValue={content}
        value={content}
        beforeMount={defineRobot}
        onMount={(e, mon) => { onMount(e, mon); attachTripleQuoteCompletion(e); attachMultiCursorGuard(e, () => settingsRef.current); }}
        onChange={(v) => onChange(v ?? "")}
        loading={<div className="muted" style={{ padding: 16 }}>{t("editor.opening")}</div>}
        options={{
          minimap: {
            enabled: effMinimap && !tooLarge,
            // Keep the minimap calm and contained: block rendering (no tiny
            // red text), capped width, slider only on hover so it never
            // fights the bottom panels for attention.
            maxColumn: effMinimapMaxCol,
            renderCharacters: effMinimapChars,
            scale: effMinimapScale,
            showSlider: effMinimapSlider,
            side: effMinimapSide,
            size: effMinimapSize,
            autohide: effMinimapAutohide,
          },
          wordWrap: effWrap ? (effWrapCol > 0 ? "bounded" : "on") : "off",
          ...(effWrap && effWrapCol > 0 ? { wordWrapColumn: effWrapCol } : {}),
          wrappingIndent: effWrappingIndent,
          fontSize: effFontSize,
          ...(effFamily ? { fontFamily: effFamily } : {}),
          lineHeight: effLineHeight,
          fontWeight: effFontWeight,
          letterSpacing: effLetterSpacing,
          links: effEditorLinks,
          selectionHighlight: effSelectionHighlight,
          foldingHighlight: effFoldingHighlight,
          cursorStyle: effCursorStyle,
          cursorBlinking: effBlinking,
          // Critical for split view: re-measure when the pane resizes,
          // otherwise the editor renders clipped at its old dimensions.
          automaticLayout: effAutoLayout,
          largeFileOptimizations: effLargeFileOpt,
          renderWhitespace: effWhitespace,
          renderLineHighlight: effLineHighlight,
          smoothScrolling: settings?.smoothScrolling !== false,
          cursorSmoothCaretAnimation: effSmoothCaret,
          occurrencesHighlight: effOccurrences,
          guides: {
            bracketPairs: effBracketGuides,
            bracketPairsHorizontal: effBracketHoriz as any,
            indentation: effGuides,
            highlightActiveBracketPair: ((settings as any)?.activeIndentHighlight !== false) && effGuides ? true : false,
            highlightActiveIndentation: ((settings as any)?.activeIndentHighlight !== false) && effGuides ? true : false,
          },
          bracketPairColorization: { enabled: effBracketColor },
          matchBrackets: effMatchBrackets,
          autoIndent: effAutoIndent as any,
          formatOnPaste: effFormatOnPaste,
          formatOnType: effFormatOnType,
          folding: effFolding,
          foldingStrategy: effFoldingStrategy as any,
          unfoldOnClickAfterEndOfLine: effUnfoldOnClick,
          showFoldingControls: effFolding ? effFoldingControls : "never",
          stickyScroll: { enabled: effSticky, maxLineCount: effStickyMax, defaultModel: effStickyModel as any },
          scrollBeyondLastLine: effScrollBeyond,
          padding: { top: effPaddingTop },
          fontLigatures: effLigatures,
          lineNumbersMinChars: 3,
          lineNumbers: (settings?.lineNumbers as any) || "on",
          suggestOnTriggerCharacters: effSuggestTrigger,
          quickSuggestions: effQuickSuggest,
          quickSuggestionsDelay: effQuickSuggestDelay,
          // Robot has a semantic provider (deduped); word-based echo would
          // reintroduce the duplicates. Other languages (e.g. Python, which
          // has no semantic provider) still need word-based completions.
          wordBasedSuggestions: effWordBased as any,
          suggest: { preview: effSuggestPreview, showStatusBar: effSuggestPreview, showInlineDetails: effSuggestPreview },
          suggestSelection: effSuggestSelection,
          acceptSuggestionOnEnter: effAcceptOnEnter,
          acceptSuggestionOnCommitCharacter: effAcceptOnCommit,
          snippetSuggestions: effSnippetSuggestions as any,
          colorDecorators: effColorDecorators,
          colorDecoratorsActivatedOn: effColorPickerOn as any,
          definitionLinkOpensInPeek: effDefLinkPeek,
          hover: { delay: effHoverDelay, sticky: effHoverSticky },
          inlayHints: { enabled: effInlay && !tooLarge ? "on" : "off" },
          // Pro editing defaults.
          tabSize: effTabSize,
          insertSpaces: effInsertSpaces,
          detectIndentation: effDetectIndent,
          trimAutoWhitespace: settings?.trimAutoWhitespace !== false,
          autoClosingBrackets: effAutoBrackets as any,
          autoClosingQuotes: effAutoQuotes as any,
          autoClosingDelete: effAutoClosingDelete as any,
          autoClosingOvertype: effAutoClosingOvertype as any,
          autoSurround: effAutoSurround as any,
          tabCompletion: effTabCompletion as any,
          mouseWheelZoom: settings?.mouseWheelZoom !== false,
          multiCursorPaste: effMultiCursorPaste,
          emptySelectionClipboard: effEmptySelClip,
          glyphMargin: effGlyph,
          lineDecorationsWidth: effLineDecoWidth,
          codeLens: effCodeLens,
        codeLensFontSize: effCodeLensFontSize,
          lightbulb: { enabled: (effLightbulb ? "on" : "off") as any },
          fixedOverflowWidgets: effFixedOverflow,
          scrollbar: { verticalScrollbarSize: effScrollbarSize, horizontalScrollbarSize: effScrollbarSize, useShadows: effScrollbarShadows, vertical: effScrollbarVis as any, horizontal: effScrollbarVis as any },
          overviewRulerLanes: effOverviewRuler ? effRulerLanes : 0,
          overviewRulerBorder: false,
          dragAndDrop: effDragDrop,
          wordSeparators: effWordSeps,
          cursorWidth: effCursorWidth,
          renderLineHighlightOnlyWhenFocus: effLineHlFocusOnly,
          hideCursorInOverviewRuler: effHideCursorRuler,
          ...(effRulers.length ? { rulers: effRulers } : {}),
          // Always off: right-click is served by Robo-H's grouped custom menu
          // (Navigate / Refactor / Run / Cells …), which honors the Context
          // menu setting in App. The native menu can't nest submenus.
          contextmenu: false,
          copyWithSyntaxHighlighting: effCopyRich,
          multiCursorModifier: "alt" as const,
          columnSelection: effColumnSel,
          accessibilitySupport: effAccessibility,
          cursorSurroundingLines: (() => {
            const n = Number((settings as any)?.cursorSurroundLines ?? 0);
            return Number.isFinite(n) ? Math.min(10, Math.max(0, Math.round(n))) : 0;
          })(),
          renderControlCharacters: (settings as any)?.showControlChars === true,
          find: {
            seedSearchStringFromSelection: ((settings as any)?.findSeedWithSelection !== false ? "always" : "never") as any,
            autoFindInSelection: effFindAutoSel as any,
            loop: (settings as any)?.findLoop !== false,
          },
        }}
      />
    </div>
  );
}

const EditorPane = memo(EditorPaneComp);
export default EditorPane;
