import { useEffect, useMemo, useRef, useState } from "react";
import { api, type TreeNode, type VarDef } from "./api";
import { DirPicker } from "./FileDialogs";
import { useT } from "./i18n";
import BrowserLink from "./BrowserLink";
import type { Settings } from "./settings";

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

const STEP_ACTIONS = [
  "Click", "Fill Text", "Get Text", "Get Attribute",
  "Wait For Elements State", "Is Visible",
];

type Helper = { label: string; template: string };

const XPATH_HELPERS: Helper[] = [
  { label: "By text", template: "//*[text()='TEXT']" },
  { label: "Contains text", template: "//*[contains(text(),'TEXT')]" },
  { label: "Normalize-space", template: "//*[normalize-space(text())='TEXT']" },
  { label: "By attribute", template: "//*[@ATTR='VALUE']" },
  { label: "Contains attribute", template: "//*[contains(@ATTR,'VALUE')]" },
  { label: "Starts-with", template: "//*[starts-with(@ATTR,'VALUE')]" },
  { label: "Ends-with", template: "//*[substring(@ATTR,string-length(@ATTR)-string-length('VALUE')+1)='VALUE']" },
  { label: "And-condition", template: "//*[@ATTR1='V1' and @ATTR2='V2']" },
  { label: "Not class", template: "//*[not(contains(@class,'VALUE'))]" },
  { label: "Indexed [n]", template: "//*[@ATTR='VALUE'][1]" },
  { label: "Grouped (…)[n]", template: "(//*[@ATTR='VALUE'])[1]" },
  { label: "Parent axis", template: "//*[@ATTR='VALUE']/parent::*" },
  { label: "Following sibling", template: "//*[text()='TEXT']/following-sibling::*[1]" },
  { label: "Last", template: "(//*[@ATTR='VALUE'])[last()]" },
  { label: "Button by text", template: "//button[normalize-space(text())='TEXT']" },
  { label: "Input by label", template: "//label[normalize-space(text())='LABEL']/following::input[1]" },
  { label: "Ancestor form", template: "//*[@ATTR='VALUE']/ancestor::form[1]" },
  { label: "Preceding sibling", template: "//*[text()='TEXT']/preceding-sibling::*[1]" },
  { label: "Following", template: "//*[text()='TEXT']/following::input[1]" },
  { label: "Descendant input", template: "//*[@ATTR='VALUE']/descendant::input[1]" },
  { label: "Direct child", template: "//*[@ATTR='VALUE']/child::*[1]" },
  { label: "Image by alt", template: "//img[@alt='TEXT']" },
  { label: "Input by type", template: "//input[@type='TYPE']" },
  { label: "Link href", template: "//a[contains(@href,'VALUE')]" },
  { label: "Disabled", template: "//*[@disabled]" },
  { label: "Checked box", template: "//input[@type='checkbox' and @checked]" },
  { label: "Case-insensitive", template: "//*[contains(translate(text(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'text')]" },
  { label: "Starts-with text", template: "//*[starts-with(normalize-space(text()),'TEXT')]" },
  { label: "Dot equals", template: "//*[.='TEXT']" },
  { label: "Multi-class", template: "//*[contains(@class,'A') and contains(@class,'B')]" },
  { label: "Starts-with class", template: "//*[starts-with(@class,'PREFIX')]" },
  { label: "Table cell", template: "//td[normalize-space(text())='TEXT']" },
  { label: "Partial id", template: "//*[contains(@id,'PART')]" },
  { label: "Dynamic id", template: "//*[starts-with(@id,'PREFIX')]" },
  { label: "Ends-with id", template: "//*[substring(@id,string-length(@id)-string-length('SUFFIX')+1)='SUFFIX']" },
  { label: "Nested text", template: "//*[normalize-space(.)='TEXT']" },
  { label: "Nested contains", template: "//*[contains(.,'TEXT')]" },
  { label: "Text with quote", template: "//*[text()=concat('it',\"'\",'s')]" },
  { label: "Placeholder", template: "//input[@placeholder='TEXT']" },
  { label: "Title attr", template: "//*[@title='TITLE']" },
  { label: "Role attr", template: "//*[@role='ROLE']" },
  { label: "Test-id contains", template: "//*[contains(@data-testid,'VALUE')]" },
  { label: "Text + attr", template: "//button[@type='submit' and text()='Save']" },
  { label: "Not disabled", template: "//button[not(@disabled)]" },
  { label: "Any field |", template: "//input | //textarea | //select" },
  { label: "Option selected", template: "//select[@name='NAME']/option[@selected]" },
  { label: "Checkbox by label", template: "//label[contains(.,'TEXT')]/input[@type='checkbox']" },
  { label: "Row two cells", template: "//tr[td='A' and td='B']" },
  { label: "Label for", template: "//label[@for='ID']" },
  { label: "Or-condition", template: "//input[@id='X' or @name='X']" },
  { label: "Nav link", template: "//ul/li/a[text()='TEXT']" },
  { label: "Table by header", template: "//table//th[text()='H']/ancestor::table" },
  { label: "Cell row/col", template: "//tbody/tr[1]/td[2]" },
  { label: "Option by index", template: "//select[@name='NAME']/option[2]" },
  { label: "By value", template: "//input[@value='V']" },
  { label: "Class + text", template: "//button[contains(@class,'btn') and text()='Save']" },
  { label: "Dialog button", template: "//div[@role='dialog']//button[text()='OK']" },
  { label: "Required empty", template: "//input[@required and @value='']" },
  { label: "Para after heading", template: "//h1/following-sibling::p[1]" },
  { label: "Href path", template: "//a[starts-with(@href,'/path')]" },
  { label: "Empty state", template: "//div[text()='No results']" },
  { label: "Aria button", template: "//button[@aria-label='Close']" },
];

const CSS_HELPERS: Helper[] = [
  { label: "By attribute", template: '[ATTR="VALUE"]' },
  { label: "Contains *=", template: '[ATTR*="VALUE"]' },
  { label: "Starts-with ^=", template: '[ATTR^="VALUE"]' },
  { label: "Ends-with $=", template: '[ATTR$="VALUE"]' },
  { label: "test-id", template: '[data-testid="VALUE"]' },
  { label: "Classes .a.b", template: ".CLASS1.CLASS2" },
  { label: "Descendant", template: "PARENT CHILD" },
  { label: "Direct child >", template: "PARENT > CHILD" },
  { label: "nth-child", template: "PARENT > CHILD:nth-child(1)" },
  { label: "First child", template: "PARENT > CHILD:first-child" },
  { label: "Not :not()", template: ':not([ATTR="VALUE"])' },
  { label: "Input by name", template: 'input[name="VALUE"]' },
  { label: "Input by type", template: 'input[type="TYPE"]' },
  { label: "Adjacent +", template: "PREV + NEXT" },
  { label: "Sibling ~", template: "PREV ~ NEXT" },
  { label: "Checked", template: "input:checked" },
  { label: "Disabled", template: ":disabled" },
  { label: "nth-of-type", template: "CHILD:nth-of-type(2)" },
  { label: "Href https", template: 'a[href^="https://"]' },
  { label: "Partial class", template: '[class*="PART"]' },
  { label: "Dynamic id", template: '[id^="PREFIX-"]' },
  { label: "Id suffix", template: '[id$="-SUFFIX"]' },
  { label: "Form fields", template: "form#ID input" },
  { label: "Aria label", template: '[aria-label="Close"]' },
  { label: "Role", template: '[role="dialog"]' },
  { label: "Checked option", template: "option[selected]" },
  { label: "Label + input", template: "label + input" },
  { label: "Input required", template: "input[required]" },
  { label: "Input value", template: 'input[value="V"]' },
  { label: "Href path", template: 'a[href*="/products/"]' },
  { label: "Tag + class", template: "button.btn-primary" },
  { label: "Error text", template: "form#ID .error" },
  { label: "Not disabled", template: "button:not(:disabled)" },
  { label: "Multi-attr", template: 'input[name="X"][required]' },
  { label: "Heading + para", template: "h1 + p" },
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
  { label: "Link by text", params: "link_text", template: "//a[normalize-space(text())='{link_text}']" },
  { label: "Input by name", params: "input_name", template: "//input[@name='{input_name}']" },
  { label: "Select option", params: "select_name, option_text", template: "//select[@name='{select_name}']/option[normalize-space(text())='{option_text}']" },
  { label: "Heading by text", params: "heading_text", template: "//*[self::h1 or self::h2 or self::h3][normalize-space(text())='{heading_text}']" },
  { label: "Checkbox by label", params: "label_text", template: "//label[contains(.,'{label_text}')]/input[@type='checkbox']" },
  { label: "Partial id", params: "id_part", template: "//*[contains(@id,'{id_part}')]" },
  { label: "Link by href", params: "href_part", template: "//a[contains(@href,'{href_part}')]" },
  { label: "Row by two cells", params: "cell_a, cell_b", template: "//tr[td[normalize-space(text())='{cell_a}'] and td[normalize-space(text())='{cell_b}']]" },
  { label: "Input by value", params: "value", template: "//input[@value='{value}']" },
  { label: "Aria button", params: "label", template: "//button[@aria-label='{label}']" },
  { label: "Option by index", params: "name, index", template: "//select[@name='{name}']/option[{index}]" },
  { label: "Table cell", params: "table, row, col", template: "//table[@id='{table}']/tbody/tr[{row}]/td[{col}]" },
  { label: "Dialog button", params: "dialog_text, button_text", template: "//div[@role='dialog' and contains(.,'{dialog_text}')]//button[text()='{button_text}']" },
];

export function sanitizeLocatorName(s: string): string {
  return s
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");
}

/** File-stem prefix for locator names: `POM/.../Login.py` → `LOGIN`. */
export function filePrefixFor(path: string): string {
  const base = (path || "").replace(/\\/g, "/").split("/").pop() ?? "";
  const stem = base.replace(/\.[^.]+$/, "");
  return sanitizeLocatorName(stem);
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

/** Inverse of composeSelector: split a stored selector back into the
 *  builder's type/value/role/raw fields for editing. */
export function decomposeSelector(sel: string): { type: LocatorType; raw: string; value: string; role: string } {
  const s = sel.trim();
  const blank = { raw: "", value: "", role: "button" };
  let m: RegExpExecArray | null;
  if ((m = /^id=(.+)$/.exec(s))) return { type: "id", ...blank, value: m[1].trim() };
  if ((m = /^text="([\s\S]*)"$/.exec(s))) return { type: "text", ...blank, value: m[1] };
  if ((m = /^text=(.+)$/.exec(s))) return { type: "text-contains", ...blank, value: m[1].trim() };
  if ((m = /^placeholder="([\s\S]*)"$/.exec(s))) return { type: "placeholder", ...blank, value: m[1] };
  if ((m = /^role=([A-Za-z-]+)(?:\[name="([\s\S]*)"\])?$/.exec(s))) {
    return { type: "role", ...blank, value: m[2] ?? "", role: m[1] };
  }
  if ((m = /^css=\[data-testid="([\s\S]*)"\]$/.exec(s))) return { type: "test-id", ...blank, value: m[1] };
  if ((m = /^css=\[name="([\s\S]*)"\]$/.exec(s))) return { type: "name", ...blank, value: m[1] };
  if (/^(\/\/|\(\/\/|\.\/|\/|xpath=)/.test(s)) return { type: "xpath", raw: s, value: "", role: "button" };
  if (/^[\[.#]/.test(s)) return { type: "css", raw: s, value: "", role: "button" };
  return { type: "custom", raw: s, value: "", role: "button" };
}

function validateSelector(type: LocatorType, selector: string): string {
  if (!selector) return "empty";
  if (type === "xpath") {
    const s = selector.replace(/^xpath=/, "");
    if (!(s.startsWith("/") || s.startsWith("(") || s.startsWith("./"))) {
      if (/^\[/.test(s.trim())) {
        return "this looks like CSS — switch the type to css";
      }
      return "xpath should start with //, / or (…), or use the custom type";
    }
  }
  if (type === "css" && (selector.startsWith("/") || selector.startsWith("("))) {
    return "this looks like XPath — switch the type to xpath";
  }
  if (selector.includes('"""')) return "must not contain triple quotes";
  return "";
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

/** Non-blocking sanity check: balanced brackets/parens and even quotes. */
export function validateBalance(sel: string): string {
  for (const [o, c] of [["[", "]"], ["(", ")"]] as const) {
    let depth = 0;
    for (const ch of sel) {
      if (ch === o) depth++;
      else if (ch === c) depth--;
      if (depth < 0) return `unbalanced ${o}${c} — a closing bracket has no opener`;
    }
    if (depth !== 0) return `unbalanced ${o}${c} — a bracket is never closed`;
  }
  if ((sel.match(/'/g) ?? []).length % 2 === 1) {
    return "unbalanced single quote — quoting may break at runtime";
  }
  return "";
}

/** Guess the strategy from a raw selector. Null when ambiguous. */
export function detectLocatorType(sel: string): LocatorType | null {
  const s = sel.trim();
  if (!s) return null;
  if (/^(xpath=)?(\/\/|\(\/\/|\.\/|\/)/.test(s)) return "xpath";
  if (/^id=/.test(s)) return "id";
  if (/^text="/.test(s)) return "text";
  if (/^text=/.test(s)) return "text-contains";
  if (/^css=/.test(s)) return "css";
  if (/^placeholder=/.test(s)) return "placeholder";
  if (/^role=/.test(s)) return "role";
  if (/^[\[.#]/.test(s)) return "css";
  if (!/^[\/(]/.test(s) && (/[>~+]/.test(s) || /:(nth|not|first|last|checked|disabled|empty|only)/.test(s) || /\[[^\]]+\]/.test(s))) {
    return "css";
  }
  return null;
}

export default function LocatorBuilder({ root, defaultFile, index, onReloadIndex, onClose, onSaved, onJump, settings, sessionKey }: {
  root: string;
  defaultFile?: string;
  index: { keywords: { name: string }[]; variables: VarDef[] } | null;
  onReloadIndex: () => void;
  onClose: () => void;
  onSaved: (file: string) => void;
  onJump?: (file: string, line: number) => void;
  settings?: Settings;
  sessionKey?: string;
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
  const [params, setParams] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [copied, setCopied] = useState("");
  const [sample, setSample] = useState<{ text: string; params: string[] } | null>(null);
  const [stepAction, setStepAction] = useState("Click");
  const [helperFilter, setHelperFilter] = useState("");
  const [sampleFull, setSampleFull] = useState(false);
  const rawRef = useRef<HTMLTextAreaElement | null>(null);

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

  const fileEntries = useMemo(() => {
    if (newFileMode || !targetFile) return [];
    const base = targetFile.replace(/\\/g, "/");
    const seen = new Map<string, { line: number; value: string }>();
    for (const v of vars) {
      if (v.source !== targetFile && !v.source.endsWith("/" + base.split("/").slice(-2).join("/"))) continue;
      const inner = v.name.replace(/^\$\{/, "").replace(/\}$/, "");
      if (inner && !seen.has(inner)) seen.set(inner, { line: v.line, value: v.value });
    }
    return [...seen.entries()]
      .map(([name, m]) => ({ name, line: m.line, value: m.value }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [vars, targetFile, newFileMode]);

  const [inFileFilter, setInFileFilter] = useState("");
  const shownEntries = useMemo(() => {
    const f = inFileFilter.trim().toLowerCase();
    if (!f) return fileEntries;
    return fileEntries.filter((e) => e.name.toLowerCase().includes(f));
  }, [fileEntries, inFileFilter]);

  const [inFileOpen, setInFileOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  useEffect(() => {
    if (!editName || newFileMode || !targetFile) return;
    setName(editName);
    setSample(null);
    setConfirmDel(null);
    let alive = true;
    api.getLocator(targetFile, editName).then((d) => {
      if (!alive || !d) return;
      const dec = decomposeSelector(d.selector);
      setLocType(dec.type);
      setRaw(dec.raw);
      setValue(dec.value);
      setRole(dec.role);
      setMode(d.params.length ? "dynamic" : "static");
      setParams(d.params);
      setError("");
    }).catch((e) => { if (alive) setError(String((e as any)?.message ?? e)); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editName, targetFile, newFileMode]);

  function startNew() {
    setEditName("");
    setName("");
    setRaw("");
    setValue("");
    setParams([]);
    setError("");
    setSavedNote("");
    setConfirmDel(null);
    setSample(null);
  }

  async function delLocator(nm: string) {
    if (confirmDel !== nm) {
      setConfirmDel(nm);
      setTimeout(() => setConfirmDel((c) => (c === nm ? null : c)), 2600);
      return;
    }
    setConfirmDel(null);
    setError("");
    try {
      await api.removeLocator(targetFile, nm);
      onReloadIndex();
      if (editName === nm) startNew();
      setSavedNote(t("loc.deleted", { n: nm }));
    } catch (e: any) {
      setError(String(e?.message ?? e));
    }
  }

  function copyAllUsages() {
    if (!fileEntries.length) return;
    copy(fileEntries.map((e) => `\${${e.name}}`).join("\n"), "use-all");
  }

  function showSample(text: string, params: string[] = []) {
    setSample({ text, params });
    setSampleFull(false);
    setError("");
  }

  /** Deliberate one-click apply: template into the value box, plus any
   *  missing params as rows (switches to dynamic when params are needed). */
  function insertSample() {
    if (!sample) return;
    setRaw(sample.text);
    if (sample.params.length) {
      setMode("dynamic");
      setParams((prev) => {
        const have = new Set(prev.map((p) => p.trim()).filter(Boolean));
        return [...prev, ...sample.params.filter((p) => p && !have.has(p))].slice(0, 6);
      });
    }
    setError("");
  }

  function matchText(label: string, template: string, extra = "") {
    const f = helperFilter.trim().toLowerCase();
    if (!f) return true;
    return `${label}\n${template}\n${extra}`.toLowerCase().includes(f);
  }

  function copySectionMd(title: string, rows: { label: string; extra?: string; template: string }[]) {
    const body = rows.map((r) => `- **${r.label}**${r.extra ? ` (${r.extra})` : ""}: \`${r.template}\``).join("\n");
    copy(`## ${title}\n${body}`, `md-${title}`);
  }

  /** Insert `{param}` (or any snippet) at the template cursor. */
  function insertAtCursor(text: string) {
    const el = rawRef.current;
    if (!el) {
      setRaw((r) => (r ? `${r} ${text}` : text));
      return;
    }
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? el.value.length;
    setRaw(el.value.slice(0, s) + text + el.value.slice(e));
    requestAnimationFrame(() => {
      try {
        el.focus();
        const pos = s + text.length;
        el.setSelectionRange(pos, pos);
      } catch { /* ignore */ }
    });
  }

  function addParam() {
    if (params.length >= 6) return;
    setParams((p) => [...p, ""]);
  }

  function updateParam(i: number, v: string) {
    setParams((all) => all.map((x, j) => (j === i ? v.replace(/[^A-Za-z0-9_]/g, "") : x)));
  }

  function delParam(i: number) {
    setParams((all) => all.filter((_, j) => j !== i));
  }

  function helperSection(title: string, helpers: Helper[]) {
    const shown = helpers.filter((h) => matchText(h.label, h.template));
    return (
      <div className="kwbuilder-section">
        <h4>{title} <span className="count">({shown.length}/{helpers.length})</span><span className="spacer" />
          <button onClick={() => copySectionMd(title, shown)} title={t("loc.copyMd")} disabled={!shown.length}>
            {copied === `md-${title}` ? "✓" : "⧉"}
          </button>
        </h4>
        <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>{t("loc.helperHint")}</div>
        {!shown.length && <div className="muted" style={{ fontSize: 11 }}>—</div>}
        <div className="row wrap">
          {shown.map((h) => (
            <button key={h.label} onClick={() => showSample(h.template)} title={h.template}>
              {h.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  function applyCheat(c: CheatRow) {
    showSample(composeSelector(c.type, c.fill, c.fill, "button"));
  }

  const selector = useMemo(
    () => composeSelector(locType, raw, value, role),
    [locType, raw, value, role],
  );
  const cleanName = useMemo(() => sanitizeLocatorName(name), [name]);
  const effectiveFile = newFileMode
    ? `${(newDir || root).replace(/\/$/, "")}/${newName.trim()}`
    : targetFile;
  const filePrefix = useMemo(() => filePrefixFor(effectiveFile), [effectiveFile]);
  const folderPrefix = useMemo(() => {
    const parts = effectiveFile.replace(/\\/g, "/").split("/").filter(Boolean);
    if (parts.length < 2) return "";
    const clean = sanitizeLocatorName(parts[parts.length - 2].replace(/\.[^.]+$/, ""));
    const GENERIC = new Set(["SHARED", "LOCATORS", "POM", "RESOURCES", "VARIABLES", "KEYWORDS", "LIBRARIES", "TESTS", "UTILS", "UTILITIES", "DATA", "COMMON", "GENERIC", "PAGES", "MODULES"]);
    if (!clean || GENERIC.has(clean) || !filePrefix) return "";
    return `${clean}_${filePrefix}`;
  }, [effectiveFile, filePrefix]);
  const showPrefixBtn = !!filePrefix && cleanName !== filePrefix && !cleanName.startsWith(`${filePrefix}_`);
  const showFolderBtn = !!folderPrefix && cleanName !== folderPrefix && !cleanName.startsWith(`${folderPrefix}_`);

  function applyThisPrefix(p: string) {
    if (!p) return;
    setName((prev) => {
      const cur = liveLocatorName(prev);
      if (!cur) return `${p}_`;
      if (cur === p || cur.startsWith(`${p}_`)) return cur;
      return `${p}_${cur}`;
    });
    setError("");
  }

  function applyPrefix() {
    applyThisPrefix(filePrefix);
  }
  const validation = useMemo(() => validateSelector(locType, selector), [locType, selector]);
  const balanceWarn = useMemo(
    () => {
      const isRawType = locType === "xpath" || locType === "css" || locType === "custom";
      return isRawType && selector.trim() ? validateBalance(selector) : "";
    },
    [selector, locType],
  );
  const nameExists = useMemo(
    () => !!cleanName && !newFileMode && !!targetFile && editName !== cleanName && fileEntries.some((e) => e.name === cleanName),
    [cleanName, newFileMode, targetFile, editName, fileEntries],
  );
  const detected = useMemo(() => detectLocatorType(selector), [selector]);
  const paramsList = useMemo(
    () => params.map((s) => s.trim()).filter(Boolean),
    [params],
  );
  const paramsError = useMemo(
    () => (mode === "dynamic" ? validateParamsList(params.join(",")) : ""),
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
  const shownPresets = useMemo(
    () => DYNAMIC_PRESETS.filter((p) => matchText(p.label, p.template, p.params)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [helperFilter],
  );
  const shownCheat = useMemo(
    () => STRATEGY_CHEAT.filter((c) => matchText(c.label, c.fill)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [helperFilter],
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

  const stepText = useMemo(() => `${stepAction}    ${usageExample}`, [stepAction, usageExample]);

  const needsRaw = locType === "xpath" || locType === "css" || locType === "custom";
  const needsRole = locType === "role";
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

  /** One-click save from the Live Browser (picks / generated): static
   *  locator, auto-suffixed when the name is taken. Null when there is no
   *  target file yet (new-file mode) — the builder then hides save buttons. */
  async function quickSave(name: string, locator: string): Promise<string> {
    if (newFileMode || !targetFile) throw new Error(t("loc.errFileRequired"));
    const clean = sanitizeLocatorName(name) || "LOCATOR";
    const taken = new Set(fileEntries.map((e) => e.name));
    let finalName = clean;
    let i = 2;
    while (taken.has(finalName)) finalName = `${clean}_${i++}`;
    await api.upsertLocator(targetFile, finalName, locator.trim(), null);
    onReloadIndex();
    return t("loc.saved", { n: finalName, f: targetFile.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "") });
  }

  async function save(stayOpen = false) {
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
      await api.upsertLocator(target, cleanName, selector.trim(), mode === "dynamic" ? paramsList.join(", ") : null);
      onReloadIndex();
      if (stayOpen) {
        const msg = t("loc.saved", { n: cleanName, f: target.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "") });
        startNew();
        setSavedNote(msg);
      } else {
        setSavedNote(t("loc.saved", { n: cleanName, f: target.replace(root.replace(/\/$/, ""), "").replace(/^[/\\]/, "") }));
        onSaved(target);
      }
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
            {settings && (
              <BrowserLink settings={settings} sessionKey={sessionKey ?? ""} selector={selector}
                fileLocators={fileEntries.map((e) => ({ name: e.name, value: e.value }))}
                namePrefix={newFileMode ? "" : filePrefix}
                onQuickSave={newFileMode || !targetFile ? undefined : quickSave}
                projectRoot={root}
                contextName={newFileMode ? "" : targetRel}
                onUse={(loc, fmt) => { setLocType(fmt === "css" ? "css" : "xpath"); setRaw(loc); setError(""); setSavedNote(""); }} />
            )}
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
                <>
                <label style={{ fontSize: 12, display: "block" }}>{t("loc.target")}
                  <select value={targetFile} onChange={(e) => { setTargetFile(e.target.value); setEditName(""); }}
                    dir="ltr" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, marginTop: 4 }}>
                    {!targetFile && <option value="">—</option>}
                    {locatorFiles.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <div className="row" style={{ marginTop: 6 }}>
                  <select value={editName} onChange={(e) => { e.target.value ? setEditName(e.target.value) : startNew(); }}
                    title={t("common.editExisting")} style={{ flex: 1 }}>
                    <option value="">{t("loc.newLocator")}</option>
                    {fileEntries.map((e) => <option key={e.name} value={e.name}>✎ {e.name}</option>)}
                  </select>
                </div>
                </>
              )}
              {!locatorFiles.length && !newFileMode && (
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>{t("loc.noFilesHint")}</div>
              )}
              <label style={{ fontSize: 12, display: "block", marginTop: 8 }}>{t("loc.name")}
                <div className="row wrap" style={{ marginTop: 4 }}>
                  <input value={name} onChange={(e) => setName(liveLocatorName(e.target.value))} placeholder={t("loc.namePh")}
                    dir="ltr" style={{ flex: 1, minWidth: 140, fontFamily: "var(--mono)", fontSize: 12 }} />
                  {showPrefixBtn && (
                    <button onClick={applyPrefix} title={t("loc.usePrefix", { p: filePrefix })}
                      style={{ fontFamily: "var(--mono)", fontSize: 12, flex: "none" }}>
                      + {filePrefix}_
                    </button>
                  )}
                  {showFolderBtn && (
                    <button onClick={() => applyThisPrefix(folderPrefix)} title={t("loc.usePrefix", { p: folderPrefix })}
                      style={{ fontFamily: "var(--mono)", fontSize: 12, flex: "none" }}>
                      + {folderPrefix}_
                    </button>
                  )}
                </div>
              </label>
              {name && cleanName !== name.trim() && (
                <div className="muted" style={{ fontSize: 11 }}>→ <code dir="ltr">{cleanName || "…"}</code></div>
              )}
              {nameExists && (
                <div style={{ fontSize: 11, color: "var(--yellow)" }}>⚠ {t("loc.warnOverwrite", { n: cleanName })}</div>
              )}
              {!!editName && cleanName === editName && (
                <div className="muted" style={{ fontSize: 11 }}>{t("loc.copyHint")}</div>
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
                <div className="row" style={{ marginTop: 4 }}>
                  <select value={locType} onChange={(e) => setLocType(e.target.value as LocatorType)}
                    style={{ flex: 1 }}>
                    {LOCATOR_TYPES.map((x) => <option key={x} value={x}>{t(`loc.type.${x}` as any)}</option>)}
                  </select>
                  <button onClick={() => { if (detected) { setLocType(detected); setError(""); } }}
                    disabled={!detected || detected === locType}
                    title={detected ? t("loc.autoDetect", { t: detected }) : t("loc.autoDetectNone")}>
                    {t("loc.auto")}
                  </button>
                </div>
              </label>
            </div>

            <div className="kwbuilder-section">
              <h4>{mode === "dynamic" ? t("loc.template") : t("loc.value")}<span className="spacer" />
                {(raw || value) && (
                  <button onClick={() => { setRaw(""); setValue(""); }} title={t("common.clear")}>✕</button>
                )}
              </h4>
              {mode === "dynamic" && (
                <div style={{ marginBottom: 6 }}>
                  <div className="row" style={{ alignItems: "center" }}>
                    <span style={{ fontSize: 12 }}>{t("loc.params")} <span className="count">({paramsList.length})</span></span>
                    <span className="spacer" />
                    <button onClick={addParam} disabled={params.length >= 6} title={t("loc.addParam")}>{t("loc.addParam")}</button>
                  </div>
                  {params.map((p, i) => (
                    <div key={i} className="row" style={{ marginBottom: 2, marginTop: 4 }}>
                      <input value={p} onChange={(e) => updateParam(i, e.target.value)}
                        placeholder={t("loc.paramNamePh")} dir="ltr"
                        style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                      <button title={t("common.delete")} onClick={() => delParam(i)}>✕</button>
                    </div>
                  ))}
                  {!params.length && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                  {!!paramsList.length && (
                    <div className="row wrap" style={{ marginTop: 4 }}>
                      {paramsList.map((p) => (
                        <button key={p} onClick={() => insertAtCursor(`{${p}}`)} title={t("loc.insertHint")}
                          style={{ fontFamily: "var(--mono)", fontSize: 11 }}>
                          {`{${p}}`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {needsRaw ? (
                <>
                  <textarea ref={rawRef} value={raw} onChange={(e) => setRaw(e.target.value)}
                    placeholder={locType === "xpath" ? '//*[@data-testid="submit-btn"]' : locType === "css" ? '[data-testid="submit-btn"]' : t("loc.rawPh")}
                    dir="ltr" rows={mode === "dynamic" ? 3 : 4}
                    style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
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
              {!validation && balanceWarn && (
                <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {balanceWarn}</div>
              )}
              {quoteWarn && (
                <div style={{ fontSize: 11, color: "var(--yellow)", marginTop: 4 }}>⚠ {t("loc.quoteWarn")}</div>
              )}
              {mode === "dynamic" && (
                <>
                  {paramsError && paramsList.length > 0 && (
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
            <input value={helperFilter} onChange={(e) => setHelperFilter(e.target.value)}
              placeholder={t("loc.helperFilter")} style={{ width: "100%", flex: "none" }} />
            <div style={{
              flex: "1 1 auto", minHeight: 120,
              maxHeight: sample ? "calc(92vh - 480px)" : "calc(92vh - 280px)",
              overflowY: "auto", display: "flex", flexDirection: "column", gap: 8,
            }}>
            {mode === "dynamic" ? (
              <div className="kwbuilder-section">
                <h4>{t("loc.dynamicPresets")} <span className="count">({shownPresets.length}/{DYNAMIC_PRESETS.length})</span><span className="spacer" />
                  <button onClick={() => copySectionMd(t("loc.dynamicPresets"), shownPresets.map((p) => ({ label: p.label, extra: p.params, template: p.template })))} title={t("loc.copyMd")} disabled={!shownPresets.length}>
                    {copied === `md-${t("loc.dynamicPresets")}` ? "✓" : "⧉"}
                  </button>
                </h4>
                {!shownPresets.length && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                <div className="row wrap">
                  {shownPresets.map((p) => (
                    <button key={p.label} onClick={() => showSample(p.template, splitParams(p.params))}
                      title={`${p.params}\n${p.template}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : locType === "xpath" ? helperSection(t("loc.xpathHelpers"), XPATH_HELPERS)
            : locType === "css" ? helperSection(t("loc.cssHelpers"), CSS_HELPERS)
            : (
              <div className="kwbuilder-section">
                <h4>{t("loc.cheatTitle")} <span className="count">({shownCheat.length}/{STRATEGY_CHEAT.length})</span><span className="spacer" />
                  <button onClick={() => copySectionMd(t("loc.cheatTitle"), shownCheat.map((c) => ({ label: c.label, template: composeSelector(c.type, c.fill, c.fill, "button") })))} title={t("loc.copyMd")}>
                    {copied === `md-${t("loc.cheatTitle")}` ? "✓" : "⧉"}
                  </button>
                </h4>
                <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>{t("loc.cheatHint")}</div>
                {!shownCheat.length && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                {shownCheat.map((c) => (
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
            {sample && (
              <div className="kwbuilder-section" style={{ flex: "none" }}>
                <h4>{t("loc.sampleResult")}<span className="spacer" />
                  <button onClick={() => copy(sample.text, "sample")} title={t("loc.copyPreview")}>
                    {copied === "sample" ? "✓" : "⧉"}
                  </button>
                  <button onClick={() => setSample(null)} title={t("common.clear")}>✕</button>
                </h4>
                {!!sample.params.length && (
                  <div className="muted" dir="ltr" style={{ fontSize: 11, marginBottom: 4 }}>
                    {t("loc.sampleParams")} {sample.params.join(", ")}
                  </div>
                )}
                <pre className="log" dir="ltr" onClick={() => setSampleFull((f) => !f)} title={t("loc.expand")}
                  style={{ maxHeight: sampleFull ? "none" : 120, cursor: "zoom-in" }}>{sample.text}</pre>
                <div className="row" style={{ marginTop: 4 }}>
                  <button className="primary" onClick={insertSample}>{t("loc.useSample")}</button>
                </div>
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
              {!newFileMode && !!targetRel && (
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                  {t("loc.importHint")}{" "}
                  <code dir="ltr" style={{ cursor: "pointer" }}
                    onClick={() => copy(`Variables    ${targetRel.replace(/\\/g, "/")}`, "import")}
                    title={t("loc.copyPreview")}>Variables&nbsp;&nbsp;&nbsp;&nbsp;{targetRel.replace(/\\/g, "/")}</code>
                  {copied === "import" && " ✓"}
                </div>
              )}
            </div>
            <div className="kwbuilder-section">
              <h4>{mode === "dynamic" ? t("loc.template") : t("loc.result")}</h4>
              <div className="step-composed" dir="ltr" title={selector}>{selector || "…"}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {mode === "dynamic" ? t("loc.dynamicHint") : t("loc.resultHint")}
              </div>
              <div className="row" style={{ marginTop: 6 }}>
                <span style={{ fontSize: 11 }}>{t("loc.asStep")}</span>
                <select value={stepAction} onChange={(e) => setStepAction(e.target.value)}
                  dir="ltr" style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 11 }}>
                  {STEP_ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <button onClick={() => copy(stepText, "step")} title={stepText}>
                  {copied === "step" ? "✓" : "⧉"}
                </button>
              </div>
              <div className="muted" dir="ltr" title={stepText}
                style={{ fontFamily: "var(--mono)", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {stepText}
              </div>
            </div>
            {!newFileMode && (
              <div className="kwbuilder-section">
                <h4 onClick={() => setInFileOpen((o) => !o)} style={{ cursor: "pointer" }}>
                  <span style={{ color: "var(--accent)", width: 14 }}>{inFileOpen ? "▾" : "▸"}</span>{" "}
                  {t("loc.inFile")} <span className="count">({shownEntries.length}/{fileEntries.length})</span>
                  <span className="spacer" />
                  {!!fileEntries.length && (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); onReloadIndex(); }} title={t("common.refresh")}>↻</button>
                      <button onClick={(e) => { e.stopPropagation(); copyAllUsages(); }} title={t("loc.copyAll")}>
                        {copied === "use-all" ? "✓" : "⧉"}
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); copy(JSON.stringify(Object.fromEntries(fileEntries.map((x) => [x.name, x.value]))), "json"); }} title={t("loc.copyJson")}>
                        {copied === "json" ? "✓" : "{ }"}
                      </button>
                    </>
                  )}
                </h4>
                {inFileOpen && (
                  <>
                    {!!targetFile && fileEntries.length > 6 && (
                      <input value={inFileFilter} onChange={(e) => setInFileFilter(e.target.value)}
                        placeholder={t("loc.inFileFilter")} style={{ width: "100%", marginBottom: 4, fontSize: 12 }} />
                    )}
                    {!targetFile && <div className="muted" style={{ fontSize: 11 }}>—</div>}
                    {!!targetFile && !fileEntries.length && (
                      <div className="muted" style={{ fontSize: 11 }}>{t("loc.inFileEmpty")}</div>
                    )}
                    {shownEntries.map((e) => (
                      <div key={e.name} className="row" style={{ marginBottom: 2 }}>
                        <code dir="ltr" onClick={() => setEditName(e.name)} title={e.value || t("kw.editStep")}
                          style={{ flex: 1, cursor: "pointer", fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {e.name}
                        </code>
                        {editName === e.name && <span className="count">✎</span>}
                        {onJump && (
                          <button onClick={() => onJump(targetFile, e.line)} title={t("loc.jumpDef", { n: e.line })}>⌖</button>
                        )}
                        <button onClick={() => copy(`\${${e.name}}`, `use-${e.name}`)} title={t("loc.copyUsage")}>
                          {copied === `use-${e.name}` ? "✓" : "⧉"}
                        </button>
                        <button onClick={() => void delLocator(e.name)}
                          title={confirmDel === e.name ? t("loc.delAsk") : t("loc.delTitle")}
                          style={confirmDel === e.name ? { color: "var(--red)" } : undefined}>
                          {confirmDel === e.name ? "?" : "🗑"}
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {error && <div style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>}
        {savedNote && <div style={{ color: "var(--green)", fontSize: 12 }}>{savedNote}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>{t("common.cancel")}</button>
          {!editName && (
            <button onClick={() => void save(true)} disabled={busy || !selector.trim() || !cleanName}>
              {t("loc.saveNew")}
            </button>
          )}
          <button className="primary" onClick={() => void save(false)} disabled={busy || !selector.trim() || !cleanName}>
            {busy ? t("loc.saving") : editName ? t("loc.update") : t("loc.add")}
          </button>
        </div>
      </div>
    </div>
  );
}
