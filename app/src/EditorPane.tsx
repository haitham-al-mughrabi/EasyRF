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
  const effCodeLens = settings?.codeLens !== false && !tooLarge;
  const effLigatures = settings?.fontLigatures !== false;
  const effSticky = (settings?.stickyScroll !== false) && !tooLarge;
  const effBracketColor = settings?.bracketColorization !== false;
  const effGuides = settings?.indentGuides !== false;
  const effTabSize = langTabSize || 4;
  const effInsertSpaces = settings?.insertSpaces !== false;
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
          minimap: { enabled: effMinimap && !tooLarge },
          wordWrap: effWrap ? "on" : "off",
          fontSize: effFontSize,
          ...(effFamily ? { fontFamily: effFamily } : {}),
          lineHeight: effLineHeight,
          cursorStyle: effCursorStyle,
          cursorBlinking: effBlinking,
          // Critical for split view: re-measure when the pane resizes,
          // otherwise the editor renders clipped at its old dimensions.
          automaticLayout: true,
          largeFileOptimizations: true,
          renderWhitespace: effWhitespace,
          renderLineHighlight: "all",
          smoothScrolling: settings?.smoothScrolling !== false,
          cursorSmoothCaretAnimation: "on",
          occurrencesHighlight: tooLarge ? "off" : "singleFile",
          guides: { bracketPairs: effGuides, indentation: effGuides },
          bracketPairColorization: { enabled: effBracketColor },
          matchBrackets: "always",
          autoIndent: "full",
          formatOnPaste: true,
          formatOnType: true,
          folding: true,
          showFoldingControls: "always",
          stickyScroll: { enabled: effSticky },
          scrollBeyondLastLine: false,
          padding: { top: 8 },
          fontLigatures: effLigatures,
          lineNumbersMinChars: 3,
          lineNumbers: (settings?.lineNumbers as any) || "on",
          suggestOnTriggerCharacters: !tooLarge,
          quickSuggestions: !tooLarge,
          // Robot has a semantic provider (deduped); word-based echo would
          // reintroduce the duplicates. Other languages (e.g. Python, which
          // has no semantic provider) still need word-based completions.
          wordBasedSuggestions: language === "robotframework" ? "off" : "matchingDocuments",
          suggest: { preview: !tooLarge, showStatusBar: true, showInlineDetails: true },
          inlayHints: { enabled: effInlay && !tooLarge ? "on" : "off" },
          // Pro editing defaults.
          tabSize: effTabSize,
          insertSpaces: effInsertSpaces,
          detectIndentation: false,
          trimAutoWhitespace: settings?.trimAutoWhitespace !== false,
          autoClosingBrackets: "always",
          autoClosingQuotes: "always",
          autoSurround: "languageDefined",
          tabCompletion: "on",
          mouseWheelZoom: settings?.mouseWheelZoom !== false,
          glyphMargin: effGlyph,
          lineDecorationsWidth: 10,
          codeLens: effCodeLens,
          lightbulb: { enabled: "on" as any },
          fixedOverflowWidgets: true,
          scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12, useShadows: false },
          overviewRulerLanes: 3,
          overviewRulerBorder: false,
          renderLineHighlightOnlyWhenFocus: false,
          hideCursorInOverviewRuler: false,
          ...(effRulers.length ? { rulers: effRulers } : {}),
          contextmenu: true,
          copyWithSyntaxHighlighting: true,
          multiCursorModifier: "alt",
          columnSelection: true,
          accessibilitySupport: "auto",
        }}
      />
    </div>
  );
}

const EditorPane = memo(EditorPaneComp);
export default EditorPane;
