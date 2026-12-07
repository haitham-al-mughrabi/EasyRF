import { memo } from "react";
import Editor from "@monaco-editor/react";
import { useT } from "./i18n";
import { defineRobot, languageForFile } from "./robotLanguage";
import { LIMITS } from "./limits";
import type { EditorSettings } from "./settings";

export { languageForFile };

type Props = {
  file: string;
  content: string;
  theme: string;
  settings: EditorSettings;
  // Legacy individual props (kept for compat, settings wins when present).
  fontSize?: number;
  minimap?: boolean;
  wordWrap?: boolean;
  inlayHints?: boolean;
  onChange: (v: string) => void;
  onMount: (e: any, mon: any) => void;
};

function EditorPaneComp({ file, content, theme, settings, fontSize, minimap, wordWrap, inlayHints, onChange, onMount }: Props) {
  const { t } = useT();
  const tooLarge = content.length > LIMITS.editorPlaintextChars;
  const language = tooLarge ? "plaintext" : languageForFile(file);
  // Per-language tab size: RF 4, Python 4, YAML 2, others default.
  const langTabSize = (() => {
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
  const effInsertSpaces = settings?.insertSpaces !== false;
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
  const effColumnSel = (settings as any)?.columnSelection !== false;
  const effMultiCursor = (settings as any)?.multiCursor !== false ? "alt" as const : "ctrlCmd" as const;
  const effLineHighlight = (settings as any)?.renderLineHighlight !== false ? "all" as const : "none" as const;
  const effSmoothCaret = (settings as any)?.cursorSmoothCaret !== false ? "on" as const : "off" as const;
  const effQuickSuggest = (settings as any)?.quickSuggestions === false || (settings as any)?.completion === false || tooLarge ? false : true;
  const effSuggestTrigger = (settings as any)?.suggestOnTrigger === false || (settings as any)?.completion === false || tooLarge ? false : true;
  const effWordBased = (settings as any)?.wordBasedSuggestions === false ? "off" as const : (language === "robotframework" ? "off" as const : "matchingDocuments" as const);
  const effSuggestPreview = (settings as any)?.suggestPreview !== false && !tooLarge;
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
        key={file}
        path={file}
        height="100%"
        theme={theme}
        language={language}
        defaultValue={content}
        value={content}
        beforeMount={defineRobot}
        onMount={onMount}
        onChange={(v) => onChange(v ?? "")}
        loading={<div className="muted" style={{ padding: 16 }}>{t("editor.opening")}</div>}
        options={{
          minimap: {
            enabled: effMinimap && !tooLarge,
            // Keep the minimap calm and contained: block rendering (no tiny
            // red text), capped width, slider only on hover so it never
            // fights the bottom panels for attention.
            maxColumn: 100,
            renderCharacters: false,
            scale: 1,
            showSlider: "mouseover",
            side: "right",
            size: "proportional",
          },
          wordWrap: effWrap ? "on" : "off",
          fontSize: effFontSize,
          ...(effFamily ? { fontFamily: effFamily } : {}),
          lineHeight: effLineHeight,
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
          guides: { bracketPairs: effGuides, indentation: effGuides },
          bracketPairColorization: { enabled: effBracketColor },
          matchBrackets: effMatchBrackets,
          autoIndent: effAutoIndent as any,
          formatOnPaste: effFormatOnPaste,
          formatOnType: effFormatOnType,
          folding: effFolding,
          showFoldingControls: effFolding ? "always" : "never",
          stickyScroll: { enabled: effSticky },
          scrollBeyondLastLine: effScrollBeyond,
          padding: { top: effPaddingTop },
          fontLigatures: effLigatures,
          lineNumbersMinChars: 3,
          lineNumbers: (settings?.lineNumbers as any) || "on",
          suggestOnTriggerCharacters: effSuggestTrigger,
          quickSuggestions: effQuickSuggest,
          // Robot has a semantic provider (deduped); word-based echo would
          // reintroduce the duplicates. Other languages (e.g. Python, which
          // has no semantic provider) still need word-based completions.
          wordBasedSuggestions: effWordBased as any,
          suggest: { preview: effSuggestPreview, showStatusBar: effSuggestPreview, showInlineDetails: effSuggestPreview },
          inlayHints: { enabled: effInlay && !tooLarge ? "on" : "off" },
          // Pro editing defaults.
          tabSize: effTabSize,
          insertSpaces: effInsertSpaces,
          detectIndentation: effDetectIndent,
          trimAutoWhitespace: settings?.trimAutoWhitespace !== false,
          autoClosingBrackets: effAutoBrackets as any,
          autoClosingQuotes: effAutoQuotes as any,
          autoSurround: effAutoSurround as any,
          tabCompletion: effTabCompletion as any,
          mouseWheelZoom: settings?.mouseWheelZoom !== false,
          glyphMargin: effGlyph,
          lineDecorationsWidth: 10,
          codeLens: effCodeLens,
          lightbulb: { enabled: (effLightbulb ? "on" : "off") as any },
          fixedOverflowWidgets: effFixedOverflow,
          scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12, useShadows: effScrollbarShadows },
          overviewRulerLanes: effOverviewRuler ? 3 : 0,
          overviewRulerBorder: false,
          renderLineHighlightOnlyWhenFocus: effLineHlFocusOnly,
          hideCursorInOverviewRuler: effHideCursorRuler,
          ...(effRulers.length ? { rulers: effRulers } : {}),
          // Always off: right-click is served by EasyRF's grouped custom menu
          // (Navigate / Refactor / Run / Cells …), which honors the Context
          // menu setting in App. The native menu can't nest submenus.
          contextmenu: false,
          copyWithSyntaxHighlighting: effCopyRich,
          multiCursorModifier: effMultiCursor,
          columnSelection: effColumnSel,
          accessibilitySupport: effAccessibility,
        }}
      />
    </div>
  );
}

const EditorPane = memo(EditorPaneComp);
export default EditorPane;
