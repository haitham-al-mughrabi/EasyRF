# EasyRF Locator Bridge (Chrome extension)

Companion extension that links any Chromium browser (Chrome, Edge, Brave, Opera, Vivaldi — and Firefox with MV3) to the EasyRF desktop app for **live locator authoring** from the Locator Builder.

## What it does

- Each browser profile opens **one WebSocket** to the app (`ws://127.0.0.1:64231` by default).
- The app sees every connected browser + its open tabs and can target any tab.
- From **Locator Builder → Live Browser** you can:
  1. **Test** the current selector live (match count + highlight in the page).
  2. **Generate** a resilient XPath from a plain-English description using either:
     - **Browser AI** — Chrome built-in `LanguageModel` (Gemini Nano), entirely on-device via `content.js` (your original `window.xpath()` flow: collect candidates → prompt → validate uniqueness, up to 3 retries), or
     - **EasyRF AI** — the provider already configured in EasyRF Settings (OpenAI / Anthropic / Ollama / custom): the app pulls DOM candidates through the extension, asks your model with the same resilient-XPath system prompt, then validates the match count back in the page (retry loop included).
  3. **Apply** the result straight into the builder (`raw` field).

## Install (load unpacked, 1 minute)

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
2. Enable **Developer mode** (top right).
3. **Load unpacked** → select this `extension/` folder.
4. Pin **EasyRF Locator Bridge**, open its popup: confirm `● Connected` (port 64231).
   - If it says *Not connected*: in EasyRF open **Locator Builder → Live Browser → Start bridge**, then press `↻` in the popup.
5. Open the page you automate, then use the Locator Builder. Multiple browsers can stay connected at once — pick the target in the dropdown.

To change the port: popup → port → Save (must match the port in EasyRF).

## Protocol (for debugging)

- Extension → App: `{"type":"hello",...}`, `{"type":"tabs","tabs":[...]}`.
- App → Extension: `{"id":"q-1","action":"ping|collect|eval|highlight|clear|generate|capabilities","tabId":123,"payload":{...}}`.
- Extension → App: `{"id":"q-1","ok":true,"data":{...}}`.

Actions are executed by `content.js` in the target tab. `generate` there uses Browser AI only; the EasyRF-AI path is orchestrated from the desktop app (`BrowserLink.tsx` + `browserBridge.ts`) so any configured provider works.
