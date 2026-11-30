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
        out.push({
          tag: el.tagName.toLowerCase(),
          text: text || null,
          id: el.id || null,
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
  function clearHighlight() {
    for (const { el } of __hl) {
      try {
        el.style.removeProperty("outline");
        el.style.removeProperty("outline-offset");
        el.removeAttribute("data-easyrf-hl");
      } catch {}
    }
    __hl = [];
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

  function looksDynamic(s) {
    if (!s) return true;
    return /[0-9a-f]{7,}|__[a-z0-9]+|--[a-z0-9]+-\d+|\d{4,}|^[0-9]+$|^[a-z]+[0-9]{3,}$/i.test(s) && !/^(submit|login|email|password|search|button|content|main|header|footer)$/i.test(s);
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
  function pickCleanup() {
    if (!picking) return;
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
      picking = { listeners, badge };
    });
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
              "4. Output valid CSS only."
            ].join("\n")
            : [
              "You are a QA automation engineer writing resilient XPath 1.0 locators.",
              "Return a valid XPath expression matching EXACTLY ONE element for the target description.",
              "Rules:",
              "1. Target the actual interactive element (<button>, <a>, <input>, <select>, [role], [aria-haspopup], or clickable <div>), never a decorative inner <span> or <svg>.",
              "2. Never use exact text()='...'. Use .//text()[normalize-space()='ExactText'] or contains(normalize-space(.), 'Text').",
              "3. Prefer testId, name, aria-label, aria-haspopup, role, placeholder, then normalized visible text.",
              "4. Never use hashed/dynamic class names or fragile positional indexes.",
              "5. Output valid XPath 1.0 only."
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
