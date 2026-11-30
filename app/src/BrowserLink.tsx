import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import type { Settings } from "./settings";
import { useT } from "./i18n";
import {
  BRIDGE_DEFAULT_PORT, collectInBrowser, evalInBrowser, generateViaBrowserAI, generateViaEasyAI,
  highlightInBrowser, loadBridgePort, saveBridgePort, type BridgeStatus,
} from "./browserBridge";

/**
 * Live Browser panel for the Locator Builder.
 * - Starts/stops the local WebSocket bridge, polls connected browsers/tabs.
 * - Tests the current selector live (count + highlight) in the chosen tab.
 * - Generates a resilient XPath from a description via Browser AI or EasyRF AI.
 */
export default function BrowserLink({ settings, sessionKey, selector, onUse }: {
  settings: Settings;
  sessionKey: string;
  selector: string;
  onUse: (xpath: string) => void;
}) {
  const { t } = useT();
  const [status, setStatus] = useState<BridgeStatus | null>(null);
  const [port, setPort] = useState<number>(loadBridgePort());
  const [clientId, setClientId] = useState("");
  const [tabId, setTabId] = useState<number | null>(null);
  const [scope, setScope] = useState("body");
  const [eventType, setEventType] = useState("");
  const [desc, setDesc] = useState("");
  const [aiSource, setAiSource] = useState<"browser" | "easyrf">("browser");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [evalInfo, setEvalInfo] = useState<{ count: number; kind: string } | null>(null);
  const [gen, setGen] = useState<{ xpath: string; reason: string; matchCount: number } | null>(null);
  const [open, setOpen] = useState(true);
  const [caps, setCaps] = useState<{ hasBrowserAI: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  async function refresh() {
    try {
      const s = await api.bridgeStatus();
      setStatus(s);
      if (!clientId && s.clients.length) setClientId(s.clients[0].id);
    } catch { /* bridge backend unreachable — leave stale */ }
  }

  useEffect(() => {
    void refresh();
    timer.current = setInterval(() => void refresh(), 2500);
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const client = useMemo(() => status?.clients.find((c) => c.id === clientId) ?? null, [status, clientId]);
  const tabs = useMemo(() => client?.tabs ?? [], [client]);

  useEffect(() => {
    // Keep the tab picker valid when the client or its tabs change.
    if (!client) { setTabId(null); return; }
    if (tabId == null || !tabs.some((x) => x.tab_id === tabId)) {
      setTabId(tabs[0]?.tab_id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, tabs]);

  useEffect(() => {
    // Probe Browser-AI availability for the selected target.
    let alive = true;
    setCaps(null);
    if (!status?.running || !client) return;
    (async () => {
      try {
        const d = await api.bridgeRequest(client.id, "capabilities", {}, tabId ?? null, 10000);
        if (alive) setCaps({ hasBrowserAI: !!d?.hasBrowserAI });
      } catch { if (alive) setCaps(null); }
    })();
    return () => { alive = false; };
  }, [status?.running, client, tabId]);

  async function start() {
    setErr(""); setMsg("");
    setBusy("start");
    try {
      saveBridgePort(port);
      const p = await api.bridgeStart(port);
      setPort(p);
      const s = await api.bridgeStatus();
      setStatus(s);
      if (!s.clients.length) setMsg(t("blink.startedNoTabs"));
      else setMsg(t("blink.started", { p }));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  async function stop() {
    setErr(""); setMsg("");
    try { await api.bridgeStop(); setStatus(await api.bridgeStatus()); }
    catch (e: any) { setErr(String(e?.message ?? e)); }
  }

  async function testCurrent() {
    if (!client) { setErr(t("blink.noClient")); return; }
    if (!selector.trim()) { setErr(t("blink.emptySelector")); return; }
    setErr(""); setMsg(""); setBusy("test");
    try {
      const r = await evalInBrowser(client.id, tabId, selector);
      setEvalInfo({ count: r.count, kind: r.kind });
      await highlightInBrowser(client.id, tabId, selector).catch(() => null);
      setMsg(t("blink.matches", { n: r.count }));
    } catch (e: any) { setErr(String(e?.message ?? e)); setEvalInfo(null); }
    finally { setBusy(""); }
  }

  async function clearHl() {
    if (!client) return;
    try { await api.bridgeRequest(client.id, "clear", {}, tabId ?? null, 10000); } catch { /* ignore */ }
  }

  async function generate() {
    if (!client) { setErr(t("blink.noClient")); return; }
    if (!desc.trim()) { setErr(t("blink.needDesc")); return; }
    setErr(""); setMsg(""); setGen(null); setBusy("gen");
    try {
      if (aiSource === "browser") {
        if (caps && !caps.hasBrowserAI) throw new Error(t("blink.noBrowserAI"));
        setMsg(t("blink.genBrowser"));
        const r = await generateViaBrowserAI({ clientId: client.id, tabId, description: desc.trim(), scope: scope || "body", eventType: eventType || null });
        setGen(r);
        setMsg(t("blink.genOk"));
      } else {
        const r = await generateViaEasyAI({
          settings, sessionKey, clientId: client.id, tabId,
          description: desc.trim(), scope: scope || "body", eventType: eventType || null,
          onStep: (m) => setMsg(m),
        });
        setGen(r);
        setMsg(t("blink.genOk"));
      }
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  async function peekDom() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setBusy("peek");
    try {
      const c = await collectInBrowser(client.id, tabId, scope || "body", eventType || null, 8);
      setMsg(t("blink.peek", { n: c.length, ex: c[0] ? `${c[0].tag}${c[0].text ? ` “${String(c[0].text).slice(0, 40)}”` : ""}` : "—" }));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  const running = !!status?.running;
  const clientCount = status?.clients.length ?? 0;

  return (
    <div className="kwbuilder-section">
      <h4 onClick={() => setOpen((o) => !o)} style={{ cursor: "pointer" }}>
        <span style={{ color: "var(--accent)", width: 14 }}>{open ? "▾" : "▸"}</span>{" "}
        {t("blink.title")}{" "}
        <span className="count">
          {running ? (clientCount ? t("blink.linked", { n: clientCount }) : t("blink.waiting")) : t("blink.off")}
        </span>
      </h4>
      {open && (
        <>
          {/* connection row */}
          <div className="row wrap" style={{ alignItems: "center" }}>
            <span className="muted" style={{ fontSize: 11 }}>ws://127.0.0.1:</span>
            <input value={port} onChange={(e) => setPort(parseInt(e.target.value, 10) || BRIDGE_DEFAULT_PORT)}
              type="number" min={1} max={65535} dir="ltr" style={{ width: 90, fontFamily: "var(--mono)", fontSize: 12 }} />
            {!running
              ? <button onClick={() => void start()} disabled={busy === "start"}>{busy === "start" ? "…" : t("blink.start")}</button>
              : <button onClick={() => void stop()}>{t("blink.stop")}</button>}
            <button onClick={() => void refresh()} title={t("common.refresh")}>↻</button>
          </div>
          {!running && (
            <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
              {t("blink.installHint")} <code dir="ltr">extension/</code> → <code dir="ltr">chrome://extensions</code> → {t("blink.loadUnpacked")}
            </div>
          )}
          {running && !clientCount && (
            <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {t("blink.noTabs")}</div>
          )}
          {running && !!clientCount && (
            <>
              <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("blink.browser")}
                <select value={clientId} onChange={(e) => setClientId(e.target.value)} dir="ltr"
                  style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }}>
                  {status!.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.browser} · {c.title ? c.title.slice(0, 40) : c.url.slice(0, 40) || c.id} ({c.tabs.length} tab{c.tabs.length === 1 ? "" : "s"})
                    </option>
                  ))}
                </select>
              </label>
              {!!tabs.length && (
                <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("blink.tab")}
                  <select value={tabId ?? ""} onChange={(e) => setTabId(e.target.value === "" ? null : Number(e.target.value))} dir="ltr"
                    style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="">{t("blink.activeTab")}</option>
                    {tabs.map((x, i) => (
                      <option key={`${x.tab_id}-${i}`} value={x.tab_id ?? ""}>
                        {(x.title || x.url || `tab ${x.tab_id}`).slice(0, 60)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="muted" style={{ fontSize: 11, marginTop: 2 }} dir="ltr">
                {client?.url.slice(0, 90)}
                {caps && <span> · {caps.hasBrowserAI ? t("blink.aiYes") : t("blink.aiNo")}</span>}
              </div>
            </>
          )}

          {/* test current selector */}
          <div className="row wrap" style={{ marginTop: 8 }}>
            <button onClick={() => void testCurrent()} disabled={busy === "test" || !running || !client}>
              {busy === "test" ? "…" : t("blink.test")}
            </button>
            <button onClick={() => void clearHl()} disabled={!running || !client} title={t("blink.clearHl")}>⌧</button>
            {evalInfo && (
              <span className="muted" dir="ltr" style={{ fontSize: 11 }}>
                {evalInfo.kind}: {evalInfo.count} {evalInfo.count === 1 ? "✓" : ""}
              </span>
            )}
          </div>

          {/* generate */}
          <div style={{ borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8 }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              <span style={{ fontSize: 12 }}>{t("blink.aiSource")}</span>
              <button className={aiSource === "browser" ? "active" : ""} onClick={() => setAiSource("browser")} title={t("blink.aiBrowserHint")}>
                {t("blink.aiBrowser")}
              </button>
              <button className={aiSource === "easyrf" ? "active" : ""} onClick={() => setAiSource("easyrf")} title={t("blink.aiEasyHint")}>
                {t("blink.aiEasy")}
              </button>
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              <input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="body" dir="ltr"
                title={t("blink.scopeHint")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
              <select value={eventType} onChange={(e) => setEventType(e.target.value)} title={t("blink.eventHint")}
                style={{ width: 110, fontSize: 12 }}>
                <option value="">{t("blink.eventAuto")}</option>
                <option value="click">click</option>
                <option value="input">input</option>
                <option value="change">change</option>
              </select>
              <button onClick={() => void peekDom()} disabled={busy === "peek" || !running || !client} title={t("blink.peekHint")}>
                {busy === "peek" ? "…" : t("blink.peekBtn")}
              </button>
            </div>
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t("blink.descPh")}
              rows={2} style={{ width: "100%", marginTop: 6, fontSize: 12 }} />
            <div className="row wrap" style={{ marginTop: 6 }}>
              <button className="primary" onClick={() => void generate()} disabled={busy === "gen" || !running || !client || !desc.trim()}>
                {busy === "gen" ? t("blink.genBusy") : t("blink.generate")}
              </button>
              {gen && (
                <button onClick={() => onUse(gen.xpath)} title={t("blink.useHint")}>{t("blink.use")}</button>
              )}
            </div>
            {gen && (
              <div className="muted" dir="ltr" style={{ fontSize: 11, marginTop: 4, overflow: "hidden", textOverflow: "ellipsis" }} title={gen.xpath}>
                ✓ <code>{gen.xpath.slice(0, 160)}</code>
                {gen.reason && <div style={{ whiteSpace: "normal" }}>{gen.reason.slice(0, 220)}</div>}
              </div>
            )}
          </div>

          {msg && <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>{msg}</div>}
          {err && <div style={{ fontSize: 11, color: "var(--red)", marginTop: 4 }}>{err}</div>}
        </>
      )}
    </div>
  );
}
