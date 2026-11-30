/* EasyRF Locator Bridge — content script.
 * Runs in every page. Handles DOM work for the desktop app:
 *   collect | eval | highlight | clear | capabilities | generate (Browser AI)
 * Messages arrive from background.js via chrome.runtime.onMessage.
 * The user's original window.xpath() logic is preserved as generateXPath().
 */
(() => {
  if (window.__easyrfBridgeContent) return;
  window.__easyrfBridgeContent = true;

  const NATIVE_OR_ROLE =
    "button, a, input, textarea, select, label, [role='button'], [role='menuitem'], [role='menuitemradio'], [role='menuitemcheckbox'], [role='combobox'], [role='textbox'], [role='link'], [role='tab'], [role='option'], [role='switch'], [aria-haspopup], [contenteditable='true']";
  const ALL_TAGS = `${NATIVE_OR_ROLE}, div, span, li, h1, h2, h3, h4, p`;

  function getListenerDetails(el, eventType = "click") {
    const ev = (eventType || "click").toLowerCase();
    let directListeners = [];
    if (typeof getEventListeners === "function") {
      try {
        const map = getEventListeners(el);
        directListeners = Array.isArray(map[ev]) ? map[ev] : [];
      } catch {}
    }
    const style = window.getComputedStyle(el);
    const isNativeOrRole = (() => { try { return el.matches(NATIVE_OR_ROLE); } catch { return false; } })();
    const hasInline = typeof el[`on${ev}`] === "function" || el.hasAttribute(`on${ev}`);
    const hasTabIndex = el.hasAttribute("tabindex") && el.getAttribute("tabindex") !== "-1";
    const hasPointerCursor = style.cursor === "pointer";
    let hasInteractiveChild = false;
    try { hasInteractiveChild = Boolean(el.querySelector(NATIVE_OR_ROLE)); } catch {}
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

  function collectSmartCandidates(scopeSelector = "body", eventType = null, maxItems = 45) {
    const root = document.querySelector(scopeSelector) || document.body;
    if (!root) throw new Error(`Scope element not found for selector: "${scopeSelector}"`);
    const seen = new Set();
    const candidates = [];
    for (const el of root.querySelectorAll(ALL_TAGS)) {
      if (candidates.length >= maxItems || seen.has(el)) continue;
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (rect.width <= 0 || rect.height <= 0 || style.visibility === "hidden" || style.display === "none" || el.type === "hidden") continue;
      const isControl = (() => { try { return el.matches(NATIVE_OR_ROLE); } catch { return false; } })();
      if (!isControl) {
        const interactiveParent = el.parentElement?.closest?.(NATIVE_OR_ROLE);
        if (interactiveParent && root.contains(interactiveParent)) continue;
      }
      const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
      const info = getListenerDetails(el, eventType || "click");
      const isCompactText = text.length > 0 && text.length <= 50 && el.children.length <= 3;
      if (!isControl && !info.isInteractive && !isCompactText) continue;
      if (eventType && !info.isInteractive) continue;
      seen.add(el);
      candidates.push({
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
        pointer: info.hasPointerCursor
      });
    }
    return candidates;
  }

  function evalXPath(xp) {
    if (typeof xp !== "string" || !xp.trim()) throw new Error("XPath expression is empty.");
    const snap = document.evaluate(xp, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    return Array.from({ length: snap.snapshotLength }, (_, i) => snap.snapshotItem(i));
  }

  function evalCSS(sel) {
    if (typeof sel !== "string" || !sel.trim()) throw new Error("CSS selector is empty.");
    return Array.from(document.querySelectorAll(sel));
  }

  function describeEl(el) {
    const text = (el.innerText || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
    return { tag: el.tagName.toLowerCase(), text: text || null, id: el.id || null };
  }

  function doEval(kind, expression) {
    const k = (kind || "auto").toLowerCase();
    let els = [];
    let used = k;
    if (k === "css") {
      els = evalCSS(expression);
    } else if (k === "xpath") {
      els = evalXPath(expression);
    } else {
      // auto: try XPath first, fall back to CSS
      try {
        els = evalXPath(expression);
        used = "xpath";
      } catch {
        els = evalCSS(expression);
        used = "css";
      }
    }
    return { kind: used, count: els.length, sample: els.slice(0, 5).map(describeEl) };
  }

  // ---- highlight ----
  let __hl = [];
  function clearHighlight() {
    for (const el of __hl) {
      try {
        el.style.removeProperty("outline");
        el.style.removeProperty("outline-offset");
        el.removeAttribute("data-easyrf-hl");
      } catch {}
    }
    __hl = [];
    const badge = document.getElementById("__easyrf_hl_badge");
    if (badge) badge.remove();
  }

  function doHighlight(kind, expression, opts = {}) {
    clearHighlight();
    const { count, sample } = doEval(kind, expression);
    let els = [];
    try {
      els = (kind || "auto").toLowerCase() === "css" ? evalCSS(expression) : evalXPath(expression);
      if ((kind || "auto").toLowerCase() === "auto" && !els.length) {
        try { els = evalCSS(expression); } catch {}
      }
    } catch (e) { throw e; }
    const targets = els.slice(0, 20);
    for (const el of targets) {
      try {
        el.style.outline = "3px solid #ff5d5d";
        el.style.outlineOffset = "2px";
        el.setAttribute("data-easyrf-hl", "1");
        __hl.push(el);
      } catch {}
    }
    if (targets[0]) {
      try { targets[0].scrollIntoView({ block: "center", behavior: "smooth" }); } catch {}
    }
    if (!opts.silent) {
      const badge = document.createElement("div");
      badge.id = "__easyrf_hl_badge";
      badge.textContent = `EasyRF: ${count} match${count === 1 ? "" : "es"}`;
      Object.assign(badge.style, {
        position: "fixed", top: "12px", right: "12px", zIndex: "2147483647",
        background: count === 1 ? "#16a34a" : count === 0 ? "#dc2626" : "#d97706",
        color: "#fff", padding: "8px 12px", borderRadius: "8px",
        font: "600 13px system-ui, sans-serif", boxShadow: "0 4px 16px rgba(0,0,0,.35)"
      });
      document.documentElement.appendChild(badge);
      setTimeout(() => { try { badge.remove(); } catch {} }, 3500);
    }
    return { count, sample };
  }

  async function waitForUniqueXPath(xp, { timeoutMs = 8000, pollMs = 250 } = {}) {
    const start = Date.now();
    let lastCount = 0;
    while (Date.now() - start <= timeoutMs) {
      const matches = evalXPath(xp);
      lastCount = matches.length;
      if (matches.length === 1) return matches;
      await new Promise((r) => setTimeout(r, pollMs));
    }
    throw new Error(`Timed out after ${timeoutMs}ms waiting for unique XPath "${xp}" (last match count: ${lastCount}).`);
  }

  // Browser-AI generation (Chrome built-in LanguageModel / Gemini Nano).
  async function generateWithBrowserAI(description, scopeSelector = "body", options = {}) {
    const { eventType = null, maxAttempts = 3, timeoutMs = 8000, pollMs = 250 } = options;
    let session = null;
    try {
      if (!description || typeof description !== "string") throw new Error("A non-empty element description is required.");
      if (typeof LanguageModel === "undefined") throw new Error("Chrome built-in AI (LanguageModel) is not available in this context.");
      const availability = await LanguageModel.availability({
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }]
      });
      if (availability === "unavailable") throw new Error("Chrome built-in AI is unavailable on this browser/device.");
      const candidates = collectSmartCandidates(scopeSelector, eventType);
      if (candidates.length === 0) throw new Error(`No visible candidate elements found in scope "${scopeSelector}".`);
      session = await LanguageModel.create({
        samplingMode: "most-predictable",
        expectedInputs: [{ type: "text", languages: ["en"] }],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
        initialPrompts: [{
          role: "system",
          content: [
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
      const schema = { type: "object", properties: { xpath: { type: "string" }, reason: { type: "string" } }, required: ["xpath", "reason"] };
      let prompt = [
        `Target: ${description}`,
        `Scope: ${scopeSelector}`,
        eventType ? `Expected event: ${eventType}` : "Expected event: auto",
        `Candidates (${candidates.length}):`,
        JSON.stringify(candidates)
      ].join("\n");
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        let raw;
        try {
          raw = await session.prompt(prompt, { responseConstraint: schema });
        } catch (promptErr) {
          throw new Error(`AI prompt failed on attempt ${attempt}: ${promptErr.message}`);
        }
        let parsed;
        try { parsed = JSON.parse(raw); }
        catch { throw new Error(`Failed to parse AI JSON response: ${raw.slice(0, 200)}`); }
        const cleanXPath = (parsed.xpath || "").trim();
        let matches = [];
        try {
          matches = await waitForUniqueXPath(cleanXPath, { timeoutMs, pollMs });
        } catch {
          let currentCount = 0;
          try { currentCount = evalXPath(cleanXPath).length; }
          catch (syntaxErr) {
            prompt = `XPath "${cleanXPath}" has a syntax error (${syntaxErr.message}). Return a valid unique XPath 1.0 for "${description}".`;
            continue;
          }
          prompt = currentCount === 0
            ? `XPath "${cleanXPath}" matched 0 elements. Use .//text()[normalize-space()='...'] or contains(normalize-space(.), '...') and return a unique XPath for "${description}".`
            : `XPath "${cleanXPath}" matched ${currentCount} elements (must be 1). Add an attribute or parent filter to uniquely match "${description}".`;
          continue;
        }
        const el = matches[0];
        return { ok: true, xpath: cleanXPath, reason: parsed.reason, matchCount: matches.length, tag: el.tagName.toLowerCase(), listenerCheck: getListenerDetails(el, eventType || "click") };
      }
      throw new Error(`Could not resolve a unique XPath for "${description}" after ${maxAttempts} attempts.`);
    } catch (err) {
      return { ok: false, xpath: null, error: err.message };
    } finally {
      if (session) { try { session.destroy(); } catch {} }
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    (async () => {
      const action = msg?.action;
      const p = msg?.payload || {};
      switch (action) {
        case "ping":
          return { ok: true, url: location.href, title: document.title, ready: document.readyState, hasBrowserAI: typeof LanguageModel !== "undefined" };
        case "capabilities":
          return { ok: true, url: location.href, title: document.title, hasBrowserAI: typeof LanguageModel !== "undefined", userAgent: navigator.userAgent };
        case "collect":
          return { ok: true, candidates: collectSmartCandidates(p.scope || "body", p.eventType || null, p.maxItems || 45), url: location.href, title: document.title };
        case "eval": {
          const r = doEval(p.kind || "auto", p.expression);
          return { ok: true, ...r };
        }
        case "highlight": {
          const r = doHighlight(p.kind || "auto", p.expression, { silent: !!p.silent });
          return { ok: true, ...r };
        }
        case "clear":
          clearHighlight();
          return { ok: true, cleared: true };
        case "generate": {
          const r = await generateWithBrowserAI(p.description, p.scope || "body", {
            eventType: p.eventType || null,
            maxAttempts: p.maxAttempts || 3,
            timeoutMs: p.timeoutMs || 8000,
            pollMs: 250
          });
          if (!r.ok) throw new Error(r.error || "generation failed");
          try { doHighlight("xpath", r.xpath, { silent: true }); } catch {}
          return { ok: true, ...r };
        }
        default:
          throw new Error(`unknown action: ${action}`);
      }
    })()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
    return true; // async
  });
})();
