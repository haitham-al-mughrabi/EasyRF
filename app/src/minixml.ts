// Minimal XML event parser for machine-generated Office XML (xlsx/docx).
// Handles: default/prefixed namespaces, attributes ("/' quotes), self-closing
// tags, comments, PIs, CDATA, entity refs in text. NOT a general XML parser
// (no DTD, no validation) — but fully deterministic and unit-testable.

export type XmlHandler = {
  onOpen: (local: string, attrs: Record<string, string>, selfClosing: boolean) => void;
  onText: (text: string) => void;
  onClose: (local: string) => void;
};

function localName(qname: string): string {
  const i = qname.indexOf(":");
  return i < 0 ? qname : qname.slice(i + 1);
}

function parseAttrs(s: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    attrs[localName(m[1])] = m[3] !== undefined ? m[3] : m[4];
  }
  return attrs;
}

export function walkXml(xml: string, h: XmlHandler): void {
  let i = 0;
  const n = xml.length;
  while (i < n) {
    const lt = xml.indexOf("<", i);
    if (lt < 0) {
      // Trailing text (whitespace included — callers decide what matters).
      h.onText(xml.slice(i));
      break;
    }
    if (lt > i) h.onText(xml.slice(i, lt));
    // Comment
    if (xml.startsWith("<!--", lt)) {
      const end = xml.indexOf("-->", lt + 4);
      i = end < 0 ? n : end + 3;
      continue;
    }
    // Processing instruction
    if (xml.startsWith("<?", lt)) {
      const end = xml.indexOf("?>", lt + 2);
      i = end < 0 ? n : end + 2;
      continue;
    }
    // CDATA
    if (xml.startsWith("<![CDATA[", lt)) {
      const end = xml.indexOf("]]>", lt + 9);
      const cdata = end < 0 ? xml.slice(lt + 9) : xml.slice(lt + 9, end);
      h.onText(cdata);
      i = end < 0 ? n : end + 3;
      continue;
    }
    const gt = xml.indexOf(">", lt + 1);
    if (gt < 0) break;
    const inner = xml.slice(lt + 1, gt).trim();
    if (inner.startsWith("!")) {
      i = gt + 1; // DOCTYPE / other declarations: skip
      continue;
    }
    if (inner.startsWith("/")) {
      h.onClose(localName(inner.slice(1).trim().split(/\s+/)[0]));
    } else {
      const selfClosing = inner.endsWith("/");
      const body = selfClosing ? inner.slice(0, -1).trim() : inner;
      const sp = body.search(/\s/);
      const qname = sp < 0 ? body : body.slice(0, sp);
      const attrs = sp < 0 ? {} : parseAttrs(body.slice(sp + 1));
      h.onOpen(localName(qname), attrs, selfClosing);
      if (selfClosing) h.onClose(localName(qname));
    }
    i = gt + 1;
  }
}
