import { useEffect, useMemo, useState } from "react";
import { api, type KwDef } from "./api";
import BrowserPanel from "./BrowserPanel";
import { useT } from "./i18n";

export type TestIndex = { keywords: KwDef[]; variables: { name: string; source: string; line: number; value: string }[] } | null;

function parseTestBlock(block: string): {
  name: string; doc: string; tags: string; timeout: string;
  setupKw: string; setupArgs: string; teardownKw: string; teardownArgs: string; rows: string[];
} {
  const lines = block.split("\n");
  const out = { name: "", doc: "", tags: "", timeout: "", setupKw: "", setupArgs: "", teardownKw: "", teardownArgs: "", rows: [] as string[] };
  if (!lines.length) return out;
  out.name = lines[0].trim();
  for (let i = 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    const low = t.toLowerCase();
    if (low.startsWith("[documentation]")) {
      const parts = [t.slice("[documentation]".length).trim()];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith("...")) {
        i++;
        parts.push(lines[i].trim().slice(3).trim());
      }
      out.doc = parts.join("\n");
    } else if (low.startsWith("[tags]")) {
      out.tags = t.slice("[tags]".length).trim();
    } else if (low.startsWith("[timeout]")) {
      out.timeout = t.slice("[timeout]".length).trim();
    } else if (low.startsWith("[setup]")) {
      const rest = t.slice("[setup]".length).trim().split(/\s{2,}|\t/);
      out.setupKw = rest[0] ?? "";
      out.setupArgs = rest.slice(1).join("    ");
    } else if (low.startsWith("[teardown]")) {
      const rest = t.slice("[teardown]".length).trim().split(/\s{2,}|\t/);
      out.teardownKw = rest[0] ?? "";
      out.teardownArgs = rest.slice(1).join("    ");
    } else if (/^\[.*\]$/.test(t)) {
      // other settings (e.g. [Template]) — keep as body line
      out.rows.push(t);
    } else {
      out.rows.push(t);
    }
  }
  return out;
}

function localPreview(name: string, doc: string, tags: string, timeout: string, setupKw: string, setupArgs: string, rows: string[], teardownKw: string, teardownArgs: string): string {
  let out = `${name || "<Name>"}\n    [Documentation]    ${doc.trim() || name || "<Name>"}\n`;
  if (tags.trim()) out += `    [Tags]    ${tags.trim()}\n`;
  if (timeout.trim()) out += `    [Timeout]    ${timeout.trim()}\n`;
  if (setupKw.trim()) out += `    [Setup]    ${setupKw.trim()}${setupArgs.trim() ? `    ${setupArgs.trim()}` : ""}\n`;
  if (!rows.length) out += "    No Operation\n";
  else for (const r of rows) out += `    ${r}\n`;
  if (teardownKw.trim()) out += `    [Teardown]    ${teardownKw.trim()}${teardownArgs.trim() ? `    ${teardownArgs.trim()}` : ""}\n`;
  return out;
}

type Target = "steps" | "setup" | "teardown";

export default function TestBuilder({ root, defaultFile, index, onReloadIndex, onClose, onSaved, onConfigSaved }: {
  root: string;
  defaultFile: string;
  index: TestIndex;
  onReloadIndex: () => void;
  onClose: () => void;
  onSaved: (file: string) => void;
  onConfigSaved: (cfg: any) => void;
}) {
  const [targetFile, setTargetFile] = useState(defaultFile);
  const [newFileMode, setNewFileMode] = useState(!defaultFile);
  const [newPath, setNewPath] = useState("Tests/New_Suite.robot");
  const [editName, setEditName] = useState("");
  const [fileTests, setFileTests] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [doc, setDoc] = useState("");
  const [tags, setTags] = useState("");
  const [timeout, setTimeout] = useState("");
  const [setupKw, setSetupKw] = useState("");
  const [setupArgs, setSetupArgs] = useState("");
  const [teardownKw, setTeardownKw] = useState("");
  const [teardownArgs, setTeardownArgs] = useState("");
  const [rows, setRows] = useState<string[]>([]);
  const [selStep, setSelStep] = useState<"steps" | number>("steps");
  const [pickTarget, setPickTarget] = useState<Target>("steps");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const { t } = useT();

  const kws = index?.keywords ?? [];
  const vars = index?.variables ?? [];

  const varTargets = useMemo(() => {
    const seen = new Set<string>();
    for (const v of vars) {
      if (v.source.endsWith(".resource") || v.source.endsWith(".py")) seen.add(v.source);
    }
    return [...seen];
  }, [vars]);

  useEffect(() => {
    if (!targetFile || newFileMode) {
      setFileTests([]);
      return;
    }
    api.listTests(targetFile).then((t) => setFileTests(t.map((x) => x.name))).catch(() => setFileTests([]));
  }, [targetFile, newFileMode]);

  useEffect(() => {
    if (!editName || newFileMode) return;
    api.getTestBlock(targetFile, editName).then((b) => {
      if (!b) return;
      const f = parseTestBlock(b);
      setName(f.name);
      setDoc(f.doc);
      setTags(f.tags);
      setTimeout(f.timeout);
      setSetupKw(f.setupKw);
      setSetupArgs(f.setupArgs);
      setTeardownKw(f.teardownKw);
      setTeardownArgs(f.teardownArgs);
      setRows(f.rows);
    }).catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editName]);

  function startNew() {
    setEditName("");
    setName(""); setDoc(""); setTags(""); setTimeout("");
    setSetupKw(""); setSetupArgs(""); setTeardownKw(""); setTeardownArgs("");
    setRows([]); setError("");
  }

  function addStep(kw: KwDef) {
    const suffix = kw.args.length ? "    " + kw.args.join("    ") : "";
    const entry = `${kw.name}${suffix}`;
    if (pickTarget === "setup") {
      setSetupKw(kw.name);
      setSetupArgs(kw.args.join("    "));
    } else if (pickTarget === "teardown") {
      setTeardownKw(kw.name);
      setTeardownArgs(kw.args.join("    "));
    } else {
      setRows((r) => [...r, entry]);
    }
  }

  function addVar(v: string) {
    if (pickTarget === "setup") {
      setSetupArgs((a) => (a ? `${a} ${v}` : v));
      return;
    }
    if (pickTarget === "teardown") {
      setTeardownArgs((a) => (a ? `${a} ${v}` : v));
      return;
    }
    setRows((r) => {
      if (!r.length) return [v];
      const i = typeof selStep === "number" && selStep >= 0 && selStep < r.length ? selStep : r.length - 1;
      const next = [...r];
      next[i] = `${next[i]} ${v}`;
      return next;
    });
  }

  function moveRow(i: number, dir: -1 | 1) {
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setSelStep(i + dir);
  }

  async function setDefaultVar(key: string, value: string) {
    try {
      const cfg = await api.readProjectConfig(root);
      const target = cfg.easyrf.run.env;
      const set = cfg.easyrf.variable_sets.find((x) => x.name === target) ?? cfg.easyrf.variable_sets[0];
      if (!set && !(cfg.easyrf.envs?.length)) {
        setSavedNote(t("note.noVarSet"));
        return;
      }
      const name = set?.name ?? target;
      const entry = `${key}:${value}`;
      const next = {
        ...cfg.easyrf,
        variable_sets: cfg.easyrf.variable_sets.map((x) => x.name === name ? { ...x, vars: [...x.vars.filter((v) => v.split(":")[0].trim() !== key), entry] } : x),
        envs: (cfg.easyrf.envs ?? []).map((x) => x.name === name ? { ...x, vars: [...x.vars.filter((v) => v.split(":")[0].trim() !== key), entry] } : x),
      };
      await api.writeEasyrfConfig(root, next);
      onConfigSaved(await api.readProjectConfig(root));
      setSavedNote(t("note.varDefault", { k: key, v: value, s: name }));
    } catch (e: any) {
      setError(String(e));
    }
  }

  async function addNewVariable(name: string, value: string, targetRel: string) {
    const abs = `${root.replace(/\/$/, "")}/${targetRel.replace(/^[/\\]/, "")}`;
    await api.addVariable(abs, name, value);
    onReloadIndex();
    setSavedNote(t("note.varAdded", { n: name + (value ? ` = ${value}` : ""), t: targetRel }));
    return t("note.varAdded", { n: name, t: targetRel });
  }

  const layerWarnings = computeLayerWarnings();

  function computeLayerWarnings() {
    // inline memo without extra import weight — computed each render, lists are small
    const bad: string[] = [];
    const check = (kwName: string) => {
      const hit = kws.find((k) => k.name.toLowerCase() === kwName.split("    ")[0].trim().toLowerCase());
      if (hit && (/Calls\//.test(hit.source) || /Pages\//.test(hit.source) || /Generic\//.test(hit.source))) {
        if (!bad.includes(kwName)) bad.push(kwName);
      }
    };
    rows.forEach(check);
    if (setupKw) check(setupKw);
    if (teardownKw) check(teardownKw);
    return bad;
  }

  const preview = localPreview(name, doc, tags, timeout, setupKw, setupArgs, rows, teardownKw, teardownArgs);

  async function save() {
    if (!name.trim()) {
      setError(t("err.testNameRequired"));
      return;
    }
    setBusy(true);
    setError("");
    setSavedNote("");
    try {
      let target = targetFile;
      if (newFileMode) {
        if (!newPath.trim()) throw new Error(t("err.newFileRequired"));
        target = newPath.trim().startsWith("/") || /^[A-Za-z]:/.test(newPath) ? newPath.trim() : `${root.replace(/\/$/, "")}/${newPath.trim()}`;
        try {
          await api.readFile(target);
        } catch {
          await api.writeFile(target, `*** Settings ***\nDocumentation     ${name.trim()}\n\n\n*** Test Cases ***\n`);
        }
      }
      if (!target) throw new Error("No target file.");
      const steps = rows.map((r) => ({ keyword: r, args: "" }));
      const setupStr = setupKw.trim() ? `${setupKw.trim()}${setupArgs.trim() ? `    ${setupArgs.trim()}` : ""}` : "";
      const teardownStr = teardownKw.trim() ? `${teardownKw.trim()}${teardownArgs.trim() ? `    ${teardownArgs.trim()}` : ""}` : "";
      const block = await api.testBlock("Tests", name.trim(), doc, tags.split(/\s+/).filter(Boolean), timeout, setupStr, steps, teardownStr);
      await api.upsertTestInFile(target, editName || null, block);
      const stmts = await api.importsForBody(root, target, `${block}\n${tags}\n${doc}`);
      let applied: string[] = [];
      if (stmts.length) applied = await api.applyImportStatements(target, stmts);
      setSavedNote(applied.length ? t("note.kwSaved", { n: applied.length, l: applied.join(", ") }) : t("note.kwSavedClean"));
      onSaved(target);
    } catch (e: any) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-back">
      <div className="modal" style={{ width: 860, maxWidth: "94vw", maxHeight: "92vh", overflow: "auto" }}>
        <h3 style={{ margin: "0 0 4px" }}>{t("test.title")} <span className="pill">{t("test.layerPill")}</span></h3>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("test.sub")}</div>
        {layerWarnings.length > 0 && (
          <div style={{ fontSize: 12, color: "var(--yellow)", marginTop: 4 }}>
            {t("test.layerWarn")} {layerWarnings.join(", ")}
          </div>
        )}

        <div className="builder-grid">
          <div>
            <div className="row" style={{ marginTop: 8 }}>
              <label style={{ fontSize: 12 }}><input type="checkbox" checked={newFileMode} onChange={(e) => setNewFileMode(e.target.checked)} /> {t("test.newFile")}</label>
            </div>
            {newFileMode ? (
              <input value={newPath} onChange={(e) => setNewPath(e.target.value)} placeholder="Tests/New_Suite.robot"
                style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
            ) : (
              <div className="row">
                <input value={targetFile} onChange={(e) => setTargetFile(e.target.value)} title="Target .robot suite"
                  style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
                <select value={editName} onChange={(e) => { e.target.value ? setEditName(e.target.value) : startNew(); }} title={t("common.editExisting")}>
                  <option value="">{t("test.newTest")}</option>
                  {fileTests.map((x) => <option key={x} value={x}>✎ {x}</option>)}
                </select>
              </div>
            )}

            <label style={{ fontSize: 12 }}>{t("test.name")}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("test.namePh")} style={{ width: "100%" }} />
            <label style={{ fontSize: 12 }}>{t("test.doc")}</label>
            <textarea value={doc} onChange={(e) => setDoc(e.target.value)} placeholder={t("test.docPh")} style={{ width: "100%", height: 40 }} />
            <div className="row">
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12 }}>{t("test.tags")}</label>
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="smoke regression" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
              <div style={{ width: 130 }}>
                <label style={{ fontSize: 12 }}>{t("test.timeout")}</label>
                <input value={timeout} onChange={(e) => setTimeout(e.target.value)} placeholder="5m" style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12 }} />
              </div>
            </div>

            <div className="row" style={{ marginTop: 6 }}>
              <label style={{ fontSize: 12, flex: 1 }}>{t("test.pickTarget")}</label>
              {(["steps", "setup", "teardown"] as Target[]).map((x) => (
                <button key={x} className={pickTarget === x ? "active" : ""} onClick={() => setPickTarget(x)} title={x === "steps" ? t("tip.pickSteps") : x === "setup" ? t("tip.pickSetup") : t("tip.pickTeardown")}>
                  {x}
                </button>
              ))}
            </div>

            <label style={{ fontSize: 12 }}>{t("test.setup")}</label>
            <div className="row">
              <input value={setupKw} onChange={(e) => setSetupKw(e.target.value)} placeholder={t("test.setupPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
              <input value={setupArgs} onChange={(e) => setSetupArgs(e.target.value)} placeholder={t("test.argsPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
            </div>

            <label style={{ fontSize: 12 }}>{t("test.steps", { n: rows.length })}</label>
            {rows.map((r, i) => (
              <div key={i} className="row" style={{ marginBottom: 2 }}>
                <input value={r} onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                  onFocus={() => { setSelStep(i); setPickTarget("steps"); }} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12, borderColor: selStep === i ? "var(--accent)" : undefined }} />
                <button title={t("common.moveUp")} onClick={() => moveRow(i, -1)}>↑</button>
                <button title={t("common.moveDown")} onClick={() => moveRow(i, 1)}>↓</button>
                <button title={t("common.delete")} onClick={() => setRows((all) => all.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            {!rows.length && <div className="muted">{t("test.noSteps")}</div>}

            <label style={{ fontSize: 12 }}>{t("test.teardown")}</label>
            <div className="row">
              <input value={teardownKw} onChange={(e) => setTeardownKw(e.target.value)} placeholder={t("test.teardownPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
              <input value={teardownArgs} onChange={(e) => setTeardownArgs(e.target.value)} placeholder={t("test.argsPh")} style={{ flex: 1, fontFamily: "var(--mono)", fontSize: 12 }} />
            </div>

            <label style={{ fontSize: 12, marginTop: 6 }}>{t("test.preview")}</label>
            <pre className="log" style={{ maxHeight: 130 }}>{preview}</pre>
          </div>

          <div className="builder-browser">
            <BrowserPanel
              kws={kws}
              vars={vars}
              hasIndex={!!index}
              onAddKeyword={addStep}
              onAddVar={addVar}
              onSetDefaultVar={setDefaultVar}
              varTargets={varTargets}
              varDefaultTarget={varTargets[0] ?? ""}
              onAddVariable={addNewVariable}
              onReload={onReloadIndex}
            />
          </div>
        </div>

        {error && <div style={{ color: "var(--red)", fontSize: 12 }}>{error}</div>}
        {savedNote && <div style={{ color: "var(--green)", fontSize: 12 }}>{savedNote}</div>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button onClick={onClose}>{t("common.cancel")}</button>
          <button className="primary" onClick={save} disabled={busy}>{busy ? t("test.saving") : editName ? t("test.update") : t("test.add")}</button>
        </div>
      </div>
    </div>
  );

}
