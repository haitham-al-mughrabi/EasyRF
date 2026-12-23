// Interactive demo for the hero app preview (client-side only; no commands run).
(() => {
  "use strict";

  const FILES = {
    "tests/checkout": {
      name: "Checkout.robot",
      dot: "rf",
      path: ["POM", "Tests", "Checkout.robot"],
      lang: "Robot Framework · UTF-8",
      defaultLine: 3,
      lines: [
        '<span class="c-com">*** Test Cases ***</span>',
        '<span class="c-kw">Place Order</span>',
        '<span class="c-indent">    </span>[Tags]    smoke    checkout',
        '<span class="c-indent">    </span>[Setup]    Open Checkout Page    <span class="c-var">${BASE_URL}</span>',
        '<span class="c-indent">    </span>Select Product    Laptop    qty=1',
        '<span class="c-indent">    </span>Complete Checkout    card=**** 4242',
        '<span class="c-indent">    </span><span class="c-kw">Should Contain</span>    <span class="c-var">${ORDER_ID}</span>    ORD-',
        { html: '<span class="c-lens">    ▶ Run "Place Order"    •    ✓ 1.24s</span>', lens: true },
        "",
        '<span class="c-com">*** Keywords ***</span>',
        '<span class="c-kw">Complete Checkout</span>',
        '<span class="c-indent">    </span>[Arguments]    <span class="c-var">${card}</span>',
        '<span class="c-indent">    </span><span class="c-kw">Run Keyword If</span>    <span class="c-var">${card}</span>    Pay With Card',
        '<span class="c-indent">    </span><span class="c-var">${ORDER_ID}</span>    Confirm Order',
        '<span class="c-indent">    </span>[Teardown]    Close Browser',
        '<span class="c-indent">    </span><span class="c-kw">Log</span>    Order <span class="c-var">${ORDER_ID}</span>',
      ],
      outline: [
        { kind: "T", label: "Place Order", line: 2 },
        { kind: "K", label: "Complete Checkout", line: 11 },
        { kind: "V", label: "${BASE_URL}", line: 4 },
      ],
      keywords: [
        { name: "Complete Checkout", meta: "5 args · workspace" },
        { name: "Open Checkout Page", meta: "2 args · workspace" },
        { name: "Pay With Card", meta: "3 args · Browser" },
      ],
    },

    "pages/checkoutpage": {
      name: "CheckoutPage.resource",
      dot: "res",
      path: ["POM", "Keywords", "UI", "Pages", "CheckoutPage.resource"],
      lang: "Robot Framework · UTF-8",
      defaultLine: 8,
      lines: [
        '<span class="c-com">*** Settings ***</span>',
        'Resource    ../../../Resources/Variables/Constants.resource',
        'Library     Browser',
        "",
        '<span class="c-com">*** Keywords ***</span>',
        '<span class="c-kw">Open Checkout Page</span>',
        '<span class="c-indent">    </span>[Arguments]    <span class="c-var">${base_url}</span>',
        '<span class="c-indent">    </span><span class="c-kw">New Page</span>    <span class="c-var">${base_url}</span>/checkout',
        '<span class="c-indent">    </span><span class="c-kw">Wait For Elements State</span>    css=.checkout    visible',
        "",
        '<span class="c-kw">Complete Checkout</span>',
        '<span class="c-indent">    </span>[Arguments]    <span class="c-var">${card}</span>',
        '<span class="c-indent">    </span><span class="c-kw">Run Keyword If</span>    <span class="c-var">${card}</span>    Pay With Card    <span class="c-var">${card}</span>',
        '<span class="c-indent">    </span><span class="c-var">${ORDER_ID}=</span>    Confirm Order',
        '<span class="c-indent">    </span><span class="c-kw">Log</span>    Order <span class="c-var">${ORDER_ID}</span>',
        '<span class="c-indent">    </span><span class="c-kw">RETURN</span>    <span class="c-var">${ORDER_ID}</span>',
      ],
      outline: [
        { kind: "K", label: "Open Checkout Page", line: 6 },
        { kind: "K", label: "Complete Checkout", line: 11 },
        { kind: "V", label: "${base_url}", line: 7 },
      ],
      keywords: [
        { name: "Open Checkout Page", meta: "2 args · this file" },
        { name: "Complete Checkout", meta: "2 args · this file" },
        { name: "Pay With Card", meta: "3 args · Browser" },
      ],
    },

    "modules/payment": {
      name: "Payment.resource",
      dot: "res",
      path: ["POM", "Keywords", "UI", "Modules", "Payment.resource"],
      lang: "Robot Framework · UTF-8",
      defaultLine: 7,
      lines: [
        '<span class="c-com">*** Settings ***</span>',
        'Library     Browser',
        "",
        '<span class="c-com">*** Keywords ***</span>',
        '<span class="c-kw">Pay With Card</span>',
        '<span class="c-indent">    </span>[Arguments]    <span class="c-var">${card}</span>',
        '<span class="c-indent">    </span><span class="c-kw">Fill Text</span>    css=[name="card"]    <span class="c-var">${card}</span>',
        '<span class="c-indent">    </span><span class="c-kw">Click</span>    css=[data-action="pay"]',
        "",
        '<span class="c-kw">Confirm Order</span>',
        '<span class="c-indent">    </span><span class="c-kw">Click</span>    css=[data-action="confirm"]',
        '<span class="c-indent">    </span><span class="c-var">${order_id}=</span>    Get Text    css=.order-id',
        '<span class="c-indent">    </span><span class="c-kw">RETURN</span>    <span class="c-var">${order_id}</span>',
      ],
      outline: [
        { kind: "K", label: "Pay With Card", line: 5 },
        { kind: "K", label: "Confirm Order", line: 10 },
        { kind: "V", label: "${card}", line: 6 },
      ],
      keywords: [
        { name: "Pay With Card", meta: "3 args · this file" },
        { name: "Confirm Order", meta: "0 args · this file" },
        { name: "Open Checkout Page", meta: "2 args · Pages" },
      ],
    },

    "tests/smoke": {
      name: "Smoke.robot",
      dot: "rf",
      path: ["POM", "Tests", "Smoke.robot"],
      lang: "Robot Framework · UTF-8",
      defaultLine: 7,
      lines: [
        '<span class="c-com">*** Settings ***</span>',
        'Resource    ../Keywords/UI/Pages/HomePage.resource',
        "",
        '<span class="c-com">*** Test Cases ***</span>',
        '<span class="c-kw">Open Home Page</span>',
        '<span class="c-indent">    </span>[Tags]    smoke',
        '<span class="c-indent">    </span>Open Home Page    <span class="c-var">${BASE_URL}</span>',
        '<span class="c-indent">    </span><span class="c-kw">Wait For Elements State</span>    css=.hero    visible',
        '<span class="c-indent">    </span><span class="c-kw">Log</span>    Smoke check passed',
      ],
      outline: [
        { kind: "T", label: "Open Home Page", line: 5 },
        { kind: "V", label: "${BASE_URL}", line: 7 },
      ],
      keywords: [
        { name: "Open Home Page", meta: "1 args · Pages" },
        { name: "Open Checkout Page", meta: "2 args · Pages" },
        { name: "Pay With Card", meta: "3 args · Modules" },
      ],
    },
  };

  const FILE_ORDER = Object.keys(FILES);
  const treeEl = document.querySelector(".tree");
  const tabsEl = document.getElementById("demoTabs");
  const crumbEl = document.getElementById("demoCrumb");
  const codeEl = document.getElementById("demoCode");
  const outlineEl = document.getElementById("demoOutline");
  const keywordsEl = document.getElementById("demoKeywords");
  const fileNameEl = document.getElementById("demoFileName");
  const cursorEl = document.getElementById("demoCursor");
  const langEl = document.getElementById("demoLang");
  if (!treeEl || !tabsEl || !crumbEl || !codeEl || !outlineEl || !keywordsEl) return;

  let openFiles = ["tests/checkout", "pages/checkoutpage"];
  let activeFile = "tests/checkout";
  let activeLine = FILES[activeFile].defaultLine;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function updateCursor() {
    if (!cursorEl) return;
    const el = codeEl.querySelector(`.ln[data-line="${activeLine}"]`);
    const len = el ? (el.textContent || "").length : 0;
    const col = Math.min(Math.max(1, len + 1), 80);
    cursorEl.textContent = `Ln ${activeLine}, Col ${col}`;
  }

  function renderTree() {
    treeEl.querySelectorAll("[data-file]").forEach((btn) => {
      const active = btn.dataset.file === activeFile;
      btn.classList.toggle("current", active);
      btn.classList.toggle("active", active);
      if (active) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
  }

  function renderTabs() {
    tabsEl.innerHTML = openFiles.map((key) => {
      const f = FILES[key];
      if (!f) return "";
      const active = key === activeFile;
      return (
        `<button type="button" class="tab${active ? " active" : ""}" data-file="${escapeHtml(key)}" title="${escapeHtml(f.path.join(" › "))}">` +
        `<span class="tab-dot ${f.dot}"></span>${escapeHtml(f.name)}` +
        (openFiles.length > 1 ? `<span class="tab-x" data-close="${escapeHtml(key)}" aria-label="Close ${escapeHtml(f.name)}">×</span>` : "") +
        `</button>`
      );
    }).join("") + '<button type="button" class="tab tab-plus" data-action="plus" aria-label="Open another file">+</button>';
  }

  function renderCrumb(file) {
    const parts = file.path.map((p, i) => (i === file.path.length - 1 ? `<b>${escapeHtml(p)}</b>` : `<span>${escapeHtml(p)}</span>`));
    crumbEl.innerHTML = parts.join("<i>›</i>") + '<span class="crumb-ok">✓ layer rules OK</span>';
  }

  function renderCode(file) {
    codeEl.innerHTML = file.lines.map((line, idx) => {
      const n = idx + 1;
      const isObj = line && typeof line === "object";
      const html = isObj ? line.html : line;
      const classes = ["ln"];
      if (isObj && line.lens) classes.push("lens");
      if (n === activeLine) classes.push("active-line");
      return `<div class="${classes.join(" ")}" data-n="${n}" data-line="${n}">${html ?? ""}</div>`;
    }).join("");
  }

  function renderOutline(file) {
    outlineEl.innerHTML = file.outline.map((o) => {
      const active = o.line === activeLine ? " active" : "";
      const kindClass = o.kind === "T" ? "test" : o.kind === "V" ? "var" : "kw";
      return (
        `<button type="button" class="out-row${active}" data-line="${o.line}" title="Go to line ${o.line}">` +
        `<span class="out-ic ${kindClass}">${escapeHtml(o.kind)}</span> ${escapeHtml(o.label)}</button>`
      );
    }).join("");
  }

  function renderKeywords(file) {
    keywordsEl.innerHTML = file.keywords.map((k) =>
      `<div class="kw-row"><b>${escapeHtml(k.name)}</b><span>${escapeHtml(k.meta)}</span></div>`
    ).join("");
  }

  function renderAll() {
    const file = FILES[activeFile];
    if (!file) return;
    if (!file.lines.some((_, i) => i + 1 === activeLine)) activeLine = file.defaultLine;
    renderTree();
    renderTabs();
    renderCrumb(file);
    renderCode(file);
    renderOutline(file);
    renderKeywords(file);
    if (fileNameEl) fileNameEl.textContent = file.name;
    if (langEl) langEl.textContent = file.lang;
    updateCursor();
  }

  function setActiveLine(line) {
    const file = FILES[activeFile];
    if (!file || !Number.isFinite(line) || line < 1 || line > file.lines.length) return;
    activeLine = line;
    codeEl.querySelectorAll(".ln").forEach((el) => {
      el.classList.toggle("active-line", Number(el.dataset.line) === activeLine);
    });
    outlineEl.querySelectorAll(".out-row").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.line) === activeLine);
    });
    updateCursor();
  }

  function openFile(key) {
    if (!FILES[key]) return;
    if (!openFiles.includes(key)) {
      if (openFiles.length >= 3) {
        const idx = openFiles.findIndex((k) => k !== activeFile);
        if (idx >= 0) openFiles.splice(idx, 1);
      }
      openFiles.push(key);
    }
    activeFile = key;
    activeLine = FILES[key].defaultLine;
    renderAll();
  }

  function closeFile(key) {
    if (openFiles.length <= 1) return;
    const idx = openFiles.indexOf(key);
    if (idx < 0) return;
    openFiles.splice(idx, 1);
    if (activeFile === key) {
      activeFile = openFiles[Math.min(idx, openFiles.length - 1)];
      activeLine = FILES[activeFile].defaultLine;
    }
    renderAll();
  }

  treeEl.addEventListener("click", (e) => {
    const row = e.target instanceof Element ? e.target.closest("[data-file]") : null;
    if (row) openFile(row.dataset.file);
  });

  tabsEl.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    const close = e.target.closest("[data-close]");
    if (close) {
      e.stopPropagation();
      closeFile(close.dataset.close);
      return;
    }
    const plus = e.target.closest('[data-action="plus"]');
    if (plus) {
      const next = FILE_ORDER.find((k) => !openFiles.includes(k));
      if (next) openFile(next);
      return;
    }
    const tab = e.target.closest("[data-file]");
    if (tab && FILES[tab.dataset.file]) openFile(tab.dataset.file);
  });

  outlineEl.addEventListener("click", (e) => {
    const row = e.target instanceof Element ? e.target.closest("[data-line]") : null;
    if (row) setActiveLine(Number(row.dataset.line));
  });

  codeEl.addEventListener("click", (e) => {
    const line = e.target instanceof Element ? e.target.closest("[data-line]") : null;
    if (line) setActiveLine(Number(line.dataset.line));
  });

  renderAll();
})();
