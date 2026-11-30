/* EasyRF Locator Bridge — background service worker (MV3).
 * Holds ONE WebSocket to the desktop app (ws://127.0.0.1:PORT) per browser
 * profile and routes App <-> active-tab content-script messages.
 * This gives multi-browser + multi-tab support: each open tab is addressable
 * via tabId, while the app sees one client per browser with a tab list.
 */
const DEFAULT_PORT = 64231;
const EXT_VERSION = "1.0.0";
let ws = null;
let port = DEFAULT_PORT;
let reconnectTimer = null;
let helloSent = false;
let status = { connected: false, lastError: "" };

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

async function listTabs() {
  try {
    const tabs = await chrome.tabs.query({});
    return tabs
      .filter((t) => t.url && !t.url.startsWith("chrome://") && !t.url.startsWith("edge://") && !t.url.startsWith("about:"))
      .slice(0, 50)
      .map((t) => ({ tab_id: t.id, url: t.url, title: t.title || "" }));
  } catch { return []; }
}

async function sendHello() {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  const tabs = await listTabs();
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => [null]);
  ws.send(JSON.stringify({
    type: "hello",
    browser: detectBrowser(),
    extensionVersion: EXT_VERSION,
    url: active?.url || tabs[0]?.url || "",
    title: active?.title || tabs[0]?.title || "",
    tabs
  }));
  helloSent = true;
}

async function pushTabs() {
  if (!ws || ws.readyState !== WebSocket.OPEN || !helloSent) return;
  const tabs = await listTabs();
  const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => [null]);
  ws.send(JSON.stringify({ type: "tabs", url: active?.url || "", title: active?.title || "", tabs }));
}

function scheduleReconnect(delay = 3000) {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => { reconnectTimer = null; void connect(); }, delay);
}

async function connect() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  port = await getPort();
  helloSent = false;
  try {
    ws = new WebSocket(`ws://127.0.0.1:${port}`);
  } catch (e) {
    status = { connected: false, lastError: String(e?.message || e) };
    scheduleReconnect();
    return;
  }
  ws.onopen = () => {
    status = { connected: true, lastError: "" };
    void sendHello();
  };
  ws.onclose = () => {
    status = { connected: false, lastError: "disconnected — is EasyRF running with the bridge started?" };
    ws = null;
    scheduleReconnect();
  };
  ws.onerror = () => {
    status = { connected: false, lastError: `cannot reach ws://127.0.0.1:${port} — start the bridge in EasyRF` };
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
  const tabs = await listTabs();
  return tabs[0]?.tab_id ?? null;
}

async function handleAppRequest(msg) {
  const reply = (ok, data, error) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(ok ? { id: msg.id, ok: true, data } : { id: msg.id, ok: false, error: String(error || "failed") }));
    }
  };
  try {
    const tabId = await resolveTabId(msg.tabId);
    if (tabId == null) throw new Error("no browsable tab open (open a page first)");
    // Ensure the content script is present (chrome:// pages can't run it).
    let pong = null;
    try {
      pong = await chrome.tabs.sendMessage(tabId, { action: "ping", payload: {} });
    } catch {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] }).catch(() => null);
      await new Promise((r) => setTimeout(r, 300));
      pong = await chrome.tabs.sendMessage(tabId, { action: "ping", payload: {} });
    }
    if (!pong?.ok) throw new Error("page bridge not ready — reload the page and retry");
    const res = await chrome.tabs.sendMessage(tabId, { action: msg.action, payload: msg.payload || {} });
    if (res?.ok) reply(true, res.data);
    else reply(false, null, res?.error || "page action failed");
  } catch (e) {
    reply(false, null, e?.message || String(e));
  }
}

chrome.tabs.onActivated.addListener(() => void pushTabs());
chrome.tabs.onUpdated.addListener((_id, info) => { if (info.status === "complete" || info.url || info.title) void pushTabs(); });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.easyrfPort) {
    try { ws?.close(); } catch {}
    ws = null;
    void connect();
  }
});

// Popup / debugging API
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg?.action === "status") {
      return { connected: status.connected, lastError: status.lastError, port, tabs: await listTabs() };
    }
    if (msg?.action === "setPort") {
      await chrome.storage.local.set({ easyrfPort: msg.port });
      try { ws?.close(); } catch {}
      ws = null;
      void connect();
      return { ok: true, port: msg.port };
    }
    if (msg?.action === "reconnect") {
      try { ws?.close(); } catch {}
      ws = null;
      void connect();
      return { ok: true };
    }
    throw new Error("unknown action");
  })().then((d) => sendResponse({ ok: true, data: d })).catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});

chrome.runtime.onStartup.addListener(() => void connect());
chrome.runtime.onInstalled.addListener(() => void connect());
void connect();
setInterval(() => { if (!ws || ws.readyState === WebSocket.CLOSED) void connect(); }, 10000);
