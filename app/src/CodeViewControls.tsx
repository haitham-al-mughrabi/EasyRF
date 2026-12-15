import { ALargeSmall, CaseSensitive, WrapText, Map as MapIcon } from "lucide-react";
import { EDITOR_FONT_CHOICES, fontIdForStack, fontStackForId, loadEditorFont } from "./editorFonts";

type Props = {
  fontSize: number;
  fontFamily: string;
  wordWrap: boolean;
  minimap: boolean;
  onFontSize: (n: number) => void;
  onFontFamily: (v: string) => void;
  onToggleWrap: () => void;
  onToggleMinimap: () => void;
  t: (key: any, params?: any) => string;
};

function clampSize(n: number): number {
  if (!Number.isFinite(n)) return 13;
  return Math.min(28, Math.max(10, Math.round(n)));
}

export function CodeViewControls({
  fontSize,
  fontFamily,
  wordWrap,
  minimap,
  onFontSize,
  onFontFamily,
  onToggleWrap,
  onToggleMinimap,
  t,
}: Props) {
  const currentId = fontIdForStack(fontFamily);
  // Show the dropdown itself in the active font so the change is visible
  // before Monaco even repaints.
  const activeStack = EDITOR_FONT_CHOICES.find((c) => c.id === currentId)?.stack || undefined;
  const isCustom = currentId === "custom";

  async function pickFont(id: string) {
    const stack = fontStackForId(id);
    // Apply instantly (Monaco updateOptions), then remeasure once the
    // webfont bytes arrive so glyph widths snap correctly.
    onFontFamily(stack);
    if (stack) void loadEditorFont(stack);
  }

  return (
    <span className="code-controls" role="group" aria-label={t("viewer.codeOptions")}>
      <span className="code-controls-group" role="group" aria-label={t("viewer.fontSize")}>
        <button
          type="button"
          className="code-controls-btn"
          title={t("viewer.decreaseFont")}
          aria-label={t("viewer.decreaseFont")}
          onClick={() => onFontSize(clampSize(fontSize - 1))}
          disabled={fontSize <= 10}
        >
          <CaseSensitive size={14} aria-hidden />
          <span aria-hidden className="code-controls-step">−</span>
        </button>
        <button
          type="button"
          className="code-controls-size"
          title={t("viewer.resetFont")}
          onClick={() => onFontSize(13)}
        >
          {fontSize}px
        </button>
        <button
          type="button"
          className="code-controls-btn"
          title={t("viewer.increaseFont")}
          aria-label={t("viewer.increaseFont")}
          onClick={() => onFontSize(clampSize(fontSize + 1))}
          disabled={fontSize >= 28}
        >
          <CaseSensitive size={14} aria-hidden />
          <span aria-hidden className="code-controls-step">+</span>
        </button>
      </span>
      <span className="code-controls-sep" aria-hidden />
      <label className="code-controls-font" title={t("viewer.fontFamily")}>
        <ALargeSmall size={14} aria-hidden />
        <select
          value={isCustom ? "custom" : currentId}
          onChange={(e) => {
            const id = e.target.value;
            if (id === "custom") return;
            void pickFont(id);
          }}
          aria-label={t("viewer.fontFamily")}
          style={activeStack ? { fontFamily: activeStack } : undefined}
        >
          {EDITOR_FONT_CHOICES.map((c) => (
            <option key={c.id} value={c.id} style={{ fontFamily: c.stack || undefined }}>
              {c.label}
            </option>
          ))}
          {isCustom && (
            <option value="custom">
              Custom ({(fontFamily || "").slice(0, 28)})
            </option>
          )}
        </select>
      </label>
      <span className="code-controls-sep" aria-hidden />
      <button
        type="button"
        className={`code-controls-btn${wordWrap ? " on" : ""}`}
        title={t("viewer.wordWrap")}
        aria-label={t("viewer.wordWrap")}
        aria-pressed={wordWrap}
        onClick={onToggleWrap}
      >
        <WrapText size={14} aria-hidden />
      </button>
      <button
        type="button"
        className={`code-controls-btn${minimap ? " on" : ""}`}
        title={t("viewer.minimap")}
        aria-label={t("viewer.minimap")}
        aria-pressed={minimap}
        onClick={onToggleMinimap}
      >
        <MapIcon size={14} aria-hidden />
      </button>
    </span>
  );
}
