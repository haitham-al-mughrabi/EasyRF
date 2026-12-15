/* Robo-H Locator Bridge — background service worker (MV3).
 * Holds ONE WebSocket to the desktop app (ws://127.0.0.1:PORT) per browser
 * profile and routes App <-> active-tab content-script messages.
 * This gives multi-browser + multi-tab support: each open tab is addressable
 * via tabId, while the app sees one client per browser with a tab list.
 */
const DEFAULT_PORT = 64231;
const EXT_VERSION = "1.7.3";
let ws = null;
let port = DEFAULT_PORT;
let reconnectTimer = null;
let helloSent = false;
let status = { connected: false, lastError: "" };
let instanceId = null;
// When the current CONNECTING attempt started — a stuck handshake must not
// wedge all reconnect paths (they early-return while CONNECTING).
let connectingSince = 0;

/** Ring-buffer diagnostics: the last 30 connection events, persisted so the
 *  popup's Connection log can show WHY the socket keeps dropping. */
async function logEvent(kind, detail) {
  try {
    const s = await chrome.storage.local.get({ easyrfConnLog: [] });
    const items = Array.isArray(s.easyrfConnLog) ? s.easyrfConnLog : [];
    items.push({ ts: Date.now(), kind, detail: String(detail || "").slice(0, 200) });
    await chrome.storage.local.set({ easyrfConnLog: items.slice(-30) });
  } catch {}
}

/** Stable per-profile id so the app can collapse reconnect duplicates
 *  (reloads/reinstalls otherwise leave zombie entries behind). */
async function getInstanceId() {
  if (instanceId) return instanceId;
  try {
    const s = await chrome.storage.local.get({ easyrfInstanceId: "" });
    if (s.easyrfInstanceId) {
      instanceId = s.easyrfInstanceId;
      return instanceId;
    }
    const id = (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.floor(Math.random() * 1e9)}`);
    await chrome.storage.local.set({ easyrfInstanceId: id });
    instanceId = id;
    return id;
  } catch {
    return "unknown";
  }
}

function detectBrowser() {
  const ua = navigator.userAgent || "";
  if (/\bEdg\b/.test(ua)) return "Edge";
  if (/\bOPR\b|\bOpera\b/.test(ua)) return "Opera";
  if (/\bBrave\b/.test(ua)) return "Brave";
  if (/\bVivaldi\b/.test(ua)) return "Vivaldi";
  if (/\bFirefox\b/.test(ua)) return "Firefox";
  if (/\bChrome\b/.test(ua)) return "Chrome";
  if (/\bSafari\b/.test(ua)) return "Safari";
  return "Browser";
}

async function getPort() {
  try {
    const s = await chrome.storage.local.get({ easyrfPort: DEFAULT_PORT });
    const p = parseInt(s.easyrfPort, 10);
    return Number.isFinite(p) && p > 0 && p < 65536 ? p : DEFAULT_PORT;
  } catch { return DEFAULT_PORT; }
}

/** Only pages we can actually script: extensions are blocked on cert-error
 *  interstitials, chrome://, devtools, blank/new-tab pages, etc. */
function isScriptable(url) {
  return /^https?:\/\//i.test(url || "");
}

/** Scriptable tabs + which one the user is currently viewing. */
async function getTabState() {
  let tabs = [];
  try {
    const all = await chrome.tabs.query({});
    tabs = all
      .filter((t) => isScriptable(t.url || ""))
      .slice(0, 50)
      .map((t) => ({ tab_id: t.id, url: t.url || "", title: t.title || "", fav: t.favIconUrl || "" }));
  } catch {
    tabs = [];
  }
  let activeTabId = null;
  try {
    const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (active?.id != null) activeTabId = active.id;
  } catch {}
  return { tabs, activeTabId };
}

/** Is the bridge actually live in this tab? blocked = page can never run
 *  extensions; absent = content script not injected yet (reload the tab);
 *  gone = tab closed. */
async function probeTab(tabId) {
  let url = "";
  try {
    url = (await chrome.tabs.get(tabId)).url || "";
  } catch {
    return { ready: false, reason: "gone" };
  }
  if (!isScriptable(url)) return { ready: false, reason: "blocked", url };
  try {
    const pong = await chrome.tabs.sendMessage(tabId, { action: "ping", payload: {} });
    if (pong?.ok) return { ready: true, url };
  } catch {}
  return { ready: false, reason: "absent", url };
}

/** Send on a captured socket, re-checking after every await: the socket may
 *  have closed/reconnected while we were querying tabs (was: ws.send on null
 *  → "Cannot read properties of null" on the Errors page). */
async function sendHello() {
  const sock = ws;
  if (!sock || sock.readyState !== WebSocket.OPEN) return;
  const { tabs, activeTabId } = await getTabState();
  const active = tabs.find((t) => t.tab_id === activeTabId) || tabs[0];
  if (ws !== sock || sock.readyState !== WebSocket.OPEN) return;
  try {
    sock.send(JSON.stringify({
      type: "hello",
      browser: detectBrowser(),
      extensionVersion: EXT_VERSION,
      instanceId: await getInstanceId(),
      url: active?.url || "",
      title: active?.title || "",
      tabs,
      activeTabId
    }));
    helloSent = true;
  } catch { /* close handler will reconnect */ }
}

async function pushTabs() {
  const sock = ws;
  if (!sock || sock.readyState !== WebSocket.OPEN || !helloSent) return;
  const { tabs, activeTabId } = await getTabState();
  const active = tabs.find((t) => t.tab_id === activeTabId) || tabs[0];
  if (ws !== sock || sock.readyState !== WebSocket.OPEN) return;
  try {
    sock.send(JSON.stringify({ type: "tabs", url: active?.url || "", title: active?.title || "", tabs, activeTabId }));
  } catch { /* close handler will reconnect */ }
}

// Backoff so a stopped app doesn't spam chrome://extensions → Errors:
// each failed attempt waits longer (3s → 30s max), reset on success.
// NOTE: while the Robo-H bridge is stopped, Chrome still logs one
// net::ERR_CONNECTION_REFUSED per attempt on the Errors page — that entry is
// harmless/historical. Start the bridge, wait for ● Connected, then Clear all.
let backoffMs = 3000;
const MAX_BACKOFF_MS = 30000;
// Consecutive connect rounds that never got a socket open. After 3 we stop
// hammering the (possibly wrong) saved port and scan 64231–64240 for the
// bridge instead — the app silently shifts ports when 64231 is taken.
let failedRounds = 0;

function scheduleReconnect() {
  if (reconnectTimer) return;
  const wait = backoffMs;
  backoffMs = Math.min(Math.round(backoffMs * 1.5), MAX_BACKOFF_MS);
  reconnectTimer = setTimeout(() => { reconnectTimer = null; void connect(); }, wait);
}

function resetBackoff() {
  backoffMs = 3000;
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
}

/** Find the bridge when the saved port is wrong (app shifted ports, user
 *  typo'd, second app instance…). Tries the saved port first, then
 *  64231–64240 in parallel; adopts + saves the first that completes a
 *  WebSocket handshake. */
async function scanForBridge() {
  const saved = await getPort();
  const ports = [];
  for (let p = 64231; p <= 64240; p++) ports.push(p);
  ports.sort((a, b) => (a === saved ? -1 : b === saved ? 1 : a - b));
  const probe = (p) => new Promise((resolve) => {
    let s = null;
    try {
      s = new WebSocket(`ws://127.0.0.1:${p}`);
    } catch {
      resolve(null);
      return;
    }
    const done = (v) => {
      try { s.close(); } catch {}
      resolve(v);
    };
    const to = setTimeout(() => done(null), 1200);
    s.onopen = () => { clearTimeout(to); done(p); };
    s.onerror = () => { clearTimeout(to); done(null); };
  });
  const results = await Promise.all(ports.map(probe));
  const found = results.find((p) => p != null) ?? null;
  if (found != null) {
    port = found;
    try { await chrome.storage.local.set({ easyrfPort: found }); } catch {}
  }
  return found;
}

/** Manual ↻ and post-failure recovery path: scan, adopt, connect. */
async function rescanAndConnect() {
  resetBackoff();
  failedRounds = 0;
  try { ws?.close(); } catch {}
  ws = null;
  connectingSince = 0;
  const found = await scanForBridge();
  status = found == null
    ? { connected: false, lastError: "no bridge on 64231–64240 — open the Locator Builder in Robo-H (it auto-starts the bridge)" }
    : { connected: false, lastError: `bridge found on :${found} — connecting…` };
  void logEvent("scan", found == null ? "no bridge on 64231-64240" : `adopted :${found}`);
  void connect();
}

async function connect() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  port = await getPort();
  helloSent = false;
  try {
    ws = new WebSocket(`ws://127.0.0.1:${port}`);
    connectingSince = Date.now();
  } catch (e) {
    status = { connected: false, lastError: String(e?.message || e) };
    void logEvent("error", `construct failed: ${e?.message || e}`);
    scheduleReconnect();
    return;
  }
  ws.onopen = () => {
    connectingSince = 0;
    resetBackoff();
    failedRounds = 0;
    status = { connected: true, lastError: "" };
    void logEvent("open", `ws://127.0.0.1:${port}`);
    void sendHello();
  };
  ws.onclose = (ev) => {
    connectingSince = 0;
    const wasOpen = helloSent;
    status = { connected: false, lastError: "disconnected — is Robo-H running with the bridge started?" };
    ws = null;
    void logEvent("close", `code=${ev?.code} clean=${ev?.wasClean} hadHello=${wasOpen} port=${port} round=${failedRounds + 1}`);
    failedRounds++;
    if (failedRounds >= 3) {
      failedRounds = 0;
      void rescanAndConnect();
    } else {
      scheduleReconnect();
    }
  };
  ws.onerror = () => {
    status = { connected: false, lastError: `cannot reach ws://127.0.0.1:${port} — start the bridge in Robo-H` };
  };
  ws.onmessage = (ev) => {
    let msg = null;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (!msg || !msg.id || !msg.action) return;
    void handleAppRequest(msg);
  };
}

async function resolveTabId(requested) {
  if (typeof requested === "number" && Number.isFinite(requested)) {
    try {
      const t = await chrome.tabs.get(requested);
      if (t?.id != null) return t.id;
    } catch {}
  }
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => [null]);
  if (active?.id != null) return active.id;
  const { tabs } = await getTabState();
  return tabs[0]?.tab_id ?? null;
}

async function sendToTab(tabId, action, payload) {
  // Ensure the content script is present. Tabs opened BEFORE the extension
  // was loaded need one reload — or this live injection fallback.
  let pong = null;
  try {
    pong = await chrome.tabs.sendMessage(tabId, { action: "ping", payload: {} });
  } catch {
    let injectErr = "";
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    } catch (ie) {
      injectErr = ie?.message || String(ie);
    }
    await new Promise((r) => setTimeout(r, 300));
    try {
      pong = await chrome.tabs.sendMessage(tabId, { action: "ping", payload: {} });
    } catch {
      throw new Error(injectErr
        ? `cannot script this tab (${injectErr}). Open the real https page and retry`
        : "page bridge not ready — reload the page once (tabs opened before installing need it) and retry");
    }
  }
  if (!pong?.ok) throw new Error("page bridge not ready — reload the page and retry");
  const res = await chrome.tabs.sendMessage(tabId, { action, payload: payload || {} });
  if (!res?.ok) throw new Error(res?.error || "page action failed");
  return res.data;
}

/** Browser-AI generation with MAIN-world fallback: if LanguageModel is
 *  invisible from the content script's isolated context, re-run the same
 *  code in page context (CSP-exempt via scripting.executeScript). */
async function runGenerate(tabId, payload) {
  try {
    return await sendToTab(tabId, "generate", payload);
  } catch (e) {
    const msg = String(e?.message || e);
    if (!/not available|LanguageModel/i.test(msg)) throw e;
  }
  // Fallback: page context.
  await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", files: ["content.js"] });
  const out = await chrome.scripting.executeScript({
    target: { tabId }, world: "MAIN",
    func: (p) => window.__easyrfMainGenerate(p), args: [payload]
  });
  const val = out?.[0]?.result;
  if (val && (val.xpath || val.css)) {
    // Mirror the isolated path: highlight the winner for confirmation.
    try {
      const k = payload.format === "css" ? "css" : "xpath";
      await chrome.tabs.sendMessage(tabId, { action: "highlight", payload: { kind: k, expression: val[k], silent: true } });
    } catch {}
    return { ...val, mainWorld: true };
  }
  throw new Error(val?.error || "browser AI unavailable even in page context (needs Chrome with built-in AI model)");
}

/** Capabilities, enriched with a MAIN-world probe when the isolated
 *  context reports no built-in AI. */
async function tabCapabilities(tabId) {
  const data = await sendToTab(tabId, "capabilities", {});
  if (data?.hasBrowserAI) return data;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", files: ["content.js"] });
    const out = await chrome.scripting.executeScript({
      target: { tabId }, world: "MAIN", func: () => window.__easyrfMainCaps()
    });
    if (out?.[0]?.result?.hasBrowserAI) return { ...data, hasBrowserAI: true, mainWorld: true };
  } catch {}
  return data;
}

/** App-pushed UI theme (Robo-H Settings → Appearance): stored for the popup
 *  and broadcast to every tab so page badges match the app accent. */
async function applyThemePush(theme) {
  try {
    await chrome.storage.local.set({ easyrfTheme: theme || null });
  } catch {}
  // Toolbar icon follows the theme accent (same mark as the desktop app).
  try { await applyExtensionIcon(theme && theme.vars && theme.vars["--accent"]); } catch {}
  try {
    const all = await chrome.tabs.query({});
    for (const t of all) {
      if (t.id == null) continue;
      chrome.tabs.sendMessage(t.id, { action: "theme", payload: theme || null }).catch(() => {});
    }
  } catch {}
}

/* ---- Dynamic toolbar icon: canonical Robo-H mark tinted with the theme accent ----
 * Same vector as the desktop app (app/src/appIcon.ts): rounded-square accent
 * gradient + white visor-bot. Rasterized per size via OffscreenCanvas and
 * applied with action.setIcon. All failures fall back to the manifest icons. */
function isIconHex(s) {
  return typeof s === "string" && /^#[0-9a-fA-F]{6}$/.test(s.trim());
}
function darkenIconHex(hex, amount) {
  try {
    const h = hex.trim().replace("#", "");
    const d = (c) => Math.max(0, Math.min(255, Math.round(c * (1 - (amount ?? 0.28))))).toString(16).padStart(2, "0");
    return ("#" + d(parseInt(h.slice(0, 2), 16)) + d(parseInt(h.slice(2, 4), 16)) + d(parseInt(h.slice(4, 6), 16))).toLowerCase();
  } catch { return "#4a6cf7"; }
}
function extensionIconSvg(accent, deep) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${accent}"/><stop offset="0.55" stop-color="${accent}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>` +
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
    `</g></svg>`;
}
let lastExtensionIconAccent = "";
async function rasterizeExtensionSvg(svg, size) {
  try {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(bitmap, 0, 0, size, size);
    try { bitmap.close(); } catch {}
    return ctx.getImageData(0, 0, size, size);
  } catch { return null; }
}
async function applyExtensionIcon(accentRaw) {
  const accent = isIconHex(accentRaw) ? accentRaw.trim().toLowerCase() : "#6b9bff";
  if (accent === lastExtensionIconAccent) return;
  lastExtensionIconAccent = accent;
  try {
    const deep = darkenIconHex(accent, 0.28);
    const svg = extensionIconSvg(accent, deep);
    const imageData = {};
    for (const size of [16, 32, 48, 128]) {
      const d = await rasterizeExtensionSvg(svg, size);
      if (d) imageData[size] = d;
    }
    if (!Object.keys(imageData).length) return;
    const action = (chrome.action || chrome.browserAction);
    if (action && action.setIcon) await action.setIcon({ imageData });
  } catch { /* manifest icons stay */ }
}
/** Restore the last-known accent icon on worker start (before the app connects). */
async function restoreExtensionIcon() {
  try {
    const s = await chrome.storage.local.get({ easyrfTheme: null });
    const accent = s && s.easyrfTheme && s.easyrfTheme.vars && s.easyrfTheme.vars["--accent"];
    if (isIconHex(accent)) { lastExtensionIconAccent = ""; await applyExtensionIcon(accent); }
  } catch {}
}
/** Bring a tab to the front (used by the popup and by the app's tab picker). */
async function activateTabById(tabId) {
  await chrome.tabs.update(tabId, { active: true });
  try {
    const tb = await chrome.tabs.get(tabId);
    if (tb?.windowId != null) await chrome.windows.update(tb.windowId, { focused: true });
  } catch {}
  void pushTabs();
}

async function handleAppRequest(msg) {
  const reply = (ok, data, error) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(ok ? { id: msg.id, ok: true, data } : { id: msg.id, ok: false, error: String(error || "failed") }));
      } catch {}
    }
  };
  try {
    const tabId = await resolveTabId(msg.tabId);
    if (tabId == null) throw new Error("no browsable tab open (open an https page first)");
    // Refuse early on pages where extensions can never run (cert-error
    // interstitials, chrome://, blank pages…) instead of failing later with
    // a cryptic "Receiving end does not exist".
    let tabUrl = "";
    try { tabUrl = (await chrome.tabs.get(tabId)).url || ""; } catch {}
    if (tabUrl && !isScriptable(tabUrl)) {
      throw new Error(`this tab can't run extensions (${tabUrl.slice(0, 60)}…). Open the real https page and retry`);
    }
    if (msg.action === "activateTab") {
      // Selecting a tab in the app brings it forward in the browser.
      await activateTabById(tabId);
      reply(true, { activated: tabId });
    } else if (msg.action === "theme") {
      await applyThemePush(msg.payload || null);
      reply(true, { applied: true });
    } else if (msg.action === "generate") {
      reply(true, await runGenerate(tabId, msg.payload || {}));
    } else if (msg.action === "capabilities") {
      reply(true, await tabCapabilities(tabId));
    } else {
      reply(true, await sendToTab(tabId, msg.action, msg.payload || {}));
    }
  } catch (e) {
    reply(false, null, e?.message || String(e));
  }
}

chrome.tabs.onActivated.addListener(() => void pushTabs());
chrome.tabs.onUpdated.addListener((_id, info) => { if (info.status === "complete" || info.url || info.title) void pushTabs(); });
chrome.tabs.onRemoved.addListener(() => void pushTabs());
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.easyrfPort) {
    resetBackoff();
    failedRounds = 0;
    try { ws?.close(); } catch {}
    ws = null;
    connectingSince = 0;
    void logEvent("port-change", `now trying :${changes.easyrfPort.newValue}`);
    void connect();
  }
  // Theme edited elsewhere (popup live-edit, second browser…): re-tint the icon.
  if (area === "local" && changes.easyrfTheme) {
    try {
      const v = changes.easyrfTheme.newValue;
      void applyExtensionIcon(v && v.vars && v.vars["--accent"]);
    } catch {}
  }
});

// Popup / debugging API
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg?.action === "status") {
      // Opening the popup means the user is looking: take one immediate
      // retry if the socket is dead and no backoff wait is pending.
      if ((!ws || ws.readyState === WebSocket.CLOSED) && !reconnectTimer) void connect();
      const { tabs, activeTabId } = await getTabState();
      let activeProbe = null;
      if (activeTabId != null) {
        try {
          activeProbe = await probeTab(activeTabId);
        } catch {
          activeProbe = { ready: false, reason: "error" };
        }
      }
      const wsState = !ws ? "none" : ws.readyState === WebSocket.OPEN ? "open" : ws.readyState === WebSocket.CONNECTING ? "connecting" : "closed";
      return { connected: status.connected, lastError: status.lastError, port, tabs, activeTabId, activeProbe, wsState, failedRounds, backoffMs };
    }
    if (msg?.action === "setPort") {
      await chrome.storage.local.set({ easyrfPort: msg.port });
      try { ws?.close(); } catch {}
      ws = null;
      void connect();
      return { ok: true, port: msg.port };
    }
    if (msg?.action === "activateTab") {
      await activateTabById(msg.tabId);
      return { ok: true };
    }
    if (msg?.action === "reconnect") {
      void rescanAndConnect();
      return { ok: true };
    }
    if (msg?.action === "testLocator") {
      // In-popup quick tester: eval + highlight in the active tab.
      const tabId = await resolveTabId(null);
      if (tabId == null) throw new Error("no browsable tab open");
      let tabUrl = "";
      try { tabUrl = (await chrome.tabs.get(tabId)).url || ""; } catch {}
      if (tabUrl && !isScriptable(tabUrl)) throw new Error("active tab can't run extensions — open the real https page");
      const kind = /^\s*(\/\/|\(\/\/|\.\/|\/)/.test(msg.expression || "") ? "xpath" : "css";
      const data = await sendToTab(tabId, "highlight", { kind, expression: msg.expression, smooth: false });
      await pushHistory({ expression: msg.expression, kind, count: data.count, url: tabUrl, ts: Date.now() });
      return { ok: true, ...data, tabUrl };
    }
    if (msg?.action === "history") {
      const s = await chrome.storage.local.get({ easyrfHistory: [] });
      return { items: Array.isArray(s.easyrfHistory) ? s.easyrfHistory : [] };
    }
    if (msg?.action === "aiGenerate") {
      // Inspector AI button (page cannot reach the app socket itself):
      // run the robust generate path and hand the locator back to the panel.
      const fromTab = _sender && _sender.tab && _sender.tab.id != null ? _sender.tab.id : null;
      const tabId = fromTab ?? await resolveTabId(msg.tabId ?? null);
      if (tabId == null) throw new Error("no browsable tab open");
      return await runGenerate(tabId, msg.payload || {});
    }
    if (msg?.action === "getTheme") {
      const s = await chrome.storage.local.get({ easyrfTheme: null });
      return s.easyrfTheme || null;
    }
    if (msg?.action === "inspectTab") {
      // Open the floating inspector in the active tab (popup / app button).
      const tabId = await resolveTabId(msg.tabId ?? null);
      if (tabId == null) throw new Error("no browsable tab open (open an https page first)");
      let tabUrl = "";
      try { tabUrl = (await chrome.tabs.get(tabId)).url || ""; } catch {}
      if (tabUrl && !isScriptable(tabUrl)) throw new Error("active tab can't run extensions — open the real https page");
      await sendToTab(tabId, "inspect", { mode: "start" });
      return { ok: true, tabId };
    }
    if (msg?.action === "connLog") {
      const s = await chrome.storage.local.get({ easyrfConnLog: [] });
      const items = Array.isArray(s.easyrfConnLog) ? s.easyrfConnLog : [];
      return { items: items.slice(-12).reverse() };
    }
    if (msg?.action === "clearHistory") {
      await chrome.storage.local.set({ easyrfHistory: [] });
      return { ok: true };
    }
    throw new Error("unknown action");
  })().then((d) => sendResponse({ ok: true, data: d })).catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});

async function pushHistory(entry) {
  try {
    const s = await chrome.storage.local.get({ easyrfHistory: [] });
    const items = [entry, ...(Array.isArray(s.easyrfHistory) ? s.easyrfHistory : [])].slice(0, 10);
    await chrome.storage.local.set({ easyrfHistory: items });
  } catch {}
}

// Heartbeat: proves liveness to the app (which tracks last-seen per client)
// and re-sends the tab list.
//
// Two drivers, because MV3 suspends this worker when idle (~30s):
//  - setInterval (20s): fast while the worker is awake.
//  - chrome.alarms (1/min): wakes a SUSPENDED worker, so heartbeats resume
//    and dead sockets heal even after long idle. Without this the app sees a
//    live socket with no frames and wrongly reports "no signal".
async function sendHeartbeat() {
  if (!ws || ws.readyState !== WebSocket.OPEN || !helloSent) return;
  try {
    const { tabs, activeTabId } = await getTabState();
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "heartbeat", tabs, activeTabId, ts: Date.now() }));
    }
  } catch {}
}

setInterval(() => void sendHeartbeat(), 20000);

function armTick() {
  try {
    chrome.alarms.create("tick", { periodInMinutes: 1 });
  } catch {}
}

chrome.alarms.onAlarm.addListener((a) => {
  if (a?.name !== "tick") return;
  if (!ws || ws.readyState === WebSocket.CLOSED) {
    void connect(); // heals sockets that died while suspended
  } else {
    void sendHeartbeat();
  }
});

chrome.runtime.onStartup.addListener(() => { armTick(); void logEvent("startup", "worker started"); void restoreExtensionIcon(); void connect(); });
chrome.runtime.onInstalled.addListener(() => { armTick(); void logEvent("installed", EXT_VERSION); void restoreExtensionIcon(); void connect(); });
armTick();
void logEvent("startup", "worker started");
void restoreExtensionIcon();
void connect();
// Watchdog: unblock everything if a handshake stalls in CONNECTING
// (blackholed network would otherwise wedge all reconnect paths, since
// they early-return while a socket is CONNECTING).
setInterval(() => {
  if (ws && ws.readyState === WebSocket.CONNECTING && connectingSince && Date.now() - connectingSince > 8000) {
    void logEvent("stall", "CONNECTING > 8s — dropping stuck socket");
    try { ws.close(); } catch {}
    ws = null;
    connectingSince = 0;
    void connect();
  } else if (!ws || ws.readyState === WebSocket.CLOSED) {
    void connect();
  }
}, 10000);
