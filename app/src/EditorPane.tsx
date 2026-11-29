import { memo } from "react";
import Editor from "@monaco-editor/react";
import { useT } from "./i18n";
import { defineRobot, languageForFile } from "./robotLanguage";

export { languageForFile };

type Props = {
  file: string;
  content: string;
  theme: string;
  fontSize: number;
  minimap: boolean;
  wordWrap: boolean;
  inlayHints: boolean;
  onChange: (v: string) => void;
  onMount: (e: any, mon: any) => void;
};

function EditorPaneComp({ file, content, theme, fontSize, minimap, wordWrap, inlayHints, onChange, onMount }: Props) {
  const { t } = useT();
  const tooLarge = content.length > 600_000;
  const language = tooLarge ? "plaintext" : languageForFile(file);
  return (
    <div className="editorwrap">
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
          minimap: { enabled: minimap && !tooLarge },
          wordWrap: wordWrap ? "on" : "off",
          fontSize,
          // Critical for split view: re-measure when the pane resizes,
          // otherwise the editor renders clipped at its old dimensions.
          automaticLayout: true,
          largeFileOptimizations: true,
          renderWhitespace: "selection",
          renderLineHighlight: "all",
          smoothScrolling: true,
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          occurrencesHighlight: tooLarge ? "off" : "singleFile",
          guides: { bracketPairs: true, indentation: true },
          bracketPairColorization: { enabled: true },
          matchBrackets: "always",
          autoIndent: "full",
          formatOnPaste: true,
          folding: true,
          showFoldingControls: "always",
          stickyScroll: { enabled: !tooLarge },
          scrollBeyondLastLine: false,
          padding: { top: 8 },
          fontLigatures: true,
          lineNumbersMinChars: 3,
          suggestOnTriggerCharacters: !tooLarge,
          quickSuggestions: !tooLarge,
          suggest: { preview: !tooLarge, showStatusBar: true },
          inlayHints: { enabled: inlayHints && !tooLarge ? "on" : "off" },
        }}
      />
    </div>
  );
}

const EditorPane = memo(EditorPaneComp);
export default EditorPane;
