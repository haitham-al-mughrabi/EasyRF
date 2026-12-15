// Bundled coding fonts (Fontsource, works offline in Tauri + web).
// Every stack is quoted so Monaco parses multi-word families correctly.
// Keep in sync with the CSS imports in main.tsx and the Settings datalist.

export type EditorFontChoice = {
  /** Stable id used for matching. */
  id: string;
  /** Shown in the dropdown. */
  label: string;
  /** Full Monaco fontFamily stack. Empty = theme default. */
  stack: string;
  /** Webfont family to preload via document.fonts ("" = system, skip). */
  webfont: string;
};

export const EDITOR_FONT_CHOICES: EditorFontChoice[] = [
  { id: "system", label: "System default", stack: "", webfont: "" },
  { id: "jetbrains", label: "JetBrains Mono", stack: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", webfont: "JetBrains Mono" },
  { id: "fira", label: "Fira Code", stack: "'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", webfont: "Fira Code" },
  { id: "cascadia", label: "Cascadia Code", stack: "'Cascadia Code', ui-monospace, Consolas, Menlo, monospace", webfont: "Cascadia Code" },
  { id: "source", label: "Source Code Pro", stack: "'Source Code Pro', ui-monospace, Menlo, Consolas, monospace", webfont: "Source Code Pro" },
  { id: "plex", label: "IBM Plex Mono", stack: "'IBM Plex Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "IBM Plex Mono" },
  { id: "roboto", label: "Roboto Mono", stack: "'Roboto Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "Roboto Mono" },
  { id: "inconsolata", label: "Inconsolata", stack: "'Inconsolata', ui-monospace, Menlo, Consolas, monospace", webfont: "Inconsolata" },
  { id: "space", label: "Space Mono", stack: "'Space Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "Space Mono" },
  { id: "ubuntu", label: "Ubuntu Mono", stack: "'Ubuntu Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "Ubuntu Mono" },
  { id: "geist", label: "Geist Mono", stack: "'Geist Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "Geist Mono" },
  { id: "dm", label: "DM Mono", stack: "'DM Mono', ui-monospace, Menlo, Consolas, monospace", webfont: "DM Mono" },
  { id: "sf", label: "SF Mono / Menlo (macOS)", stack: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", webfont: "" },
  { id: "consolas", label: "Consolas (Windows)", stack: "Consolas, 'Courier New', ui-monospace, monospace", webfont: "" },
];

/** Match a stored settings.editor.fontFamily string to a choice id. */
export function fontIdForStack(stack: string | null | undefined): string {
  const s = (stack ?? "").trim();
  if (!s) return "system";
  const found = EDITOR_FONT_CHOICES.find((c) => c.stack === s);
  if (found) return found.id;
  // Back-compat: earlier builds stored unquoted stacks like
  // "JetBrains Mono, monospace". Match by webfont name instead of forcing
  // the user back to System.
  const low = s.toLowerCase();
  const byName = EDITOR_FONT_CHOICES.find((c) => c.webfont && low.includes(c.webfont.toLowerCase()));
  return byName ? byName.id : "custom";
}

export function fontStackForId(id: string): string {
  return EDITOR_FONT_CHOICES.find((c) => c.id === id)?.stack ?? "";
}

/** Preload a webfont then ask Monaco to remeasure glyphs. Safe to call repeatedly. */
export async function loadEditorFont(stack: string, monaco?: any): Promise<void> {
  try {
    const choice = EDITOR_FONT_CHOICES.find((c) => c.stack === stack);
    const family = choice?.webfont;
    if (!family) return;
    if (typeof document === "undefined" || !("fonts" in document)) return;
    // Load both weights we bundle (400 + 700) so regular + bold measure right.
    await Promise.allSettled([
      (document as any).fonts.load(`400 14px "${family}"`),
      (document as any).fonts.load(`700 14px "${family}"`),
    ]);
  } catch { /* font load must never break typing */ }
  finally {
    try {
      const m = monaco ?? (typeof window !== "undefined" ? (window as any).__easyrfMonaco : undefined);
      m?.editor?.remeasureFonts?.();
    } catch { /* ignore */ }
  }
}

/** Warm the font cache at startup so switching later is instant. */
export function ensureAllEditorFonts(): void {
  try {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    const idle = (window as any)?.requestIdleCallback as unknown as ((cb: () => void) => void) | undefined;
    const run = () => {
      for (const c of EDITOR_FONT_CHOICES) {
        if (!c.webfont) continue;
        try {
          (document as any).fonts.load(`400 14px "${c.webfont}"`).catch?.(() => {});
        } catch { /* ignore */ }
      }
    };
    if (idle) idle(run);
    else setTimeout(run, 1500);
  } catch { /* ignore */ }
}
