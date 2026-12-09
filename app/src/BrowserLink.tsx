import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import type { Settings } from "./settings";
import { useT } from "./i18n";
import {
  BRIDGE_DEFAULT_PORT, cancelPick, collectInBrowser, evalInBrowser, generateViaBrowserAI, generateViaEasyAI,
  highlightInBrowser, isDynamicTemplate, loadBridgePort, pickElement, pickMany, pushTheme, readAppTheme, recordingStatus, saveBridgePort, startRecording, stopRecording, suggestAlternatives,
  suggestLocatorName,
  type BridgeStatus, type LocatorFormat, type PickResult, type RecordedEvent, type UiThemePush,
} from "./browserBridge";
import { titleOf, recStepText as recStepTextOf } from "./qualityLogic";
import { AlertTriangle, Expand, HardDriveDownload, Lightbulb, X } from "lucide-react";

/**
 * Live Browser panel for the Locator Builder.
 * - Starts/stops the local WebSocket bridge, polls connected browsers/tabs.
 * - Tests the current selector live (count + highlight) in the chosen tab.
 * - Click-to-pick elements, deterministic XPath/CSS suggestions.
 * - Generates resilient locators via Browser AI (isolated + MAIN fallback) or EasyRF AI.
 */
export default function BrowserLink({ settings, sessionKey, selector, onUse, fileLocators, namePrefix, onQuickSave, projectRoot, contextName, onOpenFile }: {
  settings: Settings;
  sessionKey: string;
  selector: string;
  onUse: (locator: string, format: LocatorFormat) => void;
  fileLocators?: { name: string; value: string }[];
  namePrefix?: string;
  onQuickSave?: (name: string, selector: string) => Promise<string>;
  projectRoot?: string;
  contextName?: string;
  onOpenFile?: (absPath: string) => void;
}) {
  const { t } = useT();
  const [status, setStatus] = useState<BridgeStatus | null>(null);
  const [port, setPort] = useState<number>(loadBridgePort());
  const [clientId, setClientId] = useState("");
  const clientIdRef = useRef("");
  function pickClient(id: string) {
    clientIdRef.current = id;
    setClientId(id);
  }
  const [tabId, setTabId] = useState<number | null>(null);
  const [scope, setScope] = useState("body");
  const [eventType, setEventType] = useState("");
  const [desc, setDesc] = useState("");
  const [aiSource, setAiSource] = useState<"browser" | "easyrf">("browser");
  const [format, setFormat] = useState<LocatorFormat>("xpath");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [evalInfo, setEvalInfo] = useState<{ count: number; kind: string; skipped?: number } | null>(null);
  const [gen, setGen] = useState<{ locator: string; format: LocatorFormat; reason: string; matchCount: number; mainWorld?: boolean } | null>(null);
  const [alts, setAlts] = useState<{ xpath: string[]; css: string[] } | null>(null);
  const [pick, setPick] = useState<PickResult | null>(null);
  const [picks, setPicks] = useState<{ snapshot: { tag: string; text: string | null; id: string | null; frame: string }; xpath: string[]; css: string[] }[]>([]);
  const [pickNames, setPickNames] = useState<Record<number, string>>({});
  const [genName, setGenName] = useState("");
  const [pickName, setPickName] = useState("");
  const [saving, setSaving] = useState("");
  const [fileTest, setFileTest] = useState<{ name: string; value: string; count: number; kind: string }[] | null>(null);
  const [recActive, setRecActive] = useState(false);
  const [recEvents, setRecEvents] = useState<RecordedEvent[]>([]);
  const [recNames, setRecNames] = useState<Record<string, string>>({});
  const [recValid, setRecValid] = useState<Record<number, number | null>>({});
  const [recPageFile, setRecPageFile] = useState("POM/Keywords/UI/Pages/Shared/Recorded.resource");
  const [recModuleFile, setRecModuleFile] = useState("POM/Keywords/UI/Modules/Recorded.resource");
  const [recModuleName, setRecModuleName] = useState("Recorded Flow");

  /** Other names in this file storing the exact same selector value. */
  function dupOthers(value: string, selfName: string): string[] {
    const v = value.trim();
    if (!v) return [];
    return (fileLocators ?? []).filter((l) => l.name !== selfName && l.value.trim() === v).map((l) => l.name);
  }

  /** Name in this file already storing the exact same selector value. */
  function dupNameFor(locator: string): string | null {
    const v = locator.trim();
    if (!v) return null;
    const hit = (fileLocators ?? []).find((l) => l.value.trim() === v);
    return hit ? hit.name : null;
  }

  async function quickSaveIt(key: string, name: string, locator: string) {
    if (!onQuickSave) return;
    const clean = name.trim();
    if (!clean) { setErr(t("blink.needName")); return; }
    setErr(""); setSaving(key);
    try {
      const msgOut = await onQuickSave(clean, locator);
      setMsg(msgOut);
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setSaving(""); }
  }

  async function doSaveAll() {
    if (!onQuickSave || !picks.length) return;
    setErr(""); setSaving("all");
    let ok = 0;
    for (let i = 0; i < picks.length; i++) {
      const p = picks[i];
      const best = p.xpath[0] ? p.xpath[0] : p.css[0];
      if (!best) continue;
      try {
        await onQuickSave(pickNames[i] || suggestLocatorName(p.snapshot, namePrefix ?? ""), best);
        ok++;
      } catch (e: any) {
        setErr(String(e?.message ?? e));
        break;
      }
    }
    setMsg(t("blink.savedAll", { ok, n: picks.length }));
    setSaving("");
  }

  function reportLines(): string[] {
    const ft = fileTest ?? [];
    const ok = ft.filter((f) => f.count === 1).length;
    const dups = ft.filter((f) => dupOthers(f.value, f.name).length > 0).length;
    return [
      `## Locator check — ${contextName || "locators"}`,
      `- Date: ${new Date().toISOString()}`,
      `- Page: ${client?.url || "?"}`,
      `- Result: ${ft.length} checked, ${ok} unique, ${dups} duplicated, ${ft.filter((f) => f.count === -2).length} dynamic skipped`,
      "",
      "| locator | matches |",
      "|---|---|",
      ...ft.map((f) => {
        const dd = dupOthers(f.value, f.name);
        const dup = dd.length ? ` ⚠ ${t("blink.dupOf", { n: dd.join(", ") })}` : "";
        return `| ${f.name} | ${f.count === -2 ? "DYN (skipped)" : f.count < 0 ? "ERR" : `${f.count}×`}${dup} |`;
      }),
    ];
  }

  function copyReport() {
    if (!fileTest?.length) return;
    try {
      void navigator.clipboard.writeText(reportLines().join("\n")).then(() => setMsg(t("blink.copied")));
    } catch { setErr(reportLines().join("\n")); }
  }

  function copyFailures() {
    if (!fileTest?.length) return;
    const bad = fileTest.filter((f) => f.count !== 1 && f.count !== -2).map((f) => f.name);
    if (!bad.length) { setMsg(t("blink.noFailures")); return; }
    try {
      void navigator.clipboard.writeText(bad.join("\n")).then(() => setMsg(t("blink.copied")));
    } catch { setErr(bad.join("\n")); }
  }

  async function saveReport() {
    if (!fileTest?.length || !projectRoot) return;
    setErr(""); setSaving("report");
    try {
      const stem = (contextName || "locators").replace(/\\/g, "/").split("/").pop()?.replace(/\.[^.]+$/, "") || "locators";
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const ts = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
      const dir = `${projectRoot.replace(/\/$/, "")}/Results/Reports`;
      await api.createDir(dir);
      const file = `${dir}/locator-check-${stem}-${ts}.md`;
      await api.writeFile(file, reportLines().join("\n") + "\n");
      setMsg(t("blink.reportSaved", { f: file }));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setSaving(""); }
  }
  const [open, setOpen] = useState(true);
  const [caps, setCaps] = useState<{ hasBrowserAI: boolean; mainWorld?: boolean } | null>(null);
  const [probed, setProbed] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Set while the "no browser yet" note is showing, so the poller can
  // clear it the moment a browser connects (avoids a stale contradiction).
  const idleMsgRef = useRef(false);
  // Per-client last-sent theme JSON: the extension follows
  // Settings → Appearance (theme, accent, custom colors, icon pack).
  const themeSentRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (!status?.running || !status.clients.length) return;
    // Prune disconnected clients so a reconnect always re-pushes.
    const alive = new Set(status.clients.map((c) => c.id));
    for (const id of Object.keys(themeSentRef.current)) {
      if (!alive.has(id)) delete themeSentRef.current[id];
    }
    let theme: UiThemePush;
    try {
      theme = readAppTheme(settings);
    } catch {
      return;
    }
    const json = JSON.stringify(theme);
    const targets = status.clients.filter((c) => themeSentRef.current[c.id] !== json);
    if (!targets.length) return;
    for (const c of targets) themeSentRef.current[c.id] = json;
    void Promise.allSettled(targets.map((c) => pushTheme(c.id, theme)));
  }, [status, settings]);

  async function refresh() {
    try {
      const s = await api.bridgeStatus();
      setStatus(s);
      if (s.clients.length && idleMsgRef.current) {
        idleMsgRef.current = false;
        setMsg("");
      }
      // Never stomp the user's choice — but don't get stuck on a zombie:
      // pick the freshest session when nothing (valid) is selected, and
      // auto-heal to a live same-browser session if ours went quiet.
      const nowS = Date.now() / 1000;
      const age = (c: { last_seen?: number }) => Math.max(0, nowS - (c.last_seen ?? 0));
      const freshest = [...s.clients].sort((a, b) => (b.last_seen ?? 0) - (a.last_seen ?? 0))[0];
      const cur = clientIdRef.current;
      const curClient = s.clients.find((c) => c.id === cur);
      if (!cur || !curClient) {
        if (freshest) pickClient(freshest.id);
      } else if (age(curClient) > 120) {
        const alt = s.clients
          .filter((c) => c.id !== cur && c.browser === curClient.browser && age(c) < 30)
          .sort((a, b) => (b.last_seen ?? 0) - (a.last_seen ?? 0))[0];
        if (alt) {
          pickClient(alt.id);
          setErr("");
          setMsg(t("blink.switched", { b: alt.browser }));
        }
      }
    } catch { /* bridge backend unreachable — leave stale */ }
  }

  useEffect(() => {
    // Connected by default: the bridge auto-starts with the builder.
    // start() announces only fresh starts, so reopening is silent.
    void start();
    timer.current = setInterval(() => void refresh(), 2500);
    return () => { if (timer.current) clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const client = useMemo(() => status?.clients.find((c) => c.id === clientId) ?? null, [status, clientId]);
  const tabs = useMemo(() => client?.tabs ?? [], [client]);
  const staleSecs = useMemo(() => {
    if (!client?.last_seen) return null;
    return Math.max(0, Math.round(Date.now() / 1000 - client.last_seen));
  }, [client, status]);

  useEffect(() => {
    // Keep the tab picker valid when the client or its tabs change.
    if (!client) { setTabId(null); return; }
    if (tabId == null || !tabs.some((x) => x.tab_id === tabId)) {
      setTabId(tabs[0]?.tab_id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, tabs]);

  useEffect(() => {
    // Probe page readiness + Browser-AI availability for the selected target.
    let alive = true;
    setCaps(null);
    setProbed(false);
    if (!status?.running || !client) return;
    (async () => {
      try {
        const d = await api.bridgeRequest(client.id, "capabilities", {}, tabId ?? null, 15000);
        if (alive) { setCaps({ hasBrowserAI: !!(d?.hasBrowserAI), mainWorld: !!d?.mainWorld }); setProbed(true); }
      } catch { if (alive) { setCaps(null); setProbed(true); } }
    })();
    return () => { alive = false; };
  }, [status?.running, client, tabId]);

  async function start() {
    setErr(""); setMsg("");
    setBusy("start");
    try {
      saveBridgePort(port);
      const was = await api.bridgeStatus().catch(() => null);
      const p = await api.bridgeStart(port);
      setPort(p);
      const s = await api.bridgeStatus();
      setStatus(s);
      // Announce only fresh starts — reopening the builder stays silent.
      if (!was?.running) {
        if (!s.clients.length) { setMsg(t("blink.startedNoTabs")); idleMsgRef.current = true; }
        else setMsg(t("blink.started", { p }));
      }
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
      setEvalInfo({ count: r.count, kind: r.kind, skipped: (r as any).skippedRestricted });
      await highlightInBrowser(client.id, tabId, selector).catch(() => null);
      setMsg(t("blink.matches", { n: r.count }));
    } catch (e: any) { setErr(String(e?.message ?? e)); setEvalInfo(null); }
    finally { setBusy(""); }
  }

  async function clearHl() {
    if (!client) return;
    try { await api.bridgeRequest(client.id, "clear", {}, tabId ?? null, 10000); } catch { /* ignore */ }
  }

  /** Selecting a tab in the builder brings it forward in the browser too. */
  async function onPickTab(id: number | null) {
    setTabId(id);
    if (!client || id == null) return;
    try {
      await api.bridgeRequest(client.id, "activateTab", {}, id, 10000);
    } catch (e: any) {
      setErr(t("blink.activateFail", { e: String(e?.message ?? e) }));
    }
  }

  async function doPick() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setMsg(t("blink.picking")); setPick(null); setBusy("pick");
    try {
      const r = await pickElement(client.id, tabId);
      setPick(r);
      setPickName(suggestLocatorName(r.snapshot, namePrefix ?? ""));
      const s = r.snapshot;
      setDesc(`${s.tag}${s.text ? ` "${s.text.slice(0, 40)}"` : ""}${s.ariaLabel ? ` [${s.ariaLabel}]` : ""}${s.id ? ` #${s.id}` : ""}`.trim() || s.tag);
      setMsg(t("blink.picked"));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); setMsg((m) => (m === t("blink.picking") ? "" : m)); }
  }

  async function doPickMany() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setMsg(t("blink.pickingMany")); setPicks([]); setBusy("pickmany");
    try {
      const r = await pickMany(client.id, tabId);
      setPicks(r.picks);
      const names: Record<number, string> = {};
      r.picks.forEach((p, i) => { names[i] = suggestLocatorName(p.snapshot, namePrefix ?? ""); });
      setPickNames(names);
      setMsg(t("blink.pickedMany", { n: r.picks.length }));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); setMsg((m) => (m === t("blink.pickingMany") ? "" : m)); }
  }

  async function doInspect() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr("");
    try {
      await api.bridgeRequest(client.id, "inspect", { mode: "start" }, tabId ?? null, 15000);
      setMsg(t("blink.inspectOpen"));
    } catch (e: any) { setErr(String(e?.message ?? e)); }
  }

  async function doRecordStart() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setMsg(""); setBusy("rec");
    try {
      await startRecording(client.id, tabId);
      setRecActive(true);
      setRecEvents([]);
      setRecNames({});
      setMsg("● Recording — click/type in the page, then Stop");
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  async function doRecordStop() {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setBusy("rec");
    try {
      const evts = await stopRecording(client.id, tabId);
      setRecActive(false);
      setRecEvents(evts);
      setRecValid({});
      const names: Record<string, string> = {};
      evts.forEach((e, i) => {
        // Dedupe: reuse the existing locator name when the value already exists.
        const dup = (fileLocators ?? []).find((l) => l.value.trim() === e.selector.trim());
        names[i] = dup ? dup.name : suggestLocatorName(e.snapshot, namePrefix ?? "");
      });
      setRecNames(names);
      setMsg(evts.length ? `Recorded ${evts.length} step(s) — validating against the live page…` : "No steps recorded");
      // Live validation (best-effort, non-blocking): count matches per recorded selector.
      void (async () => {
        for (let i = 0; i < evts.length; i++) {
          try {
            const r = await evalInBrowser(client.id, tabId, evts[i].selector);
            setRecValid((m) => ({ ...m, [i]: r.count }));
          } catch { setRecValid((m) => ({ ...m, [i]: -1 })); }
        }
        setMsg(evts.length ? `Recorded ${evts.length} step(s) — review, rename, then Save locators` : "No steps recorded");
      })();
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  function recStepText(e: RecordedEvent, name: string): string {
    return recStepTextOf(e.kind, name, e.value);
  }

  function recBlock(): string {
    return recEvents.map((e, i) => recStepText(e, recNames[i] || `STEP_${i + 1}_LOCATOR`)).join("\n");
  }

  async function doRecordSaveAll() {
    if (!onQuickSave || !recEvents.length) return;
    setErr(""); setSaving("rec-all");
    let ok = 0, reused = 0;
    for (let i = 0; i < recEvents.length; i++) {
      const e = recEvents[i];
      const want = recNames[i] || suggestLocatorName(e.snapshot, namePrefix ?? "");
      const dup = (fileLocators ?? []).find((l) => l.value.trim() === e.selector.trim());
      if (dup) {
        // Reuse existing locator — keep the recorded name in sync so generation uses it.
        if (dup.name !== want) setRecNames((m) => ({ ...m, [i]: dup.name }));
        reused++;
        ok++;
        continue;
      }
      try {
        await onQuickSave(want, e.selector);
        ok++;
      } catch (e: any) { setErr(String(e?.message ?? e)); break; }
    }
    setMsg(reused ? `Saved ${ok}/${recEvents.length} locators (${reused} reused)` : `Saved ${ok}/${recEvents.length} locators`);
    setSaving("");
  }

  async function doRecordGenerate() {
    if (!recEvents.length || !projectRoot) { setErr(!projectRoot ? "Open a project first" : "Nothing recorded"); return; }
    setErr(""); setMsg(""); setSaving("rec-gen");
    try {
      // 1. Ensure locators exist (reuse exact-value matches, auto-suffix handled by onQuickSave).
      const locFor: string[] = [];
      if (onQuickSave) {
        for (let i = 0; i < recEvents.length; i++) {
          const e = recEvents[i];
          const dup = (fileLocators ?? []).find((l) => l.value.trim() === e.selector.trim());
          const want = recNames[i] || suggestLocatorName(e.snapshot, namePrefix ?? "") || (dup?.name ?? `STEP_${i + 1}`);
          if (dup) {
            if (dup.name !== want) setRecNames((m) => ({ ...m, [i]: dup.name }));
            locFor.push(dup.name);
            continue;
          }
          try { await onQuickSave(want, e.selector); }
          catch { /* already exists — keep going */ }
          locFor.push(want);
        }
      } else {
        for (let i = 0; i < recEvents.length; i++) locFor.push(recNames[i] || suggestLocatorName(recEvents[i].snapshot, namePrefix ?? ""));
      }
      const joinAbs = (rel: string) => {
        const clean = rel.trim().replace(/\\/g, "/").replace(/^\/+/, "");
        const base = projectRoot.replace(/\/$/, "");
        return `${base}/${clean}`;
      };
      const pageAbs = joinAbs(recPageFile || "POM/Keywords/UI/Pages/Shared/Recorded.resource");
      const modAbs = joinAbs(recModuleFile || "POM/Keywords/UI/Modules/Recorded.resource");
      const pageCalls: { name: string; args: string }[] = [];
      for (let i = 0; i < recEvents.length; i++) {
        const e = recEvents[i];
        const loc = locFor[i];
        const locVar = `\${${loc}}`;
        const label = titleOf(loc);
        let pageName: string;
        let pageArgs = "";
        let steps: { keyword: string; args: string }[];
        let callArgs = "";
        if (e.kind === "fill") {
          pageName = `Recorded Fill ${label}`;
          const safeVal = (e.value ?? "").replace(/\s+/g, " ").slice(0, 200);
          // Parametrized: caller can override, default is what was typed.
          pageArgs = `\${text}=${safeVal}`;
          steps = [{ keyword: "Generic Fill Input Field Element", args: `element_locator=${locVar}    text_to_fill=\${text}` }];
          callArgs = `text=${safeVal}`;
        } else if (e.kind === "select") {
          pageName = `Recorded Select ${label}`;
          const safeVal = (e.value ?? "").replace(/\s+/g, " ").slice(0, 200);
          pageArgs = `\${label}=${safeVal}`;
          steps = [{ keyword: "Select Options By", args: `${locVar}    label    \${label}` }];
          callArgs = `label=${safeVal}`;
        } else {
          pageName = `Recorded Click ${label}`;
          steps = [{ keyword: "Generic Click Element", args: `element_locator=${locVar}` }];
        }
        const block = await api.keywordBlock("UI/Pages", pageName, `Recorded from ${e.url} (${e.kind})`, pageArgs, steps, "");
        await api.upsertKeywordInFile(pageAbs, null, block);
        try {
          const stmts = await api.importsForBody(projectRoot, pageAbs, block);
          if (stmts.length) await api.applyImportStatements(pageAbs, stmts);
          if (e.kind === "select") {
            try { await api.applyImportStatements(pageAbs, ["Library    Browser"]); } catch {}
          }
        } catch {}
        pageCalls.push({ name: pageName, args: callArgs });
      }
      const modName = recModuleName.trim() || "Recorded Flow";
      const modBlock = await api.keywordBlock("UI/Modules", modName, `Recorded flow (${recEvents.length} steps)`, "",
        pageCalls.map((p) => ({ keyword: p.name, args: p.args })), "");
      await api.upsertKeywordInFile(modAbs, null, modBlock);
      try {
        const stmts = await api.importsForBody(projectRoot, modAbs, modBlock);
        if (stmts.length) await api.applyImportStatements(modAbs, stmts);
      } catch {}
      setMsg(`Generated ${pageCalls.length} Page keyword(s) in ${recPageFile} + Module "${modName}" in ${recModuleFile}`);
      try { onOpenFile?.(pageAbs); } catch {}
      try { setTimeout(() => { try { onOpenFile?.(modAbs); } catch {} }, 250); } catch {}
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setSaving(""); }
  }

  async function testFile(onlyFailed = false) {
    if (!client) { setErr(t("blink.noClient")); return; }
    const all = (fileLocators ?? []).filter((l) => l.value.trim()).slice(0, 30);
    const prev = fileTest ?? [];
    const locs = onlyFailed && prev.length
      ? all.filter((l) => { const r = prev.find((f) => f.name === l.name); return r && r.count !== 1 && r.count !== -2; })
      : all;
    if (!locs.length) {
      if (onlyFailed) setMsg(t("blink.noFailures"));
      else setErr(t("blink.emptySelector"));
      return;
    }
    setErr(""); setMsg("");
    if (!onlyFailed) setFileTest([]);
    setBusy("testfile");
    const out: { name: string; value: string; count: number; kind: string }[] = onlyFailed ? [...prev] : [];
    const upsert = (e: { name: string; value: string; count: number; kind: string }) => {
      const i = out.findIndex((o) => o.name === e.name);
      if (i >= 0) out[i] = e; else out.push(e);
      setFileTest([...out]);
    };
    for (let i = 0; i < locs.length; i++) {
      setMsg(t("blink.testing", { a: i + 1, b: locs.length }));
      if (isDynamicTemplate(locs[i].value)) {
        upsert({ name: locs[i].name, value: locs[i].value, count: -2, kind: "dyn" });
        continue;
      }
      try {
        const r = await evalInBrowser(client.id, tabId, locs[i].value);
        upsert({ name: locs[i].name, value: locs[i].value, count: r.count, kind: r.kind });
      } catch {
        upsert({ name: locs[i].name, value: locs[i].value, count: -1, kind: "" });
      }
    }
    setMsg(t("blink.testedFile", { n: out.length, ok: out.filter((o) => o.count === 1).length }));
    setBusy("");
  }

  /** Names in this file whose tokens strongly overlap the description —
   *  offered as reuse candidates before spending AI calls. */
  const similarExisting = useMemo(() => {
    const words = desc.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const locs = fileLocators ?? [];
    if (!words.length || !locs.length) return [] as { name: string; value: string; score: number }[];
    return locs
      .map((l) => {
        const tokens = l.name.toLowerCase().split("_");
        const shared = words.filter((w) => tokens.some((tk) => tk === w || (tk.length > 4 && (tk.includes(w) || w.includes(tk)))));
        return { name: l.name, value: l.value, score: shared.length };
      })
      .filter((s) => s.score >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [desc, fileLocators]);

  async function testExistingValue(value: string) {
    if (!client) { setErr(t("blink.noClient")); return; }
    setErr(""); setMsg(""); setBusy("testone");
    try {
      const r = await evalInBrowser(client.id, tabId, value);
      setEvalInfo({ count: r.count, kind: r.kind, skipped: (r as any).skippedRestricted });
      await highlightInBrowser(client.id, tabId, value).catch(() => null);
      setMsg(t("blink.matches", { n: r.count }));
    } catch (e: any) { setErr(String(e?.message ?? e)); setEvalInfo(null); }
    finally { setBusy(""); }
  }

  async function doSuggest() {
    if (!client) { setErr(t("blink.noClient")); return; }
    if (!selector.trim() && !pick) { setErr(t("blink.emptySelector")); return; }
    setErr(""); setBusy("suggest");
    try {
      if (pick) {
        setAlts({ xpath: pick.xpath, css: pick.css });
        setMsg(t("blink.altsFromPick"));
      } else {
        const a = await suggestAlternatives(client.id, tabId, selector);
        setAlts(a);
        setMsg(!a.xpath.length && !a.css.length ? t("blink.noAlts") : t("blink.altsOk"));
      }
    } catch (e: any) { setErr(String(e?.message ?? e)); }
    finally { setBusy(""); }
  }

  function copy(text: string) {
    try { void navigator.clipboard.writeText(text); setMsg(t("blink.copied")); }
    catch { setErr(text); }
  }

  async function generate() {
    if (!client) { setErr(t("blink.noClient")); return; }
    if (!desc.trim()) { setErr(t("blink.needDesc")); return; }
    setErr(""); setMsg(""); setGen(null); setBusy("gen");
    try {
      if (aiSource === "browser") {
        if (caps && !caps.hasBrowserAI) throw new Error(t("blink.noBrowserAI"));
        setMsg(t("blink.genBrowser"));
        const r = await generateViaBrowserAI({ clientId: client.id, tabId, description: desc.trim(), scope: scope || "body", eventType: eventType || null, format });
        setGen(r);
        setGenName(suggestLocatorName({ tag: "", text: desc.trim() }, namePrefix ?? ""));
        setMsg(r.mainWorld ? t("blink.genOkMain") : t("blink.genOk"));
      } else {
        const r = await generateViaEasyAI({
          settings, sessionKey, clientId: client.id, tabId,
          description: desc.trim(), scope: scope || "body", eventType: eventType || null, format,
          onStep: (m) => setMsg(m),
        });
        setGen(r);
        setGenName(suggestLocatorName({ tag: "", text: desc.trim() }, namePrefix ?? ""));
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
  const dot = !running ? "var(--faint)" : !clientCount ? "var(--yellow)" : "var(--green)";

  return (
    <div className="kwbuilder-section">
      <h4 onClick={() => setOpen((o) => !o)} style={{ cursor: "pointer" }}>
        <span style={{ color: "var(--accent)", width: 14 }}>{open ? "▾" : "▸"}</span>{" "}
        <span dir="ltr" style={{
          display: "inline-block", width: 9, height: 9, borderRadius: "50%",
          background: dot, boxShadow: `0 0 7px ${dot}`,
        }} />{" "}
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
            <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4, display: "flex", alignItems: "center", gap: 5 }}><AlertTriangle size={12} style={{ flexShrink: 0 }} /> {t("blink.noTabs")}</div>
          )}
          {running && !!clientCount && (
            <>
              <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("blink.browser")}
                <select value={clientId} onChange={(e) => pickClient(e.target.value)} dir="ltr"
                  style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }}>
                  {status!.clients.map((c) => {
                    const ageS = Math.max(0, Math.round(Date.now() / 1000 - (c.last_seen ?? 0)));
                    const ageTxt = ageS < 10 ? t("blink.live") : t("blink.signal", { n: ageS });
                    return (
                      <option key={c.id} value={c.id}>
                        {c.browser} · {c.title ? c.title.slice(0, 34) : c.url.slice(0, 34) || c.id} ({c.tabs.length} tab{c.tabs.length === 1 ? "" : "s"}) · {ageTxt}
                      </option>
                    );
                  })}
                </select>
              </label>
              {!!tabs.length && (
                <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("blink.tab")}
                  <select value={tabId ?? ""} onChange={(e) => void onPickTab(e.target.value === "" ? null : Number(e.target.value))} dir="ltr"
                    style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }}>
                    <option value="">{t("blink.activeTab")}</option>
                    {tabs.map((x, i) => (
                      <option key={`${x.tab_id}-${i}`} value={x.tab_id ?? ""}>
                        {((x.tab_id != null && x.tab_id === client?.active_tab ? `${t("blink.viewing")} ` : "") + (x.title || x.url || `tab ${x.tab_id}`)).slice(0, 64)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div style={{
                marginTop: 6, padding: "6px 8px", border: "1px solid var(--border)",
                borderRadius: "var(--radius)", background: "var(--panel2)", fontSize: 11,
              }}>
                <div dir="ltr" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: caps ? "var(--green)" : probed ? "var(--red)" : "var(--yellow)" }}>
                    {caps ? "●" : probed ? "○" : "◌"}
                  </span>
                  <span className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={client?.url}>
                    {(tabId == null && client?.active_tab != null ? `${t("blink.viewing")} ` : "") + (client ? `${client.browser} · ${client.url || "…"}` : "…")}
                  </span>
                </div>
                <div className="muted" style={{ marginTop: 2 }} dir="ltr">
                  {caps ? t("blink.pageOk") : probed ? t("blink.pageFail") : t("blink.probing")}
                  {caps && <span> · {caps.hasBrowserAI ? t("blink.aiYes") : t("blink.aiNo")}{caps.mainWorld ? t("blink.aiMain") : ""}</span>}
                  {staleSecs != null && <span> · {staleSecs < 10 ? t("blink.live") : t("blink.signal", { n: staleSecs })}</span>}
                </div>
                {staleSecs != null && staleSecs > 120 && (
                  <div style={{ color: "var(--yellow)", marginTop: 2, display: "flex", alignItems: "center", gap: 5 }}><AlertTriangle size={12} style={{ flexShrink: 0 }} /> {t("blink.stale", { n: staleSecs })}</div>
                )}
              </div>
            </>
          )}

          {/* test current selector + picker */}
          <div className="row wrap" style={{ marginTop: 8 }}>
            <button onClick={() => void testCurrent()} disabled={busy === "test" || !running || !client}>
              {busy === "test" ? "…" : t("blink.test")}
            </button>
            <button onClick={() => void doPick()} disabled={busy === "pick" || busy === "pickmany" || !running || !client} title={t("blink.pickHint")}>
              {busy === "pick" ? t("blink.picking") : `⌖ ${t("blink.pick")}`}
            </button>
            <button onClick={() => void doPickMany()} disabled={busy === "pick" || busy === "pickmany" || !running || !client} title={t("blink.pickManyHint")}>
              {busy === "pickmany" ? t("blink.picking") : `⌖⌖ ${t("blink.pickMany")}`}
            </button>
            <button onClick={() => void doInspect()} disabled={!running || !client} title={t("blink.inspectHint")}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Expand size={13} /> {t("blink.inspect")}</span>
            </button>
            {(busy === "pick" || busy === "pickmany") && (
              <button onClick={() => { if (client) void cancelPick(client.id, tabId); setBusy(""); setMsg(""); }} title={t("blink.cancelPick")}><X size={13} /></button>
            )}
            <button onClick={() => void clearHl()} disabled={!running || !client} title={t("blink.clearHl")}>⌧</button>
            {evalInfo && (
              <span className="muted" dir="ltr" style={{ fontSize: 11 }}>
                {evalInfo.kind}: {evalInfo.count} {evalInfo.count === 1 ? "✓" : ""}
                {evalInfo.skipped ? ` (${evalInfo.skipped}↷)` : ""}
              </span>
            )}
          </div>
          {!!fileLocators?.length && (
            <div className="row wrap" style={{ marginTop: 6 }}>
              <button onClick={() => void testFile(false)} disabled={busy === "testfile" || !running || !client} title={t("blink.testFileHint")}>
                {busy === "testfile" ? "…" : t("blink.testFile", { n: Math.min(fileLocators.filter((l) => l.value.trim()).length, 30) })}
              </button>
              {!!fileTest?.length && busy !== "testfile" && fileTest.some((f) => f.count !== 1 && f.count !== -2) && (
                <button onClick={() => void testFile(true)} disabled={!running || !client} title={t("blink.retestHint")}>
                  {t("blink.retestFailures", { n: fileTest.filter((f) => f.count !== 1 && f.count !== -2).length })}
                </button>
              )}
              {!!fileTest?.length && busy !== "testfile" && (
                <button onClick={copyReport} title={t("blink.copyReportHint")}>{t("blink.copyReport")}</button>
              )}
              {!!fileTest?.length && busy !== "testfile" && fileTest.some((f) => f.count !== 1 && f.count !== -2) && (
                <button onClick={copyFailures} title={t("blink.copyFailuresHint")}>{t("blink.copyFailures")}</button>
              )}
              {!!fileTest?.length && busy !== "testfile" && projectRoot && (
                <button onClick={() => void saveReport()} disabled={!!saving} title={t("blink.saveReportHint")}>
                  {saving === "report" ? "…" : t("blink.saveReport")}
                </button>
              )}
              {!!fileTest?.length && (
                <span className="muted" dir="ltr" style={{ fontSize: 11 }}>
                  ✓ {fileTest.filter((f) => f.count === 1).length}/{fileTest.length}
                </span>
              )}
            </div>
          )}
          {pick && (() => {
            const best = pick.xpath[0] ? { loc: pick.xpath[0], f: "xpath" as const } : pick.css[0] ? { loc: pick.css[0], f: "css" as const } : null;
            const dup = best ? dupNameFor(best.loc) : null;
            const alts = [...pick.xpath.slice(0, 3).map((x) => ({ loc: x, f: "xpath" as const })), ...pick.css.slice(0, 3).map((c) => ({ loc: c, f: "css" as const }))];
            return (
              <>
                <div className="muted" dir="ltr" style={{ fontSize: 11, marginTop: 4 }}>
                  ⌖ <code>{pick.snapshot.tag}{pick.snapshot.id ? `#${pick.snapshot.id}` : ""}{pick.snapshot.text ? ` “${pick.snapshot.text.slice(0, 40)}”` : ""}</code>
                  {pick.snapshot.frame !== "top" && <span> · {pick.snapshot.frame}</span>}
                </div>
                {!!alts.length && (
                  <div style={{ fontSize: 11, marginTop: 2 }} dir="ltr">
                    {alts.map((a) => (
                      <div key={`${a.f}-${a.loc}`} className="row" style={{ marginTop: 2 }}>
                        <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={a.loc}>{a.loc}</code>
                        <button onClick={() => onUse(a.loc, a.f)} title={t("blink.useHint")}>⇥</button>
                      </div>
                    ))}
                  </div>
                )}
                {best && (
                  <div className="row wrap" style={{ marginTop: 4 }}>
                    <button onClick={() => onUse(best.loc, best.f)} title={t("blink.useHint")}>{t("blink.use")}</button>
                    {onQuickSave && (
                      <>
                        <input value={pickName} onChange={(e) => setPickName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                          placeholder={t("blink.namePh")} dir="ltr" style={{ flex: 1, minWidth: 120, fontFamily: "var(--mono)", fontSize: 12 }} />
                        <button onClick={() => void quickSaveIt("pick", pickName || suggestLocatorName(pick.snapshot, namePrefix ?? ""), best.loc)}
                          disabled={!!saving} title={t("blink.saveHint")}>
                          {saving === "pick" ? "…" : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><HardDriveDownload size={13} /> {t("blink.save")}</span>}
                        </button>
                      </>
                    )}
                  </div>
                )}
                {dup && <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 2 }}>⚠ {t("blink.dupNote", { n: dup })}</div>}
              </>
            );
          })()}
          {!!picks.length && (
            <div style={{ fontSize: 11, marginTop: 4, maxHeight: 150, overflowY: "auto" }} dir="ltr">
              <div className="muted row" style={{ marginTop: 0 }}>
                <span style={{ flex: 1 }}>{t("blink.picksTitle", { n: picks.length })}</span>
                {onQuickSave && (
                  <button onClick={() => void doSaveAll()} disabled={!!saving} title={t("blink.saveAllHint")}>
                    {saving === "all" ? "…" : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><HardDriveDownload size={13} /> {t("blink.saveAll")}</span>}
                  </button>
                )}
              </div>
              {picks.map((p, i) => {
                const best = p.xpath[0] ? { loc: p.xpath[0], f: "xpath" as const } : p.css[0] ? { loc: p.css[0], f: "css" as const } : null;
                return (
                  <div key={i} style={{ marginTop: 4, padding: "4px 6px", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
                    <div className="row" style={{ marginTop: 0 }}>
                      <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                        title={`${p.snapshot.tag}${p.snapshot.text ? ` “${p.snapshot.text}”` : ""}`}>
                        {i + 1}. {p.snapshot.tag}{p.snapshot.id ? `#${p.snapshot.id}` : ""}{p.snapshot.text ? ` “${p.snapshot.text.slice(0, 30)}”` : ""}
                      </code>
                      {best && <button onClick={() => onUse(best.loc, best.f)} title={t("blink.useHint")}>⇥</button>}
                    </div>
                    {best && onQuickSave && (
                      <div className="row" style={{ marginTop: 4 }}>
                        <input value={pickNames[i] ?? ""} onChange={(e) => setPickNames((m) => ({ ...m, [i]: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "") }))}
                          placeholder={t("blink.namePh")} dir="ltr" style={{ flex: 1, minWidth: 100, fontFamily: "var(--mono)", fontSize: 11 }} />
                        <button onClick={() => void quickSaveIt(`pick-${i}`, pickNames[i] || suggestLocatorName(p.snapshot, namePrefix ?? ""), best.loc)}
                          disabled={!!saving} title={t("blink.saveHint")}>
                          {saving === `pick-${i}` ? "…" : <HardDriveDownload size={13} />}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {!!fileTest?.length && (
            <div style={{ fontSize: 11, marginTop: 4, maxHeight: 150, overflowY: "auto" }}>
              {fileTest.map((f) => {
                const dups = dupOthers(f.value, f.name);
                const dupShort = dups.slice(0, 2).join(", ") + (dups.length > 2 ? "…" : "");
                return (
                <div key={f.name} className="row" style={{ marginTop: 2 }} dir="ltr">
                  <span style={{
                    color: f.count === 1 ? "var(--green)" : f.count === -2 ? "var(--muted)" : f.count === 0 ? "var(--red)" : f.count < 0 ? "var(--red)" : "var(--yellow)",
                    minWidth: 34, textAlign: "right", fontFamily: "var(--mono)",
                  }} title={f.count === -2 ? t("blink.dynHint") : undefined}>
                    {f.count === -2 ? "DYN" : f.count < 0 ? "ERR" : `${f.count}×`}
                  </span>
                  <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: f.count > 1 ? "pointer" : "default" }}
                    title={`${f.name}\n${f.value}`}
                    onClick={() => { if (client && f.count > 1) void highlightInBrowser(client.id, tabId, f.value).catch(() => null); }}>
                    {f.name}
                  </code>
                  {dups.length > 0 && (
                    <span style={{ color: "var(--yellow)", fontSize: 10, whiteSpace: "nowrap" }}
                      title={t("blink.dupOf", { n: dups.join(", ") })}>
                      ⚠ {t("blink.dupOf", { n: dupShort })}
                    </span>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* recorder: click/type journal -> RF steps */}
          <div style={{ borderTop: "1px solid var(--border)", marginTop: 8, paddingTop: 8 }}>
            <div className="row wrap" style={{ alignItems: "center" }}>
              <span style={{ fontSize: 12 }}>● Rec</span>
              {!recActive ? (
                <button onClick={() => void doRecordStart()} disabled={busy === "rec" || !running || !client} title="Record clicks + fills in the page (Esc stops in-page)">
                  {busy === "rec" ? "…" : "Start recording"}
                </button>
              ) : (
                <button className="primary" onClick={() => void doRecordStop()} disabled={busy === "rec"} title="Stop and load the recorded steps">
                  {busy === "rec" ? "…" : `Stop (${recEvents.length || "…"})`}
                </button>
              )}
              {!!recEvents.length && !recActive && (
                <>
                  <button onClick={() => { setRecEvents([]); setRecNames({}); }} title="Clear">Clear</button>
                  {onQuickSave && (
                    <button onClick={() => void doRecordSaveAll()} disabled={!!saving} title="Save every recorded locator to the target file">
                      {saving === "rec-all" ? "…" : "Save locators"}
                    </button>
                  )}
                  <button
                    onClick={() => { try { void navigator.clipboard.writeText(recBlock()); setMsg("Steps copied — paste into a Page/Module keyword"); } catch {} }}
                    title="Copy RF steps"
                  >
                    Copy steps
                  </button>
                </>
              )}
            </div>
            {!!recEvents.length && (
              <div style={{ fontSize: 11, marginTop: 4, maxHeight: 160, overflowY: "auto" }} dir="ltr">
                {recEvents.map((e, i) => {
                  const v = recValid[i];
                  const badge = v == null ? "…" : v === 1 ? "✓" : v === 0 ? "0×" : v === -1 ? "ERR" : `${v}×`;
                  const badgeColor = v == null ? "var(--muted)" : v === 1 ? "var(--green)" : "var(--red)";
                  const dup = (fileLocators ?? []).find((l) => l.value.trim() === e.selector.trim());
                  return (
                  <div key={i} style={{ marginTop: 4, padding: "4px 6px", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
                    <div className="row" style={{ marginTop: 0 }}>
                      <span className="muted" style={{ minWidth: 18 }}>{i + 1}.</span>
                      <span title={v == null ? "Validating…" : v === 1 ? "Unique match — good to save" : "Not unique — pick may need review"} style={{ color: badgeColor, minWidth: 26, fontFamily: "var(--mono)" }}>{badge}</span>
                      <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={e.selector}>
                        {e.kind} · {e.snapshot.tag}{e.snapshot.text ? ` “${e.snapshot.text.slice(0, 28)}”` : ""} · {e.selector.slice(0, 80)}
                      </code>
                      <button onClick={() => { setRecEvents((ev) => ev.filter((_, j) => j !== i)); }} title="Remove">✕</button>
                    </div>
                    {dup && <div style={{ fontSize: 10, color: "var(--yellow)" }}>⚠ reuses {dup.name}</div>}
                    <div className="row" style={{ marginTop: 4 }}>
                      <input value={recNames[i] ?? ""} onChange={(ev) => setRecNames((m) => ({ ...m, [i]: ev.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "") }))}
                        placeholder="NAME" dir="ltr" style={{ flex: 1, minWidth: 100, fontFamily: "var(--mono)", fontSize: 11 }} />
                      <code className="muted" style={{ fontSize: 10, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={recStepText(e, recNames[i] || `STEP_${i + 1}`)}>
                        {recStepText(e, recNames[i] || `STEP_${i + 1}`).slice(0, 80)}
                      </code>
                    </div>
                  </div>
                  );
                })}
                <pre className="log" dir="ltr" style={{ maxHeight: 80, marginTop: 4 }}>{recBlock()}</pre>
                {!!projectRoot && (
                  <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                    <input value={recPageFile} onChange={(e) => setRecPageFile(e.target.value)} placeholder="POM/Keywords/UI/Pages/Shared/Recorded.resource"
                      dir="ltr" title="Page file (project-relative)" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 11 }} />
                    <div className="row" style={{ marginTop: 0 }}>
                      <input value={recModuleFile} onChange={(e) => setRecModuleFile(e.target.value)} placeholder="POM/Keywords/UI/Modules/Recorded.resource"
                        dir="ltr" title="Module file (project-relative)" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 11 }} />
                      <input value={recModuleName} onChange={(e) => setRecModuleName(e.target.value)} placeholder="Recorded Flow"
                        dir="ltr" title="Module keyword name" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 11 }} />
                    </div>
                    <div className="row" style={{ marginTop: 0 }}>
                      <button className="primary" onClick={() => void doRecordGenerate()} disabled={!!saving || !recEvents.length} title="Create one Page keyword per step + one Module flow keyword (auto-imports)">
                        {saving === "rec-gen" ? "…" : "Generate Page + Module"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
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
              <span className="spacer" />
              <button className={format === "xpath" ? "active" : ""} onClick={() => setFormat("xpath")} title="XPath 1.0">XPath</button>
              <button className={format === "css" ? "active" : ""} onClick={() => setFormat("css")} title="CSS">CSS</button>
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
            {!!similarExisting.length && (
              <div style={{ fontSize: 11, marginTop: 4 }} dir="ltr">
                <span className="muted" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Lightbulb size={12} /> {t("blink.similar")} </span>
                {similarExisting.map((s, i) => (
                  <span key={s.name}>
                    {i > 0 && <span className="muted"> · </span>}
                    <code style={{ cursor: "pointer", textDecoration: "underline" }}
                      onClick={() => void testExistingValue(s.value)}
                      title={`${t("blink.test")} ${s.value.slice(0, 100)}`}>
                      {s.name}
                    </code>
                  </span>
                ))}
              </div>
            )}
            <div className="row wrap" style={{ marginTop: 6 }}>
              <button className="primary" onClick={() => void generate()} disabled={busy === "gen" || !running || !client || !desc.trim()}>
                {busy === "gen" ? t("blink.genBusy") : t("blink.generate", { f: format.toUpperCase() })}
              </button>
              <button onClick={() => void doSuggest()} disabled={busy === "suggest" || !running || !client} title={t("blink.suggestHint")}>
                {busy === "suggest" ? "…" : t("blink.suggest")}
              </button>
            </div>
            {gen && (
              <div className="muted" dir="ltr" style={{ fontSize: 11, marginTop: 4 }} title={gen.locator}>
                ✓ <code>{gen.locator.slice(0, 160)}</code>
                {(() => { const d = dupNameFor(gen.locator); return d ? <div style={{ color: "var(--yellow)", marginTop: 2, display: "flex", alignItems: "center", gap: 5 }}><AlertTriangle size={12} style={{ flexShrink: 0 }} /> {t("blink.dupNote", { n: d })}</div> : null; })()}
                <div className="row wrap" style={{ marginTop: 4 }}>
                  <button onClick={() => onUse(gen.locator, gen.format)} title={t("blink.useHint")}>{t("blink.use")}</button>
                  <button onClick={() => copy(gen.locator)} title={t("blink.copyHint")}>{t("blink.copy")}</button>
                </div>
                {onQuickSave && (
                  <div className="row wrap" style={{ marginTop: 4 }}>
                    <input value={genName} onChange={(e) => setGenName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))}
                      placeholder={t("blink.namePh")} dir="ltr" style={{ flex: 1, minWidth: 120, fontFamily: "var(--mono)", fontSize: 12 }} />
                    <button onClick={() => void quickSaveIt("gen", genName, gen.locator)}
                      disabled={!!saving} title={t("blink.saveHint")}>
                      {saving === "gen" ? "…" : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><HardDriveDownload size={13} /> {t("blink.save")}</span>}
                    </button>
                  </div>
                )}
                {gen.reason && <div style={{ whiteSpace: "normal" }}>{gen.reason.slice(0, 220)}</div>}
              </div>
            )}
            {alts && !!(alts.xpath.length || alts.css.length) && (
              <div style={{ fontSize: 11, marginTop: 4 }} dir="ltr">
                <div className="muted">{t("blink.altsTitle")}</div>
                {alts.xpath.map((x) => (
                  <div key={`x-${x}`} className="row" style={{ marginTop: 2 }}>
                    <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x}>{x}</code>
                    <button onClick={() => onUse(x, "xpath")} title={t("blink.useHint")}>⇥</button>
                  </div>
                ))}
                {alts.css.map((c) => (
                  <div key={`c-${c}`} className="row" style={{ marginTop: 2 }}>
                    <code className="muted" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={c}>{c}</code>
                    <button onClick={() => onUse(c, "css")} title={t("blink.useHint")}>⇥</button>
                  </div>
                ))}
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
