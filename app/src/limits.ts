// Single source of truth for file-size guard tiers (frontend).
//
// Tiers degrade gracefully with size — each layer bails out at its own
// budget instead of freezing the UI. Values are behavior-preserving: this
// module only names the magic numbers that were previously scattered
// across EditorPane / App / robotEditor* / Tree.
//
// KEEP IN SYNC: `backendMaxBytes` must equal Rust `MAX_TEXT_FILE_BYTES`
// in `app/src-tauri/src/main.rs` (`read_file`, `open_file_full`). The Tree
// open guard and the report-viewer guard below mirror that backend refuse
// so we fail with a friendly message before paying for IPC.
export const LIMITS = {
  /** Backend refuses text reads above this (bytes). Mirrors Rust. */
  backendMaxBytes: 2 * 1024 * 1024,
  /** EditorPane falls back to plaintext above this (chars). */
  editorPlaintextChars: 600_000,
  /** Save-time cleanup (trim/align/format) runs at or below this (chars). */
  persistCleanupChars: 500_000,
  /** Monaco providers (diagnostics, lenses, completions, highlights) skip above this (chars). */
  featureChars: 300_000,
  /** Monaco providers skip files with more lines than this. */
  featureLines: 6000,
  /** Spellcheck (slowest per-char pass) skips above this (chars). */
  spellcheckChars: 200_000,
} as const;
