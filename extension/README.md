# EasyRF Locator Bridge (Chrome extension)

Companion extension that links any Chromium browser (Chrome, Edge, Brave, Opera, Vivaldi — and Firefox with MV3) to the EasyRF desktop app for **live locator authoring** from the Locator Builder.

## What it does

- Each browser profile opens **one WebSocket** to the app (`ws://127.0.0.1:64231` by default) with heartbeats (20s while awake + a 1-minute system alarm that wakes Chrome's suspended worker, so idle browsers stay live and dead sockets heal within a minute); the app tracks last-seen per browser and warns only after 2 quiet minutes.
- The app sees every connected browser + its scriptable tabs (`http(s)` only — cert-error pages, `chrome://`, blank pages are filtered out because no extension can run there).
- The bridge **auto-starts** when the Locator Builder opens (and from the 🌐 status-bar item), so browsers are connected by default. The status bar always shows bridge state (`🌐 2` green when linked, `🌐 0` amber when idle, `🌐 off` when stopped) — click it to start the bridge and jump to the builder.
- From **Locator Builder → Live Browser** you pick the browser, then the tab — **the browser follows your selection** and brings that tab forward:
  1. **Test** the current selector live (match count + highlight, across same-origin iframes, restricted frames counted).
  2. **Pick** an element (⌖ button): the page waits for one click (Esc cancels), then the description is pre-filled and deterministic XPath/CSS suggestions appear.
  3. **Alternatives**: deterministic attribute-first XPath/CSS suggestions for the tested/picked element — no AI involved.
  4. **Generate** a resilient XPath **or CSS** from a plain-English description via either:
     - **Browser AI** — Chrome built-in `LanguageModel` (Gemini Nano), on-device. Runs in the content script; if the model is invisible there, the extension automatically re-runs generation in **page context** (CSP-exempt `executeScript world:MAIN`) and tells you (`page ctx` badge).
     - **EasyRF AI** — the provider already configured in EasyRF Settings (OpenAI / Anthropic / Ollama / custom): the app pulls DOM candidates through the extension, asks your model with the resilient-locator system prompt, then validates the match count back in the page (retry loop included).
  5. **Apply** the result straight into the builder (XPath sets `xpath` type, CSS sets `css` type).
  6. **Pick many** (⌖⌖): click element after element, Esc ends the session — every pick lands in a list with one-click Use.
  7. **Test file**: one click evaluates every locator in the open locators file against the live page (`✓ 12/13`); click a failing row to highlight it in-page.
- Matching is **shadow-DOM aware** (open shadow roots are searched, frame paths like `top#shadow` reported) and **numbered** (ambiguous matches get ①②③ badges on the page).
- The app pushes its **appearance to the extension live**: theme colors (any theme incl. custom + accent), and **icon-pack colors** (logo = your locators-folder icon, test = robot-file icon, etc., with the pack's stroke width; the `none` pack hides decorative glyphs). The popup footer shows `Theme <id> · Icons <pack>`. Page badges (picker, highlight) use your accent too.
- **Floating inspector** (popup ⛶ button, app ⛶ button, or `inspect` bridge action): a 480px overlay with hover **layer breadcrumbs** — clicking an ancestor inspects it *without* re-rooting the chain, so the original context stays visible; full **attribute tables + listener summary** per element (live-captured `addEventListener`s, inline `on*`, assigned properties, native inference); **deterministic XPath/CSS** that never use unstable ids (`:r3:`, hashes, `Mui-`/`css-` prefixes); and an **✨ AI button** writing unique locators with an explicit never-generated-ids rule. Minimize / hide-to-bubble / Esc-to-close; **Freeze** toggle (hold `Alt`) keeps the hovered element while you travel to the panel; follows your theme, Arabic included.

## Install (load unpacked, 1 minute)

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
2. Enable **Developer mode** (top right).
3. **Load unpacked** → select this `extension/` folder.
4. In EasyRF open **Locator Builder → Live Browser → Start bridge**, then check the popup: **● Connected**.
5. Open the page you automate (reload it once if it was already open before install — content scripts need one load), then pick the browser/tab in the Locator Builder. Multiple browsers can stay connected at once.

To change the port: type it into the `ws://127.0.0.1:` field in the popup — it auto-applies on Enter or after a short pause (must match the port in EasyRF). An `ERR_CONNECTION_REFUSED` entry under `chrome://extensions → Errors` while the bridge is stopped is normal — press Clear all there after connecting. If the app ever shifts ports, press ↻ in the popup: it rescans 64231–64240 and adopts the bridge wherever it is.

## Protocol (for debugging)

- Extension → App: `{"type":"hello"|"tabs"|"heartbeat", ...}`, heartbeats every 20s.
- App → Extension: `{"id":"q-1","action":"ping|collect|eval|highlight|clear|generate|suggest|startPick|cancelPick|capabilities","tabId":123,"payload":{...}}`.
- Extension → App: `{"id":"q-1","ok":true,"data":{...}}`.
- A `document_start` page-context hook transparently wraps `addEventListener` and stamps subscribed elements (`data-easyrf-listen`), so the inspector's per-event readout shows **real** handlers (live-captured), inline `on*` code, JS-assigned properties, and native inference — content scripts cannot enumerate listeners any other way. All temporary outlines (hover, test highlights) are tracked and swept on close/cancel/timeout, so nothing ever leaks into the DOM.
- Actions run in the target tab's content script; `generate` falls back to MAIN-world execution when the isolated context lacks `LanguageModel`.
