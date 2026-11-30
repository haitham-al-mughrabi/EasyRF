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
async function refresh() {
  const el = document.getElementById("state");
  const ul = document.getElementById("tabs");
  const hist = document.getElementById("hist");
  const portInput = document.getElementById("port");
  try {
    const s = await bg({ action: "status" });
    portInput.value = s.port;
    el.innerHTML = s.connected
      ? `<span class="ok">● Connected</span> <span style="color:var(--muted)">ws://127.0.0.1:${s.port}</span>`
      : `<span class="bad">● Not connected</span><div style="color:var(--muted)">${escapeHtml(s.lastError || "")}</div>`;
    ul.innerHTML = s.tabs.length
      ? s.tabs.map((t) => `<li>${escapeHtml(t.title || t.url)}<code>${escapeHtml((t.url || "").slice(0, 100))}</code></li>`).join("")
      : `<li style="color:var(--muted)">no scriptable tabs (open an https page)</li>`;
    const h = await bg({ action: "history" });
    hist.innerHTML = h.items.length
      ? h.items.map((it, i) => `<li data-i="${i}" title="${escapeHtml(it.expression)}"><span class="hist"><code>${escapeHtml(it.expression)}</code>${badgeFor(it.count)}</span><code>${escapeHtml((it.url || "").slice(0, 80))}</code></li>`).join("")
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
    el.innerHTML = `<span class="bad">● Error</span><div style="color:var(--muted)">${escapeHtml(String(e.message || e))}</div>`;
  }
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
