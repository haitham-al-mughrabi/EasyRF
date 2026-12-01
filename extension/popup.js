async function bg(msg) {
  const r = await chrome.runtime.sendMessage(msg);
  if (!r?.ok) throw new Error(r?.error || "background unreachable");
  return r.data;
}
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---- popup locale: mirrors the app (Settings → Language), incl. RTL ---- */
const STR = {
  en: {
    sub: "Links this browser to the EasyRF desktop app.",
    tabStatus: "Status", tabTest: "Test", tabTabs: "Tabs",
  inspectBtn: "Inspect", inspectTitle: "Open the floating inspector in the active tab",
    pillConn: (p) => `Connected · :${p}`, pillNot: "Not connected", pillWait: "Connecting…",
    tagThisPage: "This page", tagQuick: "Quick test · active tab", tagRecent: "Recent",
    tagTabs: "Open tabs · click to switch", tagLog: "Connection log",
    noPage: "No scriptable page in focus — open an <b>https</b> page. (Cert-error, chrome:// and blank pages can never run extensions.)",
    testBtn: "Test", clearBtn: "clear",
    retryTitle: "Reconnect — rescans ports 64231–64240",
    portTitle: "Bridge port — auto-applies on Enter",
    histEmpty: "nothing tested yet", tabsEmpty: "no scriptable tabs (open an https page)", logEmpty: "no events yet",
    viewing: "👁 viewing",
    rdyUnknown: "unknown", rdyOk: "page connected", rdyBlocked: "can't run here", rdyGone: "tab closed", rdyAbsent: "not injected — reload tab",
    hintBlocked: "— open the real https page.", hintAbsent: "— press ↻ in the address bar once.",
    flow1: 'Open the Locator Builder <span class="muted">— bridge auto-starts</span>',
    flow2: "This flips to <b>Connected</b>",
    flow3: 'Open your page <span class="muted">— see it under This page</span>',
    flow4: "Won't connect? Press ↻ — rescans ports 64231–64240",
    matchOne: "match", matchMany: "matches",
    skipped: (n) => ` · ${n} restricted frame(s) skipped`
  },
  ar: {
    sub: "يربط هذا المتصفح بتطبيق EasyRF لسطح المكتب.",
    tabStatus: "الحالة", tabTest: "اختبار", tabTabs: "التبويبات",
  inspectBtn: "فحص", inspectTitle: "فتح لوحة الفحص العائمة في التبويب النشط",
    pillConn: (p) => `متصل · :${p}`, pillNot: "غير متصل", pillWait: "جارٍ الاتصال…",
    tagThisPage: "هذه الصفحة", tagQuick: "اختبار سريع · التبويب النشط", tagRecent: "الأخيرة",
    tagTabs: "التبويبات المفتوحة · انقر للتبديل", tagLog: "سجل الاتصال",
    noPage: "لا صفحة قابلة للبرمجة في التركيز — افتح صفحة <b>https</b>. (صفحات خطأ الشهادة وchrome:// والصفحات الفارغة لا يمكن تشغيل الإضافات عليها.)",
    testBtn: "اختبار", clearBtn: "مسح",
    retryTitle: "إعادة الاتصال — يفحص المنافذ 64231–64240",
    portTitle: "منفذ الجسر — يُطبق تلقائيًا عند Enter",
    histEmpty: "لا شيء مُختبَر بعد", tabsEmpty: "لا تبويبات قابلة للبرمجة (افتح صفحة https)", logEmpty: "لا أحداث بعد",
    viewing: "👁 يعرض",
    rdyUnknown: "غير معروف", rdyOk: "الصفحة متصلةة", rdyBlocked: "لا يمكن العمل هنا", rdyGone: "التبويب مغلق", rdyAbsent: "غير مُحقن — أعد تحميل التبويب",
    hintBlocked: "— افتح صفحة https الحقيقية.", hintAbsent: "— اضغط ↻ في شريط العناوين مرة واحدة.",
    flow1: 'افتح منشئ المحددات <span class="muted">— الجسر يعمل تلقائيًا</span>',
    flow2: "يتحول إلى <b>متصل</b>",
    flow3: 'افتح صفحتك <span class="muted">— شاهدها تحت هذه الصفحة</span>',
    flow4: "لا يتصل؟ اضغط ↻ — يفحص المنافذ 64231–64240",
    matchOne: "تطابق", matchMany: "تطابق",
    skipped: (n) => ` · تم تخطي ${n} من الأطر المقيدة`
  }
};
let lang = "en";
try {
  const ui = chrome.i18n.getUILanguage && chrome.i18n.getUILanguage();
  if (typeof ui === "string" && ui.toLowerCase().startsWith("ar")) lang = "ar";
} catch {}
function t(key, ...args) {
  const d = STR[lang] || STR.en;
  const v = d[key] !== undefined ? d[key] : STR.en[key];
  return typeof v === "function" ? v(...args) : v;
}
function applyLocale() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.getElementById("subTitle").textContent = t("sub");
  document.getElementById("flow1").innerHTML = t("flow1");
  document.getElementById("flow2").innerHTML = t("flow2");
  document.getElementById("flow3").innerHTML = t("flow3");
  document.getElementById("flow4").innerHTML = t("flow4");
  document.getElementById("retry").title = t("retryTitle");
  document.getElementById("port").title = t("portTitle");
  document.getElementById("inspectBtn").title = t("inspectTitle");
}

/* ---- app-mirroring UI state (pushed from EasyRF Settings → Appearance) ---- */
let UI = {
  stroke: 2,
  glyphs: { logo: "#6b9bff", test: "#6b9bff", tabs: "#6b9bff", history: "#6b9bff" },
  accent: "#6b9bff",
  themeId: "midnight",
  packName: "",
  mode: "dark"
};

/* Lucide-style stroke icons (24 viewBox, currentColor). Shapes echo the
 * file-explorer packs in the app; colors come from the pushed icon pack. */
const ICON_PATHS = {
  crosshair: '<circle cx="12" cy="12" r="9"/><line x1="21" x2="17" y1="12" y2="12"/><line x1="7" x2="3" y1="12" y2="12"/><line x1="12" x2="12" y1="7" y2="3"/><line x1="12" x2="12" y1="17" y2="21"/>',
  flask: '<path d="M10 2v7.5a2 2 0 0 1-.2.9L4.7 20.5a1 1 0 0 0 .9 1.5h12.8a1 1 0 0 0 .9-1.5L13.8 10.4a2 2 0 0 1-.2-.9V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/>'
};

function icon(name, color, size = 13) {
  const p = ICON_PATHS[name] || "";
  const sw = UI.stroke || 2;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${escapeHtml(color || "currentColor")}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}

/** Paint every [data-ico] element: icon in pack color + label. */
function paintStaticIcons() {
  document.getElementById("logoBox").innerHTML = icon("crosshair", UI.glyphs.logo || "currentColor", 15);
  for (const el of document.querySelectorAll("[data-ico]")) {
    const label = t(el.dataset.i18n || "");
    const glyphKey = ({ flask: "test", grid: "tabs", history: "history", check: "test", refresh: "tabs", x: "history", globe: "tabs", crosshair: "logo", activity: "tabs" })[el.dataset.ico] || "tabs";
    el.innerHTML = icon(el.dataset.ico, UI.glyphs[glyphKey] || "currentColor", 11) + (label ? `<span>${escapeHtml(label)}</span>` : "");
  }
}

function applyTheme(t) {
  if (!t) return;
  try {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(t.vars || {})) {
      if (typeof v === "string" && v) root.style.setProperty(k, v);
    }
    if (t.stroke) UI.stroke = t.stroke;
    if (t.glyphs) UI.glyphs = { ...UI.glyphs, ...t.glyphs };
    if (t.themeId) UI.themeId = t.themeId;
    if (t.packName) UI.packName = t.packName;
    if (t.mode) UI.mode = t.mode;
    if (t.vars && t.vars["--accent"]) UI.accent = t.vars["--accent"];
    if (t.lang === "ar" || t.lang === "en") lang = t.lang;
    document.body.dataset.mode = UI.mode;
    applyLocale();
  } catch {}
}

function badgeFor(count) {
  const cls = count === 1 ? "one" : count === 0 ? "zero" : "many";
  return `<span class="badge ${cls}">${count} ${escapeHtml(count === 1 ? t("matchOne") : t("matchMany"))}</span>`;
}
function favImg(fav, cls) {
  if (!fav) return "";
  return `<img class="${cls}" src="${escapeHtml(fav)}" />`;
}
// Delegated replacement for img onerror: resource errors don't bubble,
// but a capture-phase listener catches them.
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t && t.tagName === "IMG" && t.classList && t.classList.contains("fav")) t.remove();
}, true);

function readinessBadge(probe) {
  // The indicator: is the page I'm looking at actually bridged?
  if (!probe) return `<span class="pill wait"><span class="d"></span>${escapeHtml(t("rdyUnknown"))}</span>`;
  if (probe.ready) return `<span class="pill on"><span class="d"></span>${escapeHtml(t("rdyOk"))}</span>`;
  if (probe.reason === "blocked") return `<span class="pill off"><span class="d"></span>${escapeHtml(t("rdyBlocked"))}</span>`;
  if (probe.reason === "gone") return `<span class="pill off"><span class="d"></span>${escapeHtml(t("rdyGone"))}</span>`;
  return `<span class="pill wait"><span class="d"></span>${escapeHtml(t("rdyAbsent"))}</span>`;
}

function probeHint(probe) {
  if (!probe || probe.ready) return "";
  if (probe.reason === "blocked") return t("hintBlocked");
  return t("hintAbsent");
}

/** Port field auto-applies: Enter or a short pause after typing. */
let livePort = 0;
let portDebounce = null;
async function applyPortField() {
  const input = document.getElementById("port");
  const res = document.getElementById("connErr");
  const v = input.value.trim();
  if (v === String(livePort ?? "")) return; // unchanged
  if (!/^\d{1,5}$/.test(v) || Number(v) < 1 || Number(v) > 65535) {
    res.style.display = "block";
    res.textContent = `“${v || "empty"}” isn't a valid port (1–65535) — reverted.`;
    try {
      const s = await bg({ action: "status" });
      input.value = s.port;
    } catch {}
    setTimeout(() => { if (res.textContent.endsWith("reverted.")) res.style.display = "none"; }, 3500);
    return;
  }
  await bg({ action: "setPort", port: Number(v) });
  livePort = Number(v);
  void refresh();
}

async function refresh() {
  try {
    const s = await bg({ action: "status" });
    try {
      const stored = await chrome.storage.local.get({ easyrfTheme: null });
      applyTheme(stored.easyrfTheme);
    } catch {}
    paintStaticIcons();
    document.getElementById("ver").textContent = "v" + (chrome.runtime.getManifest().version || "");
    document.getElementById("themeLine").innerHTML =
      `<span class="dotm" style="background:${escapeHtml(UI.accent)}"></span>` +
      `<span>${escapeHtml(UI.themeId)}</span><span>·</span>` +
      `<span>${escapeHtml(UI.packName ? UI.packName + " icons" : "icons")}</span><span>·</span>` +
      `<span>${escapeHtml(UI.mode)}</span>`;

    // --- connection pill ---
    const pill = document.getElementById("connPill");
    const errBox = document.getElementById("connErr");
    if (s.connected) {
      pill.className = "pill on";
      pill.innerHTML = `<span class="d"></span>${escapeHtml(t("pillConn", s.port))}`;
      errBox.style.display = "none";
    } else if (s.wsState === "connecting") {
      pill.className = "pill wait";
      pill.innerHTML = `<span class="d"></span>${escapeHtml(t("pillWait"))}`;
      errBox.style.display = "none";
    } else {
      pill.className = "pill off";
      pill.innerHTML = `<span class="d"></span>${escapeHtml(t("pillNot"))}`;
      errBox.style.display = s.lastError ? "block" : "none";
      errBox.textContent = s.lastError || "";
    }
    const portInput = document.getElementById("port");
    // Never clobber the field while the user is typing in it.
    if (document.activeElement !== portInput) portInput.value = s.port;
    livePort = s.port;

    // --- THIS PAGE card: the tab the user is viewing + bridge readiness ---
    const box = document.getElementById("thisPage");
    const active = s.tabs.find((t) => t.tab_id === s.activeTabId) || null;
    if (!active) {
      box.innerHTML = `<div class="hint">${t("noPage")}</div>`;
    } else {
      box.innerHTML =
        `<div class="page">${favImg(active.fav, "fav")}<div style="flex:1;min-width:0">` +
        `<div class="tt">${escapeHtml(active.title || active.url)}</div>` +
        `<div class="uu">${escapeHtml((active.url || "").slice(0, 110))}</div>` +
        `<div class="st">${readinessBadge(s.activeProbe)}${s.activeProbe?.ready ? "" : ` <span style="color:var(--muted);font-size:11px">${probeHint(s.activeProbe)}</span>`}</div>` +
        `</div></div>`;
    }

    // --- tabs (active highlighted, click to switch) ---
    const ul = document.getElementById("tabs");
    ul.innerHTML = s.tabs.length
      ? s.tabs.map((t) => (
        `<li data-id="${t.tab_id}" class="${t.tab_id === s.activeTabId ? "active" : ""}">` +
        `${favImg(t.fav, "fav")}<span class="tx"><span class="t">${escapeHtml(t.title || t.url)}</span>` +
        `<code>${escapeHtml((t.url || "").slice(0, 100))}</code></span>` +
        (t.tab_id === s.activeTabId ? `<span class="viewpill">${escapeHtml(t("viewing"))}</span>` : "") +
        `</li>`
      )).join("")
      : `<li style="color:var(--muted)">${escapeHtml(t("tabsEmpty"))}</li>`;
    for (const li of ul.querySelectorAll("li[data-id]")) {
      li.addEventListener("click", async () => {
        try {
          await bg({ action: "activateTab", tabId: Number(li.dataset.id) });
          setTimeout(refresh, 400);
        } catch {}
      });
    }

    // --- connection log: WHY it keeps dropping ---
    try {
      const log = await bg({ action: "connLog" });
      const clog = document.getElementById("connlog");
      clog.innerHTML = log.items.length
        ? log.items.map((e) => {
            const when = (() => { try { return new Date(e.ts).toLocaleTimeString(); } catch { return ""; } })();
            return `<li title="${escapeHtml(e.detail || "")}"><code>${escapeHtml(when)} · ${escapeHtml(e.kind)} — ${escapeHtml((e.detail || "").slice(0, 110))}</code></li>`;
          }).join("")
        : `<li style="color:var(--muted)">${escapeHtml(t("logEmpty"))}</li>`;
    } catch {}

    // --- history ---
    const hist = document.getElementById("hist");
    const h = await bg({ action: "history" });
    hist.innerHTML = h.items.length
      ? h.items.map((it, i) => `<li data-i="${i}" title="${escapeHtml(it.expression)}"><span class="tx hist"><code>${escapeHtml(it.expression)}</code></span>${badgeFor(it.count)}</li>`).join("")
      : `<li style="color:var(--muted)">${escapeHtml(t("histEmpty"))}</li>`;
    for (const li of hist.querySelectorAll("li[data-i]")) {
      li.addEventListener("click", async () => {
        const it = h.items[Number(li.dataset.i)];
        if (!it) return;
        document.getElementById("expr").value = it.expression;
        await runTest();
      });
    }
  } catch (e) {
    document.getElementById("connPill").className = "pill off";
    document.getElementById("connPill").innerHTML = `<span class="d"></span>${escapeHtml(t("pillNot"))}`;
  }
}

async function runTest() {
  const res = document.getElementById("testRes");
  const expr = document.getElementById("expr").value.trim();
  if (!expr) return;
  res.textContent = "…";
  try {
    const r = await bg({ action: "testLocator", expression: expr });
    res.innerHTML = `${badgeFor(r.count)} <span style="color:var(--muted)">${escapeHtml(r.kind)}${r.skippedRestricted ? escapeHtml(t("skipped", r.skippedRestricted)) : ""}</span>`;
    void refresh();
  } catch (e) {
    res.innerHTML = `<span style="color:var(--red)">${escapeHtml(String(e.message || e))}</span>`;
  }
}

document.getElementById("port").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    if (portDebounce) clearTimeout(portDebounce);
    void applyPortField();
  }
});
document.getElementById("port").addEventListener("input", () => {
  if (portDebounce) clearTimeout(portDebounce);
  portDebounce = setTimeout(() => void applyPortField(), 900);
});
document.getElementById("retry").addEventListener("click", async () => {
  await bg({ action: "reconnect" });
  setTimeout(refresh, 800);
});
document.getElementById("test").addEventListener("click", runTest);
document.getElementById("inspectBtn").addEventListener("click", async () => {
  try {
    await bg({ action: "inspectTab" });
    window.close();
  } catch (e) {
    const res = document.getElementById("testRes");
    res.innerHTML = `<span style="color:var(--red)">${escapeHtml(String(e?.message || e))}</span>`;
  }
});
document.getElementById("expr").addEventListener("keydown", (e) => { if (e.key === "Enter") void runTest(); });
document.getElementById("clearHist").addEventListener("click", async () => {
  await bg({ action: "clearHistory" });
  void refresh();
});

/* ---- tabs ---- */
let activePane = "status";
async function switchPane(name) {
  activePane = name;
  try { await chrome.storage.local.set({ easyrfPopupTab: name }); } catch {}
  for (const p of ["status", "test", "tabs"]) {
    const el = document.getElementById(`pane-${p}`);
    if (el) el.hidden = p !== name;
  }
  for (const b of document.querySelectorAll(".tabbar button")) {
    b.classList.toggle("on", b.dataset.pane === name);
  }
}
for (const b of document.querySelectorAll(".tabbar button")) {
  b.addEventListener("click", () => void switchPane(b.dataset.pane));
}
void (async () => {
  try {
    const s = await chrome.storage.local.get({ easyrfPopupTab: "status" });
    if (["status", "test", "tabs"].includes(s.easyrfPopupTab)) activePane = s.easyrfPopupTab;
  } catch {}
  applyLocale();
  void switchPane(activePane);
})();
// Live theme switching while the popup is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.easyrfTheme) void refresh();
});
void refresh();
setInterval(() => void refresh(), 2500); // live "this page" indicator
