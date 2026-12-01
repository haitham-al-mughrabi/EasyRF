/* EasyRF Locator Bridge — page-context hook (MAIN world, document_start).
 *
 * Runs before any page script. Transparently wraps addEventListener and
 * stamps each subscribed element with `data-easyrf-listen="<types>"` plus a
 * page-wide counter on <html data-easyrf-lcount>. Attributes (unlike JS
 * heap state) are visible from the isolated content-script world, so the
 * floating inspector can show which events each element REALLY listens to —
 * something no post-hoc API can provide.
 */
(() => {
  if (window.__easyrfHook) return;
  window.__easyrfHook = true;
  const MARK = "data-easyrf-listen";
  const COUNT = "data-easyrf-lcount";
  const MAX_TYPES = 12;
  const EVT_RE = /^[a-z][a-z0-9-]*$/i;
  try {
    const proto = EventTarget.prototype;
    const orig = proto.addEventListener;
    if (typeof orig !== "function") return;
    proto.addEventListener = function (type, listener, options) {
      try {
        if (typeof type === "string" && EVT_RE.test(type) && this instanceof Element) {
          const cur = this.getAttribute(MARK) || "";
          const set = new Set(cur.split(" ").filter(Boolean));
          if (!set.has(type) && set.size < MAX_TYPES) {
            set.add(type);
            this.setAttribute(MARK, Array.from(set).join(" "));
            const root = this.ownerDocument ? this.ownerDocument.documentElement : null;
            if (root) {
              const n = parseInt(root.getAttribute(COUNT) || "0", 10) || 0;
              root.setAttribute(COUNT, String(n + 1));
            }
          }
        }
      } catch {}
      return orig.call(this, type, listener, options);
    };
  } catch {}
})();
