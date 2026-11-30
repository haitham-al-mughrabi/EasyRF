async function bg(msg) {
  const r = await chrome.runtime.sendMessage(msg);
  if (!r?.ok) throw new Error(r?.error || "background unreachable");
  return r.data;
}
async function refresh() {
  const el = document.getElementById("state");
  const ul = document.getElementById("tabs");
  const portInput = document.getElementById("port");
  try {
    const s = await bg({ action: "status" });
    portInput.value = s.port;
    el.innerHTML = s.connected
      ? `<span class="ok">● Connected</span> <span class="muted">ws://127.0.0.1:${s.port}</span>`
      : `<span class="bad">● Not connected</span> <div class="muted">${s.lastError || ""}</div>`;
    ul.innerHTML = s.tabs.length
      ? s.tabs.map((t) => `<li>${escapeHtml(t.title || t.url)}<br><code>${escapeHtml(t.url.slice(0, 90))}</code></li>`).join("")
      : `<li class="muted">no browsable tabs</li>`;
  } catch (e) {
    el.innerHTML = `<span class="bad">● Error</span> <div class="muted">${escapeHtml(String(e.message || e))}</div>`;
  }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
void refresh();
