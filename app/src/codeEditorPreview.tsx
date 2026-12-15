import React from "react";

type Ed = Record<string, any>;
const on = (ed: Ed, k: string) => (ed as any)[k] !== false;
const off = (ed: Ed, k: string) => !on(ed, k);

function Box({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div
      title={title}
      style={{
        marginTop: 8,
        border: "1px solid var(--border)",
        borderRadius: 8,
        overflow: "hidden",
        fontSize: 12,
      }}
    >
      <div
        style={{
          padding: "4px 8px",
          fontSize: 11,
          fontWeight: 700,
          background: "var(--panel)",
          borderBottom: "1px solid var(--border)",
          color: "var(--muted)",
        }}
      >
        Preview — live, follows the switches above
      </div>
      <div style={{ padding: 8, background: "var(--bg)", fontFamily: "var(--mono)" }}>{children}</div>
    </div>
  );
}

function Dim({ children }: { children: React.ReactNode }) {
  return <span style={{ color: "var(--muted)" }}>{children}</span>;
}

function HiddenNote({ what }: { what: string }) {
  return (
    <div style={{ color: "var(--muted)" }}>
      <Dim>{what} — hidden (toggle it ON above to see it here).</Dim>
    </div>
  );
}

function CodeLine({ n, children, hl }: { n: number; children: React.ReactNode; hl?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        padding: "1px 4px",
        background: hl ? "var(--accent-soft, rgba(107,155,255,0.12))" : "transparent",
        borderRadius: 4,
      }}
    >
      <span style={{ width: 18, textAlign: "right", color: "var(--muted)", userSelect: "none" }}>{n}</span>
      <span style={{ whiteSpace: "pre-wrap", flex: 1 }}>{children}</span>
    </div>
  );
}

function Squiggle({ color = "#f87171" }: { color?: string }) {
  return <span style={{ textDecoration: "underline wavy " + color + " 1px", textUnderlineOffset: 3 }}> </span>;
}

export function CodeEditorPreview({ groupId, editor }: { groupId: string; editor: Ed }) {
  const ed = editor ?? {};
  switch (groupId) {
    case "completions": {
      if (off(ed, "completion"))
        return (
          <Box>
            <CodeLine n={1}>{"    Log  hel|"}</CodeLine>
            <HiddenNote what="Suggestion widget" />
            <Dim>No completions — master Completion is OFF.</Dim>
          </Box>
        );
      const rows: { show: boolean; label: string; detail: string }[] = [
        { show: on(ed, "completionWorkspace"), label: "My Login Keyword", detail: "Python · Keyword · pages.resource" },
        { show: on(ed, "completionStdlib"), label: "Log", detail: "Python · BuiltIn" },
        { show: on(ed, "completionBrowserApi"), label: "Click", detail: "JS · Browser" },
        { show: on(ed, "completionRobot"), label: "FOR", detail: "Robot · Control" },
        { show: on(ed, "completionPaths"), label: "POM/Login.resource", detail: "Robot · Resource file" },
        { show: on(ed, "completionSnippets"), label: "FOR loop snippet", detail: "Robot · Snippet" },
        { show: on(ed, "completionJs"), label: "document.querySelector", detail: "JS" },
        { show: on(ed, "completionRobot"), label: "[Tags]", detail: "Robot · Tag" },
      ];
      const visible = rows.filter((r) => r.show);
      const ghostOn = on(ed, "inlineCompletions") && (ed as any).trustedWorkspace !== false;
      return (
        <Box title="What the suggestion widget shows">
          <CodeLine n={1}>{ghostOn ? "    Log  hello  <- ghost" : "    Log  hel|"}</CodeLine>
          <div
            style={{
              marginTop: 6,
              border: "1px solid var(--border)",
              borderRadius: 6,
              overflow: "hidden",
              background: "var(--panel)",
            }}
          >
            <div style={{ padding: "3px 8px", fontSize: 11, color: "var(--muted)", borderBottom: "1px solid var(--border)" }}>
              {on(ed, "quickSuggestions") ? "Suggest widget (auto-opens)" : "Suggest widget (Ctrl+Space only)"}
              {!on(ed, "suggestOnTrigger") ? " · trigger chars OFF" : ""}
              {!on(ed, "tabCompletion") ? " · Tab won't accept" : ""}
            </div>
            {visible.length === 0 && (
              <div style={{ padding: 6 }}>
                <Dim>All sources OFF — widget is empty.</Dim>
              </div>
            )}
            {visible.slice(0, 7).map((r) => (
              <div key={r.label} style={{ display: "flex", gap: 8, padding: "2px 8px" }}>
                <span>▸ {r.label}</span>
                <span style={{ flex: 1 }} />
                {on(ed, "suggestPreview") ? <Dim>{r.detail}</Dim> : <Dim>details hidden</Dim>}
              </div>
            ))}
            <div style={{ padding: "3px 8px", fontSize: 11, color: "var(--muted)", borderTop: "1px solid var(--border)" }}>
              {on(ed, "completionArgs") ? "Args placeholders ON" : "Args placeholders OFF"}
              {" · "}
              {on(ed, "autoImport") ? "Auto-import ON" : "Auto-import OFF"}
              {" · "}
              {on(ed, "wordBasedSuggestions") ? "Word-fallback ON" : "Word-fallback OFF"}
            </div>
          </div>
        </Box>
      );
    }
    case "hover": {
      const docOn = on(ed, "docPreview");
      return (
        <Box title="Hover + signature + inlay demo">
          <CodeLine n={1}>{"*** Keywords ***"}</CodeLine>
          <CodeLine n={2} hl>
            {"    Login As Training Provider"}
          </CodeLine>
          <CodeLine n={3}>
            {"        [Documentation]    Name: Login As Training Provider"}
            {on(ed, "inlayHints") && on(ed, "inlayVariables") ? <span style={{ opacity: 0.6 }}>{"  = Alice"}</span> : null}
            {on(ed, "inlayHints") && on(ed, "inlayArgs") ? <span style={{ opacity: 0.6 }}>{"  message"}</span> : null}
          </CodeLine>
          <CodeLine n={4}>{"        ...    Module: Login"}</CodeLine>
          <CodeLine n={5}>{"        ...    Type: [Module-Keyword]"}</CodeLine>
          {on(ed, "hover") ? (
            <div style={{ marginTop: 6, border: "1px solid var(--border)", borderRadius: 6, padding: 6, background: "var(--panel)" }}>
              <div style={{ fontWeight: 700 }}>Login As Training Provider</div>
              <Dim>Robot · Keyword · Login.resource:7 · Ctrl+Click to jump</Dim>
              {docOn ? (
                <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                  <div style={{ display: "flex", gap: 4 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "1px 8px",
                        borderRadius: 999,
                        background: "rgba(167,139,250,0.16)",
                        color: "#a78bfa",
                        border: "1px solid rgba(167,139,250,0.45)",
                      }}
                    >
                      Module-Keyword
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "1px 8px",
                        borderRadius: 999,
                        background: "var(--bg-soft)",
                        color: "var(--muted)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      Login
                    </span>
                  </div>
                  <Dim>
                    <span style={{ fontSize: 11 }}>Doc preview: Name (hidden — same as title) + Module/Type as badges.</span>
                  </Dim>
                </div>
              ) : (
                <div style={{ marginTop: 4, fontSize: 12 }}>
                  Name: Login As Training Provider Module: Login Type: [Module-Keyword]
                  <div style={{ marginTop: 2 }}>
                    <Dim>
                      <span style={{ fontSize: 11 }}>Doc preview OFF: raw [Documentation] text.</span>
                    </Dim>
                  </div>
                </div>
              )}
              <div style={{ marginTop: 4, fontSize: 11, color: "var(--muted)" }}>
                {on(ed, "tagLens") ? "Tag counts ON" : "Tag counts OFF"}
                {" · "}
                {on(ed, "locatorLens") ? "Locator hint ON" : "Locator hint OFF"}
              </div>
            </div>
          ) : (
            <HiddenNote what="Hover popup" />
          )}
          {on(ed, "signatureHelp") ? (
            <div style={{ marginTop: 6, fontSize: 11 }}>
              Signature: <b>My Keyword</b> <span style={{ background: "rgba(107,155,255,0.2)", borderRadius: 3, padding: "0 4px" }}>arg1</span> active arg highlighted
            </div>
          ) : (
            <div style={{ marginTop: 6 }}>
              <Dim>Signature help OFF — no arg hints while typing.</Dim>
            </div>
          )}
          {!on(ed, "inlayHints") && <Dim>Inlay master OFF — both value and arg hints hidden.</Dim>}
        </Box>
      );
    }
    case "navigation": {
      return (
        <Box title="Outline, folding, highlights, links">
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              {on(ed, "folding") ? <Dim>▼ *** Test Cases *** (foldable)</Dim> : <Dim>*** Test Cases *** (folding OFF)</Dim>}
              <CodeLine n={2} hl={on(ed, "codeHighlights")}>
                {"    Login Test  ${USER}"}
              </CodeLine>
              <CodeLine n={3}>
                {"        Resource    "}
                {on(ed, "definition") && on(ed, "documentLinks") ? (
                  <span style={{ textDecoration: "underline" }}>POM/Login.resource</span>
                ) : (
                  <span>POM/Login.resource</span>
                )}
              </CodeLine>
              {!on(ed, "definition") && <Dim>F12 / Ctrl+Click OFF</Dim>}
              {!on(ed, "documentLinks") && on(ed, "definition") && <Dim>Links OFF — F12 still works</Dim>}
            </div>
            <div style={{ width: 150, borderLeft: "1px solid var(--border)", paddingLeft: 8, fontSize: 11 }}>
              <div style={{ fontWeight: 700 }}>Outline</div>
              {on(ed, "documentSymbols") ? (
                <div>
                  <div>▸ Test Cases</div>
                  <div style={{ paddingLeft: 8 }}>• Login Test</div>
                  <div style={{ paddingLeft: 8 }}>• variable</div>
                </div>
              ) : (
                <Dim>Outline empty (symbols OFF)</Dim>
              )}
              <div style={{ marginTop: 6, fontWeight: 700 }}>Cmd+T / Call</div>
              <Dim>
                {on(ed, "workspaceSymbols") ? "Workspace symbols ON" : "Cmd+T OFF"} · {on(ed, "callHierarchy") ? "Incoming/Outgoing ON" : "Call hierarchy OFF"}
              </Dim>
              <div style={{ marginTop: 6 }}>
                <Dim>
                  {on(ed, "references") ? "Shift+F12 peek ON" : "References peek OFF"} · {on(ed, "renameProvider") ? "F2 rename ON" : "F2 rename OFF"} ·{" "}
                  {on(ed, "selectionRanges") ? "Expand-selection ON" : "Expand-selection OFF"} · {on(ed, "occurrencesHighlight") ? "Word occurrences ON" : "Occurrences OFF"}
                </Dim>
              </div>
            </div>
          </div>
        </Box>
      );
    }
    case "quickfix": {
      if (off(ed, "lightbulb"))
        return (
          <Box>
            <CodeLine n={1}>{"    UnknownKeyword    arg"}</CodeLine>
            <HiddenNote what="Lightbulb" />
            <Dim>Master Lightbulb OFF — all fixes below suppressed even if ON.</Dim>
          </Box>
        );
      const fixes = [
        { k: "quickfixImports", t: "Import keyword from pages.resource" },
        { k: "quickfixArgs", t: "Add missing arguments" },
        { k: "quickfixNaming", t: "Title Case / snake_case names" },
        { k: "quickfixStructure", t: "Insert END / modernize deprecated syntax" },
        { k: "quickfixCreateKeyword", t: "Create keyword stub" },
        { k: "quickfixRemoveUnused", t: "Remove unused import" },
        { k: "quickfixMerge", t: "Take Ours / Theirs / Both" },
        { k: "quickfixSpelling", t: "Fix spelling suggestion" },
      ];
      return (
        <Box title="Lightbulb fixes">
          <CodeLine n={1}>{"    UnknownKeyword    arg  [lightbulb]"}</CodeLine>
          <div style={{ marginTop: 6, border: "1px solid var(--border)", borderRadius: 6, overflow: "hidden" }}>
            {fixes.map((f) =>
              on(ed, f.k) ? (
                <div key={f.k} style={{ padding: "3px 8px", borderBottom: "1px solid var(--border)" }}>
                  {"💡 "}
                  {f.t}
                </div>
              ) : (
                <div key={f.k} style={{ padding: "3px 8px", opacity: 0.45 }}>
                  <Dim>○ {f.t} — OFF</Dim>
                </div>
              )
            )}
          </div>
          <Dim>Args/create/remove need Diagnostics · merge needs Conflict markers · spelling needs Spellcheck.</Dim>
        </Box>
      );
    }
    case "diagnostics": {
      return (
        <Box title="Squiggles, lenses and gutters">
          <CodeLine n={1}>{"*** Test Cases ***"}</CodeLine>
          <CodeLine n={2}>
            {on(ed, "codeLens") && on(ed, "codeLensTests") ? <Dim>{"Run Login  pass 12ms"}</Dim> : null}
            {"    Login"}
            {on(ed, "diagnostics") ? <Squiggle /> : null}
            {on(ed, "errorLens") && on(ed, "diagnostics") ? <Dim>{"  [Unknown keyword]"}</Dim> : null}
            {on(ed, "testGutter") && on(ed, "glyphMargin") ? <Dim>{"  gutter"}</Dim> : null}
          </CodeLine>
          <CodeLine n={3} hl={on(ed, "currentBlockHighlight")}>
            {"        Log  hello  # TODO check"}
            {on(ed, "todoHighlight") ? <span style={{ background: "rgba(250,204,21,0.25)" }}>{" TODO"}</span> : " TODO"}
            {on(ed, "dryRunLint") ? <Squiggle color="#60a5fa" /> : null}
          </CodeLine>
          <CodeLine n={4}>
            {"        ${UNUSED}    value"}
            {on(ed, "unusedVariables") ? <Squiggle color="#a78bfa" /> : null}
            {on(ed, "layerValidation") ? <Squiggle color="#f59e0b" /> : null}
            {on(ed, "conflictMarkers") ? <span style={{ color: "#f85149" }}>{"  conflict"}</span> : null}
          </CodeLine>
          <div style={{ marginTop: 6, fontSize: 11, color: "var(--muted)" }}>
            <div>
              {on(ed, "glyphMargin") ? "Glyph margin ON" : "Glyph margin OFF — all gutters hidden"} · {on(ed, "codeLensKeywords") && on(ed, "codeLens") ? "Keyword refs lens ON" : "Keyword lens OFF"} ·{" "}
              {on(ed, "scmGutter") ? "SCM gutter ON" : "SCM OFF"} · {on(ed, "breakpointGutter") ? "breakpoints" : "breakpoints OFF"} ·{" "}
              {on(ed, "bookmarkGutter") ? "bookmarks" : "bookmarks OFF"}
            </div>
            <div>
              {on(ed, "blameLens") ? "Blame: Alice 2024-01-01" : "Blame OFF"} · {on(ed, "coverageLens") ? "Coverage ON" : "Coverage OFF"} ·{" "}
              {on(ed, "keywordTiming") ? "timing ON" : "Timing OFF"} · {on(ed, "flakyLens") ? "flaky ON" : "Flaky OFF"}
            </div>
          </div>
        </Box>
      );
    }
    case "format": {
      return (
        <Box title="Before and after save">
          <CodeLine n={1}>{"***test cases***   (lowercase + trailing)"}</CodeLine>
          <CodeLine n={2}>{"\tLog\thello   (tab + trailing)"}</CodeLine>
          <div style={{ marginTop: 6, fontSize: 11 }}>
            <div>{on(ed, "formatDocument") ? "✓ Format-document provider ON" : "○ Format-document OFF"}</div>
            <div>{on(ed, "formatRange") ? "✓ Format-selection ON" : "○ Format-selection OFF"}</div>
            <div>{on(ed, "trimTrailingWhitespace") ? "✓ Trim trailing whitespace" : "○ Keep trailing spaces"}</div>
            <div>{on(ed, "alignOnSave") ? "✓ Align cells on save" : "○ No align on save"}</div>
            <div>{on(ed, "formatOnSave") ? "✓ Format on save" : "○ No format on save"}</div>
            <div>
              {on(ed, "formatOnType") ? "✓ Format on type" : "○ No format on type"} · {on(ed, "formatOnPaste") ? "✓ Format on paste" : "○ Paste verbatim"}
            </div>
          </div>
        </Box>
      );
    }
    case "typing": {
      return (
        <Box title="Tab, END, brackets, paste">
          <CodeLine n={1}>{"    Login    user    pass   (cells = 2+ spaces)"}</CodeLine>
          <div style={{ fontSize: 11, marginTop: 4 }}>
            <div>{on(ed, "cellNavOnTab") ? "Tab goes to next cell, Shift+Tab prev" : "Tab inserts spaces (cell jump OFF)"}</div>
            <div>{on(ed, "tabCompletion") ? "Tab accepts widget when open" : "Tab never accepts widget"}</div>
            <div>{on(ed, "autoCloseEnd") ? "Enter after FOR adds END skeleton" : "Enter is plain newline (auto-END OFF)"}</div>
            <div>{on(ed, "smartEnter") ? "Smart Enter: ... continues bare, empty ... dedents" : "Smart Enter OFF: plain newline"}</div>
            <div>
              {on(ed, "autoIndent") ? "Auto-indent full" : "Indent OFF"} · {on(ed, "autoClosingBrackets") ? "Auto-close brackets" : "No auto-close brackets"} ·{" "}
              {on(ed, "autoClosingQuotes") ? "Auto-close quotes" : "No auto-close quotes"} · {on(ed, "autoSurround") ? "Surround ON" : "Surround OFF"} ·{" "}
              {on(ed, "matchBrackets") ? "Match-bracket ON" : "OFF"}
            </div>
            <div>{on(ed, "dropPaste") ? "Drop .resource = import, TSV paste = RF cells" : "Drop/paste verbatim (helper OFF)"}</div>
          </div>
        </Box>
      );
    }
    case "visual": {
      return (
        <Box title="What you see">
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <CodeLine n={1}>{"    Log    a -> b   color #rrggbb"}</CodeLine>
              <div style={{ fontSize: 11, marginTop: 4 }}>
                <div>Ligatures {on(ed, "fontLigatures") ? "-> becomes arrow glyph" : "-> stays two chars (OFF)"}</div>
                <div>
                  {on(ed, "indentGuides") ? "guides ON" : "guides OFF"} · {on(ed, "bracketColorization") ? "brackets colored" : "brackets plain"}
                </div>
                <div>
                  {on(ed, "renderLineHighlight") ? "Active line shaded" : "No line shading"} · {on(ed, "cursorSmoothCaret") ? "Smooth caret" : "Jump caret"}
                </div>
                <div>
                  {on(ed, "semanticHighlight") ? "Variables/controls colored" : "Basic colors only"} · {on(ed, "colorPreview") ? "swatch + picker" : "hex plain text"}
                </div>
                <div>
                  {on(ed, "unicodeHighlight") ? "Invisible chars underlined" : "Unicode plain"} · {on(ed, "spellcheck") ? "typo wavy" : "Spell OFF"}
                </div>
                <div>
                  {on(ed, "stickyScroll") ? "Sticky header pinned" : "No sticky header"} · {on(ed, "minimap") ? "Minimap ON" : "Minimap OFF"} ·{" "}
                  {on(ed, "mouseWheelZoom") ? "Ctrl+wheel zooms" : "Wheel scrolls"}
                </div>
                <div>
                  {on(ed, "contextMenu") ? "Right-click menu ON" : "Right-click does nothing"} · {on(ed, "copyWithSyntaxHighlighting") ? "Copy with colors" : "Copy plain"} ·{" "}
                  {on(ed, "columnSelection") ? "Column select ON" : "Linear select only"} · {on(ed, "multiCursor") ? "Alt+Click multi-cursor" : "Ctrl/Cmd+Click multi-cursor"}
                </div>
              </div>
            </div>
            {on(ed, "minimap") && (
              <div style={{ width: 56, border: "1px solid var(--border)", borderRadius: 4, padding: 4, fontSize: 8, opacity: 0.8 }}>
                <Dim>minimap</Dim>
                <div>██</div>
                <div>████</div>
                <div>██</div>
              </div>
            )}
          </div>
        </Box>
      );
    }
    case "advanced": {
      const vimOn = on(ed, "vimMode");
      const trustedOff = (ed as any).trustedWorkspace === false;
      const ghostAllowed = on(ed, "inlineCompletions") && !trustedOff;
      return (
        <Box title="Modes and trust">
          <div style={{ fontSize: 12 }}>
            <div>
              Vim:{" "}
              {vimOn ? (
                <span>
                  <b style={{ background: "#333", color: "#fff", padding: "0 4px", borderRadius: 3 }}>NORMAL block</b> h/j/k/l move, Esc back
                </span>
              ) : (
                <span>
                  <Dim>OFF — normal editing, line caret</Dim>
                </span>
              )}
            </div>
            <div style={{ marginTop: 4 }}>
              {trustedOff ? (
                <span style={{ background: "var(--yellow-soft)", padding: "2px 6px", borderRadius: 4 }}>Untrusted workspace — ghost completions disabled</span>
              ) : (
                <span>
                  <Dim>Trusted workspace — ghost completions {ghostAllowed ? "allowed" : "disabled by switch"}</Dim>
                </span>
              )}
            </div>
            <div style={{ marginTop: 4 }}>
              <Dim>
                EditorConfig {on(ed, "useEditorconfig") ? "ON" : "OFF"} · Smooth scroll {on(ed, "smoothScrolling") ? "ON" : "OFF"} · Trim-auto-whitespace {on(ed, "trimAutoWhitespace") ? "ON" : "OFF"} · Detect-indent{" "}
                {on(ed, "detectIndentation") ? "ON (overrides Tab size)" : "OFF"} · A11y {on(ed, "accessibilitySupport") ? "auto" : "off"}
              </Dim>
            </div>
          </div>
        </Box>
      );
    }
    case "chrome": {
      return (
        <Box title="Frame, ruler, scroll">
          <div style={{ display: "flex", gap: 0, border: "1px solid var(--border)", borderRadius: 6, overflow: "hidden" }}>
            <div style={{ flex: 1, paddingTop: on(ed, "editorPadding") ? 8 : 0, paddingLeft: 8, paddingBottom: 8 }}>
              <Dim>line 1 {on(ed, "editorPadding") ? "(8px pad)" : "(no pad)"}</Dim>
              <div>line 2 — active {on(ed, "renderLineHighlight") ? (on(ed, "renderLineHighlightOnlyWhenFocus") ? "(hl only when focused)" : "(hl shaded)") : "(no hl)"}</div>
              <div>line 3… {on(ed, "scrollBeyondLastLine") ? "(can scroll past EOF)" : "(stops at last line)"}</div>
              <Dim>
                {on(ed, "automaticLayout") ? "Auto-layout ON" : "Auto-layout OFF — may clip in splits"} · {on(ed, "fixedOverflowWidgets") ? "Popups fixed in splits" : "Popups may clip"} ·{" "}
                {on(ed, "largeFileOptimizations") ? "Large-file opts ON" : "All features even on huge files"}
              </Dim>
            </div>
            {on(ed, "overviewRuler") ? (
              <div style={{ width: 18, background: "var(--panel)", borderLeft: "1px solid var(--border)", fontSize: 9, textAlign: "center", color: "var(--muted)" }}>
                <div>●</div>
                <div style={{ color: "#f87171" }}>━</div>
                <div style={{ color: "#34d399" }}>━</div>
                <div>{on(ed, "hideCursorInOverviewRuler") ? "" : ">"}</div>
                <Dim>R</Dim>
              </div>
            ) : (
              <div style={{ padding: 6 }}>
                <Dim>Ruler OFF</Dim>
              </div>
            )}
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: "var(--muted)" }}>Shadows {on(ed, "scrollbarShadows") ? "ON" : "OFF"} · Cursor dot {on(ed, "hideCursorInOverviewRuler") ? "hidden" : "shown"}</div>
        </Box>
      );
    }
    default:
      return null;
  }
}
