async function bg(msg) {
  const r = await chrome.runtime.sendMessage(msg);
  if (!r?.ok) throw new Error(r?.error || "background unreachable");
  return r.data;
}
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function badgeFor(count) {
  const cls = count === 1 ? "one" : count === 0 ? "zero" : "many";
  return `<span class="badge ${cls}">${count} match${count === 1 ? "" : "es"}</span>`;
}
function favImg(fav, cls) {
  if (!fav) return "";
  // NOTE: no onerror="" attribute here — MV3 content-security-policy
  // (script-src 'self') blocks inline event handlers. Broken icons are
  // removed by the delegated error listener below instead.
  return `<img class="${cls}" src="${escapeHtml(fav)}" />`;
}
// Delegated replacement for img onerror: resource errors don't bubble,
// but a capture-phase listener catches them.
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t && t.tagName === "IMG" && t.classList && t.classList.contains("fav")) t.remove();
}, true);
function readinessBadge(probe) {
  // The indicator: is the page I'm looking at actually bridged?
  if (!probe) return `<span class="pill wait"><span class="d"></span>unknown</span>`;
  if (probe.ready) return `<span class="pill on"><span class="d"></span>page connected</span>`;
  if (probe.reason === "blocked") return `<span class="pill off"><span class="d"></span>can't run here</span>`;
  if (probe.reason === "gone") return `<span class="pill off"><span class="d"></span>tab closed</span>`;
  return `<span class="pill wait"><span class="d"></span>not injected — reload tab</span>`;
}

let lastState = null;

async function refresh() {
  try {
    const s = await bg({ action: "status" });
    lastState = s;
    document.getElementById("ver").textContent = "v" + (chrome.runtime.getManifest().version || "");

    // --- connection pill ---
    const pill = document.getElementById("connPill");
    const errBox = document.getElementById("connErr");
    if (s.connected) {
      pill.className = "pill on";
      pill.innerHTML = `<span class="d"></span>Connected · :${s.port}`;
      errBox.style.display = "none";
    } else {
      pill.className = "pill off";
      pill.innerHTML = `<span class="d"></span>Not connected`;
      errBox.style.display = s.lastError ? "block" : "none";
      errBox.textContent = s.lastError || "";
    }
    document.getElementById("port").value = s.port;

    // --- THIS PAGE card: the tab the user is viewing + bridge readiness ---
    const box = document.getElementById("thisPage");
    const active = s.tabs.find((t) => t.tab_id === s.activeTabId) || null;
    if (!active) {
      box.innerHTML = `<div class="hint">No scriptable page in focus — open an <b>https</b> page. (Cert-error, chrome:// and blank pages can never run extensions.)</div>`;
    } else {
      box.innerHTML =
        `<div class="page">${favImg(active.fav, "fav")}<div style="flex:1;min-width:0">` +
        `<div class="tt">${escapeHtml(active.title || active.url)}</div>` +
        `<div class="uu">${escapeHtml((active.url || "").slice(0, 110))}</div>` +
        `<div class="st">${readinessBadge(s.activeProbe)}${s.activeProbe?.ready ? "" : ` <span style="color:var(--muted);font-size:11px">${probeHint(s.activeProbe)}</span>`}</div>` +
        `</div></div>`;
    }

    // --- tabs (active highlighted, click to switch) ---
    const ul = document.getElementById("tabs");
    ul.innerHTML = s.tabs.length
      ? s.tabs.map((t) => (
        `<li data-id="${t.tab_id}" class="${t.tab_id === s.activeTabId ? "active" : ""}">` +
        `${favImg(t.fav, "fav")}<span class="tx"><span class="t">${escapeHtml(t.title || t.url)}</span>` +
        `<code>${escapeHtml((t.url || "").slice(0, 100))}</code></span>` +
        (t.tab_id === s.activeTabId ? `<span class="viewpill">👁 viewing</span>` : "") +
        `</li>`
      )).join("")
      : `<li style="color:var(--muted)">no scriptable tabs (open an https page)</li>`;
    for (const li of ul.querySelectorAll("li[data-id]")) {
      li.addEventListener("click", async () => {
        try {
          await bg({ action: "activateTab", tabId: Number(li.dataset.id) });
          setTimeout(refresh, 400);
        } catch {}
      });
    }

    // --- history ---
    const hist = document.getElementById("hist");
    const h = await bg({ action: "history" });
    hist.innerHTML = h.items.length
      ? h.items.map((it, i) => `<li data-i="${i}" title="${escapeHtml(it.expression)}"><span class="tx hist"><code>${escapeHtml(it.expression)}</code></span>${badgeFor(it.count)}</li>`).join("")
      : `<li style="color:var(--muted)">nothing tested yet</li>`;
    for (const li of hist.querySelectorAll("li[data-i]")) {
      li.addEventListener("click", async () => {
        const it = h.items[Number(li.dataset.i)];
        if (!it) return;
        document.getElementById("expr").value = it.expression;
        await runTest();
      });
    }
  } catch (e) {
    document.getElementById("connPill").className = "pill off";
    document.getElementById("connPill").innerHTML = `<span class="d"></span>Error`;
  }
}

function probeHint(probe) {
  if (!probe || probe.ready) return "";
  if (probe.reason === "blocked") return "— open the real https page.";
  return "— press ↻ in the address bar once.";
}

async function runTest() {
  const res = document.getElementById("testRes");
  const expr = document.getElementById("expr").value.trim();
  if (!expr) return;
  res.textContent = "…";
  try {
    const r = await bg({ action: "testLocator", expression: expr });
    res.innerHTML = `${badgeFor(r.count)} <span style="color:var(--muted)">${escapeHtml(r.kind)}${r.skippedRestricted ? ` · ${r.skippedRestricted} restricted frame(s) skipped` : ""}</span>`;
    void refresh();
  } catch (e) {
    res.innerHTML = `<span style="color:var(--red)">${escapeHtml(String(e.message || e))}</span>`;
  }
}

document.getElementById("save").addEventListener("click", async () => {
  const p = parseInt(document.getElementById("port").value, 10);
  if (Number.isFinite(p)) await bg({ action: "setPort", port: p });
  void refresh();
});
document.getElementById("retry").addEventListener("click", async () => {
  await bg({ action: "reconnect" });
  setTimeout(refresh, 800);
});
document.getElementById("test").addEventListener("click", runTest);
document.getElementById("expr").addEventListener("keydown", (e) => { if (e.key === "Enter") void runTest(); });
document.getElementById("clearHist").addEventListener("click", async () => {
  await bg({ action: "clearHistory" });
  void refresh();
});
void refresh();
setInterval(() => void refresh(), 2500); // live "this page" indicator
