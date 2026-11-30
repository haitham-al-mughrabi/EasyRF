import { useEffect, useMemo, useState } from "react";
import { api, type TreeNode, type VarDef } from "./api";
import { DirPicker } from "./FileDialogs";
import { useT } from "./i18n";

export type LocatorType =
  | "xpath" | "css" | "id" | "text" | "text-contains"
  | "test-id" | "name" | "placeholder" | "role" | "custom";

export type LocatorMode = "static" | "dynamic";

const LOCATOR_TYPES: LocatorType[] = [
  "xpath", "css", "id", "text", "text-contains",
  "test-id", "name", "placeholder", "role", "custom",
];

type CheatRow = { label: string; type: LocatorType; fill: string; isRaw: boolean };

const STRATEGY_CHEAT: CheatRow[] = [
  { label: "xpath", type: "xpath", fill: '//*[@data-testid="submit-btn"]', isRaw: true },
  { label: "css", type: "css", fill: '[data-testid="submit-btn"]', isRaw: true },
  { label: "id=", type: "id", fill: "submit-btn", isRaw: false },
  { label: "text", type: "text", fill: "Submit", isRaw: false },
  { label: "text ~", type: "text-contains", fill: "Subm", isRaw: false },
  { label: "test-id", type: "test-id", fill: "submit-btn", isRaw: false },
  { label: "name", type: "name", fill: "email", isRaw: false },
  { label: "placeholder", type: "placeholder", fill: "Search…", isRaw: false },
  { label: "role", type: "role", fill: "Submit", isRaw: false },
  { label: "custom", type: "custom", fill: "xpath=//button[1]", isRaw: true },
];

const ROLE_OPTIONS = [
  "button", "link", "textbox", "checkbox", "radio", "combobox",
  "heading", "img", "list", "listitem", "menuitem", "tab",
  "dialog", "alert", "switch", "navigation",
];

const XPATH_SNIPPETS = [
  { label: "//*[@data-testid]", value: '//*[@data-testid="example"]' },
  { label: "//* by text()", value: '//*[normalize-space(text())="Submit"]' },
  { label: "//button by text", value: '//button[normalize-space(text())="Login"]' },
  { label: "//*[@name]", value: '//*[@name="email"]' },
  { label: "(//…) group [1]", value: '(//*[@data-testid="item"])[1]' },
];

type DynPreset = { label: string; params: string; template: string };

const DYNAMIC_PRESETS: DynPreset[] = [
  { label: "By text", params: "element_tag, element_text", template: "//{element_tag}[text()='{element_text}']" },
  { label: "By contained text", params: "element_tag, element_sub_text", template: "//{element_tag}[contains(text(),'{element_sub_text}')]" },
  { label: "Indexed by text", params: "element_tag, element_text, element_index", template: "//{element_tag}[text()='{element_text}'][{element_index}]" },
  { label: "Indexed by contained text", params: "element_tag, element_sub_text, element_index", template: "//{element_tag}[contains(text(),'{element_sub_text}')][{element_index}]" },
  { label: "Indexed group by text", params: "element_tag, element_sub_text, element_index", template: "(//{element_tag}[contains(text(),'{element_sub_text}')])[{element_index}]" },
  { label: "By attribute", params: "element_tag, element_attribute, attribute_value", template: "//{element_tag}[{element_attribute}='{attribute_value}']" },
  { label: "By contained attribute", params: "element_tag, element_attribute, attribute_sub_value", template: "//{element_tag}[contains({element_attribute},'{attribute_sub_value}')]" },
  { label: "Indexed by attribute", params: "element_tag, element_attribute, attribute_value, element_index", template: "//{element_tag}[{element_attribute}='{attribute_value}'][{element_index}]" },
  { label: "Indexed group by attribute", params: "element_tag, element_attribute, attribute_sub_value, element_index", template: "(//{element_tag}[contains({element_attribute},'{attribute_sub_value}')])[{element_index}]" },
  { label: "Input by label", params: "label_text", template: "//label[normalize-space(text())='{label_text}']/following::input[1]" },
  { label: "Button by text", params: "button_text", template: "//button[normalize-space(text())='{button_text}']" },
  { label: "Table row by cell text", params: "cell_text", template: "//tr[td[contains(normalize-space(text()),'{cell_text}')]]" },
];

const PRED_ATTRS = [
  "text()", "normalize-space(text())",
  "@id", "@class", "@name", "@data-testid", "@placeholder",
  "@value", "@href", "@type", "custom…",
];

type PredMatch = "equals" | "contains" | "starts-with";

const AXES = [
  "parent", "child", "ancestor", "ancestor-or-self",
  "descendant", "descendant-or-self", "following", "following-sibling",
  "preceding", "preceding-sibling",
];

export function sanitizeLocatorName(s: string): string {
  return s
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");
}

/** Live input transform: "bla bla bla" → "BLA_BLA_BLA" as the user types. */
export function liveLocatorName(s: string): string {
  return s
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "");
}

export function composeSelector(
  type: LocatorType,
  raw: string,
  value: string,
  role: string,
): string {
  const v = value.trim();
  const r = raw.trim();
  switch (type) {
    case "xpath":
    case "css":
    case "custom":
      return r;
    case "id":
      return v ? `id=${v}` : "";
    case "text":
      return v ? `text="${v}"` : "";
    case "text-contains":
      return v ? `text=${v}` : "";
    case "test-id":
      return v ? `css=[data-testid="${v}"]` : "";
    case "name":
      return v ? `css=[name="${v}"]` : "";
    case "placeholder":
      return v ? `placeholder="${v}"` : "";
    case "role": {
      const rn = role.trim();
      if (!rn) return "";
      return v ? `role=${rn}[name="${v}"]` : `role=${rn}`;
    }
  }
}

function validateSelector(type: LocatorType, selector: string): string {
  if (!selector) return "empty";
  if (type === "xpath") {
    const s = selector.replace(/^xpath=/, "");
    if (!(s.startsWith("/") || s.startsWith("(") || s.startsWith("./"))) {
      return "xpath should start with //, / or (…), or use the custom type";
    }
  }
  if (type === "css" && (selector.startsWith("//") || selector.startsWith("("))) {
    return "this looks like XPath — switch the type to xpath";
  }
  if (selector.includes('"""')) return "must not contain triple quotes";
  return "";
}

/** XPath string literal for any value: single quotes normally, double quotes
 *  when the value contains `'`, `concat(…)` when it contains both. */
export function xpathLiteral(v: string): string {
  if (!v.includes("'")) return `'${v}'`;
  if (!v.includes('"')) return `"${v}"`;
  return `concat('${v.split("'").join(`', "'", '`)}')`;
}

function splitParams(raw: string): string[] {
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

/** "", or a code: "empty" | "many" | "bad:<name>" | "dup:<name>". */
function validateParamsList(raw: string): string {
  const items = splitParams(raw);
  if (!items.length) return "empty";
  if (items.length > 6) return "many";
  const seen = new Set<string>();
  for (const it of items) {
    const first = it[0];
    if (!first || (!/[A-Za-z_]/.test(first)) || !/^[A-Za-z0-9_]+$/.test(it)) return `bad:${it}`;
    if (seen.has(it)) return `dup:${it}`;
    seen.add(it);
  }
  return "";
}

/** `{…}` placeholder identifiers inside an f-string template. */
function templatePlaceholders(tpl: string): string[] {
  const out: string[] = [];
  const re = /\{([^{}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tpl))) {
    const inner = m[1].trim();
    const id = (/^([A-Za-z_][A-Za-z0-9_]*)/.exec(inner) ?? [])[1];
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

export default function LocatorBuilder({ root, defaultFile, index, onReloadIndex, onClose, onSaved }: {
  root: string;
  defaultFile?: string;
  index: { keywords: { name: string }[]; variables: VarDef[] } | null;
  onReloadIndex: () => void;
  onClose: () => void;
  onSaved: (file: string) => void;
}) {
  const { t } = useT();
  const vars = index?.variables ?? [];

  const locatorFiles = useMemo(() => {
    const seen = new Set<string>();
    for (const v of vars) {
      if (v.source.endsWith(".py")) seen.add(v.source);
    }
    const all = [...seen].sort();
    // Prefer POM/Locators/** files at the top, keep the rest as fallback.
    const loc = all.filter((s) => s.toLowerCase().includes("locator"));
    const rest = all.filter((s) => !s.toLowerCase().includes("locator"));
    return [...loc, ...rest];
  }, [vars]);

  const [targetFile, setTargetFile] = useState(defaultFile ?? "");
  const [newFileMode, setNewFileMode] = useState(false);
  const [newDir, setNewDir] = useState(`${root.replace(/\/$/, "")}/POM/Locators/Shared`);
  const [newName, setNewName] = useState("Login.py");
  const [treeData, setTreeData] = useState<TreeNode | null>(null);

  const [editName, setEditName] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<LocatorMode>("static");
  const [locType, setLocType] = useState<LocatorType>("xpath");
  const [raw, setRaw] = useState("");
  const [value, setValue] = useState("");
  const [role, setRole] = useState("button");
  const [params, setParams] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [copied, setCopied] = useState("");

  // ---- XPath predicate builder ----
  const [predTag, setPredTag] = useState("*");
  const [predAttr, setPredAttr] = useState("normalize-space(text())");
  const [predCustomAttr, setPredCustomAttr] = useState("@data-");
  const [predMatch, setPredMatch] = useState<PredMatch>("equals");
  const [predValue, setPredValue] = useState("");
  const [predIndex, setPredIndex] = useState("");
  const [predScope, setPredScope] = useState<"direct" | "group">("direct");
  // ---- XPath axis helper ----
  const [axisBase, setAxisBase] = useState("");
  const [axis, setAxis] = useState("parent");

  useEffect(() => {
    if (!defaultFile && locatorFiles.length && !targetFile) {
      setTargetFile(locatorFiles[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locatorFiles]);

  useEffect(() => {
    let alive = true;
    api.listTree(root).then((tr) => { if (alive) setTreeData(tr); }).catch(() => {});
    return () => { alive = false; };
  }, [root]);

  const fileNames = useMemo(() => {
    if (newFileMode || !targetFile) return [];
    const base = targetFile.replace(/\\/g, "/");
    return vars
      .filter((v) => v.source === targetFile || v.source.endsWith("/" + base.split("/").slice(-2).join("/")))
      .map((v) => v.name.replace(/^\$\{/, "").replace(/\}$/, ""))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }, [vars, targetFile, newFileMode]);

  useEffect(() => {
    if (!editName) return;
    setName(editName);
  }, [editName]);

  function startNew() {
    setEditName("");
    setName("");
    setRaw("");
    setValue("");
    setParams("");
    setError("");
    setSavedNote("");
  }

  function applyPreset(p: DynPreset) {
    setMode("dynamic");
    setLocType("xpath");
    setParams(p.params);
    setRaw(p.template);
    setError("");
  }

  function applyCheat(c: CheatRow) {
    setLocType(c.type);
    if (c.isRaw) setRaw(c.fill);
    else {
      setValue(c.fill);
      if (c.type === "role") setRole("button");
    }
    setError("");
  }

  const selector = useMemo(
    () => composeSelector(locType, raw, value, role),
    [locType, raw, value, role],
  );
  const cleanName = useMemo(() => sanitizeLocatorName(name), [name]);
  const validation = useMemo(() => validateSelector(locType, selector), [locType, selector]);
  const paramsList = useMemo(() => splitParams(params), [params]);
  const paramsError = useMemo(
    () => (mode === "dynamic" ? validateParamsList(params) : ""),
    [mode, params],
  );
  const placeholders = useMemo(() => templatePlaceholders(selector), [selector]);
  const unknownHolders = useMemo(
    () => (mode === "dynamic" ? placeholders.filter((h) => !paramsList.includes(h)) : []),
    [mode, placeholders, paramsList],
  );
  const unusedParams = useMemo(
    () => (mode === "dynamic" ? paramsList.filter((p) => !placeholders.includes(p)) : []),
    [mode, paramsList, placeholders],
  );

  const preview = useMemo(() => {
    const n = cleanName || "<NAME>";
    const body = selector || "<selector>";
    if (mode === "dynamic") {
      const p = paramsList.length ? paramsList.join(", ") : "…";
      return `${n} = lambda ${p}: f"""\n${body}\n"""\n`;
    }
    return `${n} = """\n${body}\n"""\n`;
  }, [cleanName, selector, mode, paramsList]);

  const usageExample = useMemo(() => {
    const n = cleanName || "NAME";
    if (mode === "dynamic") {
      return `\${${n}}(${paramsList.map(() => "'…'").join(", ")})`;
    }
    return `\${${n}}`;
  }, [cleanName, mode, paramsList]);

  const needsRaw = locType === "xpath" || locType === "css" || locType === "custom";
  const needsRole = locType === "role";
  const showXpathTools = mode === "static" && locType === "xpath";
  const quoteWarn = !needsRaw && /'/.test(value);

  function copy(text: string, key: string) {
    const done = () => {
      setCopied(key);
      setTimeout(() => setCopied(""), 1200);
    };
    try {
      void navigator.clipboard.writeText(text).then(done).catch(() => done());
    } catch {
      done();
    }
  }

  function applyPredicate() {
    const tag = predTag.trim() || "*";
    const attr = predAttr === "custom…" ? predCustomAttr.trim() : predAttr;
    if (!attr || !predValue.trim()) {
      setError(t("loc.errPredIncomplete"));
      return;
    }
    const lit = xpathLiteral(predValue.trim());
    let pred: string;
    if (predMatch === "equals") pred = `[${attr}=${lit}]`;
    else if (predMatch === "contains") pred = `[contains(${attr},${lit})]`;
    else pred = `[starts-with(${attr},${lit})]`;
    const base = `//${tag}${pred}`;
    const idx = predIndex.trim();
    const composed = /^\d+$/.test(idx)
      ? predScope === "group" ? `(${base})[${idx}]` : `${base}[${idx}]`
      : base;
    setRaw(composed);
    setError("");
  }

  function applyAxis() {
    const base = (axisBase.trim() || raw.trim()).trim();
    if (!base) {
      setError(t("loc.errAxisBase"));
      return;
    }
    setRaw(`${base}/${axis}::*`);
    setError("");
  }

  async function save() {
    if (!cleanName) {
      setError(t("loc.errNameRequired"));
      return;
    }
    if (!selector.trim()) {
      setError(t("loc.errValueRequired"));
      return;
    }
    if (validation) {
      setError(validation);
      return;
    }
    if (mode === "dynamic") {
      if (paramsError) {
        setError(paramsError.startsWith("bad:") || paramsError.startsWith("dup:")
          ? t("loc.errParamsBad", { p: paramsError.slice(4) })
          : t("loc.errParams"));
        return;
      }
      if (unknownHolders.length) {
        setError(t("loc.errUnknownHolder", { p: unknownHolders[0] }));
        return;
      }
    }
    setBusy(true);
    setError("");
    setSavedNote("");
    try {
      let target = targetFile;
      if (newFileMode) {
        const base = newName.trim().replace(/\\/g, "/").replace(/^\/+/, "");
        if (!base) throw new Error(t("loc.errFileRequired"));
        const file = base.toLowerCase().endsWith(".py") ? base : `${base}.py`;
        target = `${(newDir || root).replace(/\/$/, "")}/${file}`;
      }
      if (!target) throw new Error(t("loc.errFileRequired"));
      await api.upsertLocator(target, cleanName, selector.trim(), mode === "dynamic" ? params : null);
      onReloadIndex();
      setSavedNote(t("loc.saved", { n: cleanName, f: target.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "") }));
      onSaved(target);
    } catch (e: any) {
      setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const rootName = useMemo(() => root.split("/").filter(Boolean).pop() ?? root, [root]);
  const targetRel = (targetFile || "").replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "");

  return (
    <div className="modal-back">
      <div className="modal kwbuilder-modal">
        <div className="kwbuilder-head">
          <h3>{t("loc.title")}</h3>
          <span className="muted" dir="ltr" title={newFileMode ? newDir : targetFile}
            style={{ fontFamily: "var(--mono)", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 460 }}>
            📄 {newFileMode ? `${rootName} › ${t("loc.newFile")}` : `${rootName} › ${targetRel || "…"}`}
          </span>
          <span className="spacer" />
          <button className="kwbuilder-close" onClick={onClose} title={t("common.close")}>✕</button>
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("loc.sub")}</div>

        <div className="kwbuilder-grid">
          <div className="kwbuilder-col left">
            <div className="kwbuilder-section">
              <h4>{t("loc.details")}<span className="spacer" />
                <label style={{ fontSize: 11, fontWeight: 400 }}>
                  <input type="checkbox" checked={newFileMode} onChange={(e) => setNewFileMode(e.target.checked)} /> {t("loc.newFile")}
                </label>
              </h4>
              {newFileMode ? (
                <div>
                  <DirPicker root={root} tree={treeData} selected={newDir || root} onSelect={setNewDir} />
                  <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("loc.newName")}
                    <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Login.py"
                      dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                  </label>
                </div>
              ) : (
                <div className="row" style={{ alignItems: "end" }}>
                  <label style={{ fontSize: 12, flex: 1 }}>{t("loc.target")}
                    <select value={targetFile} onChange={(e) => { setTargetFile(e.target.value); setEditName(""); }}
                      dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }}>
                      {!targetFile && <option value="">—</option>}
                      {locatorFiles.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </label>
                  <select value={editName} onChange={(e) => { e.target.value ? setEditName(e.target.value) : startNew(); }} title={t("common.editExisting")}>
                    <option value="">{t("loc.newLocator")}</option>
                    {fileNames.map((n) => <option key={n} value={n}>✎ {n}</option>)}
                  </select>
                </div>
              )}
              {!locatorFiles.length && !newFileMode && (
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("loc.noFilesHint")}</div>
              )}
              <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("loc.name")}
                <input value={name} onChange={(e) => setName(liveLocatorName(e.target.value))} placeholder={t("loc.namePh")}
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
              </label>
              {name && cleanName !== name.trim() && (
                <div className="muted" style={{ fontSize: 11 }}>→ <code dir="ltr">{cleanName || "…"}</code></div>
              )}
              <div className="row" style={{ marginTop: 8 }} role="group" aria-label={t("loc.type")}>
                {(["static", "dynamic"] as LocatorMode[]).map((m) => (
                  <button key={m} className={mode === m ? "active" : ""} onClick={() => setMode(m)}
                    title={m === "dynamic" ? t("loc.dynamicHint") : undefined}>
                    {m === "static" ? t("loc.modeStatic") : t("loc.modeDynamic")}
                  </button>
                ))}
                <span className="spacer" />
              </div>
              {mode === "dynamic" && (
                <div className="muted" style={{ fontSize: 11 }}>{t("loc.dynamicHint")}</div>
              )}
              <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("loc.type")}
                <select value={locType} onChange={(e) => setLocType(e.target.value as LocatorType)}
                  style={{ width: "100%", marginTop: 4 }}>
                  {LOCATOR_TYPES.map((x) => <option key={x} value={x}>{t(`loc.type.${x}` as any)}</option>)}
                </select>
              </label>
            </div>

            <div className="kwbuilder-section">
              <h4>{mode === "dynamic" ? t("loc.template") : t("loc.value")}</h4>
              {mode === "dynamic" && (
                <label style={{ fontSize: 12, display: "block", marginBottom: 6 }}>{t("loc.params")}
                  <input value={params} onChange={(e) => setParams(e.target.value)} placeholder={t("loc.paramsPh")}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                </label>
              )}
              {needsRaw ? (
                <>
                  <textarea value={raw} onChange={(e) => setRaw(e.target.value)}
                    placeholder={locType === "xpath" ? '//*[@data-testid="submit-btn"]' : locType === "css" ? '[data-testid="submit-btn"]' : t("loc.rawPh")}
                    dir="ltr" rows={mode === "dynamic" ? 3 : 4}
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
                  {locType === "xpath" && mode === "static" && (
                    <>
                      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>{t("loc.snippets")}</div>
                      <div className="row wrap">
                        {XPATH_SNIPPETS.map((s) => (
                          <button key={s.label} onClick={() => setRaw(s.value)} title={s.value}>{s.label}</button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : needsRole ? (
                <>
                  <label style={{ fontSize: 12, display: "block" }}>role
                    <select value={role} onChange={(e) => setRole(e.target.value)}
                      style={{ width: "100%", marginTop: 4, fontFamily: "var(--mono)", fontSize: 12 }}>
                      {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </label>
                  <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("loc.accessibleName")}
                    <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t("loc.accessibleNamePh")}
                      dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                  </label>
                </>
              ) : (
                <input value={value} onChange={(e) => setValue(e.target.value)}
                  placeholder={
                    locType === "id" ? "submit-btn"
                    : locType === "test-id" ? "submit-btn"
                    : locType === "name" ? "email"
                    : locType === "placeholder" ? "Search…" : t("loc.valuePh")
                  }
                  dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              )}
              {validation && selector.trim() && (
                <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {validation}</div>
              )}
              {quoteWarn && (
                <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {t("loc.quoteWarn")}</div>
              )}
              {mode === "dynamic" && (
                <>
                  {paramsError && params.trim() && (
                    <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {t("loc.errParams")}</div>
                  )}
                  {unknownHolders.map((h) => (
                    <div key={h} style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {t("loc.warnUnknown", { p: `{${h}}` })}</div>
                  ))}
                  {unusedParams.map((p) => (
                    <div key={p} style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>· {t("loc.warnUnused", { p })}</div>
                  ))}
                  {!placeholders.length && selector.trim() && (
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>· {t("loc.warnNoPlaceholders")}</div>
                  )}
                </>
              )}
            </div>

          </div>

          <div className="kwbuilder-col mid">
            {mode === "dynamic" ? (
              <div className="kwbuilder-section">
                <h4>{t("loc.dynamicPresets")}</h4>
                <div className="row wrap">
                  {DYNAMIC_PRESETS.map((p) => (
                    <button key={p.label} onClick={() => applyPreset(p)}
                      title={`${p.params}\n${p.template}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : showXpathTools ? (
              <>
                <div className="kwbuilder-section">
                  <h4>{t("loc.predTitle")}</h4>
                  <div className="row">
                    <label style={{ fontSize: 12, flex: 1 }}>{t("loc.predTag")}
                      <input value={predTag} onChange={(e) => setPredTag(e.target.value)} placeholder="*"
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                    </label>
                    <label style={{ fontSize: 12, flex: 2 }}>{t("loc.predAttr")}
                      <select value={predAttr} onChange={(e) => setPredAttr(e.target.value)}
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }}>
                        {PRED_ATTRS.map((a) => <option key={a} value={a}>{a}</option>)}
                      </select>
                    </label>
                    <label style={{ fontSize: 12, flex: 1 }}>{t("loc.predMatch")}
                      <select value={predMatch} onChange={(e) => setPredMatch(e.target.value as PredMatch)}
                        style={{ width: "100%", marginTop: 4, fontSize: 12 }}>
                        <option value="equals">{t("loc.match.equals")}</option>
                        <option value="contains">{t("loc.match.contains")}</option>
                        <option value="starts-with">{t("loc.match.startsWith")}</option>
                      </select>
                    </label>
                  </div>
                  {predAttr === "custom…" && (
                    <label style={{ fontSize: 12, display: "block", marginTop: 6 }}>{t("loc.predCustom")}
                      <input value={predCustomAttr} onChange={(e) => setPredCustomAttr(e.target.value)} placeholder='@data-role'
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                    </label>
                  )}
                  <div className="row" style={{ marginTop: 6 }}>
                    <label style={{ fontSize: 12, flex: 2 }}>{t("loc.predValue")}
                      <input value={predValue} onChange={(e) => setPredValue(e.target.value)} placeholder="Submit"
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                    </label>
                    <label style={{ fontSize: 12, flex: 1 }}>{t("loc.predIndex")}
                      <input value={predIndex} onChange={(e) => setPredIndex(e.target.value.replace(/[^0-9]/g, ""))} placeholder="1"
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }} />
                    </label>
                  </div>
                  <div className="row" style={{ marginTop: 6 }}>
                    {(["direct", "group"] as const).map((s) => (
                      <button key={s} className={predScope === s ? "active" : ""} onClick={() => setPredScope(s)}
                        title={s === "direct" ? "//tag[…][n]" : "(//tag[…])[n]"}>
                        {s === "direct" ? t("loc.scopeDirect") : t("loc.scopeGroup")}
                      </button>
                    ))}
                    <span className="spacer" />
                    <button className="primary" onClick={applyPredicate} disabled={!predValue.trim()}>
                      {t("loc.applyPred")}
                    </button>
                  </div>
                </div>

                <div className="kwbuilder-section">
                  <h4>{t("loc.axisTitle")}</h4>
                  <label style={{ fontSize: 12, display: "block" }}>{t("loc.axisBase")}
                    <div className="row" style={{ marginTop: 4 }}>
                      <input value={axisBase} onChange={(e) => setAxisBase(e.target.value)}
                        placeholder={raw.trim() || '//*[@data-testid="x"]'}
                        dir="ltr" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                      <button onClick={() => setAxisBase(raw.trim())} disabled={!raw.trim()} title={t("loc.useCurrent")}>
                        {t("loc.useCurrent")}
                      </button>
                    </div>
                  </label>
                  <div className="row" style={{ marginTop: 6 }}>
                    <label style={{ fontSize: 12, flex: 1 }}>{t("loc.axisName")}
                      <select value={axis} onChange={(e) => setAxis(e.target.value)}
                        dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }}>
                        {AXES.map((a) => <option key={a} value={a}>{a}</option>)}
                      </select>
                    </label>
                    <div style={{ alignSelf: "end" }}>
                      <button className="primary" onClick={applyAxis}>{t("loc.applyAxis")}</button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="kwbuilder-section">
                <h4>{t("loc.cheatTitle")}</h4>
                <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>{t("loc.cheatHint")}</div>
                {STRATEGY_CHEAT.map((c) => (
                  <div key={c.label} className="row" style={{ marginBottom: 2 }}>
                    <button onClick={() => applyCheat(c)} title={composeSelector(c.type, c.fill, c.fill, "button")}
                      style={{ fontFamily: "var(--mono)", fontSize: 12, minWidth: 86 }}>
                      {c.label}
                    </button>
                    <code dir="ltr" className="muted" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                      title={composeSelector(c.type, c.fill, c.fill, "button")}>
                      {c.isRaw ? c.fill : composeSelector(c.type, c.fill, c.fill, "button")}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="kwbuilder-col right">
            <div className="kwbuilder-section">
              <h4>{t("loc.preview")}<span className="spacer" />
                <button onClick={() => copy(preview, "preview")} title={t("loc.copyPreview")}>
                  {copied === "preview" ? "✓" : "⧉"}
                </button>
              </h4>
              <pre className="log" dir="ltr" style={{ maxHeight: 160 }}>{preview}</pre>
              <div className="muted" style={{ fontSize: 11 }}>
                {t("loc.usageHint")} <code dir="ltr" style={{ cursor: "pointer" }}
                  onClick={() => copy(usageExample, "usage")}
                  title={t("loc.copyUsage")}>{usageExample}</code>
                {copied === "usage" && " ✓"}
              </div>
            </div>
            <div className="kwbuilder-section">
              <h4>{mode === "dynamic" ? t("loc.template") : t("loc.result")}</h4>
              <div className="step-composed" dir="ltr" title={selector}>{selector || "…"}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {mode === "dynamic" ? t("loc.dynamicHint") : t("loc.resultHint")}
              </div>
            </div>
            {!newFileMode && (
              <div className="kwbuilder-section">
                <h4>{t("loc.inFile")} <span className="count">({fileNames.length})</span></h4>
                {!targetFile && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                {!!targetFile && !fileNames.length && (
                  <div className="muted" style={{ fontSize: 11 }}>{t("loc.inFileEmpty")}</div>
                )}
                {fileNames.map((n) => (
                  <div key={n} className="row" style={{ marginBottom: 2 }}>
                    <code dir="ltr" onClick={() => setEditName(n)} title={t("kw.editStep")}
                      style={{ flex: 1, cursor: "pointer", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {n}
                    </code>
                    {editName === n && <span className="count">✎</span>}
                    <button onClick={() => copy(`\${${n}}`, `use-${n}`)} title={t("loc.copyUsage")}>
                      {copied === `use-${n}` ? "✓" : "⧉"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {error && <div style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>}
        {savedNote && <div style={{ color: "var(--green)", fontSize: 12 }}>{savedNote}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>{t("common.cancel")}</button>
          <button className="primary" onClick={() => void save()} disabled={busy || !selector.trim() || !cleanName}>
            {busy ? t("loc.saving") : editName ? t("loc.update") : t("loc.add")}
          </button>
        </div>
      </div>
    </div>
  );
}
