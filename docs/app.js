(() => {
  "use strict";

  const REPO = "haitham-al-mughrabi/Robo-H";
  const RELEASES_URL = `https://github.com/${REPO}/releases`;
  const LATEST_RELEASE_URL = `${RELEASES_URL}/latest`;
  const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
  const root = document.documentElement;

  // ---------- Theme ----------
  const THEME_KEY = "roboh-site-theme";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const themeBtn = document.getElementById("themeToggle");

  function syncThemeMeta() {
    if (!metaTheme) return;
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (bg) metaTheme.content = bg;
  }

  function setTheme(theme, persist = true) {
    const next = theme === "light" ? "light" : "dark";
    root.dataset.theme = next;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    }
    if (themeBtn) {
      const label = next === "dark" ? "Switch to light theme" : "Switch to dark theme";
      themeBtn.setAttribute("aria-label", label);
      themeBtn.title = label;
    }
    syncThemeMeta();
  }

  let savedTheme = "";
  try { savedTheme = localStorage.getItem(THEME_KEY) || ""; } catch { /* ignore */ }
  const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  setTheme(savedTheme || (prefersLight ? "light" : "dark"), false);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      setTheme(root.dataset.theme === "light" ? "dark" : "light");
    });
  }

  // ---------- Header / mobile nav ----------
  const header = document.getElementById("siteHeader");
  const nav = document.getElementById("siteNav");
  const menuToggle = document.getElementById("menuToggle");

  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    if (!nav || !menuToggle) return;
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest("a")) closeMenu();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  // ---------- Reveal on scroll ----------
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // ---------- Year ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------- Latest release (home page) ----------
  const hasDownloadUI = Boolean(document.getElementById("download") || document.getElementById("releasePill"));
  if (!hasDownloadUI) return;

  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const plat = navigator.platform || "";
    if (/Win/i.test(plat) || /Windows/i.test(ua)) return { os: "windows", label: "Windows", card: "windows" };
    if (/Mac/i.test(plat) || /Mac OS X|Macintosh/i.test(ua)) return { os: "mac", label: "macOS", card: "mac" };
    if (/Linux|X11/i.test(`${plat} ${ua}`)) return { os: "linux", label: "Linux", card: "linux" };
    return { os: "desktop", label: "desktop", card: "" };
  }

  const platform = detectPlatform();
  const osLabel = document.getElementById("osLabel");
  if (osLabel) osLabel.textContent = platform.label;

  if (platform.card) {
    const card = document.querySelector(`.download-card[data-platform="${platform.card}"]`);
    if (card) {
      card.classList.add("recommended");
      const h3 = card.querySelector("h3");
      if (h3 && !h3.querySelector(".rec-badge")) {
        const badge = document.createElement("span");
        badge.className = "rec-badge";
        badge.textContent = "Your platform";
        h3.appendChild(badge);
      }
    }
  }

  const releasePill = document.getElementById("releasePill");
  const releaseText = document.getElementById("releaseText");
  const releaseBoxTitle = document.getElementById("releaseBoxTitle");
  const releaseBoxSub = document.getElementById("releaseBoxSub");
  const downloadSub = document.getElementById("downloadSub");
  const heroDownload = document.getElementById("heroDownload");
  const assetLinks = Array.from(document.querySelectorAll("[data-asset]"));
  assetLinks.forEach((a) => { a.dataset.label = a.textContent.trim(); });

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return "";
    if (n >= 1024 * 1024 * 1024) return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  function formatDate(iso) {
    try {
      return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));
    } catch { return ""; }
  }

  function findAsset(assets, patterns) {
    for (const re of patterns) {
      const hit = assets.find((a) => a && typeof a.name === "string" && re.test(a.name));
      if (hit) return hit;
    }
    return null;
  }

  function assetMapFor(assets) {
    return {
      "mac-arm": findAsset(assets, [/macOS-Apple-Silicon.*\.dmg$/i, /aarch64.*\.dmg$/i]),
      "mac-intel": findAsset(assets, [/macOS-Intel.*\.dmg$/i, /(?:x64|x86_64).*\.dmg$/i]),
      windows: findAsset(assets, [/Windows.*Setup.*\.exe$/i, /x64-setup\.exe$/i]),
      "linux-appimage": findAsset(assets, [/Linux.*\.AppImage$/i, /amd64\.AppImage$/i]),
      "linux-deb": findAsset(assets, [/Linux.*\.deb$/i, /amd64\.deb$/i]),
      "linux-rpm": findAsset(assets, [/Linux.*\.rpm$/i, /x86_64\.rpm$/i]),
    };
  }

  async function loadLatestRelease() {
    try {
      const res = await fetch(API_LATEST, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
      const rel = await res.json();
      const version = rel.tag_name || rel.name || "latest";
      const published = formatDate(rel.published_at);
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      const map = assetMapFor(assets);

      if (releaseText) releaseText.textContent = `Latest release · ${version}`;
      if (releasePill && rel.html_url) releasePill.href = rel.html_url;
      if (releaseBoxTitle) releaseBoxTitle.textContent = `Robo-H ${version}`;
      if (releaseBoxSub) {
        releaseBoxSub.textContent = [
          published ? `Published ${published}` : "",
          "Installers, checksums and release notes on GitHub",
        ].filter(Boolean).join(" · ");
      }
      if (downloadSub) {
        downloadSub.textContent = `Signed installers for ${version} are ready below. Links are filled from the latest GitHub release.`;
      }

      for (const a of assetLinks) {
        const key = a.dataset.asset;
        const asset = key ? map[key] : null;
        if (!asset || !asset.browser_download_url) continue;
        a.href = asset.browser_download_url;
        const label = a.dataset.label || "Download";
        const size = formatBytes(asset.size);
        a.textContent = size ? `${label} · ${size}` : label;
        a.title = asset.name;
        a.classList.add("has-asset");
      }

      if (heroDownload) {
        if (platform.os === "windows" && map.windows) heroDownload.href = map.windows.browser_download_url;
        else if (platform.os === "linux" && map["linux-appimage"]) heroDownload.href = map["linux-appimage"].browser_download_url;
        else heroDownload.href = "#download";
        if (platform.os !== "desktop") heroDownload.title = `Download Robo-H for ${platform.label}`;
      }
    } catch (err) {
      // API rate limit / offline: keep static fallback links to /releases/latest.
      console.warn("Robo-H site: latest release lookup failed; using release page links.", err);
      if (releasePill) releasePill.href = LATEST_RELEASE_URL;
    }
  }

  loadLatestRelease();
})();
