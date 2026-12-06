import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { useT } from "./i18n";
import { confirmNative, copyFallback } from "./dialog";
import { formatDateTime } from "./format";
import { Bot, CircleDot, FileCode, Play, Radio, Send, SquareTerminal, X } from "lucide-react";

type KV = { k: string; v: string };
type ApiResp = { status: number; status_text: string; elapsed_ms: number; size: number; timings?: { dns_ms: number; tcp_ms: number; tls_ms: number; ttfb_ms: number; total_ms: number }; headers: { name: string; value: string }[]; body: string };
type Rule = { id: string; kind: "status" | "contains" | "json" | "time" | "header"; path: string; expected: string };
const RULE_KEY = "easyrf.api.rules.v1";
type HistEntry = {
  ts: number; root: string; method: string; url: string;
  params: KV[]; headers: KV[]; body: string; contentType: string;
  authType: string; authToken: string; authUser: string; authPass: string;
};
type ApiEnv = { name: string; vars: KV[] };
const ENV_KEY = "easyrf.api.envs.v1";

const HIST_KEY = "easyrf.api.history.v1";
type SavedReq = {
  id: string; name: string; method: string; url: string;
  params: KV[]; headers: KV[]; body: string; contentType: string;
  authType: string; authToken: string; authUser: string; authPass: string;
  enabled?: boolean;
};
type ApiCollection = { id: string; name: string; requests: SavedReq[] };
const COLL_KEY = "easyrf.api.collections.v1";
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const CONTENT_TYPES = ["application/json", "application/x-www-form-urlencoded", "text/plain", "application/xml"];

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Minimal JSON syntax highlighter for the response viewer. Theme-aware via
// CSS variables so it reads well in dark and light mode.
function highlightJson(src: string): { __html: string } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(src);
  } catch {
    return null;
  }
  const pretty = JSON.stringify(parsed, null, 2);
  const esc = escapeHtml(pretty);
  const html = esc.replace(/("(\\u[0-9a-fA-F]{4}|\\[^u]|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(\.\d+)?([eE][+-]?\d+)?/g,
    (m: string, str: string | undefined, _e1: string, colon: string | undefined, bool: string | undefined) => {
      if (str) return colon ? `<span class="jk">${str}</span>${colon}` : `<span class="js">${str}</span>`;
      if (bool) return `<span class="jb">${bool}</span>`;
      return `<span class="jn">${m}</span>`;
    });
  return { __html: html };
}

function fmtSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

// Parse a pasted curl command into request fields. Handles quoted tokens,
// line continuations, -X, -H, --data-* (incl. urlencode → params), -u.
function parseCurl(cmd: string): { method: string; url: string; headers: KV[]; body: string; params: KV[]; basic?: { user: string; pass: string } } | null {
  const cleaned = cmd.replace(/\\\r?\n/g, " ");
  const tokens: string[] = [];
  let cur = "";
  let q: string | null = null;
  for (let i = 0; i < cleaned.length; i++) {
    const c = cleaned[i];
    if (q) {
      if (c === q) q = null;
      else if (c === "\\" && i + 1 < cleaned.length) cur += cleaned[++i];
      else cur += c;
    } else if (c === '"' || c === "'") q = c;
    else if (/\s/.test(c)) {
      if (cur) { tokens.push(cur); cur = ""; }
    } else cur += c;
  }
  if (cur) tokens.push(cur);
  if (!tokens.length || !/(^|\/)curl(\.exe)?$/.test(tokens[0])) return null;
  let method = "GET";
  let url = "";
  const headers: KV[] = [];
  let body = "";
  const params: KV[] = [];
  let basic: { user: string; pass: string } | undefined;
  const dataFlags = ["-d", "--data", "--data-raw", "--data-binary", "--data-ascii", "--data-urlencode"];
  for (let i = 1; i < tokens.length; i++) {
    const t = tokens[i];
    const next = () => tokens[++i] ?? "";
    if (t === "-X" || t === "--request") method = next().toUpperCase() || "GET";
    else if (t === "-H" || t === "--header") {
      const h = next();
      const idx = h.indexOf(":");
      if (idx > 0) headers.push({ k: h.slice(0, idx).trim(), v: h.slice(idx + 1).trim() });
    } else if (dataFlags.includes(t)) {
      let d = next().replace(/^\$/, "");
      if (t === "--data-urlencode" && d.includes("=") && !d.trimStart().startsWith("{")) {
        const eq = d.indexOf("=");
        params.push({ k: d.slice(0, eq), v: d.slice(eq + 1) });
      } else {
        body += (body ? "\n" : "") + d;
      }
      if (method === "GET") method = "POST";
    } else if (t === "-u" || t === "--user") {
      const u = next();
      const idx = u.indexOf(":");
      basic = { user: idx >= 0 ? u.slice(0, idx) : u, pass: idx >= 0 ? u.slice(idx + 1) : "" };
    } else if (!t.startsWith("-") && !url) url = t;
  }
  if (!url) return null;
  const qi = url.indexOf("?");
  if (qi >= 0) {
    for (const part of url.slice(qi + 1).split("&")) {
      if (!part) continue;
      const eq = part.indexOf("=");
      try {
        params.push({ k: decodeURIComponent(eq < 0 ? part : part.slice(0, eq)), v: eq < 0 ? "" : decodeURIComponent(part.slice(eq + 1)) });
      } catch {
        params.push({ k: part, v: "" });
      }
    }
    url = url.slice(0, qi);
  }
  return { method, url, headers, body, params, basic };
}

// Dot-path lookup for the JSON assertion (a.b.0).
function jsonPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split(".").filter(Boolean)) {
    if (cur == null) return undefined;
    if (Array.isArray(cur)) {
      const i = Number(seg);
      cur = Number.isInteger(i) ? cur[i] : undefined;
    } else if (typeof cur === "object") {
      cur = (cur as Record<string, unknown>)[seg];
    } else return undefined;
  }
  return cur;
}
function resolveVars(text: string, vars: { name: string; value: string }[]): string {
  let out = text;
  for (const v of vars) {
    if (v.name && out.includes(v.name)) out = out.split(v.name).join(v.value);
  }
  return out;
}

// Substitute variables: active environment first, then the workspace index.
function resolveAll(text: string, env: Map<string, string>, vars: { name: string; value: string }[]): string {
  let out = text;
  env.forEach((v, k) => {
    if (k && out.includes(k)) out = out.split(k).join(v);
  });
  return resolveVars(out, vars);
}

function KvEditor({ rows, onChange, keyPh, valPh }: {
  rows: KV[]; onChange: (r: KV[]) => void; keyPh: string; valPh: string;
}) {
  const set = (i: number, field: "k" | "v", val: string) => {
    const next = rows.map((r, j) => (j === i ? { ...r, [field]: val } : r));
    if (i === next.length - 1 && (next[i].k || next[i].v)) next.push({ k: "", v: "" });
    onChange(next.filter((r, j) => j === next.length - 1 || r.k || r.v));
  };
  const list = [...rows, { k: "", v: "" }];
  return (
    <div>
      {list.map((r, i) => (
        <div key={i} className="row kv-row">
          <input value={r.k} onChange={(e) => set(i, "k", e.target.value)} placeholder={keyPh} style={{ flex: 1, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
          <input value={r.v} onChange={(e) => set(i, "v", e.target.value)} placeholder={valPh} style={{ flex: 2, minWidth: 0, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
          {(r.k || r.v) && (
            <button onClick={() => onChange(rows.filter((_, j) => j !== i))} title="Remove"><X size={13} /></button>
          )}
        </div>
      ))}
    </div>
  );
}

// Postman-style API client: build requests, resolve ${VAR} from the project
// index, send via the backend (no browser CORS limits), inspect responses.
export default function ApiClient({ root, variables }: {
  root: string; variables: { name: string; value: string }[];
}) {
  const { t, lang, numerals, calendar } = useT();
  const prefs = { lang, numerals, calendar };
  const [method, setMethod] = useState("GET");
  const [url, setUrl] = useState("");
  const [params, setParams] = useState<KV[]>([]);
  const [headers, setHeaders] = useState<KV[]>([]);
  const [body, setBody] = useState("");
  const [contentType, setContentType] = useState(CONTENT_TYPES[0]);
  const [authType, setAuthType] = useState("none");
  const [authToken, setAuthToken] = useState("");
  const [authUser, setAuthUser] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [timeoutSecs, setTimeoutSecs] = useState(30);
  const [reqTab, setReqTab] = useState<"params" | "headers" | "body" | "auth" | "tests" | "import" | "saved">("params");
  const [resTab, setResTab] = useState<"body" | "headers" | "preview">("body");
  const [pretty, setPretty] = useState(true);
  const [resp, setResp] = useState<ApiResp | null>(null);
  const [rules, setRules] = useState<Rule[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RULE_KEY) ?? "[]") as Rule[];
    } catch { return []; }
  });
  const [newKind, setNewKind] = useState<Rule["kind"]>("status");
  const [newPath, setNewPath] = useState("");
  const [newExpected, setNewExpected] = useState("");
  const [importText, setImportText] = useState("");
  const [history, setHistory] = useState<HistEntry[]>([]);
  const [collections, setCollections] = useState<ApiCollection[]>(() => {
    try {
      const all = JSON.parse(localStorage.getItem(COLL_KEY) ?? "[]") as (ApiCollection & { root: string })[];
      return all.filter((c) => c.root === root).map(({ id, name, requests }) => ({ id, name, requests: requests ?? [] }));
    } catch { return []; }
  });
  const [activeColl, setActiveColl] = useState<string | null>(null);
  const [newCollName, setNewCollName] = useState("");
  const [newReqName, setNewReqName] = useState("");
  const [runResults, setRunResults] = useState<{ id: string; name: string; pass: boolean; status: number; ms: number; detail: string }[] | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [thinkMs, setThinkMs] = useState(0);
  const [stopOnFail, setStopOnFail] = useState(true);
  const [envs, setEnvs] = useState<ApiEnv[]>(() => {
    try {
      return (JSON.parse(localStorage.getItem(ENV_KEY) ?? "{}") as { envs?: ApiEnv[] }).envs ?? [];
    } catch { return []; }
  });
  const [activeEnv, setActiveEnv] = useState<string>(() => {
    try {
      return (JSON.parse(localStorage.getItem(ENV_KEY) ?? "{}") as { active?: string }).active ?? "";
    } catch { return ""; }
  });
  const [envOpen, setEnvOpen] = useState(false);
  const [newEnvName, setNewEnvName] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [retries, setRetries] = useState(0);
  const [benchN, setBenchN] = useState(1);
  const [bench, setBench] = useState<{ n: number; ok: number; fail: number; min: number; avg: number; max: number; times: number[] } | null>(null);
  const [attempts, setAttempts] = useState(1);
  const [err, setErr] = useState("");
  const [headerFilter, setHeaderFilter] = useState("");
  const shownHeaders = useMemo(() => {
    if (!resp) return [];
    const q = headerFilter.trim().toLowerCase();
    if (!q) return resp.headers;
    return resp.headers.filter((h) => `${h.name} ${h.value}`.toLowerCase().includes(q));
  }, [resp, headerFilter]);

  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "[]") as HistEntry[];
      setHistory(all.filter((h) => h.root === root).slice(0, 20));
    } catch { /* ignore */ }
    setResp(null);
    setErr("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  const envMap = useMemo(() => {
    const m = new Map<string, string>();
    const e = envs.find((x) => x.name === activeEnv);
    if (e) {
      for (const p of e.vars) {
        if (!p.k) continue;
        m.set(p.k, p.v);
        if (!p.k.includes("{")) m.set(`\${${p.k}}`, p.v);
      }
    }
    return m;
  }, [envs, activeEnv]);

  const resolvedUrl = useMemo(() => resolveAll(url, envMap, variables), [url, envMap, variables]);
  const substituted = resolvedUrl !== url;

  function persistEnvs(next: ApiEnv[], active: string) {
    setEnvs(next);
    setActiveEnv(active);
    try { localStorage.setItem(ENV_KEY, JSON.stringify({ envs: next, active })); } catch { /* ignore */ }
  }

  function setEnvVars(name: string, vars: KV[]) {
    persistEnvs(envs.map((e) => (e.name === name ? { ...e, vars } : e)), activeEnv);
  }

  function buildHeaders(hs: KV[], bodyText: string, ct: string, aType: string, aToken: string, aUser: string, aPass: string): [string, string][] {
    const out: [string, string][] = hs.filter((h) => h.k.trim()).map((h) => [h.k.trim(), resolveAll(h.v, envMap, variables)]);
    const names = new Set(out.map(([k]) => k.toLowerCase()));
    if (aType === "bearer" && aToken && !names.has("authorization")) {
      out.push(["Authorization", `Bearer ${aToken}`]);
    } else if (aType === "basic" && (aUser || aPass) && !names.has("authorization")) {
      out.push(["Authorization", `Basic ${btoa(`${aUser}:${aPass}`)}`]);
    }
    if (bodyText.trim() && !names.has("content-type")) out.push(["Content-Type", ct]);
    return out;
  }

  function effectiveHeaders(): [string, string][] {
    return buildHeaders(headers, body, contentType, authType, authToken, authUser, authPass);
  }

  async function singleShot(): Promise<ApiResp> {
    return api.apiSend(
      method,
      resolvedUrl.trim(),
      effectiveHeaders(),
      params.filter((p) => p.k.trim()).map((p) => [p.k.trim(), resolveAll(p.v, envMap, variables)]),
      body.trim() ? resolveAll(body, envMap, variables) : undefined,
      Math.max(1, Math.min(300, timeoutSecs || 30))
    );
  }

  async function send() {
    if (sending || !resolvedUrl.trim()) return;
    setSending(true);
    setErr("");
    setAttempts(1);
    setBench(null);
    try {
      const runs = Math.max(1, Math.min(50, benchN || 1));
      const times: number[] = [];
      let ok = 0;
      let r: ApiResp | null = null;
      const maxTries = 1 + Math.max(0, Math.min(3, retries));
      for (let run = 0; run < runs; run++) {
        const t0 = Date.now();
        // Retries apply per run; benchmark repeats whole runs.
        let attemptResp: ApiResp | null = null;
        for (let attempt = 1; attempt <= maxTries; attempt++) {
          if (runs === 1) setAttempts(attempt);
          attemptResp = await singleShot();
          if (attemptResp.status >= 200 && attemptResp.status < 300) break;
        }
        r = attemptResp!;
        times.push(Date.now() - t0);
        if (r.status >= 200 && r.status < 300) ok++;
      }
      if (runs > 1) {
        setBench({
          n: runs, ok, fail: runs - ok,
          min: Math.min(...times), max: Math.max(...times),
          avg: Math.round(times.reduce((a, b) => a + b, 0) / times.length),
          times: times.slice(0, 50),
        });
      }
      const final = r!;
      setResp(final);
      setResTab("body");
      const entry: HistEntry = {
        ts: Date.now(), root, method, url,
        params: params.filter((p) => p.k || p.v),
        headers: headers.filter((h) => h.k || h.v),
        body, contentType, authType, authToken, authUser, authPass,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 20);
        try {
          const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "[]") as HistEntry[];
          localStorage.setItem(HIST_KEY, JSON.stringify([...next, ...all.filter((h) => h.root !== root)].slice(0, 60)));
        } catch { /* ignore */ }
        return next;
      });
    } catch (e: any) {
      setResp(null);
      setErr(String(e));
    } finally {
      setSending(false);
    }
  }

  function restore(h: HistEntry) {
    setMethod(h.method);
    setUrl(h.url);
    setParams(h.params);
    setHeaders(h.headers);
    setBody(h.body);
    setContentType(h.contentType || CONTENT_TYPES[0]);
    setAuthType(h.authType || "none");
    setAuthToken(h.authToken || "");
    setAuthUser(h.authUser || "");
    setAuthPass(h.authPass || "");
    setResp(null);
    setErr("");
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      await copyFallback(text);
    }
  }

  function shellQuote(s: string) {
    return `'${s.replace(/'/g, `'\\''`)}'`;
  }

  function asCurl() {
    const qs = params.filter((p) => p.k.trim()).map((p) => `${encodeURIComponent(p.k.trim())}=${encodeURIComponent(resolveAll(p.v, envMap, variables))}`).join("&");
    const base = resolvedUrl.trim();
    const full = qs ? `${base}${base.includes("?") ? "&" : "?"}${qs}` : base;
    const parts = [`curl -X ${method}`, shellQuote(full)];
    for (const [k, v] of effectiveHeaders()) parts.push(`-H ${shellQuote(`${k}: ${v}`)}`);
    if (body.trim()) parts.push(`--data-binary ${shellQuote(resolveAll(body, envMap, variables))}`);
    return parts.join(" \\\n  ");
  }

  function asRobot() {
    const kw = method === "GET" ? "GET" : method === "DELETE" ? "DELETE" : method === "HEAD" ? "HEAD" : method === "OPTIONS" ? "OPTIONS" : "POST";
    const lines = [
      "*** Test Cases ***",
      "API Check",
      "    [Documentation]    Generated from the API client — adjust as needed.",
    ];
    const dict = headers.filter((h) => h.k.trim()).map((h) => `${h.k.trim()}=${resolveAll(h.v, envMap, variables)}`).join("    ");
    if (dict) lines.push(`    \${headers}=    Create Dictionary    ${dict}`);
    const step = [`    \${resp}=`, `    ${kw}`, `    ${resolvedUrl.trim()}`];
    if (dict) step.push("    headers=${headers}");
    if (body.trim()) step.push(`    data=${resolveAll(body, envMap, variables).split("\n")[0].slice(0, 120)}`);
    lines.push(step.join(""));
    lines.push(`    Should Be Equal As Integers    \${resp.status_code}    ${resp?.status ?? 200}`);
    return lines.join("\n");
  }

  function pyStr(s: string) {
    return `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  }

  function persistCollections(next: ApiCollection[]) {
    setCollections(next);
    try {
      const all = JSON.parse(localStorage.getItem(COLL_KEY) ?? "[]") as (ApiCollection & { root: string })[];
      localStorage.setItem(COLL_KEY, JSON.stringify([...next.map((c) => ({ ...c, root })), ...all.filter((c) => c.root !== root)].slice(0, 40)));
    } catch { /* ignore */ }
  }

  function snapshotCurrent(name: string): SavedReq {
    return {
      id: `${Date.now()}`, name: name.trim() || `${method} ${url.split("?")[0].slice(0, 40)}`,
      method, url, params: params.filter((p) => p.k || p.v), headers: headers.filter((h) => h.k || h.v),
      body, contentType, authType, authToken, authUser, authPass,
    };
  }

  function restoreSaved(s: SavedReq) {
    setMethod(s.method);
    setUrl(s.url);
    setParams(s.params);
    setHeaders(s.headers);
    setBody(s.body);
    setContentType(s.contentType || CONTENT_TYPES[0]);
    setAuthType(s.authType || "none");
    setAuthToken(s.authToken || "");
    setAuthUser(s.authUser || "");
    setAuthPass(s.authPass || "");
    setResp(null);
    setErr("");
    setRunResults(null);
  }

  function exportCollection(c: ApiCollection) {
    const blob = new Blob([JSON.stringify({ name: c.name, exportedAt: new Date().toISOString(), requests: c.requests }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${c.name.replace(/[^a-z0-9-_]+/gi, "-").slice(0, 40) || "collection"}.easyrf-api.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function exportOpenApi(c: ApiCollection) {
    const paths: Record<string, Record<string, unknown>> = {};
    for (const r of c.requests) {
      let p: string;
      try {
        const u = new URL(r.url, "http://localhost");
        p = u.pathname || "/";
      } catch {
        p = r.url.split("?")[0] || "/";
      }
      // Reverse ${VAR} back into OpenAPI {VAR} path templates.
      p = p.replace(/\$\{([^}]+)\}/g, "{$1}");
      const op: Record<string, unknown> = {
        summary: r.name,
        parameters: r.params.filter((q) => q.k.trim()).map((q) => ({
          name: q.k.trim(), in: "query", required: false, schema: { type: "string" }, example: q.v,
        })),
        responses: { default: { description: "Response" } },
      };
      if (!paths[p]) paths[p] = {};
      const m = r.method.toLowerCase();
      if (["get", "post", "put", "patch", "delete", "head", "options"].includes(m) && !paths[p][m]) {
        paths[p][m] = op;
      }
    }
    const doc = {
      openapi: "3.0.0",
      info: { title: c.name, version: "1.0.0", description: `Exported from EasyRF on ${new Date().toISOString()}` },
      paths,
    };
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${c.name.replace(/[^a-z0-9-_]+/gi, "-").slice(0, 40) || "collection"}.openapi.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    showToastLike(t("api.exportedOpenApi", { n: Object.keys(paths).length }));
  }

  function importCollectionsFile(f: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const j = JSON.parse(String(reader.result ?? ""));
        const list = Array.isArray(j) ? j : j.requests ? [j] : j.collections ?? [];
        const valid = (Array.isArray(list) ? list : []).filter((c: any) => c && typeof c.name === "string" && Array.isArray(c.requests)).slice(0, 20);
        if (!valid.length) throw new Error("empty");
        const fresh: ApiCollection[] = valid.map((c: any, i: number) => {
          const cname: string = String(c.name).slice(0, 80);
          const reqs: SavedReq[] = [];
          const rawReqs: any[] = Array.isArray(c.requests) ? c.requests : [];
          for (let k = 0; k < Math.min(rawReqs.length, 100); k++) {
            const r = rawReqs[k];
            if (!r || !r.url || !r.method) continue;
            const str = (v: any) => String(v ?? "");
            const kvList = (v: any): { k: string; v: string }[] =>
              Array.isArray(v) ? v.filter((p: any) => p && (p.k || p.v)).map((p: any) => ({ k: str(p.k), v: str(p.v) })) : [];
            reqs.push({
              id: `${Date.now()}-${i}-${k}`,
              name: String(r.name || `${r.method} ${String(r.url).slice(0, 40)}`).slice(0, 120),
              method: String(r.method).toUpperCase(),
              url: String(r.url),
              params: kvList(r.params),
              headers: kvList(r.headers),
              body: typeof r.body === "string" ? r.body : "",
              contentType: typeof r.contentType === "string" ? r.contentType : CONTENT_TYPES[0],
              authType: typeof r.authType === "string" ? r.authType : "none",
              authToken: str(r.authToken),
              authUser: str(r.authUser),
              authPass: str(r.authPass),
            });
          }
          return { id: `${Date.now()}-${i}`, name: cname, requests: reqs };
        });
        persistCollections([...collections, ...fresh]);
        setImportNote(t("api.importedColl", { n: fresh.length }));
      } catch {
        setErr(t("api.invalidColl"));
      }
    };
    reader.onerror = () => setErr(t("api.invalidColl"));
    reader.readAsText(f);
  }

  function importPostmanEnvFile(f: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const j = JSON.parse(String(reader.result ?? ""));
        if (!j || typeof j !== "object" || !Array.isArray((j as any).values)) throw new Error("bad env");
        const vars = (j as any).values
          .filter((v: any) => v && typeof v.key === "string" && v.key && v.enabled !== false)
          .slice(0, 100)
          .map((v: any) => ({ k: String(v.key), v: String(v.value ?? "") }));
        if (!vars.length) throw new Error("empty");
        const base = (typeof (j as any).name === "string" && (j as any).name) || f.name.replace(/\.[^.]+$/, "");
        let name = base.slice(0, 40);
        for (let i = 2; envs.some((x) => x.name === name); i++) name = `${base.slice(0, 36)} ${i}`;
        persistEnvs([...envs, { name, vars }], name);
        setImportNote(t("api.importedEnv", { n: name }));
      } catch {
        setErr(t("api.invalidPostmanEnv"));
      }
    };
    reader.onerror = () => setErr(t("api.invalidPostmanEnv"));
    reader.readAsText(f);
  }

  function importPostmanFile(f: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const j = JSON.parse(String(reader.result ?? ""));
        if (!j || typeof j !== "object" || !Array.isArray((j as any).item)) throw new Error("empty");
        const reqs: SavedReq[] = [];
        const walk = (items: any[], prefix: string) => {
          for (const it of items) {
            if (reqs.length >= 200 || !it || typeof it !== "object") continue;
            if (Array.isArray(it.item)) {
              walk(it.item, `${prefix}${typeof it.name === "string" && it.name ? `${it.name} / ` : ""}`);
              continue;
            }
            const r = it.request;
            if (!r || typeof r !== "object") continue;
            if (typeof r === "string") continue;
            const method = String(r.method || "GET").toUpperCase();
            let url = "";
            const params: KV[] = [];
            const u = (r as any).url;
            if (typeof u === "string") {
              url = u;
            } else if (u && typeof u === "object") {
              if (typeof u.raw === "string" && u.raw) url = u.raw;
              else {
                const host = Array.isArray(u.host) ? u.host.join(".") : "";
                const path = Array.isArray(u.path) ? u.path.join("/") : "";
                url = host ? `https://${host}/${path}`.replace(/([^:])\/\//, "$1/") : String(u.raw || "");
              }
              if (Array.isArray(u.query)) {
                for (const q of u.query) {
                  if (q && typeof q.key === "string" && !q.disabled) params.push({ k: q.key, v: String(q.value ?? "") });
                }
              }
            }
            if (!url) continue;
            const qi = url.indexOf("?");
            if (qi >= 0) {
              for (const part of url.slice(qi + 1).split("&")) {
                if (!part) continue;
                const eq = part.indexOf("=");
                try {
                  params.push({ k: decodeURIComponent(eq < 0 ? part : part.slice(0, eq)), v: eq < 0 ? "" : decodeURIComponent(part.slice(eq + 1)) });
                } catch { params.push({ k: part, v: "" }); }
              }
              url = url.slice(0, qi);
            }
            const headers: KV[] = Array.isArray(r.header)
              ? r.header.filter((h: any) => h && typeof h.key === "string" && !h.disabled).map((h: any) => ({ k: String(h.key), v: String(h.value ?? "") }))
              : [];
            let body = "";
            const b = r.body;
            if (b && typeof b === "object" && b.mode === "raw" && typeof b.raw === "string") body = b.raw;
            const nm = typeof it.name === "string" && it.name ? it.name : `${method} ${url.split("?")[0].slice(0, 40)}`;
            let authType = "none", authToken = "", authUser = "", authPass = "";
            const au = (r as any).auth;
            if (au && typeof au === "object") {
              const get = (arr: any, k: string) => Array.isArray(arr) ? String(arr.find((x: any) => x && x.key === k)?.value ?? "") : "";
              if (au.type === "bearer") { authType = "bearer"; authToken = get(au.bearer, "token"); }
              else if (au.type === "basic") { authType = "basic"; authUser = get(au.basic, "username"); authPass = get(au.basic, "password"); }
            }
            reqs.push({
              id: `${Date.now()}-${reqs.length}`, name: `${prefix}${nm}`.slice(0, 120), method, url, params, headers, body,
              contentType: "application/json", authType, authToken, authUser, authPass,
            });
          }
        };
        walk((j as any).item, "");
        if (!reqs.length) throw new Error("empty");
        const cname = j.info && typeof j.info.name === "string" && j.info.name ? j.info.name : f.name.replace(/\.json$/i, "");
        persistCollections([...collections, { id: `${Date.now()}`, name: cname.slice(0, 80), requests: reqs }]);
        setImportNote(t("api.importedColl", { n: 1 }));
      } catch {
        setErr(t("api.invalidPostman"));
      }
    };
    reader.onerror = () => setErr(t("api.invalidPostman"));
    reader.readAsText(f);
  }

  function importOpenApiFile(f: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const j = JSON.parse(String(reader.result ?? ""));
        // OpenAPI 3.x: servers[0].url + paths; Swagger 2.0: schemes/host/basePath.
        let base = "";
        if (Array.isArray(j.servers) && typeof j.servers[0]?.url === "string") base = j.servers[0].url;
        else if (typeof j.host === "string") base = `${Array.isArray(j.schemes) && j.schemes[0] ? j.schemes[0] : "https"}://${j.host}${typeof j.basePath === "string" ? j.basePath : ""}`;
        const paths = j.paths && typeof j.paths === "object" ? j.paths : null;
        if (!base || !paths) throw new Error("not an OpenAPI/Swagger document");
        const title = typeof j.info?.title === "string" && j.info.title ? j.info.title : f.name.replace(/\.(json|ya?ml)$/i, "");
        const reqs: SavedReq[] = [];
        for (const [p, item] of Object.entries<any>(paths)) {
          if (!item || typeof item !== "object" || reqs.length >= 200) continue;
          for (const m of ["get", "post", "put", "patch", "delete", "head", "options"]) {
            const op = (item as any)[m];
            if (!op || typeof op !== "object") continue;
            const full = `${base}${p}`.replace(/\{([^}]+)\}/g, "${$1}");
            const qi = full.indexOf("?");
            const params: KV[] = [];
            let url = full;
            if (qi >= 0) {
              for (const part of full.slice(qi + 1).split("&")) {
                if (!part) continue;
                const eq = part.indexOf("=");
                try {
                  params.push({ k: decodeURIComponent(eq < 0 ? part : part.slice(0, eq)), v: eq < 0 ? "" : decodeURIComponent(part.slice(eq + 1)) });
                } catch { params.push({ k: part, v: "" }); }
              }
              url = full.slice(0, qi);
            }
            if (Array.isArray(op.parameters)) {
              for (const prm of op.parameters) {
                if (prm && prm.in === "query" && prm.name) params.push({ k: String(prm.name), v: "" });
              }
            }
            const name = typeof op.summary === "string" && op.summary ? op.summary : typeof op.operationId === "string" && op.operationId ? op.operationId : `${m.toUpperCase()} ${p}`;
            reqs.push({
              id: `${Date.now()}-${reqs.length}`, name: String(name).slice(0, 120),
              method: m.toUpperCase(), url, params, headers: [],
              body: "", contentType: CONTENT_TYPES[0], authType: "none",
              authToken: "", authUser: "", authPass: "",
            });
          }
        }
        if (!reqs.length) throw new Error("no operations found");
        persistCollections([...collections, { id: `${Date.now()}`, name: String(title).slice(0, 80), requests: reqs }]);
        setImportNote(t("api.importedOpenApi", { n: reqs.length }));
      } catch {
        setErr(t("api.invalidOpenApi"));
      }
    };
    reader.onerror = () => setErr(t("api.invalidOpenApi"));
    reader.readAsText(f);
  }

  async function runCollection(coll: ApiCollection) {
    if (runningAll || !coll.requests.length) return;
    setRunningAll(true);
    setErr("");
    const out: { id: string; name: string; pass: boolean; status: number; ms: number; detail: string }[] = [];
    try {
      const queue = coll.requests.filter((r) => r.enabled !== false);
      if (!queue.length) return;
      for (let qi = 0; qi < queue.length; qi++) {
        if (qi > 0 && thinkMs > 0) await new Promise((r) => setTimeout(r, Math.min(10000, thinkMs)));
        const s = queue[qi];
        const t0 = Date.now();
        try {
          const r = await api.apiSend(
            s.method,
            resolveAll(s.url, envMap, variables).trim(),
            buildHeaders(s.headers, s.body, s.contentType, s.authType, s.authToken, s.authUser, s.authPass),
            s.params.filter((p) => p.k.trim()).map((p) => [p.k.trim(), resolveAll(p.v, envMap, variables)] as [string, string]),
            s.body.trim() ? resolveAll(s.body, envMap, variables) : undefined,
            Math.max(1, Math.min(300, timeoutSecs || 30))
          );
          const checks = evaluateRules(rules, r);
          const failed = checks.filter((c) => !c.pass);
          out.push({
            id: s.id, name: s.name,
            pass: r.status >= 200 && r.status < 300 && failed.length === 0,
            status: r.status, ms: Date.now() - t0,
            detail: failed.length ? failed.map((f) => f.label).join("; ") : `${checks.length} assertion(s) passed`,
          });
        } catch (e: any) {
          out.push({ id: s.id, name: s.name, pass: false, status: 0, ms: Date.now() - t0, detail: String(e).slice(0, 200) });
        }
        setRunResults([...out]);
        if (stopOnFail && out.length && !out[out.length - 1].pass) break;
      }
    } finally {
      setRunningAll(false);
    }
  }

  function asFetch() {
    const lines = [`const r = await fetch(${pyStr(resolvedUrl.trim() || url.trim())}, {`];
    const hs = effectiveHeaders();
    lines.push(`  method: ${pyStr(method)},`);
    if (hs.length) {
      lines.push("  headers: {");
      for (const [k, v] of hs) lines.push(`    ${pyStr(k)}: ${pyStr(v)},`);
      lines.push("  },");
    }
    if (body.trim()) lines.push(`  body: ${pyStr(resolveAll(body, envMap, variables))},`);
    lines.push("});", "console.log(r.status, await r.text());");
    return lines.join("\n");
  }

  function asHar() {
    if (!resp) return "";
    const qs = params.filter((p) => p.k.trim()).map((p) => ({ name: p.k.trim(), value: resolveAll(p.v, envMap, variables) }));
    const hs = effectiveHeaders().map(([name, value]) => ({ name, value }));
    const entry = {
      startedDateTime: new Date(Date.now() - resp.elapsed_ms).toISOString(),
      time: resp.elapsed_ms,
      request: {
        method: method.toUpperCase(), url: resolvedUrl.trim(), httpVersion: "HTTP/1.1",
        headers: hs, queryString: qs,
        ...(body.trim() ? { postData: { mimeType: contentType, text: resolveAll(body, envMap, variables) } } : {}),
      },
      response: {
        status: resp.status, statusText: resp.status_text || "",
        headers: resp.headers.map((h) => ({ name: h.name, value: h.value })),
        content: { size: resp.size, mimeType: resp.headers.find((h) => h.name.toLowerCase() === "content-type")?.value ?? "application/octet-stream", text: resp.body },
        bodySize: resp.size,
      },
      timings: { send: 0, wait: Math.max(0, (resp.timings?.ttfb_ms ?? resp.elapsed_ms)), receive: 0 },
    };
    return JSON.stringify({ log: { version: "1.2", creator: { name: "EasyRF", version: "1.0" }, entries: [entry] } }, null, 2);
  }

  function downloadHar() {
    const text = asHar();
    if (!text) return;
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `easyrf-request-${Date.now()}.har`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function asHttp() {
    const qs = params.filter((p) => p.k.trim()).map((p) => `${encodeURIComponent(p.k.trim())}=${encodeURIComponent(resolveAll(p.v, envMap, variables))}`).join("&");
    const base = resolvedUrl.trim();
    const full = qs ? `${base}${base.includes("?") ? "&" : "?"}${qs}` : base;
    const lines = [`${method.toUpperCase()} ${full} HTTP/1.1`];
    for (const [k, v] of effectiveHeaders()) lines.push(`${k}: ${v}`);
    if (body.trim()) lines.push("", resolveAll(body, envMap, variables));
    return lines.join("\n");
  }

  function asPython() {
    const lines = ["import requests", ""];
    lines.push(`url = ${pyStr(resolvedUrl.trim() || url.trim())}`);
    const hs = effectiveHeaders();
    if (hs.length) {
      lines.push("headers = {");
      for (const [k, v] of hs) lines.push(`    ${pyStr(k)}: ${pyStr(v)},`);
      lines.push("}");
    }
    const hasBody = body.trim().length > 0;
    if (hasBody) lines.push(`data = ${pyStr(resolveAll(body, envMap, variables))}`);
    const call = [`requests.${method.toLowerCase()}(url`];
    if (hs.length) call.push("headers=headers");
    if (hasBody) call.push("data=data");
    call.push(`timeout=${Math.max(1, Math.min(300, timeoutSecs || 30))}`);
    lines.push("", `resp = ${call.join(", ")}`, "print(resp.status_code)", "print(resp.text)");
    return lines.join("\n");
  }


  function applyParsed(parsed: { method: string; url: string; headers: KV[]; body: string; params: KV[]; basic?: { user: string; pass: string } }) {
    setErr("");
    setMethod(parsed.method);
    setUrl(parsed.url);
    setParams(parsed.params);
    setHeaders(parsed.headers);
    setBody(parsed.body);
    if (parsed.basic) {
      setAuthType("basic");
      setAuthUser(parsed.basic.user);
      setAuthPass(parsed.basic.pass);
    }
    const ct = parsed.headers.find((h) => h.k.toLowerCase() === "content-type");
    if (ct) setContentType(CONTENT_TYPES.includes(ct.v) ? ct.v : "text/plain");
    setReqTab("params");
    showToastLike(t("api.importedOk"));
  }

  function doImport() {
    const parsed = parseCurl(importText);
    if (!parsed) {
      setErr(t("api.invalidCurl"));
      return;
    }
    applyParsed(parsed);
  }

  function importHarFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const j = JSON.parse(String(reader.result ?? ""));
        const req = j?.log?.entries?.[0]?.request;
        if (!req || typeof req.url !== "string" || !req.url) throw new Error("no entries");
        const headers: KV[] = Array.isArray(req.headers)
          ? req.headers.filter((h: any) => h && h.name && !String(h.name).startsWith(":")).map((h: any) => ({ k: String(h.name), v: String(h.value ?? "") }))
          : [];
        const params: KV[] = Array.isArray(req.queryString)
          ? req.queryString.filter((q: any) => q && q.name !== undefined).map((q: any) => ({ k: String(q.name), v: String(q.value ?? "") }))
          : [];
        let url: string = String(req.url);
        const qi = url.indexOf("?");
        if (qi >= 0) {
          for (const part of url.slice(qi + 1).split("&")) {
            if (!part) continue;
            const eq = part.indexOf("=");
            try {
              params.push({ k: decodeURIComponent(eq < 0 ? part : part.slice(0, eq)), v: eq < 0 ? "" : decodeURIComponent(part.slice(eq + 1)) });
            } catch { params.push({ k: part, v: "" }); }
          }
          url = url.slice(0, qi);
        }
        const text: string = typeof req.postData?.text === "string" ? req.postData.text : "";
        applyParsed({ method: String(req.method || "GET").toUpperCase(), url, headers, body: text, params });
      } catch {
        setErr(t("api.invalidHar"));
      }
    };
    reader.onerror = () => setErr(t("api.invalidHar"));
    reader.readAsText(file);
  }

  const [importNote, setImportNote] = useState("");
  const [findText, setFindText] = useState("");
  const [extractPath, setExtractPath] = useState("");
  const [extractName, setExtractName] = useState("");
  function showToastLike(m: string) {
    setImportNote(m);
    setTimeout(() => setImportNote(""), 2000);
  }

  function extractToEnv() {
    if (!resp) return;
    if (!activeEnv) {
      setErr(t("api.needEnv"));
      return;
    }
    let value: unknown;
    try {
      value = jsonPath(JSON.parse(resp.body), extractPath.trim());
    } catch {
      setErr(t("api.notJson"));
      return;
    }
    if (value === undefined) {
      setErr(t("api.pathNoMatch"));
      return;
    }
    const str = typeof value === "string" ? value : JSON.stringify(value);
    const name = extractName.trim() || extractPath.trim().split(".").filter(Boolean).pop() || "VALUE";
    const key = name.startsWith("${") ? name : `\${${name}}`;
    setEnvVars(activeEnv, [...(envs.find((e) => e.name === activeEnv)?.vars ?? []), { k: key, v: str }]);
    setExtractPath("");
    setExtractName("");
    showToastLike(t("api.extracted", { k: key }));
  }

  function downloadBody() {
    if (!resp) return;
    const blob = new Blob([resp.body], { type: "application/octet-stream" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const tail = resolvedUrl.split("?")[0].split("/").filter(Boolean).pop() || "response";
    a.download = `${tail.includes(".") ? tail : `${tail}.txt`}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const prettyBody = useMemo(() => {
    if (!resp) return "";
    const raw = (() => {
      try {
        return pretty ? JSON.stringify(JSON.parse(resp.body), null, 2) : resp.body;
      } catch {
        return resp.body;
      }
    })();
    const q = findText.trim().toLowerCase();
    if (!q) return raw;
    const hits = raw.split("\n").filter((l) => l.toLowerCase().includes(q));
    return hits.length ? hits.join("\n") : t("api.noMatches");
  }, [resp, pretty, findText]);

  const highlightedBody = useMemo(() => {
    if (!resp || !pretty || findText.trim()) return null;
    return highlightJson(resp.body);
  }, [resp, pretty, findText]);

type ApiResult = { status: number; body: string; headers: { name: string; value: string }[]; elapsed_ms: number };

// Evaluate assertion rules against a response. Pure — shared by the live
// view and the collection runner.
function evaluateRules(rules: Rule[], resp: ApiResult) {
  return rules.map((r) => {
    if (r.kind === "status") {
      const ok = String(resp.status) === r.expected.trim();
      return { id: r.id, pass: ok, label: `status == ${r.expected.trim()} (got ${resp.status})` };
    }
    if (r.kind === "contains") {
      const ok = resp.body.includes(r.expected);
      return { id: r.id, pass: ok, label: `body contains "${r.expected.slice(0, 60)}"` };
    }
    if (r.kind === "time") {
      const limit = Number(r.expected);
      const ok = Number.isFinite(limit) && resp.elapsed_ms < limit;
      return { id: r.id, pass: ok, label: `time < ${r.expected}ms (got ${resp.elapsed_ms}ms)` };
    }
    if (r.kind === "header") {
      const h = resp.headers.find((x) => x.name.toLowerCase() === r.path.trim().toLowerCase());
      const actual = h?.value ?? null;
      const ok = actual !== null && actual.includes(r.expected);
      return { id: r.id, pass: ok, label: `header ${r.path || "(name)"} contains "${r.expected}"${actual == null ? " (missing)" : ` (got "${actual.slice(0, 60)}")`}` };
    }
    try {
      const actual = jsonPath(JSON.parse(resp.body), r.path);
      const actualStr = typeof actual === "string" ? actual : JSON.stringify(actual);
      const ok = actualStr === r.expected;
      return { id: r.id, pass: ok, label: `${r.path || "$"} == "${r.expected}" (got ${actualStr ?? "—"})` };
    } catch {
      return { id: r.id, pass: false, label: `${r.path || "$"} == "${r.expected}" (body is not JSON)` };
    }
  });
}

  const assertions = useMemo(() => (resp ? evaluateRules(rules, resp) : []), [resp, rules]);

  function saveRules(next: Rule[]) {
    setRules(next);
    try { localStorage.setItem(RULE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  const statusCls = !resp || resp.status === 0 ? "bad" : resp.status < 300 ? "ok" : resp.status < 400 ? "" : "bad";

  if (!root) return <div className="muted">{t("api.openProject")}</div>;

  return (
    <div className="api-client panel" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send(); }}>
      {!!history.length && (
        <div className="row api-history" style={{ flexWrap: "wrap", marginBottom: 6 }}>
          {history.map((h) => (
            <button key={h.ts} className="pill" style={{ cursor: "pointer" }}
              title={`${h.method} ${h.url} — ${formatDateTime(new Date(h.ts), prefs)}`}
              onClick={() => restore(h)}>
              {h.method} {h.url.split("?")[0].split("/").slice(-1)[0] || h.url.slice(0, 24)}
            </button>
          ))}
          <button title={t("common.clear")} onClick={() => {
            setHistory([]);
            try {
              const all = JSON.parse(localStorage.getItem(HIST_KEY) ?? "[]") as HistEntry[];
              localStorage.setItem(HIST_KEY, JSON.stringify(all.filter((h) => h.root !== root)));
            } catch { /* ignore */ }
          }}>{t("common.clear")}</button>
        </div>
      )}
      <div className="row" style={{ marginBottom: 6 }}>
        <label style={{ fontSize: 12 }}>{t("api.environment")}</label>
        <select value={activeEnv} onChange={(e) => persistEnvs(envs, e.target.value)} title={t("api.environmentHint")} style={{ minWidth: 120 }}>
          <option value="">{t("api.noEnvironment")}</option>
          {envs.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
        </select>
        <button onClick={() => setEnvOpen(!envOpen)} title={t("api.manageEnvsHint")}>{t("api.manageEnvs")}</button>
        {envMap.size > 0 && <span className="pill ok">{t("api.envActive", { n: envMap.size })}</span>}
      </div>
      {envOpen && (
        <div className="env-manage">
          <div className="row" style={{ marginBottom: 4 }}>
            <input value={newEnvName} onChange={(e) => setNewEnvName(e.target.value)} placeholder={t("api.newEnvPh")} style={{ flex: 1, minWidth: 120 }}
              onKeyDown={(e) => { if (e.key === "Enter" && newEnvName.trim() && !envs.some((x) => x.name === newEnvName.trim())) { persistEnvs([...envs, { name: newEnvName.trim(), vars: [] }], newEnvName.trim()); setNewEnvName(""); } }} />
            <button disabled={!newEnvName.trim() || envs.some((x) => x.name === newEnvName.trim())} onClick={() => {
              persistEnvs([...envs, { name: newEnvName.trim(), vars: [] }], newEnvName.trim());
              setNewEnvName("");
            }}>+ {t("api.addEnv")}</button>
            <label className="pill" style={{ cursor: "pointer" }} title={t("api.importEnvHint")}>
              {t("api.importEnv")}
              <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) importPostmanEnvFile(f);
              }} />
            </label>
          </div>
          {envs.map((e) => (
            <div key={e.name} style={{ marginBottom: 6 }}>
              <div className="row">
                <strong style={{ cursor: "pointer" }} onClick={() => persistEnvs(envs, e.name)} title={t("api.useEnv", { n: e.name })}>
                  {activeEnv === e.name ? "● " : "○ "}{e.name}
                </strong>
                <span style={{ flex: 1 }} />
                <button onClick={() => {
                  const next = envs.filter((x) => x.name !== e.name);
                  persistEnvs(next, activeEnv === e.name ? "" : activeEnv);
                }} title={t("api.deleteEnv", { n: e.name })}><X size={13} /></button>
              </div>
              {activeEnv === e.name && (
                <KvEditor rows={e.vars} onChange={(vars) => setEnvVars(e.name, vars)} keyPh={t("api.apiVarKey")} valPh={t("api.value")} />
              )}
            </div>
          ))}
          {!envs.length && <div className="muted">{t("api.noEnvs")}</div>}
          <div className="muted" style={{ fontSize: 11 }}>{t("api.envHint")}</div>
        </div>
      )}
      <div className="api-cols">
        <div>
          <div className="row wrap" style={{ marginBottom: 6 }}>
            <select value={method} onChange={(e) => setMethod(e.target.value)} title={t("api.method")} style={{ fontFamily: "var(--mono)" }}>
              {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t("api.urlPh")} list="easyrf-var-names"
              style={{ flex: "1 1 200px", minWidth: 120, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr"
              onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
            <datalist id="easyrf-var-names">
              {envMap.size > 0 && [...envMap.keys()].map((k) => <option key={`e${k}`} value={k} />)}
              {variables.map((v) => <option key={v.name} value={v.name} />)}
            </datalist>
            <button className="primary" onClick={send} disabled={sending || !resolvedUrl.trim()} title={t("api.sendHint")}>
              {sending ? t("api.sending") : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Send size={13} /> {t("api.send")}</span>}
            </button>
            <label style={{ fontSize: 11 }} title={t("api.repeatHint")}>×
              <select value={benchN} onChange={(e) => setBenchN(Number(e.target.value))} style={{ marginInlineStart: 4 }}>
                {[1, 5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          {bench && (
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }} dir="ltr">
              {t("api.benchSummary", { n: bench.n, ok: bench.ok, min: bench.min, avg: bench.avg, max: bench.max })}
              <span style={{ display: "inline-flex", gap: 1, marginInlineStart: 8, verticalAlign: "middle", alignItems: "flex-end" }} title={t("api.benchHint")}>
                {bench.times.map((ms, i) => (
                  <span key={i} style={{
                    width: 4, display: "inline-block", borderRadius: 1,
                    height: `${3 + Math.round(11 * (ms - bench.min) / Math.max(1, bench.max - bench.min))}px`,
                    background: "var(--accent)", opacity: 0.75,
                  }} title={`${ms}ms`} />
                ))}
              </span>
            </div>
          )}
          {substituted && <div className="muted" style={{ fontFamily: "var(--mono)", fontSize: 11, marginBottom: 4 }} dir="ltr">→ {resolvedUrl}</div>}
          <div className="row wrap" style={{ marginBottom: 4 }}>
            {([
              ["params", t("api.tab.params")],
              ["headers", t("api.tab.headers")],
              ["body", t("api.tab.body")],
              ["auth", t("api.tab.auth")],
              ["tests", t("api.tab.tests")],
              ["import", t("api.tab.import")],
              ["saved", t("api.tab.saved")],
            ] as const).map(([tab, label]) => (
              <button key={tab} className={reqTab === tab ? "active" : ""} onClick={() => setReqTab(tab)}>{label}</button>
            ))}
            <span style={{ flex: 1 }} />
            <label style={{ fontSize: 11 }} title={t("api.timeoutHint")}>{t("api.timeout")}
              <input type="number" value={timeoutSecs} min={1} max={300} onChange={(e) => setTimeoutSecs(Number(e.target.value))} style={{ width: 58, marginInlineStart: 4 }} />
            </label>
            <label style={{ fontSize: 11 }} title={t("api.retryHint")}>{t("api.retry")}
              <select value={retries} onChange={(e) => setRetries(Number(e.target.value))} style={{ marginInlineStart: 4 }}>
                {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          {reqTab === "params" && <KvEditor rows={params} onChange={setParams} keyPh={t("api.key")} valPh={t("api.value")} />}
          {reqTab === "saved" && (
            <div style={{ display: "grid", gap: 6 }}>
              <div className="row" style={{ alignItems: "center" }}>
                <span className="muted" style={{ fontSize: 12 }}>{t("api.runOpts")}</span>
                <label style={{ fontSize: 12 }} title={t("api.thinkHint")}>{t("api.think")}
                  <select value={thinkMs} onChange={(e) => setThinkMs(Number(e.target.value))} style={{ marginInlineStart: 4 }}>
                    {[0, 250, 500, 1000, 2000].map((n) => <option key={n} value={n}>{n === 0 ? t("api.noWait") : `${n}ms`}</option>)}
                  </select>
                </label>
                <label style={{ fontSize: 12, display: "flex", gap: 4, alignItems: "center" }} title={t("api.stopOnFailHint")}>
                  <input type="checkbox" checked={stopOnFail} onChange={(e) => setStopOnFail(e.target.checked)} /> {t("api.stopOnFail")}
                </label>
              </div>
              <div className="row">
                <input value={newCollName} onChange={(e) => setNewCollName(e.target.value)} placeholder={t("api.newCollPh")} style={{ flex: 1, minWidth: 120 }}
                  onKeyDown={(e) => { if (e.key === "Enter" && newCollName.trim()) { persistCollections([...collections, { id: `${Date.now()}`, name: newCollName.trim(), requests: [] }]); setNewCollName(""); } }} />
                <button disabled={!newCollName.trim()} onClick={() => { persistCollections([...collections, { id: `${Date.now()}`, name: newCollName.trim(), requests: [] }]); setNewCollName(""); }}>+ {t("api.newColl")}</button>
                <label className="pill" style={{ cursor: "pointer" }} title={t("api.importCollHint")}>
                  {t("api.importColl")}
                  <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) importCollectionsFile(f);
                  }} />
                </label>
              </div>
              <div className="row">
                <input value={newReqName} onChange={(e) => setNewReqName(e.target.value)} placeholder={t("api.saveReqPh")} style={{ flex: 1, minWidth: 120 }} />
                <select value={activeColl ?? ""} onChange={(e) => setActiveColl(e.target.value || null)} style={{ minWidth: 120 }}>
                  <option value="">{t("api.pickColl")}</option>
                  {collections.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.requests.length})</option>)}
                </select>
                <button className="primary" disabled={!activeColl || !resolvedUrl.trim()} onClick={() => {
                  const coll = collections.find((c) => c.id === activeColl);
                  if (!coll) return;
                  persistCollections(collections.map((c) => (c.id === coll.id ? { ...c, requests: [...c.requests, snapshotCurrent(newReqName)] } : c)));
                  setNewReqName("");
                }}>{t("api.saveReq")}</button>
              </div>
              {importNote && <div className="muted" style={{ marginBottom: 4 }}>{importNote}</div>}
              {collections.map((c) => (
                <div key={c.id} className="git-group">
                  <div className="row">
                    <strong>{c.name}</strong>
                    <span className="muted">({c.requests.length})</span>
                    <span style={{ flex: 1 }} />
                    <button disabled={runningAll || !c.requests.some((r) => r.enabled !== false)} onClick={() => runCollection(c)} title={t("api.runAllHint")}>
                      {runningAll ? t("api.running") : <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Play size={13} /> {t("api.runAll")}</span>}
                    </button>
                    <button onClick={() => exportCollection(c)} title={t("api.exportCollHint")}>⤓ JSON</button>
                    <button onClick={() => exportOpenApi(c)} title={t("api.exportOpenApiHint")}>⤓ {t("api.exportOpenApi")}</button>
                    <button onClick={() => exportOpenApi(c)} title={t("api.exportOpenApiHint")}>⤓ OpenAPI</button>
                    <button onClick={() => {
                      void confirmNative(t("api.confirmDelColl", { n: c.name })).then((ok) => {
                        if (!ok) return;
                        persistCollections(collections.filter((x) => x.id !== c.id));
                        if (activeColl === c.id) setActiveColl(null);
                      });
                    }} title={t("api.deleteColl")}><X size={13} /></button>
                  </div>
                  {c.requests.map((s, si) => {
                    const rr = runResults?.find((x) => x.id === s.id);
                    const off = s.enabled === false;
                    return (
                      <div key={s.id} className="git-row" style={off ? { opacity: 0.55 } : undefined}>
                        <span>{rr ? <CircleDot size={13} style={{ color: rr.pass ? "var(--green)" : "var(--red)", verticalAlign: "-2px" }} /> : "•"}</span>
                        <span className="git-path" style={{ cursor: "pointer" }} onClick={() => restoreSaved(s)} title={`${s.method} ${s.url}`}>
                          {s.name} <span className="muted">{s.method}</span>
                        </span>
                        {rr && <span className="muted" style={{ fontSize: 11 }}>{rr.status || "ERR"} · {rr.ms}ms</span>}
                        <button onClick={() => restoreSaved(s)} title={t("api.loadReq")}>↩</button>
                        <button onClick={() => {
                          persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: x.requests.map((r, i) => (i === si ? { ...r, enabled: r.enabled === false ? undefined : false } : r)) } : x)));
                        }} title={t("api.toggleReq")}>{off ? "○" : "✓"}</button>
                        <button disabled={si === 0} onClick={() => {
                          persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: x.requests.flatMap((r, i) => (i === si - 1 ? [x.requests[si], r] : i === si ? [] : [r])) } : x)));
                        }} title={t("api.moveUp")}>↑</button>
                        <button disabled={si === c.requests.length - 1} onClick={() => {
                          persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: x.requests.flatMap((r, i) => (i === si + 1 ? [x.requests[si], r] : i === si ? [] : [r])) } : x)));
                        }} title={t("api.moveDown")}>↓</button>
                        <button onClick={() => {
                          persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: [...x.requests.slice(0, x.requests.findIndex((r) => r.id === s.id) + 1), { ...s, id: `${Date.now()}` }, ...x.requests.slice(x.requests.findIndex((r) => r.id === s.id) + 1)] } : x)));
                        }} title={t("api.duplicateReq")}>⧉</button>
                        <button onClick={() => {
                          persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: x.requests.map((r) => (r.id === s.id ? { ...snapshotCurrent(s.name), id: s.id } : r)) } : x)));
                          showToastLike(t("api.savedUpdated"));
                        }} title={t("api.updateSavedHint")}>⟳</button>
                        <button onClick={() => persistCollections(collections.map((x) => (x.id === c.id ? { ...x, requests: x.requests.filter((r) => r.id !== s.id) } : x)))} title={t("common.delete")}>✕</button>
                      </div>
                    );
                  })}
                  {c.requests.length > 0 && runResults && (
                    <div className="muted" style={{ fontSize: 11 }}>
                      {t("api.runSummary", { p: runResults.filter((x) => x.pass).length, n: runResults.length })} — {runResults.filter((x) => !x.pass).map((x) => x.name).join(", ") || t("api.allPassed")}
                    </div>
                  )}
                </div>
              ))}
              {!collections.length && <div className="muted">{t("api.noColls")}</div>}
            </div>
          )}
          {reqTab === "headers" && <KvEditor rows={headers} onChange={setHeaders} keyPh={t("api.header")} valPh={t("api.value")} />}
          {reqTab === "tests" && (
            <div style={{ display: "grid", gap: 6, fontSize: 12 }}>
              <div className="muted">{t("api.rulesHint")}</div>
              {rules.map((r) => (
                <div key={r.id} className="row">
                  <span className="pill">{r.kind === "status" ? t("api.rule.status") : r.kind === "contains" ? t("api.rule.contains") : r.kind === "json" ? t("api.rule.json") : r.kind === "header" ? t("api.rule.header") : t("api.rule.time")}</span>
                  {r.kind === "json" && <span style={{ fontFamily: "var(--mono)" }} dir="ltr">{r.path || "$"}</span>}
                  <span style={{ fontFamily: "var(--mono)", overflowWrap: "anywhere" }} dir="ltr">{r.expected || "…"}</span>
                  <span style={{ flex: 1 }} />
                  <button onClick={() => saveRules(rules.filter((x) => x.id !== r.id))} title={t("common.delete")}>✕</button>
                </div>
              ))}
              {!rules.length && <div className="muted">{t("api.noRules")}</div>}
              <div className="row" style={{ flexWrap: "wrap" }}>
                <select value={newKind} onChange={(e) => setNewKind(e.target.value as Rule["kind"])}>
                  <option value="status">{t("api.rule.status")}</option>
                  <option value="contains">{t("api.rule.contains")}</option>
                  <option value="json">{t("api.rule.json")}</option>
                  <option value="header">{t("api.rule.header")}</option>
                  <option value="time">{t("api.rule.time")}</option>
                </select>
                {(newKind === "json" || newKind === "header") && (
                  <input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder={newKind === "json" ? t("api.rulePathPh") : t("api.ruleHeaderPh")} style={{ width: 140, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
                )}
                <input value={newExpected} onChange={(e) => setNewExpected(e.target.value)} placeholder={t("api.ruleExpectedPh")} style={{ flex: 1, minWidth: 120, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
                <button disabled={!newExpected.trim() && newKind !== "json"} onClick={() => {
                  if (!newExpected.trim() && newKind !== "contains") return;
                  saveRules([...rules, { id: `${Date.now()}`, kind: newKind, path: newPath.trim(), expected: newExpected }]);
                  setNewPath("");
                  setNewExpected("");
                }}>+ {t("api.addRule")}</button>
              </div>
            </div>
          )}
          {reqTab === "import" && (
            <div style={{ display: "grid", gap: 6 }}>
              <div className="muted" style={{ fontSize: 12 }}>{t("api.importHint")}</div>
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={t("api.importPh")}
                rows={5} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, textAlign: "left" }} />
              <div className="row">
                <button className="primary" disabled={!importText.trim()} onClick={doImport}>{t("api.doImport")}</button>
                <label className="pill" style={{ cursor: "pointer" }} title={t("api.importHarHint")}>
                  {t("api.importHar")}
                  <input type="file" accept=".har,application/json" style={{ display: "none" }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) importHarFile(f);
                  }} />
                </label>
                <label className="pill" style={{ cursor: "pointer" }} title={t("api.importOpenApiHint")}>
                  {t("api.importOpenApi")}
                  <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) importOpenApiFile(f);
                  }} />
                </label>
                <label className="pill" style={{ cursor: "pointer" }} title={t("api.importPostmanHint")}>
                  {t("api.importPostman")}
                  <input type="file" accept=".json,application/json" style={{ display: "none" }} onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) importPostmanFile(f);
                  }} />
                </label>
                {importNote && <span className="muted">{importNote}</span>}
              </div>
            </div>
          )}
          {reqTab === "body" && (
            <>
              <select value={contentType} onChange={(e) => setContentType(e.target.value)} style={{ marginBottom: 4, fontSize: 12 }}>
                {CONTENT_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("api.bodyPh")}
                rows={8} dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, textAlign: "left" }} />
            </>
          )}
          {reqTab === "auth" && (
            <div style={{ display: "grid", gap: 6, fontSize: 12 }}>
              <label><input type="radio" checked={authType === "none"} onChange={() => setAuthType("none")} /> {t("api.authNone")}</label>
              <label><input type="radio" checked={authType === "bearer"} onChange={() => setAuthType("bearer")} /> {t("api.authBearer")}</label>
              {authType === "bearer" && (
                <input value={authToken} onChange={(e) => setAuthToken(e.target.value)} placeholder={t("api.tokenPh")}
                  style={{ fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
              )}
              <label><input type="radio" checked={authType === "basic"} onChange={() => setAuthType("basic")} /> {t("api.authBasic")}</label>
              {authType === "basic" && (
                <div className="row">
                  <input value={authUser} onChange={(e) => setAuthUser(e.target.value)} placeholder={t("api.userPh")} style={{ flex: 1 }} dir="ltr" />
                  <input value={authPass} onChange={(e) => setAuthPass(e.target.value)} placeholder={t("api.passPh")} type="password" style={{ flex: 1 }} dir="ltr" />
                </div>
              )}
              <div className="muted">{t("api.authHint")}</div>
            </div>
          )}
        </div>

        <div>
          {!resp && !err && (
            <div className="api-empty">
              <div className="api-empty-ic"><Radio size={26} /></div>
              <div>{t("api.noResponse")}</div>
            </div>
          )}
          {err && <div style={{ color: "var(--red)", fontSize: 12 }}>{err}<div className="muted">{t("api.errHint")}</div></div>}
          {resp && (
            <>
              <div className="row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
                <span className={`pill ${statusCls}`}>{resp.status === 0 ? "ERR" : `${resp.status}${resp.status_text ? ` ${resp.status_text}` : ""}`}</span>
                <span className="muted">{resp.elapsed_ms} ms · {fmtSize(resp.size)}{attempts > 1 ? ` · ${t("api.attempts", { n: attempts })}` : ""}</span>
                {resp.timings && (
                  <span className="muted" style={{ fontSize: 11 }} title={t("api.timingHint")}>
                    DNS {resp.timings.dns_ms}ms · TCP {resp.timings.tcp_ms}ms{resp.timings.tls_ms > 0 ? ` · TLS ${resp.timings.tls_ms}ms` : ""} · TTFB {resp.timings.ttfb_ms}ms
                  </span>
                )}
                <span style={{ flex: 1 }} />
                <button className={resTab === "body" ? "active" : ""} onClick={() => setResTab("body")}>{t("api.tab.body")}</button>
                <button className={resTab === "headers" ? "active" : ""} onClick={() => setResTab("headers")}>{t("api.headers", { n: resp.headers.length })}</button>
                {(() => {
                  const ct = (resp.headers.find((h) => h.name.toLowerCase() === "content-type")?.value ?? "").toLowerCase();
                  const isHtml = ct.includes("html") || /^\s*<(?:!doctype html|html)/i.test(resp.body);
                  return isHtml ? (
                    <button className={resTab === "preview" ? "active" : ""} onClick={() => setResTab("preview")} title={t("api.previewHint")}>{t("api.tab.preview")}</button>
                  ) : null;
                })()}
                {resTab === "body" && (
                  <button className={pretty ? "active" : ""} onClick={() => setPretty(!pretty)} title={t("api.prettyHint")}>{t("api.pretty")}</button>
                )}
                <button onClick={() => copyText(resTab === "headers" ? resp.headers.map((h) => `${h.name}: ${h.value}`).join("\n") : resp.body)}
                  title={t("api.copyResponse")}>{copied ? t("results.copied") : t("api.copy")}</button>
                <button onClick={() => copyText(asCurl())} title={t("api.copyCurlHint")}>curl</button>
                <button onClick={() => copyText(asRobot())} title={t("api.copyRobotHint")}><Bot size={14} /></button>
                <button onClick={() => copyText(asPython())} title={t("api.copyPythonHint")}><FileCode size={14} /></button>
                <button onClick={() => copyText(asFetch())} title={t("api.copyFetchHint")}>JS</button>
                <button onClick={() => copyText(asHttp())} title={t("api.copyHttpHint")}>.http</button>
                <button onClick={downloadBody} title={t("api.downloadHint")}>⤓</button>
                <button onClick={downloadHar} disabled={!resp} title={t("api.downloadHarHint")}>⤓HAR</button>
                <input value={findText} onChange={(e) => setFindText(e.target.value)} placeholder={t("api.findPh")} style={{ width: 110, fontSize: 12 }} title={t("api.findHint")} />
              </div>
              {!!assertions.length && (
                <div className="muted" style={{ marginBottom: 6 }}>
                  {t("api.assertSummary", { p: assertions.filter((a) => a.pass).length, n: assertions.length })}
                  {assertions.map((a) => (
                    <div key={a.id} className="git-row">
                      <span><CircleDot size={13} style={{ color: a.pass ? "var(--green)" : "var(--red)", verticalAlign: "-2px" }} /></span>
                      <span className="git-path" style={{ cursor: "default" }} dir="ltr">{a.label}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="row" style={{ marginBottom: 6 }}>
                <input value={extractPath} onChange={(e) => setExtractPath(e.target.value)} placeholder={t("api.extractPathPh")} style={{ flex: 1, minWidth: 100, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
                <input value={extractName} onChange={(e) => setExtractName(e.target.value)} placeholder={t("api.extractNamePh")} style={{ width: 130, fontFamily: "var(--mono)", fontSize: 12 }} dir="ltr" />
                <button onClick={extractToEnv} disabled={!resp || !extractPath.trim()} title={t("api.extractHint")}>⇪ {t("api.extract")}</button>
              </div>
              {resTab === "headers" && (
                <input value={headerFilter} onChange={(e) => setHeaderFilter(e.target.value)} placeholder={t("api.headerFilterPh")} style={{ width: "100%", marginBottom: 4, fontSize: 12 }} />
              )}
              {resTab === "preview" ? (
                <iframe title={t("api.previewTitle")} sandbox="" srcDoc={resp.body} style={{ width: "100%", height: 320, border: "1px solid var(--border)", borderRadius: 6, background: "#fff" }} />
              ) : resTab === "body" ? (
                highlightedBody ? (
                  <pre className="log jbody" dir="ltr" style={{ maxHeight: 320, textAlign: "left" }} dangerouslySetInnerHTML={highlightedBody} />
                ) : (
                  <pre className="log" dir="ltr" style={{ maxHeight: 320, textAlign: "left" }}>{prettyBody || t("api.emptyBody")}</pre>
                )
              ) : (
                <div style={{ maxHeight: 320, overflow: "auto" }}>
                  {!shownHeaders.length && <div className="muted">{resp!.headers.length ? t("api.noHeaderMatch") : t("api.noHeaders")}</div>}
                  {shownHeaders.map((h, i) => (
                    <div key={i} className="git-row">
                      <span className="git-path" style={{ flex: "0 0 220px", cursor: "default" }} dir="ltr">{h.name}</span>
                      <span style={{ fontFamily: "var(--mono)", fontSize: 12, overflowWrap: "anywhere" }} dir="ltr">{h.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
