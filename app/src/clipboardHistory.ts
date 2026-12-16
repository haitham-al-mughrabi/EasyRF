// In-app clipboard history (no new permissions).
// Captures every copy made INSIDE Robo-H: editor Ctrl+C / context-menu copy
// (via a document "copy" listener) plus programmatic copies done with
// navigator.clipboard.writeText (via a one-time wrapper installed here).
// Storage is local (this machine), capped; nothing leaves the app.
// Limits + auto-clear timer live in Settings → Clipboard.

import { loadSettings, sanitizeClipboard, DEFAULT_SETTINGS } from "./settings";
import type { ClipboardSettings } from "./settings";

export type ClipItem = {
  id: string;
  text: string;
  /** Where it came from: "editor" | "snippets" | "notes" | ... (best effort). */
  source?: string;
  time: number;
  pinned?: boolean;
};

const KEY = "easyrf.clipboard.v1";

function cfg(): ClipboardSettings {
  try {
    return sanitizeClipboard(loadSettings().clipboard);
  } catch {
    return { ...DEFAULT_SETTINGS.clipboard };
  }
}

function emit() {
  try {
    window.dispatchEvent(new Event("easyrf:clipboard-changed"));
  } catch {
    /* ignore */
  }
}

export function loadClips(): ClipItem[] {
  const { capacity, maxChars } = cfg();
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((c: any) => c && typeof c.text === "string" && c.text.length > 0)
      .map((c: any) => ({
        id: String(c.id ?? `${c.time ?? Date.now()}`),
        text: String(c.text).slice(0, maxChars),
        source: typeof c.source === "string" ? c.source.slice(0, 40) : undefined,
        time: typeof c.time === "number" && Number.isFinite(c.time) ? c.time : Date.now(),
        pinned: c.pinned === true,
      }))
      .sort((a: ClipItem, b: ClipItem) => b.time - a.time)
      .slice(0, capacity);
  } catch {
    return [];
  }
}

function store(items: ClipItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, cfg().capacity)));
  } catch {
    /* ignore (private mode / quota) */
  }
  emit();
}

/** Push text to the top of history. Consecutive duplicates are skipped. */
export function pushClipboard(raw: string, source?: string): ClipItem | null {
  if (!cfg().enabled) return null;
  const text = String(raw ?? "");
  if (!text.trim()) return null;
  const clipped = text.slice(0, cfg().maxChars);
  const items = loadClips();
  // Skip re-pushes of what's already on top (e.g. panel re-copy, double Ctrl+C).
  if (items[0] && items[0].text === clipped) {
    if (source && !items[0].source) {
      items[0] = { ...items[0], source };
      store(items);
    }
    return items[0];
  }
  const item: ClipItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: clipped,
    source,
    time: Date.now(),
  };
  // Keep existing pin flags for identical older entries (move pin up).
  const older = items.find((c) => c.text === clipped);
  if (older?.pinned) item.pinned = true;
  const rest = items.filter((c) => c.text !== clipped).slice(0, cfg().capacity - 1);
  store([item, ...rest]);
  return item;
}

/** Re-touch an entry (panel re-copy): bump to top without duplicating. */
export function touchClip(id: string): void {
  const items = loadClips();
  const hit = items.find((c) => c.id === id);
  if (!hit) return;
  const rest = items.filter((c) => c.id !== id);
  store([{ ...hit, time: Date.now() }, ...rest]);
}

export function togglePinClip(id: string): void {
  store(loadClips().map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));
}

export function removeClip(id: string): void {
  store(loadClips().filter((c) => c.id !== id));
}

export function clearClips(keepPinned = true): void {
  const items = loadClips();
  store(keepPinned ? items.filter((c) => c.pinned) : []);
}

// ---- Auto-clear janitor (Settings → Clipboard → auto-clear timer) ----
// Every 30s: drop unpinned clippings older than autoClearMinutes and enforce
// the capacity cap (covers shrunk limits with no new copies). Pinned items
// always stay. Start once at app boot; the tick is a single localStorage
// read, so it costs nothing measurable.

let janitorId: ReturnType<typeof setInterval> | null = null;

function janitorTick(): void {
  try {
    const s = cfg();
    if (!s.autoClear) return;
    const cutoff = Date.now() - s.autoClearMinutes * 60000;
    const items = loadClips();
    const kept = items
      .filter((c) => c.pinned || c.time >= cutoff)
      .slice(0, s.capacity);
    if (kept.length !== items.length) store(kept);
  } catch {
    /* ignore */
  }
}

export function startClipboardJanitor(): void {
  if (typeof window === "undefined" || janitorId) return;
  janitorId = setInterval(janitorTick, 30000);
  // Sweep once shortly after boot so stale items clear without waiting.
  setTimeout(janitorTick, 5000);
}

// ---- One-time capture hook (call once at app startup) ----

declare global {
  interface Window {
    __easyrfClipInstalled?: boolean;
    __easyrfClipOriginalWrite?: (text: string) => Promise<void>;
    __easyrfClipSilent?: boolean;
  }
}

/** Write without creating a history entry (used for panel re-copy + touch). */
export async function silentCopy(text: string): Promise<boolean> {
  try {
    if (window.__easyrfClipOriginalWrite) {
      await window.__easyrfClipOriginalWrite(text);
      return true;
    }
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const { copyFallback } = await import("./dialog");
      return await copyFallback(text);
    } catch {
      return false;
    }
  }
}

function guessSource(): string | undefined {
  try {
    const el = document.activeElement as HTMLElement | null;
    const dump = `${el?.tagName ?? ""} ${el?.className ?? ""}`.toLowerCase();
    if (dump.includes("monaco")) return "editor";
  } catch {
    /* ignore */
  }
  return undefined;
}

/** Install the global in-app copy capture. Idempotent. */
export function installClipboardCapture(): void {
  if (typeof window === "undefined" || window.__easyrfClipInstalled) return;
  window.__easyrfClipInstalled = true;

  // 1) Native copies (editor selection + Ctrl/Cmd+C, context-menu Copy).
  document.addEventListener("copy", (e) => {
    try {
      let text = "";
      try {
        text = e.clipboardData?.getData("text/plain") ?? "";
      } catch {
        /* ignore */
      }
      if (!text) {
        try {
          text = window.getSelection()?.toString() ?? "";
        } catch {
          text = "";
        }
      }
      if (text && text.trim()) pushClipboard(text, guessSource() ?? "editor");
    } catch {
      /* never break copy */
    }
  });

  // 2) Programmatic copies (Snippets / Variables / Docs / ... buttons).
  // Wrap writeText once so every in-app copy is remembered without
  // touching 90+ call sites. Consecutive-duplicate guard prevents loops.
  try {
    const nav = navigator as any;
    const orig = nav?.clipboard?.writeText?.bind(nav.clipboard);
    if (orig && !window.__easyrfClipOriginalWrite) {
      window.__easyrfClipOriginalWrite = orig;
      nav.clipboard.writeText = async (text: string) => {
        const p = String(text ?? "");
        if (!window.__easyrfClipSilent && p.trim()) {
          try {
            pushClipboard(p);
          } catch {
            /* ignore */
          }
        }
        return orig(p);
      };
    }
  } catch {
    /* clipboard API unavailable (older webview): copy listener still works */
  }
}

/** Run a write without triggering the auto-push (consumed by the wrapper). */
export async function writeWithoutTrack(text: string): Promise<void> {
  window.__easyrfClipSilent = true;
  try {
    await silentCopy(text);
  } finally {
    window.__easyrfClipSilent = false;
  }
}
