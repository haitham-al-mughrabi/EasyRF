//! Local WebSocket bridge for the EasyRF Locator browser extension.
//!
//! The desktop app listens on 127.0.0.1:<port> (default 64231). Every browser
//! tab with the extension installed opens its own WebSocket (via the
//! background service worker, routed to the active tab's content script) or,
//! in the current extension build, one socket per browser profile with per-tab
//! routing in `background.js`.
//!
//! Protocol (JSON text frames):
//! - Extension -> App: `{"type":"hello","browser":"Chrome",...,"tabs":[...]}`,
//!   `{"type":"tabs","tabs":[...]}` heartbeats, `{"type":"page",...}` updates.
//! - App -> Extension: `{"id":"q-1","action":"ping|collect|eval|highlight|clear|generate|capabilities","tabId":123,"payload":{...}}`
//! - Extension -> App: `{"id":"q-1","ok":true,"data":{...}}` or `{"id":"q-1","ok":false,"error":"..."}`

use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{mpsc, oneshot, Mutex};

pub const DEFAULT_PORT: u16 = 64231;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BridgeTab {
    #[serde(default)]
    pub tab_id: Option<i32>,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BridgeClient {
    pub id: String,
    #[serde(default)]
    pub browser: String,
    #[serde(default)]
    pub extension_version: String,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub tabs: Vec<BridgeTab>,
    pub connected_at: i64,
    /// Unix seconds of the last hello/tabs/page/heartbeat frame.
    #[serde(default)]
    pub last_seen: i64,
    /// Tab id the user is currently viewing in that browser (if reported).
    #[serde(default)]
    pub active_tab: Option<i32>,
    /// Stable per-profile id from the extension (dedupe reconnects).
    #[serde(default)]
    pub instance_id: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BridgeStatus {
    pub running: bool,
    pub port: u16,
    pub clients: Vec<BridgeClient>,
}

pub(crate) struct Inner {
    running: bool,
    port: u16,
    next_client: u64,
    next_req: u64,
    clients: HashMap<String, BridgeClient>,
    senders: HashMap<String, mpsc::UnboundedSender<String>>,
    pending: HashMap<String, oneshot::Sender<serde_json::Value>>,
    abort: Option<tokio::task::AbortHandle>,
}

impl Default for Inner {
    fn default() -> Self {
        Self {
            running: false,
            port: DEFAULT_PORT,
            next_client: 1,
            next_req: 1,
            clients: HashMap::new(),
            senders: HashMap::new(),
            pending: HashMap::new(),
            abort: None,
        }
    }
}

#[derive(Default)]
pub struct BridgeState(pub Arc<Mutex<Inner>>);

impl BridgeState {
    pub fn new() -> Self {
        Self(Arc::new(Mutex::new(Inner::default())))
    }
}

fn now_ts() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

#[tauri::command]
pub async fn bridge_start(
    state: tauri::State<'_, BridgeState>,
    port: Option<u16>,
) -> Result<u16, String> {
    let want = port.unwrap_or(DEFAULT_PORT);
    {
        let inner = state.0.lock().await;
        if inner.running {
            return Ok(inner.port);
        }
    }
    // Try the requested port, then the next 20.
    let mut bound: Option<(tokio::net::TcpListener, u16)> = None;
    let mut last_err = String::new();
    for p in want..want.saturating_add(20) {
        match tokio::net::TcpListener::bind(format!("127.0.0.1:{p}")).await {
            Ok(l) => {
                bound = Some((l, p));
                break;
            }
            Err(e) => last_err = e.to_string(),
        }
    }
    let (listener, actual) = bound.ok_or_else(|| format!("could not bind bridge port: {last_err}"))?;
    let shared = state.0.clone();
    {
        let mut inner = shared.lock().await;
        inner.running = true;
        inner.port = actual;
    }
    let handle = tokio::spawn(async move {
        run_server(shared, listener).await;
    });
    {
        let mut inner = state.0.lock().await;
        inner.abort = Some(handle.abort_handle());
    }
    Ok(actual)
}

#[tauri::command]
pub async fn bridge_status(state: tauri::State<'_, BridgeState>) -> Result<BridgeStatus, String> {
    let inner = state.0.lock().await;
    let mut clients: Vec<BridgeClient> = inner.clients.values().cloned().collect();
    clients.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(BridgeStatus { running: inner.running, port: inner.port, clients })
}

#[tauri::command]
pub async fn bridge_stop(state: tauri::State<'_, BridgeState>) -> Result<String, String> {
    let abort = {
        let mut inner = state.0.lock().await;
        inner.running = false;
        inner.senders.clear();
        inner.clients.clear();
        // Fail every in-flight request so invoke() never hangs.
        let pending = std::mem::take(&mut inner.pending);
        for (_, tx) in pending {
            let _ = tx.send(serde_json::json!({"ok": false, "error": "bridge stopped"}));
        }
        inner.abort.take()
    };
    if let Some(h) = abort {
        h.abort();
    }
    Ok("bridge stopped".into())
}

/// Send one request to an extension client and wait for its reply.
///
/// `client_id` is the browser connection from `bridge_status`, `tab_id`
/// optionally pins the request to one tab (otherwise the extension uses its
/// active tab). Resolves to the `data` field of the extension reply.
#[tauri::command]
pub async fn bridge_request(
    state: tauri::State<'_, BridgeState>,
    client_id: String,
    action: String,
    payload: Option<serde_json::Value>,
    tab_id: Option<i32>,
    timeout_ms: Option<u64>,
) -> Result<serde_json::Value, String> {
    let (tx, rx) = oneshot::channel::<serde_json::Value>();
    let req_id = {
        let mut inner = state.0.lock().await;
        if !inner.running {
            return Err("bridge is not running — start it first".into());
        }
        let sender = inner
            .senders
            .get(&client_id)
            .cloned()
            .ok_or_else(|| format!("browser client not connected: {client_id}"))?;
        inner.next_req += 1;
        let req_id = format!("q-{}", inner.next_req);
        inner.pending.insert(req_id.clone(), tx);
        let msg = serde_json::json!({
            "id": req_id,
            "action": action,
            "tabId": tab_id,
            "payload": payload.unwrap_or(serde_json::Value::Null),
        });
        sender
            .send(msg.to_string())
            .map_err(|_| "failed to send to extension (disconnected)".to_string())?;
        req_id
    };
    let timeout = std::time::Duration::from_millis(timeout_ms.unwrap_or(30_000).clamp(1_000, 120_000));
    let reply = tokio::time::timeout(timeout, rx)
        .await
        .map_err(|_| format!("timed out waiting for the browser (> {}ms). Is the page still open?", timeout.as_millis()))?
        .map_err(|_| "browser reply channel closed".to_string())?;
    // Clean up (the connection task also removes on delivery; this is a no-op then).
    {
        let mut inner = state.0.lock().await;
        inner.pending.remove(&req_id);
    }
    // Extension envelope: {id, ok, data?, error?} — but be lenient.
    if let Some(obj) = reply.as_object() {
        if obj.get("ok") == Some(&serde_json::Value::Bool(false)) {
            let err = obj
                .get("error")
                .and_then(|v| v.as_str())
                .unwrap_or("browser reported failure");
            return Err(err.to_string());
        }
        if let Some(data) = obj.get("data") {
            return Ok(data.clone());
        }
        // Raw data without envelope (older extension builds).
        if obj.contains_key("id") && obj.len() <= 3 && obj.get("ok").is_some() {
            return Ok(serde_json::Value::Null);
        }
    }
    Ok(reply)
}

async fn run_server(shared: Arc<Mutex<Inner>>, listener: tokio::net::TcpListener) {
    loop {
        let (stream, _addr) = match listener.accept().await {
            Ok(v) => v,
            Err(_) => {
                tokio::time::sleep(std::time::Duration::from_millis(200)).await;
                continue;
            }
        };
        let shared = shared.clone();
        tokio::spawn(async move {
            handle_connection(shared, stream).await;
        });
    }
}

async fn handle_connection(shared: Arc<Mutex<Inner>>, stream: tokio::net::TcpStream) {
    let ws = match tokio_tungstenite::accept_async(stream).await {
        Ok(w) => w,
        Err(_) => return,
    };
    let (mut write, mut read) = ws.split();
    // Outgoing queue for App -> Extension frames on this socket.
    let (out_tx, mut out_rx) = mpsc::unbounded_channel::<String>();
    // First frame must be hello (10s grace).
    let hello_raw: Option<String> = tokio::time::timeout(std::time::Duration::from_secs(10), async {
        while let Some(msg) = read.next().await {
            match msg {
                Ok(m) if m.is_text() => return Some(m.to_text().unwrap_or_default().to_string()),
                Ok(m) if m.is_close() => return None,
                _ => continue,
            }
        }
        None
    })
    .await
    .unwrap_or(None);
    let hello_raw = match hello_raw {
        Some(h) if !h.trim().is_empty() => h,
        _ => return,
    };
    let hello: serde_json::Value = match serde_json::from_str(&hello_raw) {
        Ok(v) => v,
        Err(_) => return,
    };
    let hello_type = hello.get("type").and_then(|v| v.as_str()).unwrap_or("");
    if hello_type != "hello" {
        return;
    }
    let browser = hello.get("browser").and_then(|v| v.as_str()).unwrap_or("Browser").to_string();
    let extension_version = hello
        .get("extensionVersion")
        .or_else(|| hello.get("version"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let url = hello.get("url").and_then(|v| v.as_str()).unwrap_or("").to_string();
    let title = hello.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
    let tabs: Vec<BridgeTab> = hello
        .get("tabs")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();
    let active_tab: Option<i32> = hello
        .get("activeTabId")
        .and_then(|v| v.as_i64())
        .map(|v| v as i32);
    let instance_id = hello
        .get("instanceId")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let client_id = {
        let mut inner = shared.lock().await;
        // Collapse reconnect duplicates: the same browser profile (stable
        // instance id) reconnecting must REPLACE its old entry, otherwise
        // reloads/reinstalls pile up zombie clients that the UI then
        // auto-picks. Empty ids (old extensions) are never deduped.
        if (!instance_id.is_empty()) {
            let zombies: Vec<String> = inner
                .clients
                .iter()
                .filter(|(_, c)| c.instance_id == instance_id)
                .map(|(id, _)| id.clone())
                .collect();
            for z in zombies {
                inner.clients.remove(&z);
                inner.senders.remove(&z);
            }
        }
        inner.next_client += 1;
        let id = format!("{}-{}", slug(&browser), inner.next_client);
        let ts = now_ts();
        inner.clients.insert(
            id.clone(),
            BridgeClient {
                id: id.clone(),
                browser,
                extension_version,
                url,
                title,
                tabs,
                connected_at: ts,
                last_seen: ts,
                active_tab,
                instance_id,
            },
        );
        inner.senders.insert(id.clone(), out_tx);
        id
    };

    // Writer task.
    let writer = tokio::spawn(async move {
        while let Some(text) = out_rx.recv().await {
            let msg = tokio_tungstenite::tungstenite::Message::Text(text.into());
            if write.send(msg).await.is_err() {
                break;
            }
        }
        let _ = write.close().await;
    });

    // Reader loop.
    while let Some(msg) = read.next().await {
        let text = match msg {
            Ok(m) if m.is_text() => m.to_text().unwrap_or_default().to_string(),
            Ok(m) if m.is_close() => break,
            _ => continue,
        };
        if text.trim().is_empty() {
            continue;
        }
        let val: serde_json::Value = match serde_json::from_str(&text) {
            Ok(v) => v,
            Err(_) => continue,
        };
        // Correlated reply to an App request?
        if let Some(id) = val.get("id").and_then(|v| v.as_str()).map(|s| s.to_string()) {
            // Distinguish extension replies ({id, ok, data}) from anything else.
            let is_reply = val.get("ok").is_some() || val.get("data").is_some() || val.get("error").is_some();
            if is_reply {
                let tx = {
                    let mut inner = shared.lock().await;
                    inner.pending.remove(&id)
                };
                if let Some(tx) = tx {
                    let _ = tx.send(val);
                }
                continue;
            }
        }
        // Lifecycle / page updates.
        let mtype = val.get("type").and_then(|v| v.as_str()).unwrap_or("");
        match mtype {
            "hello" | "tabs" | "page" | "update" | "heartbeat" => {
                let mut inner = shared.lock().await;
                if let Some(c) = inner.clients.get_mut(&client_id) {
                    c.last_seen = now_ts();
                    if let Some(u) = val.get("url").and_then(|v| v.as_str()) {
                        c.url = u.to_string();
                    }
                    if let Some(t) = val.get("title").and_then(|v| v.as_str()) {
                        c.title = t.to_string();
                    }
                    if let Some(b) = val.get("browser").and_then(|v| v.as_str()) {
                        c.browser = b.to_string();
                    }
                    if let Some(arr) = val.get("tabs") {
                        if let Ok(t) = serde_json::from_value::<Vec<BridgeTab>>(arr.clone()) {
                            c.tabs = t;
                        }
                    }
                    // Which tab the user is viewing (-1/absent = unknown).
                    if let Some(a) = val.get("activeTabId").and_then(|v| v.as_i64()) {
                        c.active_tab = if a >= 0 { Some(a as i32) } else { None };
                    }
                }
            }
            _ => {}
        }
    }

    writer.abort();
    let mut inner = shared.lock().await;
    inner.clients.remove(&client_id);
    inner.senders.remove(&client_id);
}

fn slug(s: &str) -> String {
    let mut out = String::new();
    for ch in s.to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
        } else if ch == ' ' || ch == '-' || ch == '_' {
            out.push('-');
        }
    }
    let t = out.trim_matches('-').to_string();
    if t.is_empty() {
        "browser".to_string()
    } else {
        t.chars().take(24).collect()
    }
}
