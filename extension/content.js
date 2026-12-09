/* EasyRF Locator Bridge — page worker.
 *
 * Runs in two modes from this single file:
 *  - ISOLATED (content_scripts): full DOM work + chrome.runtime messaging.
 *  - MAIN (injected via chrome.scripting.executeScript {world:'MAIN'} by
 *    background.js as a fallback): exposes window.__easyrfMainGenerate /
 *    window.__easyrfMainCaps so Browser built-in AI (LanguageModel) works
 *    even when it is invisible from the isolated context.
 *
 * All DOM work is same-origin-frame aware: top document + every
 * scriptable iframe is searched; cross-origin frames are counted and
 * reported (they cannot be scripted by any extension).
 */
(() => {
  const NATIVE_OR_ROLE =
    "button, a, input, textarea, select, label, [role='button'], [role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='combobox'], [role='textbox'], [role='link'], [role='tab'], [role='option'], [role='switch'], [aria-haspopup], [contenteditable='true']";
  const ALL_TAGS = `${NATIVE_OR_ROLE}, div, span, li, h1, h2, h3, h4, p`;

  const HAS_MSG = typeof chrome !== "undefined" && !!(chrome && chrome.runtime && chrome.runtime.onMessage);
  if (HAS_MSG && window.__easyrfBridgeContent) return;
  if (!HAS_MSG && window.__easyrfMainGenerate) return;

  // Accent pushed from the app (Settings → Appearance). Defaults match midnight.
  let pageAccent = "#6b9bff";
  let pageLang = "en";
  const PAGE_STR = {
    en: {
      picking: "EasyRF picker: click any element · Esc cancels",
      pickingMany: (n) => `EasyRF picker: ${n} picked · click more, Esc done`,
      matches: (n, extra) => `EasyRF: ${n} match${n === 1 ? "" : "es"}${extra || ""}`,
      skipped: (n) => ` (${n} restricted frame${n === 1 ? "" : "s"} skipped)`
    },
    ar: {
      picking: "منتقي EasyRF: انقر أي عنصر · Esc للإلغاء",
      pickingMany: (n) => `منتقي EasyRF: تم التقاط ${n} · انقر المزيد، Esc للإنهاء`,
      matches: (n, extra) => `EasyRF: ${n} تطابق${extra || ""}`,
      skipped: (n) => ` (تم تخطي ${n} من الأطر المقيدة)`
    }
  };
  function pt(key, arg, arg2) {
    const d = PAGE_STR[pageLang] || PAGE_STR.en;
    const v = d[key];
    return typeof v === "function" ? v(arg, arg2) : v;
  }
  function applyTheme(t) {
    const a = t && t.vars && t.vars["--accent"];
    if (typeof a === "string" && a.trim()) pageAccent = a.trim();
    if (t && (t.lang === "ar" || t.lang === "en")) pageLang = t.lang;
  }

  /* ---------- frame + shadow traversal ----------
   *  Top document + every scriptable same-origin iframe + every OPEN shadow
   *  root inside those. Cross-origin frames are counted, not entered. */

  function eachContext() {
    const ctxs = [];
    let skipped = 0;
    const visitRoot = (root, win, path) => {
      ctxs.push({ root, win, path });
      let els = null;
      try {
        els = root.querySelectorAll("*");
      } catch {
        return;
      }
      for (const el of els) {
        let sh = null;
        try {
          sh = el.shadowRoot;
        } catch {
          skipped++;
          continue;
        }
        if (sh) {
          try {
            visitRoot(sh, win, `${path}#shadow`);
          } catch {
            skipped++;
          }
        }
      }
    };
    const visitWin = (win, path) => {
      let doc = null;
      try {
        doc = win.document;
      } catch {
        skipped++;
        return;
      }
      if (!doc) return;
      visitRoot(doc, win, path);
      let n = 0;
      try {
        n = win.frames.length;
      } catch {
        skipped++;
        return;
      }
      for (let i = 0; i < n; i++) {
        try {
          visitWin(win.frames[i], `${path}/f${i}`);
        } catch {
          skipped++;
        }
      }
    };
    try {
      visitWin(window, "top");
    } catch {
      skipped++;
    }
    return { ctxs, skipped };
  }

  /* ---------- candidate collection ---------- */

  function getListenerDetails(el, win, eventType = "click") {
    const ev = (eventType || "click").toLowerCase();
    let directListeners = [];
    if (typeof getEventListeners === "function") {
      try {
        const map = getEventListeners(el);
        directListeners = Array.isArray(map[ev]) ? map[ev] : [];
      } catch {}
    }
    const style = win.getComputedStyle(el);
    const isNativeOrRole = (() => {
      try {
        return el.matches(NATIVE_OR_ROLE);
      } catch {
        return false;
      }
    })();
    const hasInline = typeof el[`on${ev}`] === "function" || el.hasAttribute(`on${ev}`);
    const hasTabIndex = el.hasAttribute("tabindex") && el.getAttribute("tabindex") !== "-1";
    const hasPointerCursor = style.cursor === "pointer";
    let hasInteractiveChild = false;
    try {
      hasInteractiveChild = Boolean(el.querySelector(NATIVE_OR_ROLE));
    } catch {}
    return {
      event: ev,
      listenerCount: directListeners.length,
      hasDirectListener: directListeners.length > 0,
      hasInline,
      isNativeOrRole,
      hasTabIndex,
      hasPointerCursor,
      hasInteractiveChild,
      isInteractive:
        directListeners.length > 0 ||
        hasInline ||
        isNativeOrRole ||
        hasTabIndex ||
        (ev === "click" && hasPointerCursor)
    };
  }

  function collectInRoot(root, win, scopeSelector, eventType, maxItems, seen, out, framePath) {
    let scopes = null;
    if (scopeSelector && scopeSelector !== "body") {
      try {
        scopes = Array.from(root.querySelectorAll(scopeSelector));
      } catch {
        return;
      }
    } else {
      // Document → body; ShadowRoot/Element → itself.
      scopes = [root.querySelector ? (root.body || root) : root];
    }
    for (const scope of scopes) {
      if (!scope || out.length >= maxItems) return;
      let els;
      try {
        els = scope.querySelectorAll(ALL_TAGS);
      } catch {
        continue;
      }
      for (const el of els) {
        if (out.length >= maxItems || seen.has(el)) continue;
        const rect = el.getBoundingClientRect();
        let style;
        try {
          style = win.getComputedStyle(el);
        } catch {
          continue;
        }
        if (rect.width <= 0 || rect.height <= 0 || style.visibility === "hidden" || style.display === "none" || el.type === "hidden") continue;
        const isControl = (() => {
          try {
            return el.matches(NATIVE_OR_ROLE);
          } catch {
            return false;
          }
        })();
        if (!isControl) {
          const interactiveParent = el.parentElement?.closest?.(NATIVE_OR_ROLE);
          if (interactiveParent && root.contains(interactiveParent)) continue;
        }
        const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
        const info = getListenerDetails(el, win, eventType || "click");
        const isCompactText = text.length > 0 && text.length <= 50 && el.children.length <= 3;
        if (!isControl && !info.isInteractive && !isCompactText) continue;
        if (eventType && !info.isInteractive) continue;
        seen.add(el);
        const _id = el.id || null;
        out.push({
          tag: el.tagName.toLowerCase(),
          text: text || null,
          id: _id,
          unstableId: !!_id && looksDynamic(_id),
          name: el.getAttribute("name"),
          type: el.getAttribute("type"),
          role: el.getAttribute("role"),
          ariaLabel: el.getAttribute("aria-label"),
          ariaHaspopup: el.getAttribute("aria-haspopup"),
          placeholder: el.getAttribute("placeholder"),
          testId: el.getAttribute("data-testid") || el.getAttribute("data-test") || el.getAttribute("data-qa") || null,
          listeners: info.listenerCount,
          pointer: info.hasPointerCursor,
          frame: framePath
        });
      }
    }
  }

  function collectSmartCandidates(scopeSelector = "body", eventType = null, maxItems = 45) {
    const { ctxs, skipped } = eachContext();
    const seen = new Set();
    const out = [];
    for (const { root, win, path } of ctxs) {
      if (out.length >= maxItems) break;
      collectInRoot(root, win, scopeSelector, eventType, maxItems, seen, out, path);
    }
    return { candidates: out, frames: ctxs.length, skippedRestricted: skipped };
  }

  /* ---------- evaluation (global across frames + shadow roots) ---------- */

  function evalInCtx(ctx, kind, expression) {
    const { root } = ctx;
    if (kind === "css") {
      if (typeof expression !== "string" || !expression.trim()) throw new Error("CSS selector is empty.");
      return Array.from(root.querySelectorAll(expression));
    }
    if (typeof expression !== "string" || !expression.trim()) throw new Error("XPath expression is empty.");
    const owner = root.ownerDocument || root;
    const snap = owner.evaluate(expression, root, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    return Array.from({ length: snap.snapshotLength }, (_, i) => snap.snapshotItem(i));
  }

  function countGlobal(kind, expression) {
    const { ctxs, skipped } = eachContext();
    let total = 0;
    const sample = [];
    for (const { root, path } of ctxs) {
      let els = [];
      try {
        els = evalInCtx({ root }, kind, expression);
      } catch (e) {
        throw e; // syntax errors surface from the top frame first
      }
      total += els.length;
      for (const el of els.slice(0, Math.max(0, 5 - sample.length))) sample.push(describeEl(el, path));
    }
    return { kind, count: total, sample, frames: ctxs.length, skippedRestricted: skipped };
  }

  function firstMatchGlobal(kind, expression) {
    const { ctxs } = eachContext();
    for (const { root, win, path } of ctxs) {
      let els = [];
      try {
        els = evalInCtx({ root }, kind, expression);
      } catch {
        continue;
      }
      if (els.length) return { el: els[0], win, path };
    }
    return null;
  }

  function describeEl(el, frame) {
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
    return { tag: el.tagName.toLowerCase(), text: text || null, id: el.id || null, frame: frame || "top" };
  }

  function doEval(kind, expression) {
    const k = (kind || "auto").toLowerCase();
    if (k === "css" || k === "xpath") return countGlobal(k, expression);
    try {
      return countGlobal("xpath", expression);
    } catch {
      return countGlobal("css", expression);
    }
  }

  /* ---------- highlight ---------- */

  let __hl = [];
  let __hlLabels = [];
  /** Marker for temporary hover outlines (picker + inspector). Lets cleanup
   *  sweep them across frames/shadow roots no matter which path exited. */
  const HOVER_MARK = "data-easyrf-hover";
  function sweepHoverOutlines() {
    const { ctxs } = eachContext();
    for (const { root } of ctxs) {
      let els = null;
      try {
        els = root.querySelectorAll(`[${HOVER_MARK}]`);
      } catch {
        continue;
      }
      for (const el of els) {
        try {
          el.style.removeProperty("outline");
          el.removeAttribute(HOVER_MARK);
        } catch {}
      }
    }
  }
  function clearHighlight() {
    for (const { el } of __hl) {
      try {
        el.style.removeProperty("outline");
        el.style.removeProperty("outline-offset");
        el.removeAttribute("data-easyrf-hl");
      } catch {}
    }
    __hl = [];
    sweepHoverOutlines();
    for (const lab of __hlLabels) {
      try {
        lab.remove();
      } catch {}
    }
    __hlLabels = [];
    try {
      document.getElementById("__easyrf_hl_badge")?.remove();
    } catch {}
  }

  function numberBadge(n, rect) {
    const lab = document.createElement("div");
    lab.textContent = String(n);
    Object.assign(lab.style, {
      position: "fixed",
      left: `${Math.max(2, rect.left - 4)}px`,
      top: `${Math.max(2, rect.top - 20)}px`,
      zIndex: "2147483647",
      background: pageAccent,
      color: "#fff",
      font: "700 11px system-ui, sans-serif",
      borderRadius: "8px",
      padding: "1px 7px",
      pointerEvents: "none",
      boxShadow: "0 2px 8px rgba(0,0,0,.35)"
    });
    document.documentElement.appendChild(lab);
    __hlLabels.push(lab);
  }

  function doHighlight(kind, expression, opts = {}) {
    clearHighlight();
    const res = doEval(kind, expression);
    const used = res.kind;
    const { ctxs } = eachContext();
    let shown = 0;
    for (const { root } of ctxs) {
      if (shown >= 20) break;
      let els = [];
      try {
        els = evalInCtx({ root }, used, expression);
      } catch {
        continue;
      }
      for (const el of els) {
        if (shown >= 20) break;
        try {
          el.style.outline = `3px solid ${pageAccent}`;
          el.style.outlineOffset = "2px";
          el.setAttribute("data-easyrf-hl", "1");
          __hl.push({ el });
          shown++;
          // Numbered badges so ambiguous matches are distinguishable.
          if (!opts.silent && shown <= 9) {
            try {
              numberBadge(shown, el.getBoundingClientRect());
            } catch {}
          }
          if (shown === 1) {
            try {
              el.scrollIntoView({ block: "center", behavior: opts.smooth === false ? "auto" : "smooth" });
            } catch {}
          }
        } catch {}
      }
    }
    if (!opts.silent) {
      const badge = document.createElement("div");
      badge.id = "__easyrf_hl_badge";
      badge.textContent = pt("matches", res.count, res.skippedRestricted ? pt("skipped", res.skippedRestricted) : "");
      Object.assign(badge.style, {
        position: "fixed", top: "12px", right: "12px", zIndex: "2147483647",
        background: res.count === 1 ? "#16a34a" : res.count === 0 ? "#dc2626" : "#d97706",
        color: "#fff", padding: "8px 12px", borderRadius: "8px",
        font: "600 13px system-ui, sans-serif", boxShadow: "0 4px 16px rgba(0,0,0,.35)"
      });
      document.documentElement.appendChild(badge);
      setTimeout(() => {
        try {
          badge.remove();
        } catch {}
      }, 3500);
    }
    return res;
  }

  /* ---------- deterministic XPath/CSS suggesters ---------- */

  /** Stable-looking id? React useId (:r3:), hashes, css-in-js prefixes,
   *  GUIDs and numbered stubs are auto-generated — never locator material. */
  function looksDynamic(s) {
    if (!s) return true;
    const t = String(s).trim();
    if (/^(submit|login|email|password|search|button|content|main|header|footer|username|phone|message|name|title|description)$/i.test(t)) return false;
    return (
      t.length <= 2 ||
      t.length > 48 ||
      t.includes(":") ||
      /^[a-z]{0,3}\d{1,4}$/i.test(t) ||
      /[0-9a-f]{8}-[0-9a-f]{4}/i.test(t) ||
      /[0-9a-f]{7,}/i.test(t) ||
      /__[a-z0-9]+/i.test(t) ||
      /--[a-z0-9]+-\d+/i.test(t) ||
      /\d{4,}/.test(t) ||
      /^[0-9]+$/.test(t) ||
      /^[a-z]+[0-9]{3,}$/i.test(t) ||
      /^(css|mui|emotion|jss|mantine|chakra)-/i.test(t) ||
      /-r\d+$/i.test(t)
    );
  }

  function cssEsc(s) {
    try {
      return CSS.escape(s);
    } catch {
      return String(s).replace(/["\\]/g, "\\$&");
    }
  }

  function snapshotOf(el, frame) {
    return {
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80) || null,
      id: el.id || null,
      name: el.getAttribute("name"),
      type: el.getAttribute("type"),
      role: el.getAttribute("role"),
      ariaLabel: el.getAttribute("aria-label"),
      placeholder: el.getAttribute("placeholder"),
      href: el.getAttribute("href") ? el.getAttribute("href").slice(0, 120) : null,
      testId: el.getAttribute("data-testid") || el.getAttribute("data-test") || el.getAttribute("data-qa") || null,
      frame: frame || "top"
    };
  }

  /** Deterministic, attribute-first locator suggestions validated globally unique. */
  function suggestForElement(el) {
    const tag = el.tagName.toLowerCase();
    const id = el.id || null;
    const name = el.getAttribute("name");
    const testId = el.getAttribute("data-testid") || el.getAttribute("data-test") || el.getAttribute("data-qa") || null;
    const aria = el.getAttribute("aria-label");
    const ph = el.getAttribute("placeholder");
    const role = el.getAttribute("role");
    const type = el.getAttribute("type");
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
    const xp = [];
    const css = [];
    const tryXp = (s) => {
      if (xp.length >= 3 || !s) return;
      try {
        if (countGlobal("xpath", s).count === 1) xp.push(s);
      } catch {}
    };
    const tryCss = (s) => {
      if (css.length >= 3 || !s) return;
      try {
        if (countGlobal("css", s).count === 1) css.push(s);
      } catch {}
    };
    if (testId) {
      const key = el.hasAttribute("data-testid") ? "data-testid" : el.hasAttribute("data-test") ? "data-test" : "data-qa";
      tryXp(`//${tag}[@${key}="${testId}"]`);
      tryXp(`//*[@${key}="${testId}"]`);
      tryCss(`${tag}[${key}="${cssEsc(testId)}"]`);
    }
    if (id && !looksDynamic(id)) {
      tryXp(`//*[@id="${id}"]`);
      tryCss(`#${cssEsc(id)}`);
    }
    if (aria) {
      tryXp(`//${tag}[@aria-label="${aria}"]`);
      tryCss(`${tag}[aria-label="${cssEsc(aria)}"]`);
    }
    if (name) {
      tryXp(`//${tag}[@name="${name}"]`);
      tryCss(`${tag}[name="${cssEsc(name)}"]`);
    }
    if (ph) {
      tryXp(`//${tag}[@placeholder="${ph}"]`);
      tryCss(`${tag}[placeholder="${cssEsc(ph)}"]`);
    }
    if (role && tag !== role) {
      tryXp(`//*[@role="${role}"${text ? ` and contains(normalize-space(.), "${text.slice(0, 30)}")` : ""}]`);
    }
    if (type && (tag === "input" || tag === "button")) {
      tryXp(`//${tag}[@type="${type}"${name ? ` and @name="${name}"` : ""}]`);
      tryCss(`${tag}[type="${cssEsc(type)}"]${name ? `[name="${cssEsc(name)}"]` : ""}`);
    }
    if (text && text.length <= 50) {
      tryXp(`//${tag}[normalize-space()="${text}"]`);
    }
    return { snapshot: snapshotOf(el, null), xpath: xp, css };
  }

  /* ---------- click-to-pick ---------- */

  let picking = null;
  let recording = null;
  function pickCleanup() {
    if (!picking) return;
    try { picking.unhover?.(); } catch {}
    sweepHoverOutlines();
    for (const { root, fns } of picking.listeners) {
      try {
        root.removeEventListener("mousemove", fns.move, true);
        root.removeEventListener("click", fns.click, true);
        root.removeEventListener("keydown", fns.key, true);
      } catch {}
    }
    try {
      picking.badge?.remove();
    } catch {}
    picking = null;
  }

  /* ---------- action recording: click/input/select journal ---------- */
  function recBadgeText() {
    const n = recording?.events.length ?? 0;
    return (pageLang === "ar" ? `تسجيل EasyRF: ${n} · Esc للإنهاء` : `EasyRF recording: ${n} · Esc stops`);
  }
  function recPaint() {
    try { if (recording?.badge) recording.badge.textContent = recBadgeText(); } catch {}
  }
  function recDescribe(el) {
    try {
      const sug = suggestForElement(el);
      sug.snapshot.frame = framePathOf(el);
      return sug;
    } catch {
      return { snapshot: snapshotOf(el, framePathOf(el)), xpath: [], css: [] };
    }
  }
  function recPush(kind, el, value) {
    if (!recording) return;
    try {
      const d = recDescribe(el);
      const best = d.xpath[0] || d.css[0] || "";
      if (!best) return;
      const last = recording.events[recording.events.length - 1];
      // Coalesce repeated fills on the same element (typing -> one Fill).
      if (last && last.kind === kind && last.selector === best && (kind === "fill" || kind === "select")) {
        last.value = value ?? "";
        last.ts = Date.now();
        recPaint();
        return;
      }
      recording.events.push({
        kind, selector: best,
        format: d.xpath[0] ? "xpath" : "css",
        xpath: d.xpath.slice(0, 2), css: d.css.slice(0, 2),
        snapshot: d.snapshot, value: value ?? "",
        url: location.href, ts: Date.now(),
      });
      if (recording.events.length > 300) recording.events.shift();
      recPaint();
    } catch {}
  }
  function startRecording() {
    if (recording) throw new Error("already recording — stop it first");
    if (picking) throw new Error("picker is active — finish picking first");
    const { ctxs } = eachContext();
    const badge = document.createElement("div");
    Object.assign(badge.style, {
      position: "fixed", top: "12px", left: "50%", transform: "translateX(-50%)", zIndex: "2147483647",
      background: "#b42318", color: "#fff", padding: "8px 14px", borderRadius: "8px",
      font: "600 13px system-ui, sans-serif", boxShadow: "0 4px 16px rgba(0,0,0,.35)", pointerEvents: "none"
    });
    const events = [];
    recording = { events, badge, listeners: [] };
    badge.textContent = recBadgeText();
    try { document.documentElement.appendChild(badge); } catch {}
    const fns = {
      click: (e) => {
        const t = pickTarget(e);
        if (!t || t.nodeType !== 1 || t === badge) return;
        // Don't record clicks on the badge itself; let the page work normally.
        recPush("click", t, "");
      },
      input: (e) => {
        const t = pickTarget(e);
        if (!t || t.nodeType !== 1) return;
        const tag = (t.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea") {
          const type = (t.getAttribute("type") || "").toLowerCase();
          if (type === "checkbox" || type === "radio" || type === "submit" || type === "button") return;
          recPush("fill", t, t.value ?? "");
        } else if (t.isContentEditable) {
          recPush("fill", t, t.innerText ?? "");
        }
      },
      change: (e) => {
        const t = pickTarget(e);
        if (!t || t.nodeType !== 1) return;
        const tag = (t.tagName || "").toLowerCase();
        if (tag === "select") {
          const sel = t.selectedOptions?.[0];
          recPush("select", t, sel ? (sel.value || sel.text) : t.value);
        } else if (tag === "input") {
          const type = (t.getAttribute("type") || "").toLowerCase();
          if (type === "checkbox" || type === "radio") recPush("click", t, t.checked ? "checked" : "");
          else recPush("fill", t, t.value ?? "");
        }
      },
      key: (e) => {
        if (e.key === "Escape") {
          const done = recording?.events ?? [];
          recCleanup();
          // Resolve via stored resolver (startRecording promise).
          try { recordingResolve?.({ ok: true, events: done }); } catch {}
          recordingResolve = null;
        }
      }
    };
    const listeners = [];
    for (const { root } of ctxs) {
      try {
        root.addEventListener("click", fns.click, true);
        root.addEventListener("input", fns.input, true);
        root.addEventListener("change", fns.change, true);
        root.addEventListener("keydown", fns.key, true);
        listeners.push({ root, fns });
      } catch {}
    }
    recording.listeners = listeners;
  }
  let recordingResolve = null;
  function recCleanup() {
    if (!recording) return;
    for (const { root, fns } of recording.listeners) {
      try {
        root.removeEventListener("click", fns.click, true);
        root.removeEventListener("input", fns.input, true);
        root.removeEventListener("change", fns.change, true);
        root.removeEventListener("keydown", fns.key, true);
      } catch {}
    }
    try { recording.badge?.remove(); } catch {}
    recording.listeners = [];
  }
  function stopRecording() {
    if (!recording) throw new Error("not recording");
    const done = recording.events;
    recCleanup();
    const out = { ok: true, events: done };
    recording = null;
    try { recordingResolve?.(out); } catch {}
    recordingResolve = null;
    return out;
  }

  function pickTarget(e) {
    // Shadow-piercing: the real inner target, not the retargeted host.
    try {
      const path = e.composedPath?.();
      if (path && path[0] && path[0].nodeType === 1) return path[0];
    } catch {}
    return e.target;
  }

  function framePathOf(el) {
    try {
      const root = el.getRootNode?.();
      const found = eachContext().ctxs.find((c) => c.root === root);
      if (found) return found.path;
    } catch {}
    return "top";
  }

  function startPick(timeoutMs = 120000, multi = false) {
    if (picking) throw new Error("picker is already active — click an element or press Esc");
    return new Promise((resolve, reject) => {
      const { ctxs } = eachContext();
      const timer = setTimeout(() => {
        if (multi && picks.length) {
          const done = picks;
          pickCleanup();
          resolve({ ok: true, picks: done });
        } else {
          pickCleanup();
          reject(new Error("picker timed out (nothing clicked)"));
        }
      }, Math.min(Math.max(timeoutMs || 120000, 5000), 300000));
      const picks = [];
      let last = null;
      const paintBadge = () => {
        try {
          badge.textContent = multi ? pt("pickingMany", picks.length) : pt("picking");
        } catch {}
      };
      const unhover = () => {
        if (last) {
          try {
            last.style.removeProperty("outline");
            last.removeAttribute(HOVER_MARK);
          } catch {}
          last = null;
        }
      };
      const fns = {
        move: (e) => {
          const t = pickTarget(e);
          if (!t || t.nodeType !== 1 || t === badge) return;
          if (t !== last) {
            unhover();
            last = t;
            try {
              t.style.outline = `2px solid ${pageAccent}`;
              t.setAttribute(HOVER_MARK, "1");
            } catch {}
          }
        },
        click: (e) => {
          const t = pickTarget(e);
          if (!t || t.nodeType !== 1 || t === badge) return;
          e.preventDefault();
          e.stopPropagation();
          unhover();
          const sug = suggestForElement(t);
          sug.snapshot.frame = framePathOf(t);
          if (!multi) {
            clearTimeout(timer);
            pickCleanup();
            resolve({ ok: true, ...sug });
            return;
          }
          picks.push(sug);
          paintBadge();
          // Brief confirmation flash on each pick.
          try {
            const best = sug.xpath[0] || sug.css[0];
            if (best) doHighlight(sug.xpath[0] ? "xpath" : "css", best, { silent: true });
          } catch {}
        },
        key: (e) => {
          if (e.key === "Escape") {
            clearTimeout(timer);
            if (multi && picks.length) {
              const done = picks;
              pickCleanup();
              resolve({ ok: true, picks: done });
            } else {
              pickCleanup();
              reject(new Error("picker cancelled (Esc)"));
            }
          }
        }
      };
      const badge = document.createElement("div");
      paintBadge();
      Object.assign(badge.style, {
        position: "fixed", top: "12px", left: "50%", transform: "translateX(-50%)", zIndex: "2147483647",
        background: pageAccent, color: "#fff", padding: "8px 14px", borderRadius: "8px",
        font: "600 13px system-ui, sans-serif", boxShadow: "0 4px 16px rgba(0,0,0,.35)", pointerEvents: "none"
      });
      document.documentElement.appendChild(badge);
      paintBadge();
      const listeners = [];
      for (const { root } of ctxs) {
        try {
          root.addEventListener("mousemove", fns.move, true);
          root.addEventListener("click", fns.click, true);
          root.addEventListener("keydown", fns.key, true);
          listeners.push({ root, fns });
        } catch {}
      }
      picking = { listeners, badge, unhover };
    });
  }

  /* ---------- floating inspector: hover layers + lock + AI locators ---------- */

  const INSP_STR = {
    en: {
      title: "EasyRF Inspector", hover: "Hover", freeze: "Freeze", xpath: "XPath", css: "CSS",
      ai: "✨ AI", aiBusy: "AI…", layers: "Layers (click to select)", element: "Element",
      locators: "Locators", listeners: "listeners", attrs: "attributes",
      copy: "copy", copied: "✓", hide: "hide", show: "inspect", min: "–", close: "✕",
      noEl: "Hover the page…", stopped: "", tip: "Click an element to lock it · Alt freezes hover · Esc closes",
      capCount: (n) => `${n} listeners captured since page load`
    },
    ar: {
      title: "فاحص EasyRF", hover: "تحويم", freeze: "تثبيت", xpath: "XPath", css: "CSS",
      ai: "✨ ذكاء", aiBusy: "…ذكاء", layers: "الطبقات (انقر للاختيار)", element: "العنصر",
      locators: "المحددات", listeners: "مستمعات", attrs: "خصائص",
      copy: "نسخ", copied: "✓", hide: "إخفاء", show: "فحص", min: "–", close: "✕",
      noEl: "حوّم فوق الصفحة…", stopped: "", tip: "انقر عنصرًا لتثبيته · Alt يثبّت التحويم · Esc يغلق",
      capCount: (n) => `${n} مستمعًا مُلتقطًا منذ تحميل الصفحة`
    }
  };
  function it(key, ...args) {
    const d = INSP_STR[pageLang] || INSP_STR.en;
    const v = d[key] !== undefined ? d[key] : INSP_STR.en[key];
    return typeof v === "function" ? v(...args) : v;
  }

  let inspector = null;
  function inspCleanup() {
    if (!inspector) return;
    try { inspector.unhover?.(); } catch {}
    sweepHoverOutlines();
    for (const { root, fns } of inspector.listeners) {
      try {
        root.removeEventListener("mousemove", fns.move, true);
        root.removeEventListener("click", fns.click, true);
        root.removeEventListener("keydown", fns.key, true);
        if (fns.keyup) root.removeEventListener("keyup", fns.keyup, true);
      } catch {}
    }
    try { inspector.panel?.remove(); } catch {}
    try { inspector.bubble?.remove(); } catch {}
    inspector = null;
  }

  /** Inline styles only (CSP-safe: no <style> tags, no style attributes). */
  function S(el, obj) {
    try { Object.assign(el.style, obj); } catch {}
    return el;
  }
  function mk(tag, text) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    return el;
  }
  function copyText(str, btn) {
    try {
      void navigator.clipboard.writeText(str).then(() => {
        if (!btn) return;
        const old = btn.textContent;
        btn.textContent = it("copied");
        setTimeout(() => { try { btn.textContent = old; } catch {} }, 1100);
      });
    } catch {}
  }

  function ancestorChain(el) {
    // Target first, outermost last — crossing shadow boundaries, capped.
    const chain = [];
    let cur = el;
    let guard = 0;
    while (cur && cur.nodeType === 1 && guard++ < 9) {
      chain.push(cur);
      let host = null;
      try {
        const root = cur.getRootNode?.();
        if (root && root.host) host = root.host;
      } catch {}
      if (host) {
        cur = host;
        continue;
      }
      if (cur === cur.ownerDocument?.documentElement) break;
      cur = cur.parentElement;
    }
    return chain;
  }

  function elLabel(el) {
    let s = el.tagName.toLowerCase();
    try {
      if (el.id) s += `#${el.id}`;
      else if (el.className && typeof el.className === "string") {
        const c = el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
        if (c) s += `.${c}`;
      }
      const role = el.getAttribute?.("role");
      if (role && !/^(button|link|textbox)$/.test(role)) s += `[${role}]`;
    } catch {}
    return s;
  }

  /** Full per-event listener picture for one element:
   *  - live: types captured by the document_start hook (real addEventListener calls)
   *  - inline: on* attributes present in markup
   *  - property: el.onclick-style assignments without an attribute
   *  - native/cursor/tabindex: heuristic interactivity for the click case
   *  (DevTools-only getEventListeners is unavailable to content scripts.) */
  function listenerLines(el, win) {
    const out = [];
    let live = [];
    try {
      live = (el.getAttribute?.("data-easyrf-listen") || "").split(" ").filter(Boolean);
    } catch {}
    let inlineAttrs = [];
    try {
      const names = el.getAttributeNames ? el.getAttributeNames() : [];
      for (const n of names) {
        if (/^on[a-z]+$/i.test(n)) inlineAttrs.push(n.toLowerCase());
      }
    } catch {}
    let capCount = 0;
    try {
      const root = el.ownerDocument ? el.ownerDocument.documentElement : null;
      capCount = parseInt((root && root.getAttribute("data-easyrf-lcount")) || "0", 10) || 0;
    } catch {}
    const tag = (el.tagName || "").toLowerCase();
    for (const t of ["click", "input", "change", "submit", "focus"]) {
      const bits = [];
      if (live.includes(t)) bits.push("live");
      let hasAttr = false;
      try {
        hasAttr = el.hasAttribute("on" + t);
      } catch {}
      if (hasAttr) {
        bits.push("inline");
      } else {
        let fn = null;
        try {
          fn = el["on" + t];
        } catch {}
        if (typeof fn === "function") bits.push("property");
      }
      if (t === "click") {
        const d = getListenerDetails(el, win, "click");
        if (d.hasPointerCursor) bits.push("cursor:pointer");
        if (d.hasTabIndex) bits.push("tabindex");
        if (d.isNativeOrRole) bits.push("native/role");
      } else {
        if ((t === "input" || t === "change") && (tag === "input" || tag === "textarea" || tag === "select")) bits.push("native");
        if (t === "submit" && tag === "form") bits.push("native");
      }
      if (bits.length) out.push({ type: t, bits });
    }
    const known = new Set(["onclick", "oninput", "onchange", "onsubmit", "onfocus"]);
    const others = inlineAttrs.filter((n) => !known.has(n));
    return { lines: out, others, capCount };
  }

  function autoDescFor(el) {
    try {
      const tag = el.tagName.toLowerCase();
      const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
      const aria = el.getAttribute?.("aria-label");
      const label = aria || (text ? `"${text}"` : el.id ? `#${el.id}` : el.getAttribute?.("name") || tag);
      return `${tag} ${label}`.trim();
    } catch {
      return "element";
    }
  }

  function startInspector() {
    if (inspector) {
      try {
        inspector.panel.style.display = "";
        inspector.bubble.style.display = "none";
      } catch {}
      return { ok: true, already: true };
    }
    const st = { hover: true, frozen: false, frozenHold: false, locked: null, chainEl: null, chain: [], format: "xpath", ai: null, aiBusy: false, aiError: "", minimized: false };
    const { ctxs } = eachContext();

    // --- panel DOM ---
    const panel = mk("div");
    S(panel, { position: "fixed", top: "12px", right: "12px", width: "480px", maxWidth: "94vw", maxHeight: "calc(100vh - 24px)", display: "flex", flexDirection: "column", zIndex: "2147483647", background: "#111722", color: "#e6ebf4", border: "1px solid rgba(148,163,184,.25)", borderRadius: "12px", boxShadow: "0 8px 28px rgba(0,0,0,.5)", font: "12px system-ui, sans-serif", overflow: "hidden" });
    const head = mk("div");
    S(head, { display: "flex", alignItems: "center", gap: "6px", padding: "8px 10px", background: pageAccent, color: "#fff", fontWeight: "700", fontSize: "13px", cursor: "default" });
    const title = mk("span", `⌖ ${it("title")}`);
    S(title, { flex: "1" });
    head.appendChild(title);
    const mkBtn = (label, hint, fn) => {
      const b = mk("button", label);
      b.title = hint;
      S(b, { background: "rgba(255,255,255,.15)", color: "#fff", border: "1px solid rgba(255,255,255,.35)", borderRadius: "6px", padding: "1px 8px", cursor: "pointer", fontSize: "12px", fontWeight: "700" });
      b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
      head.appendChild(b);
      return b;
    };
    const body = mk("div");
    S(body, { padding: "8px 10px", overflowY: "auto" });
    const layersBox = mk("div");
    const layersScroll = mk("div");
    S(layersScroll, { maxHeight: "230px", overflowY: "auto" });
    layersScroll.appendChild(layersBox);
    const detailsBox = mk("div");
    const locsBox = mk("div");
    const sec = (txt) => {
      const h = mk("div", txt);
      S(h, { fontSize: "10px", fontWeight: "700", letterSpacing: ".05em", textTransform: "uppercase", color: "#8b94a7", margin: "8px 0 4px" });
      return h;
    };
    const toolbar = mk("div");
    S(toolbar, { display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" });
    const hoverBtn = mk("button", `${it("hover")}: ON`);
    const frzBtn = mk("button", `${it("freeze")}: OFF`);
    const fmtBtn = mk("button", it("xpath"));
    const aiBtn = mk("button", it("ai"));
    for (const b of [hoverBtn, frzBtn, fmtBtn, aiBtn]) {
      S(b, { background: "#18202e", color: "#e6ebf4", border: "1px solid rgba(148,163,184,.3)", borderRadius: "7px", padding: "3px 9px", cursor: "pointer", fontSize: "12px" });
    }
    const paintFrozen = () => {
      const fz = st.frozen || st.frozenHold;
      frzBtn.textContent = `${it("freeze")}: ${fz ? "ON" : "OFF"}`;
      S(frzBtn, { borderColor: fz ? pageAccent : "rgba(148,163,184,.3)" });
    };
    S(hoverBtn, { borderColor: pageAccent });
    toolbar.append(hoverBtn, frzBtn, fmtBtn, aiBtn);
    const tip = mk("div", it("tip"));
    S(tip, { fontSize: "11px", color: "#8b94a7", marginTop: "6px" });
    body.append(toolbar, tip, sec(it("layers")), layersScroll, sec(it("element")), detailsBox, sec(it("locators")), locsBox);
    panel.append(head, body);
    document.documentElement.appendChild(panel);

    const bubble = mk("button", "⌖");
    bubble.title = it("show");
    S(bubble, { position: "fixed", bottom: "16px", right: "16px", width: "38px", height: "38px", borderRadius: "50%", zIndex: "2147483647", background: pageAccent, color: "#fff", border: "none", cursor: "pointer", fontSize: "18px", boxShadow: "0 4px 16px rgba(0,0,0,.4)", display: "none" });
    document.documentElement.appendChild(bubble);

    const minBtn = mkBtn(it("min"), "minimize", () => {
      st.minimized = !st.minimized;
      body.style.display = st.minimized ? "none" : "";
      minBtn.textContent = st.minimized ? "+" : it("min");
    });
    mkBtn(it("hide"), it("hide"), () => {
      panel.style.display = "none";
      bubble.style.display = "";
    });
    mkBtn(it("close"), it("close"), () => { inspCleanup(); });
    bubble.addEventListener("click", () => {
      panel.style.display = "";
      bubble.style.display = "none";
    });

    // --- rendering ---
    let lastHover = null;
    const unhover = () => {
      if (lastHover) {
        try {
          lastHover.style.removeProperty("outline");
          lastHover.removeAttribute(HOVER_MARK);
        } catch {}
        lastHover = null;
      }
    };
    function renderLayers(chain, lockedEl) {
      layersBox.innerHTML = "";
      if (!chain.length) {
        const d = mk("div", it("noEl"));
        S(d, { color: "#8b94a7", fontSize: "11px" });
        layersBox.appendChild(d);
        return;
      }
      [...chain].reverse().forEach((el, ri) => {
        const row = mk("button", elLabel(el) + (el.shadowRoot ? " ⬓" : ""));
        S(row, { marginLeft: `${ri * 10}px` });
        const isLocked = lockedEl && el === lockedEl;
        S(row, { display: "block", width: "100%", textAlign: "left", marginBottom: "2px", background: isLocked ? "rgba(107,155,255,.18)" : "#18202e", color: "#e6ebf4", border: `1px solid ${isLocked ? pageAccent : "rgba(148,163,184,.25)"}`, borderRadius: "6px", padding: "3px 8px", cursor: "pointer", fontSize: "11px", fontFamily: "ui-monospace, monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
        row.title = elLabel(el);
        row.addEventListener("click", () => selectWithin(el));
        layersBox.appendChild(row);
        if (ri === 0) {
          try {
            const fp = mk("div", framePathOf(el));
            S(fp, { fontSize: "10px", color: "#8b94a7", margin: "0 0 4px 2px", fontFamily: "ui-monospace, monospace" });
            layersBox.appendChild(fp);
          } catch {}
        }
      });
    }
    function renderDetails(el) {
      detailsBox.innerHTML = "";
      if (!el) return;
      const win = el.ownerDocument?.defaultView || window;
      const { lines, others, capCount } = listenerLines(el, win);
      const anyLive = lines.some((l) => l.bits.includes("live"));
      const head2 = mk("div");
      head2.textContent = `<${el.tagName.toLowerCase()}> · ${it("listeners")}: ${lines.length ? lines.map((l) => l.type).join(", ") : "—"}`;
      S(head2, { fontSize: "11px", color: lines.length ? "#34d399" : "#8b94a7", marginBottom: "4px" });
      detailsBox.appendChild(head2);
      if (capCount > 0 || anyLive) {
        const cap = mk("div", it("capCount", capCount));
        S(cap, { fontSize: "10px", color: "#8b94a7", marginBottom: "4px" });
        detailsBox.appendChild(cap);
      }
      for (const l of lines) {
        const row = mk("div");
        S(row, { fontSize: "11px", fontFamily: "ui-monospace, monospace", marginBottom: "2px" });
        const tn = mk("span", `${l.type} — `);
        S(tn, { color: "#e6ebf4", fontWeight: "700" });
        row.appendChild(tn);
        l.bits.forEach((b, i) => {
          const hot = b === "live" || b === "inline" || b === "property" || b === "native";
          const s = mk("span", (i ? " · " : "") + b);
          S(s, { color: hot ? pageAccent : "#c9d4e8" });
          row.appendChild(s);
        });
        detailsBox.appendChild(row);
      }
      for (const n of others.slice(0, 4)) {
        let v = "";
        try { v = el.getAttribute(n) ?? ""; } catch {}
        if (v.length > 60) v = v.slice(0, 60) + "…";
        const row = mk("div");
        S(row, { fontSize: "11px", fontFamily: "ui-monospace, monospace" });
        const k = mk("span", `${n}=`);
        S(k, { color: pageAccent });
        const val = mk("span", `"${v}"`);
        S(val, { color: "#c9d4e8", wordBreak: "break-all" });
        row.append(k, val);
        detailsBox.appendChild(row);
      }
      let names = [];
      try { names = el.getAttributeNames ? el.getAttributeNames() : []; } catch {}
      const INTERNAL = new Set(["data-easyrf-hl", "data-easyrf-listen", "style"]);
      const list = names.filter((n) => !INTERNAL.has(n));
      if (!list.length) {
        const d = mk("div", `— ${it("attrs")}: —`);
        S(d, { color: "#8b94a7", fontSize: "11px", marginTop: "4px" });
        detailsBox.appendChild(d);
        return;
      }
      const at = mk("div", it("attrs"));
      S(at, { fontSize: "10px", fontWeight: "700", letterSpacing: ".05em", textTransform: "uppercase", color: "#8b94a7", margin: "6px 0 3px" });
      detailsBox.appendChild(at);
      const wrap = mk("div");
      S(wrap, { maxHeight: "130px", overflowY: "auto", background: "#0a0e14", borderRadius: "7px", padding: "5px 7px", fontFamily: "ui-monospace, monospace", fontSize: "11px" });
      for (const n of list.slice(0, 40)) {
        let v = "";
        try { v = el.getAttribute(n) ?? ""; } catch {}
        if (v.length > 80) v = v.slice(0, 80) + "…";
        const row = mk("div");
        const k = mk("span", `${n}=`);
        S(k, { color: pageAccent });
        const val = mk("span", `"${v}"`);
        S(val, { color: "#c9d4e8", wordBreak: "break-all" });
        row.append(k, val);
        wrap.appendChild(row);
      }
      detailsBox.appendChild(wrap);
    }
    function locRow(loc, fmt) {
      const row = mk("div");
      S(row, { display: "flex", gap: "6px", alignItems: "center", marginTop: "3px" });
      const code = mk("code", loc);
      S(code, { flex: "1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#c9d4e8", fontSize: "11px", fontFamily: "ui-monospace, monospace" });
      code.title = loc;
      const cp = mk("button", it("copy"));
      S(cp, { background: "#18202e", color: "#e6ebf4", border: "1px solid rgba(148,163,184,.3)", borderRadius: "6px", padding: "2px 8px", cursor: "pointer", fontSize: "11px" });
      cp.addEventListener("click", () => copyText(loc, cp));
      row.append(code, cp);
      return row;
    }
    function renderLocs(el) {
      locsBox.innerHTML = "";
      if (!el) return;
      let sug = null;
      try { sug = suggestForElement(el); } catch { sug = { xpath: [], css: [] }; }
      const list = st.format === "css" ? sug.css : sug.xpath;
      if (!list.length) {
        const d = mk("div", "—");
        S(d, { color: "#8b94a7" });
        locsBox.appendChild(d);
      }
      for (const loc of list.slice(0, 3)) locsBox.appendChild(locRow(loc, st.format));
      if (st.ai && st.ai.locator) {
        const r = mk("div");
        S(r, { marginTop: "4px", padding: "5px 7px", background: "rgba(107,155,255,.1)", border: "1px solid rgba(107,155,255,.35)", borderRadius: "7px" });
        const lab = mk("div", `✨ ${st.ai.format.toUpperCase()}`);
        S(lab, { fontSize: "10px", fontWeight: "700", color: pageAccent, marginBottom: "2px" });
        r.appendChild(lab);
        r.appendChild(locRow(st.ai.locator, st.ai.format));
        if (st.ai.reason) {
          const rs = mk("div", String(st.ai.reason).slice(0, 200));
          S(rs, { fontSize: "11px", color: "#8b94a7", marginTop: "3px" });
          r.appendChild(rs);
        }
        locsBox.appendChild(r);
      } else if (st.aiError) {
        const er = mk("div", st.aiError);
        S(er, { fontSize: "11px", color: "#f87171", marginTop: "4px" });
        locsBox.appendChild(er);
      }
    }
    function lockEl(el) {
      st.locked = el;
      st.chainEl = el;
      st.chain = ancestorChain(el);
      unhover();
      renderLayers(st.chain, el);
      renderDetails(el);
      st.ai = null;
      st.aiError = "";
      renderLocs(el);
    }
    /** Breadcrumb click: inspect the ancestor WITHOUT re-rooting the chain —
     *  the original context stays visible in the side panel. */
    function selectWithin(el) {
      st.locked = el;
      if (!st.chain || !st.chain.length) st.chain = ancestorChain(el);
      renderLayers(st.chain, el);
      renderDetails(el);
      st.ai = null;
      st.aiError = "";
      renderLocs(el);
    }

    hoverBtn.addEventListener("click", () => {
      st.hover = !st.hover;
      if (!st.hover) unhover();
      hoverBtn.textContent = `${it("hover")}: ${st.hover ? "ON" : "OFF"}`;
      S(hoverBtn, { borderColor: st.hover ? pageAccent : "rgba(148,163,184,.3)" });
    });
    frzBtn.addEventListener("click", () => {
      st.frozen = !st.frozen;
      paintFrozen();
    });
    fmtBtn.addEventListener("click", () => {
      st.format = st.format === "xpath" ? "css" : "xpath";
      fmtBtn.textContent = st.format === "xpath" ? it("xpath") : it("css");
      if (st.locked) renderLocs(st.locked);
    });
    aiBtn.addEventListener("click", () => {
      const el = st.locked;
      if (!el || st.aiBusy) return;
      st.aiBusy = true;
      aiBtn.textContent = it("aiBusy");
      const payload = {
        description: autoDescFor(el),
        scope: "body",
        eventType: null,
        maxAttempts: 3,
        timeoutMs: 8000,
        format: st.format
      };
      try {
        chrome.runtime.sendMessage({ action: "aiGenerate", payload }, (r) => {
          st.aiBusy = false;
          aiBtn.textContent = it("ai");
          st.aiError = "";
          try {
            if (r?.ok && r.data && (r.data.xpath || r.data.css)) {
              const fmt = st.format;
              st.ai = { locator: r.data[fmt] || r.data.xpath || r.data.css, format: fmt, reason: r.data.reason || "" };
              if (r.data.mainWorld) st.ai.reason = `${st.ai.reason || ""} (page ctx)`.trim();
            } else {
              st.ai = null;
              st.aiError = String((r && r.error) || "AI failed");
            }
          } catch {
            st.ai = null;
            st.aiError = "AI failed";
          }
          if (st.locked) renderLocs(st.locked);
        });
      } catch {
        st.aiBusy = false;
        aiBtn.textContent = it("ai");
      }
    });

    let raf = false;
    let rafTarget = null;
    const fns = {
      move: (e) => {
        if (!st.hover || st.locked || (st.frozen || st.frozenHold) || raf) return;
        // Resolve synchronously: the event object must not cross the rAF boundary.
        let t = null;
        try {
          const path = e.composedPath?.();
          t = (path && path[0] && path[0].nodeType === 1) ? path[0] : (e.target && e.target.nodeType === 1 ? e.target : null);
        } catch {
          t = e.target;
        }
        if (!t || t.nodeType !== 1) return;
        if (panel.contains(t) || bubble.contains(t)) return;
        rafTarget = t;
        raf = true;
        requestAnimationFrame(() => {
          raf = false;
          if (!inspector) { rafTarget = null; return; } // closed mid-frame: paint nothing
          const el = rafTarget;
          rafTarget = null;
          if (!st.hover || st.locked || !el) return;
          if (el !== lastHover) {
            unhover();
            lastHover = el;
            try {
              el.style.outline = `2px solid ${pageAccent}`;
              el.setAttribute(HOVER_MARK, "1");
            } catch {}
            st.chainEl = el;
            st.chain = ancestorChain(el);
            renderLayers(st.chain, null);
            renderDetails(el);
          }
        });
      },
      click: (e) => {
        if (!st.hover) return;
        const t = pickTarget(e);
        if (!t || t.nodeType !== 1) return;
        if (panel.contains(t) || bubble.contains(t)) return;
        e.preventDefault();
        e.stopPropagation();
        lockEl(t);
      },
      key: (e) => {
        if (e.key === "Alt" && !e.repeat) {
          if (!st.frozenHold) {
            st.frozenHold = true;
            paintFrozen();
          }
          return;
        }
        if (e.key === "Escape") inspCleanup();
      },
      keyup: (e) => {
        if (e.key === "Alt" && st.frozenHold) {
          st.frozenHold = false;
          paintFrozen();
        }
      }
    };
    const listeners = [];
    for (const { root } of ctxs) {
      try {
        root.addEventListener("mousemove", fns.move, true);
        root.addEventListener("click", fns.click, true);
        root.addEventListener("keydown", fns.key, true);
        root.addEventListener("keyup", fns.keyup, true);
        listeners.push({ root, fns });
      } catch {}
    }
    inspector = { listeners, panel, bubble, unhover };
    renderLayers([], null);
    return { ok: true };
  }

  function stopInspector() {
    const was = !!inspector;
    inspCleanup();
    return { ok: true, wasActive: was };
  }

  /* ---------- Browser built-in AI generation (XPath or CSS) ---------- */

  async function waitForUnique(expression, kind, { timeoutMs = 8000, pollMs = 250 } = {}) {
    const start = Date.now();
    let lastCount = 0;
    while (Date.now() - start <= timeoutMs) {
      const r = countGlobal(kind, expression);
      lastCount = r.count;
      if (r.count === 1) return r;
      await new Promise((r2) => setTimeout(r2, pollMs));
    }
    throw new Error(`Timed out after ${timeoutMs}ms waiting for unique ${kind} "${expression}" (last match count: ${lastCount}).`);
  }

  async function generateWithBrowserAI(description, scopeSelector = "body", options = {}) {
    const { eventType = null, maxAttempts = 3, timeoutMs = 8000, pollMs = 250, format = "xpath" } = options;
    const wantCss = format === "css";
    let session = null;
    try {
      if (!description || typeof description !== "string") throw new Error("A non-empty element description is required.");
      if (typeof LanguageModel === "undefined") throw new Error("Chrome built-in AI (LanguageModel) is not available in this context.");
      const availability = await LanguageModel.availability({
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }]
      });
      if (availability === "unavailable") throw new Error("Chrome built-in AI is unavailable on this browser/device.");
      const { candidates, skippedRestricted } = collectSmartCandidates(scopeSelector, eventType);
      if (candidates.length === 0) throw new Error(`No visible candidate elements found in scope "${scopeSelector}".`);
      session = await LanguageModel.create({
        samplingMode: "most-predictable",
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
        initialPrompts: [{
          role: "system",
          content: wantCss
            ? [
              "You are a QA automation engineer writing resilient CSS selectors.",
              "Return a valid CSS selector matching EXACTLY ONE element for the target description.",
              "Rules:",
              "1. Target the actual interactive element, never a decorative inner <span> or <svg>.",
              "2. Prefer [data-testid], #id (stable only), [name], [aria-label], [role], [placeholder], then tag+class combos.",
              "3. Never use hashed/dynamic class names or fragile :nth-child() chains.",
              "4. NEVER use an id that looks auto-generated: React useId (:r3:), hashes, css-/Mui-/emotion- prefixes, GUIDs, or trailing numbers like -r3. Candidates flagged unstableId:true MUST be ignored — use testId/name/aria-label/placeholder/text instead.",
              "5. Output valid CSS only."
            ].join("\n")
            : [
              "You are a QA automation engineer writing resilient XPath 1.0 locators.",
              "Return a valid XPath expression matching EXACTLY ONE element for the target description.",
              "Rules:",
              "1. Target the actual interactive element (<button>, <a>, <input>, <select>, [role], [aria-haspopup], or clickable <div>), never a decorative inner <span> or <svg>.",
              "2. Never use exact text()='...'. Use .//text()[normalize-space()='ExactText'] or contains(normalize-space(.), 'Text').",
              "3. Prefer testId, name, aria-label, aria-haspopup, role, placeholder, then normalized visible text.",
              "4. Never use hashed/dynamic class names or fragile positional indexes.",
              "5. NEVER use an id that looks auto-generated: React useId (:r3:), hashes, css-/Mui-/emotion- prefixes, GUIDs, or trailing numbers like -r3. Candidates flagged unstableId:true MUST be ignored — use testId/name/aria-label/placeholder/text instead.",
              "6. Output valid XPath 1.0 only."
            ].join("\n")
        }]
      });
      const key = wantCss ? "css" : "xpath";
      const schema = { type: "object", properties: { [key]: { type: "string" }, reason: { type: "string" } }, required: [key, "reason"] };
      let prompt = [
        `Target: ${description}`,
        `Scope: ${scopeSelector}`,
        eventType ? `Expected event: ${eventType}` : "Expected event: auto",
        `Wanted format: ${wantCss ? "CSS selector" : "XPath 1.0"}`,
        skippedRestricted ? `Note: ${skippedRestricted} restricted frame(s) are not searchable.` : null,
        `Candidates (${candidates.length}):`,
        JSON.stringify(candidates)
      ].filter(Boolean).join("\n");
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        let raw;
        try {
          raw = await session.prompt(prompt, { responseConstraint: schema });
        } catch (promptErr) {
          throw new Error(`AI prompt failed on attempt ${attempt}: ${promptErr.message}`);
        }
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          throw new Error(`Failed to parse AI JSON response: ${raw.slice(0, 200)}`);
        }
        const clean = (parsed[key] || "").trim();
        try {
          const r = await waitForUnique(clean, wantCss ? "css" : "xpath", { timeoutMs, pollMs });
          return { ok: true, [key]: clean, reason: parsed.reason, matchCount: 1, skippedRestricted, tag: r.sample[0]?.tag || null };
        } catch {
          let currentCount = 0;
          try {
            currentCount = countGlobal(wantCss ? "css" : "xpath", clean).count;
          } catch (syntaxErr) {
            prompt = `"${clean}" has a syntax error (${syntaxErr.message}). Return a valid unique ${wantCss ? "CSS selector" : "XPath 1.0"} for "${description}".`;
            continue;
          }
          prompt = currentCount === 0
            ? `"${clean}" matched 0 elements. Return a unique ${wantCss ? "CSS selector" : "XPath"} for "${description}".`
            : `"${clean}" matched ${currentCount} elements (must be 1). Add an attribute or parent filter to uniquely match "${description}".`;
          continue;
        }
      }
      throw new Error(`Could not resolve a unique locator for "${description}" after ${maxAttempts} attempts.`);
    } catch (err) {
      return { ok: false, error: err.message };
    } finally {
      if (session) {
        try {
          session.destroy();
        } catch {}
      }
    }
  }

  /* ---------- action dispatch ---------- */

  async function dispatch(action, p) {
    switch (action) {
      case "ping":
        return { ok: true, url: location.href, title: document.title, ready: document.readyState, hasBrowserAI: typeof LanguageModel !== "undefined" };
      case "capabilities":
        return { ok: true, url: location.href, title: document.title, hasBrowserAI: typeof LanguageModel !== "undefined", userAgent: navigator.userAgent };
      case "collect": {
        const { candidates, frames, skippedRestricted } = collectSmartCandidates(p.scope || "body", p.eventType || null, p.maxItems || 45);
        return { ok: true, candidates, frames, skippedRestricted, url: location.href, title: document.title };
      }
      case "eval":
        return { ok: true, ...doEval(p.kind || "auto", p.expression) };
      case "highlight":
        return { ok: true, ...doHighlight(p.kind || "auto", p.expression, { silent: !!p.silent, smooth: p.smooth !== false }) };
      case "clear":
        clearHighlight();
        return { ok: true, cleared: true };
      case "generate": {
        const r = await generateWithBrowserAI(p.description, p.scope || "body", {
          eventType: p.eventType || null, maxAttempts: p.maxAttempts || 3,
          timeoutMs: p.timeoutMs || 8000, pollMs: 250, format: p.format === "css" ? "css" : "xpath"
        });
        if (!r.ok) throw new Error(r.error || "generation failed");
        try {
          const k = p.format === "css" ? "css" : "xpath";
          doHighlight(k, r[k], { silent: true });
        } catch {}
        return { ok: true, ...r };
      }
      case "suggest": {
        // Deterministic attribute-first suggestions for one picked/tested element.
        let target = null;
        if (p.xpathPick || p.cssPick) {
          const m = firstMatchGlobal(p.xpathPick ? "xpath" : "css", p.xpathPick || p.cssPick);
          if (m) target = m.el;
        } else if (typeof p.index === "number") {
          const r = doEval(p.kind || "auto", p.expression);
          if (!r.count) throw new Error("selector matched 0 elements");
          const m = firstMatchGlobal(r.kind, p.expression);
          if (m) target = m.el;
        }
        if (!target) throw new Error("no element to suggest from");
        return { ok: true, ...suggestForElement(target) };
      }
      case "startPick": {
        const r = await startPick(p.timeoutMs || 120000, !!p.multi);
        if (!p.multi) {
          clearHighlight();
          // Highlight the picked element briefly for confirmation.
          try {
            const best = r.xpath[0] || r.css[0];
            if (best) doHighlight(r.xpath[0] ? "xpath" : "css", best, { silent: true });
          } catch {}
        }
        return r;
      }
      case "cancelPick":
        pickCleanup();
        return { ok: true, cancelled: true };
      case "startRecording": {
        startRecording();
        if ((p.timeoutMs || 0) > 0) {
          const ms = Math.min(Math.max(p.timeoutMs, 5000), 600000);
          setTimeout(() => {
            try {
              if (recording) {
                const done = recording.events;
                recCleanup();
                const r = recordingResolve;
                recording = null;
                recordingResolve = null;
                // Timeout resolves only if caller is still waiting (long-poll).
                try { r?.({ ok: true, events: done, timedOut: true }); } catch {}
              }
            } catch {}
          }, ms);
        }
        // Long-poll: keep the message channel open until Esc / stopRecording / timeout.
        if (p.wait) {
          return await new Promise((resolve) => { recordingResolve = resolve; });
        }
        return { ok: true, started: true };
      }
      case "stopRecording": {
        // Esc path already resolved the long-poll; this is the explicit stop.
        if (!recording) return { ok: true, events: [], stopped: true };
        return stopRecording();
      }
      case "recordingStatus":
        return { ok: true, recording: !!recording, count: recording?.events.length ?? 0 };
      case "inspect": {
        if ((p.mode || "start") === "stop") return stopInspector();
        await stopInspector();
        return startInspector();
      }
      default:
        throw new Error(`unknown action: ${action}`);
    }
  }

  if (HAS_MSG) {
    window.__easyrfBridgeContent = true;
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.action === "theme") {
        // App appearance sync — no DOM work, just recolor badges.
        try { applyTheme(msg.payload); } catch {}
        sendResponse({ ok: true, data: { ok: true } });
        return false;
      }
      dispatch(msg?.action, msg?.payload || {})
        .then((data) => sendResponse({ ok: true, data }))
        .catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
      return true; // async
    });
    // Pick up the current app theme (if the bridge already pushed one).
    try {
      chrome.runtime.sendMessage({ action: "getTheme" }, (r) => {
        try { if (r?.ok) applyTheme(r.data); } catch {}
      });
    } catch {}
  } else {
    // MAIN-world mode: page-context entry points for background.js fallback.
    window.__easyrfMainGenerate = (payload) =>
      generateWithBrowserAI(payload.description, payload.scope || "body", {
        eventType: payload.eventType || null, maxAttempts: payload.maxAttempts || 3,
        timeoutMs: payload.timeoutMs || 8000, pollMs: 250, format: payload.format === "css" ? "css" : "xpath"
      });
    window.__easyrfMainCaps = () => ({ hasBrowserAI: typeof LanguageModel !== "undefined" });
  }
})();
