// Search/filter for the code editor full feature catalog.
(() => {
  "use strict";

  const search = document.getElementById("catalogSearch");
  const grid = document.getElementById("catalogGrid");
  if (!search || !grid) return;

  const groups = Array.from(grid.querySelectorAll(".catalog-group"));
  const countEl = document.getElementById("catalogCount");
  const emptyEl = document.getElementById("catalogEmpty");
  const itemsOf = (group) => Array.from(group.querySelectorAll(".catalog-item"));
  const total = groups.reduce((n, g) => n + itemsOf(g).length, 0);

  function applyFilter() {
    const query = search.value.trim().toLowerCase();
    const tokens = query.split(/\s+/).filter(Boolean);
    let visibleTotal = 0;

    for (const group of groups) {
      let shown = 0;
      for (const item of itemsOf(group)) {
        const haystack = item.textContent.toLowerCase();
        const match = tokens.every((t) => haystack.includes(t));
        item.hidden = !match;
        if (match) shown++;
      }
      visibleTotal += shown;
      group.hidden = shown === 0;
      if (tokens.length && shown > 0) group.open = true;
      if (!tokens.length) group.open = true;
    }

    if (countEl) {
      countEl.textContent = query
        ? `${visibleTotal} of ${total} features`
        : `${total} features in 13 groups`;
    }
    if (emptyEl) emptyEl.hidden = visibleTotal !== 0;
  }

  search.addEventListener("input", applyFilter);
  search.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      search.value = "";
      applyFilter();
    }
  });
  applyFilter();
})();
