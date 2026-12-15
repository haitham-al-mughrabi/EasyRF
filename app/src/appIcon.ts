// Dynamic app icon: the Robo-H mark re-tinted with the effective theme accent.
//
// Surfaces covered:
// - Browser tab favicon (`<link rel="icon">` SVG + PNG, `apple-touch-icon`).
// - `theme-color` meta so browser chrome matches the accent.
// - In-app brand images (`/app-icon.png`, `/favicon.png`, boot splash) rewritten
//   to the tinted mark so the app itself follows the theme.
// - Tauri desktop window icon via `Window.setIcon(Image.new(rgba))`
//   (Windows/Linux taskbar + Alt-Tab; macOS dock keeps the bundled .icns,
//   which can only change at build time — the window + in-app icons still follow).
//
// The extension toolbar icon lives in `extension/background.js` (same SVG mark,
// rasterized with OffscreenCanvas + `chrome.action.setIcon` on every theme push).

const FALLBACK_DARK = "#6b9bff";
const FALLBACK_LIGHT = "#2f6df6";

/** True for `#rrggbb` (case-insensitive, surrounding whitespace allowed). */
export function isIconHex(v: unknown): v is string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim());
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex(n: number): string {
  return clampByte(n).toString(16).padStart(2, "0");
}

/** Darken a hex color by `amount` (0–1). Pure — covered by appicon-logic.test.mjs. */
export function darkenIconHex(hex: string, amount = 0.28): string {
  if (!isIconHex(hex)) return FALLBACK_DARK;
  const [r, g, b] = hexToRgb(hex);
  return `#${toHex(r * (1 - amount))}${toHex(g * (1 - amount))}${toHex(b * (1 - amount))}`.toLowerCase();
}

export function normalizeIconHex(v: unknown, fallback = FALLBACK_DARK): string {
  return isIconHex(v) ? (v as string).trim().toLowerCase() : fallback;
}

/**
 * Canonical Robo-H mark as SVG: rounded-square accent gradient + white
 * visor-bot (V2: robot head, visor eyes, H chin). Tinted by `accent`.
 * Pure — covered by appicon-logic.test.mjs.
 */
export function appIconSvg(accentRaw: string, deepRaw?: string): string {
  const accent = normalizeIconHex(accentRaw);
  const deep = normalizeIconHex(deepRaw ?? darkenIconHex(accent));
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${accent}"/><stop offset="0.55" stop-color="${accent}"/><stop offset="1" stop-color="${deep}"/>` +
    `</linearGradient></defs>` +
    `<rect x="4" y="4" width="120" height="120" rx="30" fill="url(#g)"/>` +
    `<rect x="60.5" y="20" width="7" height="16" rx="3.5" fill="#ffffff"/>` +
    `<circle cx="64" cy="17" r="6.5" fill="#ffffff"/>` +
    `<circle cx="64" cy="17" r="2.8" fill="${deep}"/>` +
    `<rect x="24" y="62" width="10" height="22" rx="5" fill="#ffffff"/>` +
    `<rect x="94" y="62" width="10" height="22" rx="5" fill="#ffffff"/>` +
    `<rect x="34" y="40" width="60" height="58" rx="18" fill="#ffffff"/>` +
    `<rect x="43" y="58" width="42" height="20" rx="10" fill="${deep}"/>` +
    `<circle cx="55" cy="68" r="5.5" fill="#ffffff"/>` +
    `<circle cx="73" cy="68" r="5.5" fill="#ffffff"/>` +
    `<g stroke="${deep}" stroke-width="5" stroke-linecap="round" fill="none">` +
    `<path d="M54 82v8M74 82v8M54 86h20"/>` +
    `</g></svg>`
  );
}

export function appIconSvgUrl(accent: string, deep?: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(appIconSvg(accent, deep))}`;
}

/** Effective accent hex: explicit override wins, else the live `--accent` var. */
export function readEffectiveAccent(explicit?: string): string {
  if (isIconHex(explicit)) return (explicit as string).trim().toLowerCase();
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    if (isIconHex(v)) return v.toLowerCase();
  } catch {
    /* ignore — fall through */
  }
  try {
    return document.documentElement.dataset.mode === "light" ? FALLBACK_LIGHT : FALLBACK_DARK;
  } catch {
    return FALLBACK_DARK;
  }
}

function readMode(): "dark" | "light" {
  try {
    return document.documentElement.dataset.mode === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Ensure (or update) a `<link rel=...>` icon element. */
function setLink(rel: string, href: string, type?: string): void {
  try {
    let el = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.rel = rel;
      document.head.appendChild(el);
    }
    if (type) el.type = type;
    if (el.href !== href) el.href = href;
  } catch {
    /* ignore */
  }
}

function setThemeColor(hex: string): void {
  try {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = hex;
  } catch {
    /* ignore */
  }
}

function rasterizeSvg(svg: string, size: number): Promise<{ rgba: Uint8Array; pngUrl: string } | null> {
  return new Promise((resolve) => {
    try {
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          const data = ctx.getImageData(0, 0, size, size);
          resolve({ rgba: new Uint8Array(data.data), pngUrl: canvas.toDataURL("image/png") });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

let lastKey = "";
let inflight: Promise<void> | null = null;

/** Best brand-image URL so far (SVG instantly, PNG after raster). Newly
 *  mounted `<img>`s (e.g. the LoadingScreen brand mark) are painted with
 *  this by the observer below — no flash of the old static PNG. */
let currentBrandUrl = "";
let brandObserverStarted = false;

const BRAND_IMG_SELECTOR = 'img[src="/app-icon.png"], img[src="/favicon.png"], #boot img, img.brand-icon';

/** Rewrite a single brand `<img>` to `url` (skips ones already showing it). */
function paintOne(img: HTMLImageElement, url: string): void {
  try {
    if (!img.dataset.origSrc) img.dataset.origSrc = img.getAttribute("src") ?? "";
    if (img.src !== url) img.src = url;
  } catch {
    /* ignore */
  }
}

/** Rewrite every brand `<img>` to `url` (skips ones already showing it). */
function paintBrandImages(url: string): void {
  if (!url) return;
  try {
    const imgs = document.querySelectorAll<HTMLImageElement>(BRAND_IMG_SELECTOR);
    imgs.forEach((img) => paintOne(img, url));
  } catch {
    /* ignore */
  }
}

/** Watch for brand `<img>`s mounted later (LoadingScreen, dialogs…) and
 *  paint them with the current tinted mark before they can flash the old PNG. */
function ensureBrandObserver(): void {
  if (brandObserverStarted) return;
  brandObserverStarted = true;
  try {
    const paintNode = (node: Node) => {
      try {
        const el = node as Element;
        if (!el || typeof el.matches !== "function") return;
        if (el.tagName === "IMG" && el.matches(BRAND_IMG_SELECTOR) && currentBrandUrl) {
          paintOne(el as unknown as HTMLImageElement, currentBrandUrl);
        }
        const imgs = el.querySelectorAll<HTMLImageElement>(BRAND_IMG_SELECTOR);
        imgs.forEach((img) => {
          if (currentBrandUrl) paintOne(img, currentBrandUrl);
        });
      } catch {
        /* ignore */
      }
    };
    const obs = new MutationObserver((mutations) => {
      if (!currentBrandUrl) return;
      for (const m of mutations) {
        m.addedNodes.forEach(paintNode);
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  } catch {
    /* ignore */
  }
}

/**
 * Re-tint every app-icon surface for `accent` (favicon, theme-color,
 * brand `<img>`s, Tauri window icon). Safe to call on every theme change —
 * identical accents are skipped and concurrent calls collapse.
 */
export function applyAppIconForTheme(accentRaw?: string, modeRaw?: "dark" | "light"): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const accent = normalizeIconHex(accentRaw ?? readEffectiveAccent(), readMode() === "light" ? FALLBACK_LIGHT : FALLBACK_DARK);
      const mode: "dark" | "light" = modeRaw ?? readMode();
      const key = `${accent}|${mode}`;
      const deep = darkenIconHex(accent);
      const svg = appIconSvg(accent, deep);
      const svgUrl = appIconSvgUrl(accent, deep);

      // The observer + sync paint run on EVERY call (not just theme changes):
      // LoadingScreen and dialogs mount fresh `<img src="/app-icon.png">`
      // nodes that would otherwise flash the old static PNG.
      ensureBrandObserver();

      if (key === lastKey) {
        if (currentBrandUrl) paintBrandImages(currentBrandUrl);
        return;
      }
      lastKey = key;

      // Instant vector favicon (scales to every size) + browser chrome color
      // + brand images (SVG first — raster PNG upgrades them below).
      try {
        setLink("icon", svgUrl, "image/svg+xml");
        setThemeColor(accent);
        currentBrandUrl = svgUrl;
        paintBrandImages(svgUrl);
      } catch {
        /* ignore */
      }

      // Rasterize once: PNG favicon fallback + brand images + Tauri window icon.
      const raster = await rasterizeSvg(svg, 128);
      if (raster) {
        currentBrandUrl = raster.pngUrl;
        try {
          setLink("icon", raster.pngUrl, "image/png");
          const apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
          if (apple) apple.href = raster.pngUrl;
        } catch {
          /* ignore */
        }
        paintBrandImages(raster.pngUrl);
        // Desktop window icon (Windows/Linux taskbar + switcher). Best-effort:
        // missing permission / non-Tauri runtimes resolve to a silent no-op.
        try {
          const isTauri =
            typeof window !== "undefined" &&
            !!(window as unknown as { __TAURI__?: unknown }).__TAURI__;
          if (isTauri) {
            const [{ Image }, { getCurrentWindow }] = await Promise.all([
              import("@tauri-apps/api/image"),
              import("@tauri-apps/api/window"),
            ]);
            const image = await Image.new(raster.rgba, 128, 128);
            try {
              await getCurrentWindow().setIcon(image);
            } finally {
              try {
                await (image as unknown as { close?: () => Promise<void> }).close?.();
              } catch {
                /* ignore */
              }
            }
          }
        } catch {
          /* ignore — e.g. capability `core:window:allow-set-icon` not granted */
        }
      }
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Read the live theme accent/mode from the DOM and re-tint the app icon. */
export function refreshAppIcon(): Promise<void> {
  try {
    return applyAppIconForTheme(readEffectiveAccent(), readMode());
  } catch {
    return Promise.resolve();
  }
}
