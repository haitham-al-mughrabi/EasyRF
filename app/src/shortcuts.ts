/** Central shortcut registry: single source of truth for defaults,
 *  matching, display and persistence. Bindings look like "mod+s",
 *  "mod+shift+p", "ctrl+`", "alt+shift+f", "f5", "mod+alt+ArrowRight".
 *  `mod` = Cmd on macOS, Ctrl elsewhere — but matches either Meta or Ctrl
 *  so muscle memory works cross-platform.
 */

export type ShortcutId =
  | "palette"
  | "quickOpen"
  | "gotoTest"
  | "gotoSymbol"
  | "incoming"
  | "outgoing"
  | "todoList"
  | "mergeView"
  | "notebook"
  | "pasteTsv"
  | "gridView"
  | "diffView"
  | "repl"
  | "extractVar"
  | "inlineVar"
  | "moveKw"
  | "toggleBp"
  | "toggleVim"
  | "save"
  | "saveAll"
  | "newFile"
  | "openFolder"
  | "newWindow"
  | "closeTab"
  | "closeSplit"
  | "settings"
  | "help"
  | "runFile"
  | "runCursor"
  | "rerunFailed"
  | "tidy"
  | "organize"
  | "alignCells"
  | "fixImports"
  | "validate"
  | "reindex"
  | "toggleCodeLens"
  | "toggleErrorLens"
  | "splitRight"
  | "splitDown"
  | "toggleLeft"
  | "toggleBottom"
  | "toggleRight"
  | "focusExplorer"
  | "focusSearch"
  | "focusRun"
  | "focusResults"
  | "focusTerminal"
  | "focusProblems"
  | "focusGit"
  | "nextTab"
  | "prevTab"
  | "pinTab"
  | "copyPath"
  | "copyRel"
  | "reveal"
  | "refresh"
  | "duplicateFile"
  | "newKw"
  | "newTest"
  | "newLocator"
  | "closeProject"
  | "newProject"
  | "theme"
  | "zenMode"
  | "quietMode"
  | "notifCenter";

export type ShortcutMap = Record<ShortcutId, string>;

export type ShortcutGroup = "general" | "file" | "run" | "edit" | "view" | "tabs";

export type ShortcutDef = {
  id: ShortcutId;
  group: ShortcutGroup;
  /** i18n title key (falls back to defaultTitle) */
  titleKey: string;
  defaultTitle: string;
  defaultTitleAr: string;
  default: string;
};

export const SHORTCUT_DEFS: ShortcutDef[] = [
  { id: "palette", group: "general", titleKey: "sc.palette", defaultTitle: "Command palette", defaultTitleAr: "لوحة الأوامر", default: "mod+k" },
  { id: "quickOpen", group: "general", titleKey: "sc.quickOpen", defaultTitle: "Quick open (go to file)", defaultTitleAr: "فتح سريع", default: "mod+p" },
  { id: "settings", group: "general", titleKey: "sc.settings", defaultTitle: "Open settings", defaultTitleAr: "الإعدادات", default: "mod+," },
  { id: "help", group: "general", titleKey: "sc.help", defaultTitle: "Keyboard shortcuts cheatsheet", defaultTitleAr: "اختصارات الكيبورد", default: "f1" },

  { id: "save", group: "file", titleKey: "sc.save", defaultTitle: "Save file", defaultTitleAr: "حفظ الملف", default: "mod+s" },
  { id: "saveAll", group: "file", titleKey: "sc.saveAll", defaultTitle: "Save all open files", defaultTitleAr: "حفظ كل الملفات", default: "mod+shift+s" },
  { id: "newFile", group: "file", titleKey: "sc.newFile", defaultTitle: "New file…", defaultTitleAr: "ملف جديد…", default: "mod+n" },
  { id: "openFolder", group: "file", titleKey: "sc.openFolder", defaultTitle: "Open project folder…", defaultTitleAr: "فتح مجلد مشروع…", default: "mod+o" },
  { id: "newWindow", group: "file", titleKey: "sc.newWindow", defaultTitle: "New window", defaultTitleAr: "نافذة جديدة", default: "mod+shift+n" },
  { id: "closeProject", group: "file", titleKey: "sc.closeProject", defaultTitle: "Close project", defaultTitleAr: "إغلاق المشروع", default: "" },
  { id: "newProject", group: "file", titleKey: "sc.newProject", defaultTitle: "New project…", defaultTitleAr: "مشروع جديد…", default: "" },
  { id: "copyPath", group: "file", titleKey: "sc.copyPath", defaultTitle: "Copy full path", defaultTitleAr: "نسخ المسار الكامل", default: "" },
  { id: "copyRel", group: "file", titleKey: "sc.copyRel", defaultTitle: "Copy relative path", defaultTitleAr: "نسخ المسار النسبي", default: "" },
  { id: "reveal", group: "file", titleKey: "sc.reveal", defaultTitle: "Reveal in file manager", defaultTitleAr: "إظهار في الملفات", default: "" },
  { id: "refresh", group: "file", titleKey: "sc.refresh", defaultTitle: "Refresh explorer", defaultTitleAr: "تحديث المستكشف", default: "" },
  { id: "duplicateFile", group: "file", titleKey: "sc.duplicateFile", defaultTitle: "Duplicate current file", defaultTitleAr: "تكرار الملف الحالي", default: "" },

  { id: "runFile", group: "run", titleKey: "sc.runFile", defaultTitle: "Run current file", defaultTitleAr: "تشغيل الملف الحالي", default: "f5" },
  { id: "runCursor", group: "run", titleKey: "sc.runCursor", defaultTitle: "Run test under cursor", defaultTitleAr: "تشغيل الاختبار عند المؤشر", default: "shift+f5" },
  { id: "rerunFailed", group: "run", titleKey: "sc.rerunFailed", defaultTitle: "Rerun failed tests in file", defaultTitleAr: "إعادة الفاشلة في الملف", default: "mod+shift+f5" },

  { id: "tidy", group: "edit", titleKey: "sc.tidy", defaultTitle: "Tidy / format current file", defaultTitleAr: "تنسيق الملف الحالي", default: "alt+shift+f" },
  { id: "organize", group: "edit", titleKey: "sc.organize", defaultTitle: "Organize imports", defaultTitleAr: "تنظيم الاستيرادات", default: "alt+shift+o" },
  { id: "alignCells", group: "edit", titleKey: "sc.alignCells", defaultTitle: "Align cells", defaultTitleAr: "محاذاة الخلايا", default: "alt+shift+a" },
  { id: "fixImports", group: "edit", titleKey: "sc.fixImports", defaultTitle: "Fix missing imports", defaultTitleAr: "إصلاح النواقص", default: "alt+shift+i" },
  { id: "validate", group: "edit", titleKey: "sc.validate", defaultTitle: "Validate whole project", defaultTitleAr: "تحقق من المشروع", default: "mod+shift+v" },
  { id: "reindex", group: "edit", titleKey: "sc.reindex", defaultTitle: "Re-index workspace", defaultTitleAr: "إعادة الفهرسة", default: "mod+shift+i" },
  { id: "toggleCodeLens", group: "edit", titleKey: "sc.toggleCodeLens", defaultTitle: "Toggle CodeLens", defaultTitleAr: "تبديل CodeLens", default: "" },
  { id: "toggleErrorLens", group: "edit", titleKey: "sc.toggleErrorLens", defaultTitle: "Toggle inline errors", defaultTitleAr: "تبديل الأخطاء", default: "" },
  { id: "gotoTest", group: "general", titleKey: "sc.gotoTest", defaultTitle: "Go to test in file…", defaultTitleAr: "انتقال لاختبار…", default: "mod+shift+t" },
  { id: "gotoSymbol", group: "general", titleKey: "sc.gotoSymbol", defaultTitle: "Go to symbol in file…", defaultTitleAr: "انتقال لرمز…", default: "mod+shift+o" },
  { id: "incoming", group: "general", titleKey: "sc.incoming", defaultTitle: "Incoming calls here…", defaultTitleAr: "الوارد…", default: "" },
  { id: "gridView", group: "general", titleKey: "sc.gridView", defaultTitle: "Grid view (table)…", defaultTitleAr: "جدول…", default: "mod+shift+g" },
  { id: "diffView", group: "general", titleKey: "sc.diffView", defaultTitle: "Diff buffer vs disk/HEAD…", defaultTitleAr: "فرق…", default: "mod+shift+d" },
  { id: "repl", group: "general", titleKey: "sc.repl", defaultTitle: "REPL: try a keyword…", defaultTitleAr: "تجربة…", default: "mod+shift+r" },
  { id: "extractVar", group: "edit", titleKey: "sc.extractVar", defaultTitle: "Extract variable…", defaultTitleAr: "استخراج متغير…", default: "alt+shift+e" },
  { id: "inlineVar", group: "edit", titleKey: "sc.inlineVar", defaultTitle: "Inline variable", defaultTitleAr: "تضمين متغير", default: "" },
  { id: "moveKw", group: "edit", titleKey: "sc.moveKw", defaultTitle: "Move keyword to .resource…", defaultTitleAr: "نقل كلمة…", default: "" },
  { id: "toggleBp", group: "edit", titleKey: "sc.toggleBp", defaultTitle: "Toggle breakpoint", defaultTitleAr: "نقطة توقف", default: "f9" },
  { id: "toggleVim", group: "edit", titleKey: "sc.toggleVim", defaultTitle: "Toggle Vim mode", defaultTitleAr: "وضع Vim", default: "" },
  { id: "pasteTsv", group: "edit", titleKey: "sc.pasteTsv", defaultTitle: "Paste TSV as RF cells", defaultTitleAr: "لصق TSV", default: "alt+shift+v" },
  { id: "mergeView", group: "general", titleKey: "sc.mergeView", defaultTitle: "Merge 3-way…", defaultTitleAr: "دمج…", default: "" },
  { id: "notebook", group: "general", titleKey: "sc.notebook", defaultTitle: "Notebook cells…", defaultTitleAr: "دفتر…", default: "" },
  { id: "todoList", group: "general", titleKey: "sc.todoList", defaultTitle: "List TODOs…", defaultTitleAr: "مهام…", default: "" },
  { id: "outgoing", group: "general", titleKey: "sc.outgoing", defaultTitle: "Outgoing calls…", defaultTitleAr: "صادر…", default: "" },
  { id: "newKw", group: "edit", titleKey: "sc.newKw", defaultTitle: "Keyword Builder…", defaultTitleAr: "منشئ الكلمات…", default: "" },
  { id: "newTest", group: "edit", titleKey: "sc.newTest", defaultTitle: "Test Case Builder…", defaultTitleAr: "منشئ الاختبارات…", default: "" },
  { id: "newLocator", group: "edit", titleKey: "sc.newLocator", defaultTitle: "Locator Builder…", defaultTitleAr: "منشئ المحددات…", default: "" },

  { id: "toggleLeft", group: "view", titleKey: "sc.toggleLeft", defaultTitle: "Toggle left dock", defaultTitleAr: "إظهار/إخفاء اليسار", default: "mod+b" },
  { id: "toggleBottom", group: "view", titleKey: "sc.toggleBottom", defaultTitle: "Toggle bottom dock", defaultTitleAr: "إظهار/إخفاء الأسفل", default: "mod+j" },
  { id: "toggleRight", group: "view", titleKey: "sc.toggleRight", defaultTitle: "Toggle right dock", defaultTitleAr: "إظهار/إخفاء اليمين", default: "mod+shift+b" },
  { id: "focusExplorer", group: "view", titleKey: "sc.focusExplorer", defaultTitle: "Focus explorer", defaultTitleAr: "المستكشف", default: "mod+shift+e" },
  { id: "focusSearch", group: "view", titleKey: "sc.focusSearch", defaultTitle: "Focus search", defaultTitleAr: "البحث", default: "mod+shift+f" },
  { id: "focusRun", group: "view", titleKey: "sc.focusRun", defaultTitle: "Open run dialog", defaultTitleAr: "فتح حوار التشغيل", default: "" },
  { id: "focusResults", group: "view", titleKey: "sc.focusResults", defaultTitle: "Focus results", defaultTitleAr: "النتائج", default: "" },
  { id: "focusTerminal", group: "view", titleKey: "sc.focusTerminal", defaultTitle: "Focus terminal", defaultTitleAr: "الطرفية", default: "ctrl+`" },
  { id: "focusProblems", group: "view", titleKey: "sc.focusProblems", defaultTitle: "Focus problems", defaultTitleAr: "المشاكل", default: "mod+shift+m" },
  { id: "focusGit", group: "view", titleKey: "sc.focusGit", defaultTitle: "Focus git panel", defaultTitleAr: "لوحة git", default: "" },
  { id: "theme", group: "view", titleKey: "sc.theme", defaultTitle: "Toggle theme", defaultTitleAr: "تبديل الثيم", default: "" },
  { id: "zenMode", group: "view", titleKey: "sc.zenMode", defaultTitle: "Toggle Zen mode", defaultTitleAr: "وضع Zen", default: "mod+shift+z" },
  { id: "quietMode", group: "view", titleKey: "sc.quietMode", defaultTitle: "Toggle Quiet mode (silence popups)", defaultTitleAr: "وضع الهدوء", default: "" },
  { id: "notifCenter", group: "view", titleKey: "sc.notifCenter", defaultTitle: "Open notifications", defaultTitleAr: "الإشعارات", default: "mod+shift+j" },

  { id: "splitRight", group: "tabs", titleKey: "sc.splitRight", defaultTitle: "Split editor right", defaultTitleAr: "تقسيم يمين", default: "mod+\\" },
  { id: "splitDown", group: "tabs", titleKey: "sc.splitDown", defaultTitle: "Split editor down", defaultTitleAr: "تقسيم أسفل", default: "mod+shift+\\" },
  { id: "closeSplit", group: "tabs", titleKey: "sc.closeSplit", defaultTitle: "Close split", defaultTitleAr: "إغلاق التقسيم", default: "mod+shift+w" },
  { id: "closeTab", group: "tabs", titleKey: "sc.closeTab", defaultTitle: "Close current tab", defaultTitleAr: "إغلاق التبويب", default: "mod+w" },
  { id: "nextTab", group: "tabs", titleKey: "sc.nextTab", defaultTitle: "Next tab", defaultTitleAr: "التبويب التالي", default: "mod+alt+ArrowRight" },
  { id: "prevTab", group: "tabs", titleKey: "sc.prevTab", defaultTitle: "Previous tab", defaultTitleAr: "التبويب السابق", default: "mod+alt+ArrowLeft" },
  { id: "pinTab", group: "tabs", titleKey: "sc.pinTab", defaultTitle: "Pin / unpin tab", defaultTitleAr: "تثبيت التبويب", default: "alt+p" },
];

export const DEFAULT_SHORTCUTS: ShortcutMap = Object.fromEntries(
  SHORTCUT_DEFS.map((d) => [d.id, d.default]),
) as ShortcutMap;

export function isMacPlatform(): boolean {
  try {
    const p = (navigator as any).platform ?? (navigator as any).userAgent ?? "";
    return /mac/i.test(String(p));
  } catch {
    return false;
  }
}

type Parts = { mod: boolean; ctrl: boolean; meta: boolean; shift: boolean; alt: boolean; key: string };

export function normalizeBinding(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let s = raw.trim().toLowerCase();
  if (!s) return "";
  // allow "cmd", "command", "control", "option", "esc"
  s = s.replace(/\b(cmd|command)\b/g, "mod").replace(/\b(control)\b/g, "ctrl").replace(/\b(option)\b/g, "alt").replace(/\besc\b/g, "escape");
  const chunks = s.split("+").map((c) => c.trim()).filter(Boolean);
  if (!chunks.length) return "";
  const key = chunks[chunks.length - 1];
  const mods = chunks.slice(0, -1);
  const has = (m: string) => mods.includes(m);
  const out: string[] = [];
  if (has("mod")) out.push("mod");
  if (has("ctrl")) out.push("ctrl");
  if (has("meta")) out.push("meta");
  // edge: bare "meta+s" typed as "meta" — keep; "mod" already covers both
  if (has("shift")) out.push("shift");
  if (has("alt")) out.push("alt");
  // canonical key aliases
  let k = key;
  if (k === "space") k = " ";
  if (k === "escape") k = "escape";
  out.push(k);
  // dedupe + validate: key must exist
  if (!k) return "";
  return out.join("+");
}

function toParts(binding: string): Parts | null {
  const n = normalizeBinding(binding);
  if (!n) return null;
  const chunks = n.split("+");
  const key = chunks[chunks.length - 1];
  const mods = new Set(chunks.slice(0, -1));
  return {
    mod: mods.has("mod"),
    ctrl: mods.has("ctrl"),
    meta: mods.has("meta"),
    shift: mods.has("shift"),
    alt: mods.has("alt"),
    key,
  };
}

export function matchesEvent(e: KeyboardEvent, binding: string): boolean {
  const p = toParts(binding);
  if (!p || !p.key) return false;
  // modifiers must match exactly (mod = meta||ctrl)
  const metaCtrl = e.metaKey || e.ctrlKey;
  if (p.mod) {
    if (!metaCtrl) return false;
  } else {
    // explicit ctrl/meta required; otherwise must be off unless part of another want?
    // If binding wants explicit ctrl, meta must still be off (avoid mod+... double counting).
    if (p.ctrl && !e.ctrlKey) return false;
    if (p.meta && !e.metaKey) return false;
    if (!p.ctrl && e.ctrlKey) return false;
    if (!p.meta && e.metaKey) return false;
  }
  // When mod is used together with explicit ctrl/meta (rare), require them too.
  if (p.mod) {
    if (p.ctrl && !e.ctrlKey) return false;
    if (p.meta && !e.metaKey) return false;
  }
  if (!!e.shiftKey !== p.shift) {
    // Exception: typing "?" produces shift=true with key "?". A binding of
    // "?" (no explicit shift) should still match.
    if (!(p.key === "?" && e.shiftKey && !p.shift)) return false;
  }
  if (!!e.altKey !== p.alt) return false;

  const ek = e.key ?? "";
  const want = p.key;
  // single char: case-insensitive. With Alt/Shift held macOS reports a
  // composed character in e.key (Alt+Shift+F -> "Ï"), so fall back to the
  // physical key code for Latin letters and digits.
  if (want.length === 1 && ek.length === 1 && ek.toLowerCase() === want.toLowerCase()) return true;
  if (want.length === 1) {
    if (/[a-z]/.test(want) && e.code === `Key${want.toUpperCase()}`) return true;
    if (/[0-9]/.test(want) && e.code === `Digit${want}`) return true;
  }
  if (want === "space") return ek === " " || ek.toLowerCase() === "spacebar";
  // arrows / function / special: case-insensitive full compare
  if (["arrowright", "arrowleft", "arrowup", "arrowdown", "escape", "enter", "tab", "backspace", "delete"].includes(want)) {
    return ek.toLowerCase() === want;
  }
  if (/^f\d{1,2}$/.test(want)) return ek.toLowerCase() === want;
  if (want === "`" || want === "backquote") return ek === "`" || ek === "~" || ek.toLowerCase() === "backquote";
  if (want === "\\") return ek === "\\" || ek === "|";
  if (want === ",") return ek === ",";
  if (want === "/") return ek === "/" || ek === "?";
  if (want === "?") return ek === "?";
  return ek.toLowerCase() === want;
}

export function formatBinding(binding: string, isMac?: boolean): string {
  const n = normalizeBinding(binding);
  if (!n) return "";
  const mac = isMac ?? isMacPlatform();
  const chunks = n.split("+");
  const key = chunks[chunks.length - 1];
  const mods = chunks.slice(0, -1);
  const keyLabel = (() => {
    if (key === " ") return mac ? "Space" : "Space";
    if (key === "arrowright") return "→";
    if (key === "arrowleft") return "←";
    if (key === "arrowup") return "↑";
    if (key === "arrowdown") return "↓";
    if (key === "escape") return "Esc";
    if (/^f\d{1,2}$/.test(key)) return key.toUpperCase();
    if (key === "`") return "`";
    if (key === "\\") return "\\";
    if (key.length === 1) return key.toUpperCase();
    return key.length <= 6 ? key[0].toUpperCase() + key.slice(1) : key;
  })();
  if (mac) {
    let s = "";
    if (mods.includes("mod")) s += "⌘";
    // explicit ctrl/meta shown distinctly when mod is absent
    if (mods.includes("ctrl") && !mods.includes("mod")) s += "⌃";
    if (mods.includes("meta") && !mods.includes("mod")) s += "⌘";
    if (mods.includes("alt")) s += "⌥";
    if (mods.includes("shift")) s += "⇧";
    return s + keyLabel;
  }
  const order = ["mod", "ctrl", "meta", "shift", "alt"];
  const names: Record<string, string> = { mod: "Ctrl", ctrl: "Ctrl", meta: "Win", shift: "Shift", alt: "Alt" };
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const m of order) {
    if (mods.includes(m)) {
      const nm = names[m];
      if (m === "ctrl" && mods.includes("mod")) continue; // mod already = Ctrl
      if (!seen.has(nm)) { seen.add(nm); parts.push(nm); }
    }
  }
  parts.push(keyLabel);
  return parts.join("+");
}

/** "mod+k, mod+shift+p" style display for a list of bindings */
export function formatBindings(bindings: string[], isMac?: boolean): string {
  return bindings.filter(Boolean).map((b) => formatBinding(b, isMac)).join(" · ");
}

export function sanitizeShortcutMap(raw: unknown): ShortcutMap {
  const out = { ...DEFAULT_SHORTCUTS } as ShortcutMap;
  if (raw && typeof raw === "object") {
    for (const d of SHORTCUT_DEFS) {
      const v = (raw as Record<string, unknown>)[d.id];
      if (typeof v === "string") out[d.id] = normalizeBinding(v);
    }
  }
  return out;
}

export function findConflicts(map: ShortcutMap): Map<string, ShortcutId[]> {
  const by = new Map<string, ShortcutId[]>();
  for (const d of SHORTCUT_DEFS) {
    const b = normalizeBinding((map as Record<string, string>)[d.id] ?? "");
    if (!b) continue;
    // mod+s should equal meta+s / ctrl+s at match time — conflicts are
    // detected on the normalized binding string (mod form), which is enough
    // for the editor UI.
    const list = by.get(b) ?? [];
    list.push(d.id);
    by.set(b, list);
  }
  const dup = new Map<string, ShortcutId[]>();
  for (const [k, v] of by) if (v.length > 1) dup.set(k, v);
  return dup;
}

export const SHORTCUT_GROUPS: { id: ShortcutGroup; en: string; ar: string }[] = [
  { id: "general", en: "General", ar: "عام" },
  { id: "file", en: "File", ar: "ملف" },
  { id: "run", en: "Run", ar: "تشغيل" },
  { id: "edit", en: "Editor", ar: "المحرر" },
  { id: "view", en: "View & panels", ar: "العرض واللوحات" },
  { id: "tabs", en: "Tabs & splits", ar: "التبويبات والتقسيم" },
];
