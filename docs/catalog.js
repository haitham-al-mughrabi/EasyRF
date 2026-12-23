// Tabs, category chips and search for the code editor feature catalog.
(() => {
  "use strict";

  const search = document.getElementById("catalogSearch");
  const grid = document.getElementById("catalogGrid");
  const tabsEl = document.getElementById("catalogTabs");
  const catsEl = document.getElementById("catalogCats");
  const countEl = document.getElementById("catalogCount");
  const emptyEl = document.getElementById("catalogEmpty");
  if (!search || !grid || !tabsEl || !catsEl) return;

  const TABS = [
    { id: "writing", label: "Writing", glyph: "✎" },
    { id: "navigation", label: "Navigation", glyph: "↗" },
    { id: "quality", label: "Quality", glyph: "✓" },
    { id: "format", label: "Format & save", glyph: "⇩" },
    { id: "customize", label: "Customize", glyph: "◈" },
    { id: "all", label: "All", glyph: "▦" },
  ];

  const groups = Array.from(grid.querySelectorAll(".catalog-group")).map((el) => {
    const classes = Array.from(el.classList);
    const color = classes.find((c) => c.startsWith("cat-")) || "";
    const titleEl = el.querySelector(".catalog-group-title");
    return {
      el,
      tab: el.dataset.tab || "all",
      cat: el.dataset.cat || el.dataset.tab || "all",
      label: el.dataset.label || (titleEl ? titleEl.textContent.trim() : el.dataset.cat || ""),
      title: titleEl ? titleEl.textContent.trim() : "",
      color,
      items: Array.from(el.querySelectorAll(".catalog-item")),
    };
  });

  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let activeTab = "writing";
  let activeCat = "all";

  function tabCount(tabId) {
    if (tabId === "all") return total;
    return groups.filter((g) => g.tab === tabId).reduce((n, g) => n + g.items.length, 0);
  }

  function groupsForTab(tabId) {
    return tabId === "all" ? groups : groups.filter((g) => g.tab === tabId);
  }

  function renderTabs() {
    tabsEl.innerHTML = TABS.map((t) => {
      const active = t.id === activeTab;
      return (
        `<button type="button" class="catalog-tab${active ? " active" : ""}" role="tab" aria-selected="${active}" data-tab="${t.id}">` +
        `<span class="catalog-tab-glyph" aria-hidden="true">${t.glyph}</span>${escapeHtml(t.label)}` +
        `<span class="tab-count">${tabCount(t.id)}</span></button>`
      );
    }).join("");
  }

  function renderCats() {
    const visibleGroups = groupsForTab(activeTab);
    if (activeCat !== "all" && !visibleGroups.some((g) => g.cat === activeCat)) activeCat = "all";
    const allCount = visibleGroups.reduce((n, g) => n + g.items.length, 0);
    const chips = [
      '<span class="catalog-cats-label">Categories</span>',
      `<button type="button" class="catalog-cat${activeCat === "all" ? " active" : ""}" data-cat="all" aria-pressed="${activeCat === "all"}">All <span class="cat-count">${allCount}</span></button>`,
    ];
    for (const g of visibleGroups) {
      const active = activeCat === g.cat;
      chips.push(
        `<button type="button" class="catalog-cat ${g.color}${active ? " active" : ""}" data-cat="${escapeHtml(g.cat)}" aria-pressed="${active}" title="${escapeHtml(g.title)}">` +
        `<i class="catalog-cat-dot" aria-hidden="true"></i>${escapeHtml(g.label)} <span class="cat-count">${g.items.length}</span></button>`
      );
    }
    catsEl.innerHTML = chips.join("");
  }

  function applyFilter() {
    const query = search.value.trim().toLowerCase();
    const tokens = query.split(/\s+/).filter(Boolean);
    let visibleTotal = 0;

    for (const g of groups) {
      let shown = 0;
      for (const item of g.items) {
        const haystack = item.textContent.toLowerCase();
        const match = tokens.length === 0 || tokens.every((t) => haystack.includes(t));
        item.hidden = tokens.length > 0 && !match;
        if (!item.hidden) shown++;
      }
      if (tokens.length > 0) {
        const showGroup = shown > 0;
        g.el.hidden = !showGroup;
        if (showGroup) g.el.open = true;
        if (showGroup) visibleTotal += shown;
      } else {
        const showGroup = (activeTab === "all" || g.tab === activeTab) && (activeCat === "all" || g.cat === activeCat);
        g.el.hidden = !showGroup;
        if (showGroup) {
          g.el.open = true;
          visibleTotal += shown;
        }
      }
    }

    if (countEl) {
      if (query) {
        countEl.textContent = `${visibleTotal} of ${total} features`;
      } else {
        const visibleGroups = groups.filter((g) => !g.el.hidden).length;
        countEl.textContent = `${visibleTotal} features · ${visibleGroups} ${visibleGroups === 1 ? "category" : "categories"}`;
      }
    }
    if (emptyEl) emptyEl.hidden = visibleTotal !== 0;
  }

  function refresh() {
    renderTabs();
    renderCats();
    applyFilter();
  }

  tabsEl.addEventListener("click", (e) => {
    const btn = e.target instanceof Element ? e.target.closest("[data-tab]") : null;
    if (!btn) return;
    activeTab = btn.dataset.tab;
    activeCat = "all";
    if (search.value) search.value = "";
    refresh();
  });

  catsEl.addEventListener("click", (e) => {
    const btn = e.target instanceof Element ? e.target.closest("[data-cat]") : null;
    if (!btn) return;
    activeCat = btn.dataset.cat;
    if (search.value) search.value = "";
    refresh();
  });

  search.addEventListener("input", applyFilter);
  search.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      search.value = "";
      applyFilter();
    }
  });

  refresh();
})();
