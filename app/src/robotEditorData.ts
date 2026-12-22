// Data-file editor actions for the preview-supported types (csv, markdown,
// xml, json, jsonl, yaml, shell, dockerfile). Registered per editor mount and
// filtered by file kind, so the "Data" context submenu and the palette only
// offer actions that make sense for the open file.
//
// Pure transforms live in dataActions.ts (unit-tested); this module is the
// thin Monaco glue: read buffer -> transform -> replace buffer or clipboard.
// Failures are user-visible toasts (invalid input) or silent no-ops (bugs).

import { previewKindFor, type PreviewKind, isJsoncPath } from "./filePreview";
import { parseYamlOverview, yamlToJson, analyzeXml, renderMarkdown, parseTomlOverview, tomlToJson, parseIniOverview, iniToJson, parsePyVariables, parseComposeOverview, parseJsonLines, parseJsonc, xmlToJson, docxToMarkdown, parseMakefile, parseRequirements, parseIgnorePatterns, parseCodeowners, parseBrewfile, parseYarnLock, parseGemfile, parseGemfileLock, parseGraphql, parseProto, parseGradle, parseManifest, parseGoMod, parseHtaccess, parseTerraform, parsePodfile, parseCmake, lintDockerfile, classifyLogLine, parseHtmlOverview } from "./datafmt";
import {
  csvToJson,
  csvToYaml,
  csvToMarkdownTable,
  csvSetDelimiter,
  csvSortByColumn,
  csvDedupeRows,
  jsonPretty,
  jsonMinify,
  jsonSortKeys,
  jsonToYaml,
  jsonlToJsonArray,
  jsonlToCsv,
  jsonArrayToJsonl,
  xmlMinify,
  yamlSortTopLevel,
  tomlSortTopLevel,
  iniSortTopLevel,
  iniToToml,
  mdToc,
  mdInsertToc,
  mdToText,
  shellEnsureShebang,
  dockerSummary,
  dockerfileRunScript,
  dockerEnvToDotenv,
  composeSummary,
  composeImages,
  pyVarsToJson,
  pyVarsToRobot,
  pyVarsToEnv,
  requirementsInstallCmd,
  xmlToYaml,
  tomlToYaml,
  iniToYaml,
} from "./dataActions";
import { api } from "./api";

export type DataCtx = {
  actionsRef: React.MutableRefObject<any>;
  settingsRef?: React.MutableRefObject<any>;
  editorsRef?: React.MutableRefObject<Record<string, any>>;
  paneFilesRef?: React.MutableRefObject<Record<string, string>>;
};

function toast(ctx: DataCtx | undefined, msg: string, kind: "info" | "warning" | "success" | "error" = "info") {
  try { (ctx?.actionsRef?.current as any)?.showToast?.(msg, kind); } catch { /* ignore */ }
}

function copyText(ctx: DataCtx | undefined, text: string, okMsg: string) {
  try {
    void navigator.clipboard.writeText(text).then(
      () => toast(ctx, okMsg, "success"),
      () => toast(ctx, "Copy failed — clipboard unavailable", "error"),
    );
  } catch { toast(ctx, "Copy failed — clipboard unavailable", "error"); }
}

function curModel(ed: any): any | null {
  try { return ed?.getModel?.() ?? null; } catch { return null; }
}

function wholeText(ed: any): string {
  try { return curModel(ed)?.getValue?.() ?? ""; } catch { return ""; }
}

function replaceWhole(ed: any, mon: any, next: string, op: string) {
  try {
    const model = curModel(ed);
    if (!model) return;
    ed.executeEdits(op, [{ range: new mon.Range(1, 1, model.getLineCount(), model.getLineMaxColumn(model.getLineCount())), text: next }]);
  } catch { /* ignore */ }
}

/** File path backing an editor instance (via the pane registry). */
export function fileOfEd(ed: any, ctx: DataCtx): string {
  try {
    for (const [id, other] of Object.entries(ctx.editorsRef?.current ?? {})) {
      try {
        if (other && (other as any)?.getModel?.() === curModel(ed)) {
          return ctx.paneFilesRef?.current?.[id] ?? "";
        }
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return "";
}

/** All data-action ids (for the context-menu submenu whitelist). */
export const DATA_ACTION_IDS = [
  "easyrf.dataJsonPretty",
  "easyrf.dataJsonMinify",
  "easyrf.dataJsonSortKeys",
  "easyrf.dataJsonToYaml",
  "easyrf.dataJsonToJsonl",
  "easyrf.dataJsonlToArray",
  "easyrf.dataXmlPretty",
  "easyrf.dataXmlMinify",
  "easyrf.dataXmlCopyJson",
  "easyrf.dataXmlCopyYaml",
  "easyrf.dataYamlSortKeys",
  "easyrf.dataYamlValidate",
  "easyrf.dataYamlToJson",
  "easyrf.dataCsvCopyJson",
  "easyrf.dataCsvCopyMd",
  "easyrf.dataCsvToSemicolon",
  "easyrf.dataCsvToComma",
  "easyrf.dataMdCopyToc",
  "easyrf.dataMdCopyHtml",
  "easyrf.dataTomlValidate",
  "easyrf.dataTomlCopyJson",
  "easyrf.dataTomlCopyYaml",
  "easyrf.dataIniValidate",
  "easyrf.dataIniCopyJson",
  "easyrf.dataIniCopyYaml",
  "easyrf.dataPyValidate",
  "easyrf.dataPyCopyJson",
  "easyrf.dataPyCopyRobot",
  "easyrf.dataPyCopyEnv",
  "easyrf.dataReqInstall",
  "easyrf.dataLogCopyErrors",
  "easyrf.dataLogCopyProblems",
  "easyrf.dataIgnoreValidate",
  "easyrf.dataCodeownersValidate",
  "easyrf.dataBrewValidate",
  "easyrf.dataBrewCopyNames",
  "easyrf.dataYarnValidate",
  "easyrf.dataYarnCopyNames",
  "easyrf.dataGemValidate",
  "easyrf.dataGemCopyNames",
  "easyrf.dataGemLockValidate",
  "easyrf.dataGemLockCopyNames",
  "easyrf.dataManifestValidate",
  "easyrf.dataGoValidate",
  "easyrf.dataGoCopyDeps",
  "easyrf.dataHtaccessValidate",
  "easyrf.dataPodValidate",
  "easyrf.dataPodCopyNames",
  "easyrf.dataCmakeValidate",
  "easyrf.dataCmakeCopyCmds",
  "easyrf.dataTfValidate",
  "easyrf.dataTfCopyBlocks",
  "easyrf.dataGqlValidate",
  "easyrf.dataGqlCopyNames",
  "easyrf.dataProtoValidate",
  "easyrf.dataProtoCopyNames",
  "easyrf.dataGradleValidate",
  "easyrf.dataGradleCopyDeps",
  "easyrf.dataDockerLint",
  "easyrf.dataCsvSortBy",
  "easyrf.dataCsvDedupe",
  "easyrf.dataCsvCopyYaml",
  "easyrf.dataJsoncValidate",
  "easyrf.dataJsonlValidate",
  "easyrf.dataJsonlToCsv",
  "easyrf.dataTomlSortKeys",
  "easyrf.dataIniSortKeys",
  "easyrf.dataIniToToml",
  "easyrf.dataMdInsertToc",
  "easyrf.dataMdCopyText",
  "easyrf.dataComposeValidate",
  "easyrf.dataComposeCopySummary",
  "easyrf.dataComposeCopyImages",
  "easyrf.dataReqValidate",
  "easyrf.dataReqCopyNames",
  "easyrf.dataMakeCopyTargets",
  "easyrf.dataDockerCopyRuns",
  "easyrf.dataPyCopyRobot",
  "easyrf.dataShellShebang",
  "easyrf.dataShellMakeExec",
  "easyrf.dataDockerValidate",
  "easyrf.dataDockerCopySummary",
  "easyrf.dataDockerCopyEnv",
  "easyrf.dataHtmlCopyLinks",
  "easyrf.dataHtmlCopyHeadings",
  "easyrf.dataHtmlCopyImages",
];

export function registerDataActions(ed: any, mon: any, ctx: DataCtx) {
  const kind: PreviewKind = previewKindFor(fileOfEd(ed, ctx));
  const edOn = (key: string, def = true): boolean => {
    try {
      const v = (ctx.settingsRef?.current as any)?.editor?.[key];
      return typeof v === "boolean" ? v : def;
    } catch { return def; }
  };
  const add = (def: { id: string; label: string; order?: number; run: () => void }) => {
    try {
      ed.addAction({
        ...def,
        contextMenuGroupId: "easyrf-data",
        contextMenuOrder: def.order ?? 70,
        run: () => { if (!edOn("dataActions")) return; def.run(); },
      });
    } catch { /* ignore */ }
  };
  // Whole-buffer rewrite with a "no changes" toast when the transform is a no-op.
  const rewrite = (text: string | null, op: string, okMsg: string, invalidMsg: string) => {
    if (text == null) {
      toast(ctx, invalidMsg, "warning");
      return;
    }
    replaceWhole(ed, mon, text, op);
    toast(ctx, okMsg, "success");
  };

  if (kind === "json") {
    // JSONC display is tolerant, but in-place edits stay strict so they can
    // never silently strip comments: comment-carrying files only validate.
    if (isJsoncPath(fileOfEd(ed, ctx))) {
      add({
        id: "easyrf.dataJsoncValidate", label: "Validate JSONC", order: 70,
        run: () => {
          const r = parseJsonc(wholeText(ed));
          if (r.ok) toast(ctx, "Valid JSONC", "success");
          else toast(ctx, `Invalid JSONC — ${r.error}`, "warning");
        },
      });
    } else {
      add({
        id: "easyrf.dataJsonPretty", label: "Format JSON (Pretty)", order: 70,
        run: () => rewrite(jsonPretty(wholeText(ed)), "easyrf.jsonPretty", "JSON formatted", "Invalid JSON — no changes made"),
      });
      add({
        id: "easyrf.dataJsonMinify", label: "Minify JSON", order: 71,
        run: () => rewrite(jsonMinify(wholeText(ed)), "easyrf.jsonMinify", "JSON minified", "Invalid JSON — no changes made"),
      });
      add({
        id: "easyrf.dataJsonSortKeys", label: "Sort JSON Keys", order: 72,
        run: () => rewrite(jsonSortKeys(wholeText(ed)), "easyrf.jsonSort", "JSON keys sorted", "Invalid JSON — no changes made"),
      });
      add({
        id: "easyrf.dataJsonToYaml", label: "Convert JSON to YAML", order: 73,
        run: () => rewrite(jsonToYaml(wholeText(ed)), "easyrf.jsonToYaml", "Converted to YAML", "Invalid JSON — no changes made"),
      });
      add({
        id: "easyrf.dataJsonToJsonl", label: "Convert JSON Array to JSONL", order: 74,
        run: () => rewrite(jsonArrayToJsonl(wholeText(ed)), "easyrf.jsonToJsonl", "Converted to JSONL", "Needs a top-level JSON array — no changes made"),
      });
    }
  }

  if (kind === "jsonl") {
    add({
      id: "easyrf.dataJsonlToArray", label: "Convert JSONL to JSON Array", order: 70,
      run: () => rewrite(jsonlToJsonArray(wholeText(ed)), "easyrf.jsonlToArray", "Converted to JSON array", "No valid JSON lines — no changes made"),
    });
    add({
      id: "easyrf.dataJsonlToCsv", label: "Convert JSONL to CSV", order: 71,
      run: () => rewrite(jsonlToCsv(wholeText(ed)), "easyrf.jsonlToCsv", "Converted to CSV", "Needs flat JSON objects on every line — no changes made"),
    });
    add({
      id: "easyrf.dataJsonlValidate", label: "Validate JSONL", order: 72,
      run: () => {
        const info = parseJsonLines(wholeText(ed));
        if (!info.rows.length) {
          toast(ctx, "No JSON lines found", "warning");
          return;
        }
        if (info.invalid) {
          const first = info.rows.find((r) => !r.ok);
          toast(ctx, `${info.valid} valid, ${info.invalid} invalid (first: line ${first?.line}: ${first?.error})`, "warning");
        } else {
          toast(ctx, `${info.valid} valid JSON lines`, "success");
        }
      },
    });
  }

  if (kind === "xml") {
    add({
      id: "easyrf.dataXmlPretty", label: "Format XML (Pretty)", order: 70,
      run: () => {
        const src = wholeText(ed);
        const info = analyzeXml(src);
        if (!info.ok) {
          toast(ctx, `Invalid XML — ${info.error}`, "warning");
          return;
        }
        if (info.pretty === src) {
          toast(ctx, "XML already formatted", "info");
          return;
        }
        replaceWhole(ed, mon, info.pretty, "easyrf.xmlPretty");
        toast(ctx, "XML formatted", "success");
      },
    });
    add({
      id: "easyrf.dataXmlMinify", label: "Minify XML", order: 71,
      run: () => rewrite(xmlMinify(wholeText(ed)), "easyrf.xmlMinify", "XML minified", "Nothing to minify"),
    });
    add({
      id: "easyrf.dataXmlCopyJson", label: "Copy as JSON", order: 72,
      run: () => {
        const out = xmlToJson(wholeText(ed));
        if (out == null) toast(ctx, "Invalid XML — no changes made", "warning");
        else copyText(ctx, out, "XML copied as JSON");
      },
    });
    add({
      id: "easyrf.dataXmlCopyYaml", label: "Copy as YAML", order: 73,
      run: () => {
        const out = xmlToYaml(wholeText(ed));
        if (out == null) toast(ctx, "Invalid XML — no changes made", "warning");
        else copyText(ctx, out, "XML copied as YAML");
      },
    });
  }

  if (kind === "yaml") {
    add({
      id: "easyrf.dataYamlSortKeys", label: "Sort Top-Level Keys", order: 70,
      run: () => rewrite(yamlSortTopLevel(wholeText(ed)), "easyrf.yamlSort", "Top-level keys sorted", "Nothing sortable (mixed top-level content stays untouched)"),
    });
    add({
      id: "easyrf.dataYamlValidate", label: "Validate YAML", order: 71,
      run: () => {
        const info = parseYamlOverview(wholeText(ed));
        if (!info.topKeys.length && !info.lines) {
          toast(ctx, "Empty file", "info");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `YAML looks good — ${info.topKeys.length} top-level keys`, "success");
      },
    });
    add({
      id: "easyrf.dataYamlToJson", label: "Convert YAML to JSON", order: 72,
      run: () => rewrite(yamlToJson(wholeText(ed)), "easyrf.yamlToJson", "Converted to JSON", "Cannot convert to JSON (unsupported YAML features or invalid input)"),
    });
  }

  if (kind === "csv" || kind === "tsv") {
    const label = kind === "tsv" ? "TSV" : "CSV";
    add({
      id: "easyrf.dataCsvCopyJson", label: `Copy ${label} as JSON`, order: 70,
      run: () => {
        const out = csvToJson(wholeText(ed));
        if (out == null) toast(ctx, `No ${label} rows to convert`, "warning");
        else copyText(ctx, out, `${label} copied as JSON`);
      },
    });
    add({
      id: "easyrf.dataCsvCopyMd", label: `Copy ${label} as Markdown Table`, order: 71,
      run: () => {
        const out = csvToMarkdownTable(wholeText(ed));
        if (out == null) toast(ctx, `No ${label} rows to convert`, "warning");
        else copyText(ctx, out, `${label} copied as Markdown table`);
      },
    });
    add({
      id: "easyrf.dataCsvToSemicolon", label: "Set Delimiter to Semicolon (;)", order: 72,
      run: () => rewrite(csvSetDelimiter(wholeText(ed), ";"), "easyrf.csvSemi", "Delimiter set to semicolon", "Already semicolon-delimited or empty"),
    });
    add({
      id: "easyrf.dataCsvToComma", label: "Set Delimiter to Comma (,)", order: 73,
      run: () => rewrite(csvSetDelimiter(wholeText(ed), ","), "easyrf.csvComma", "Delimiter set to comma", "Already comma-delimited or empty"),
    });
    add({
      id: "easyrf.dataCsvSortBy", label: "Sort Rows by Column…", order: 74,
      run: () => {
        try {
          (ctx.actionsRef.current as any)?.askPrompt?.("Sort by column (name or 1-based number)…", "1", (v: string) => {
            const col = String(v ?? "").trim();
            if (!col) return;
            rewrite(csvSortByColumn(wholeText(ed), col), "easyrf.csvSort", "Rows sorted", `No sortable rows, or column "${col}" not found`);
          });
        } catch { /* ignore */ }
      },
    });
    add({
      id: "easyrf.dataCsvDedupe", label: "Remove Duplicate Rows", order: 75,
      run: () => rewrite(csvDedupeRows(wholeText(ed)), "easyrf.csvDedupe", "Duplicate rows removed", "No duplicate rows found"),
    });
    add({
      id: "easyrf.dataCsvCopyYaml", label: `Copy ${label} as YAML`, order: 76,
      run: () => {
        const out = csvToYaml(wholeText(ed));
        if (out == null) toast(ctx, `No ${label} rows to convert`, "warning");
        else copyText(ctx, out, `${label} copied as YAML`);
      },
    });
  }

  if (kind === "markdown") {
    add({
      id: "easyrf.dataMdCopyToc", label: "Copy Table of Contents", order: 70,
      run: () => {
        const toc = mdToc(wholeText(ed));
        if (toc == null) toast(ctx, "No headings found", "warning");
        else copyText(ctx, toc, "Table of contents copied");
      },
    });
    add({
      id: "easyrf.dataMdCopyHtml", label: "Copy as HTML", order: 71,
      run: () => {
        try {
          copyText(ctx, renderMarkdown(wholeText(ed)), "Markdown copied as HTML");
        } catch { toast(ctx, "Render failed", "error"); }
      },
    });
    add({
      id: "easyrf.dataMdCopyText", label: "Copy as Plain Text", order: 72,
      run: () => {
        const out = mdToText(wholeText(ed));
        if (out == null) toast(ctx, "Nothing to simplify — already plain text", "warning");
        else copyText(ctx, out, "Markdown copied as plain text");
      },
    });
    add({
      id: "easyrf.dataMdInsertToc", label: "Insert Table of Contents", order: 73,
      run: () => rewrite(mdInsertToc(wholeText(ed)), "easyrf.mdToc", "Table of contents inserted", "No headings found, or a TOC already exists"),
    });
  }

  if (kind === "toml") {
    add({
      id: "easyrf.dataTomlValidate", label: "Validate TOML", order: 70,
      run: () => {
        const info = parseTomlOverview(wholeText(ed));
        if (!info.valid) {
          toast(ctx, info.error || "Invalid TOML", "warning");
          return;
        }
        const keys = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `TOML looks good — ${info.sections.length} tables, ${keys} keys`, "success");
      },
    });
    add({
      id: "easyrf.dataTomlCopyJson", label: "Copy as JSON", order: 71,
      run: () => {
        const out = tomlToJson(wholeText(ed));
        if (out == null) toast(ctx, "Cannot convert to JSON (invalid or unsupported values)", "warning");
        else copyText(ctx, out, "TOML copied as JSON");
      },
    });
    add({
      id: "easyrf.dataTomlCopyYaml", label: "Copy as YAML", order: 72,
      run: () => {
        const out = tomlToYaml(wholeText(ed));
        if (out == null) toast(ctx, "Cannot convert to YAML", "warning");
        else copyText(ctx, out, "TOML copied as YAML");
      },
    });
    add({
      id: "easyrf.dataTomlSortKeys", label: "Sort Tables and Keys", order: 73,
      run: () => rewrite(tomlSortTopLevel(wholeText(ed)), "easyrf.tomlSort", "TOML sorted", "Nothing sortable (mixed content stays untouched)"),
    });
  }

  if (kind === "ini") {
    add({
      id: "easyrf.dataIniValidate", label: "Validate INI", order: 70,
      run: () => {
        const info = parseIniOverview(wholeText(ed));
        const keys = info.rootKeys.length + info.sections.reduce((a, s) => a + s.keys.length, 0);
        if (!keys) {
          toast(ctx, "No sections or pairs found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `Looks good — ${info.sections.length} sections, ${keys} keys`, "success");
      },
    });
    add({
      id: "easyrf.dataIniCopyJson", label: "Copy as JSON", order: 71,
      run: () => {
        const out = iniToJson(wholeText(ed));
        if (out == null) toast(ctx, "No sections or pairs found", "warning");
        else copyText(ctx, out, "Copied as JSON");
      },
    });
    add({
      id: "easyrf.dataIniToToml", label: "Copy as TOML", order: 72,
      run: () => {
        const out = iniToToml(wholeText(ed));
        if (out == null) toast(ctx, "No sections or pairs found", "warning");
        else copyText(ctx, out, "Copied as TOML");
      },
    });
    add({
      id: "easyrf.dataIniCopyYaml", label: "Copy as YAML", order: 73,
      run: () => {
        const out = iniToYaml(wholeText(ed));
        if (out == null) toast(ctx, "No sections or pairs found", "warning");
        else copyText(ctx, out, "Copied as YAML");
      },
    });
    add({
      id: "easyrf.dataIniSortKeys", label: "Sort Sections and Keys", order: 74,
      run: () => rewrite(iniSortTopLevel(wholeText(ed)), "easyrf.iniSort", "INI sorted", "Nothing sortable"),
    });
  }

  if (kind === "python") {
    add({
      id: "easyrf.dataPyValidate", label: "Validate Variables", order: 70,
      run: () => {
        const info = parsePyVariables(wholeText(ed));
        if (!info.vars.length) {
          toast(ctx, "No module-level variables found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.vars.length} variables — no redefinitions`, "success");
      },
    });
    add({
      id: "easyrf.dataPyCopyJson", label: "Copy Variables as JSON", order: 71,
      run: () => {
        const out = pyVarsToJson(wholeText(ed));
        if (out == null) toast(ctx, "No module-level variables found", "warning");
        else copyText(ctx, out, "Variables copied as JSON");
      },
    });
    add({
      id: "easyrf.dataPyCopyRobot", label: "Copy as Robot Variables", order: 72,
      run: () => {
        const out = pyVarsToRobot(wholeText(ed));
        if (out == null) toast(ctx, "No module-level variables found", "warning");
        else copyText(ctx, out, "Variables copied as Robot rows");
      },
    });
    add({
      id: "easyrf.dataPyCopyEnv", label: "Copy as .env", order: 73,
      run: () => {
        const out = pyVarsToEnv(wholeText(ed));
        if (out == null) toast(ctx, "No module-level variables found", "warning");
        else copyText(ctx, out, "Variables copied as .env");
      },
    });
  }

  if (kind === "shell") {
    add({
      id: "easyrf.dataShellShebang", label: "Insert Shebang (bash)", order: 70,
      run: () => rewrite(shellEnsureShebang(wholeText(ed), "bash"), "easyrf.shShebang", "Shebang inserted", "Already has a shebang"),
    });
    add({
      id: "easyrf.dataShellMakeExec", label: "Make Executable (chmod +x)", order: 71,
      run: () => {
        const path = fileOfEd(ed, ctx);
        if (!path) {
          toast(ctx, "No file path", "error");
          return;
        }
        void api.makeExecutable(path).then(
          () => toast(ctx, "Executable bit set", "success"),
          (e: unknown) => toast(ctx, String(e), "error"),
        );
      },
    });
  }

  if (kind === "dockerfile") {
    add({
      id: "easyrf.dataDockerValidate", label: "Validate Dockerfile", order: 70,
      run: () => {
        const path = fileOfEd(ed, ctx);
        const summary = dockerSummary(wholeText(ed), path);
        if (summary == null) toast(ctx, "No Dockerfile instructions found", "warning");
        else toast(ctx, summary, "success");
      },
    });
    add({
      id: "easyrf.dataDockerCopySummary", label: "Copy Stage Summary", order: 71,
      run: () => {
        const path = fileOfEd(ed, ctx);
        const summary = dockerSummary(wholeText(ed), path);
        if (summary == null) toast(ctx, "No Dockerfile instructions found", "warning");
        else copyText(ctx, summary, "Stage summary copied");
      },
    });
    add({
      id: "easyrf.dataDockerLint", label: "Lint Dockerfile", order: 72,
      run: () => {
        const path = fileOfEd(ed, ctx);
        const issues = lintDockerfile(wholeText(ed), path);
        if (!issues.length) toast(ctx, "Dockerfile looks clean", "success");
        else toast(ctx, issues.slice(0, 3).join(" · "), "warning");
      },
    });
    add({
      id: "easyrf.dataDockerCopyRuns", label: "Copy RUN Script", order: 73,
      run: () => {
        const path = fileOfEd(ed, ctx);
        const out = dockerfileRunScript(wholeText(ed), path);
        if (out == null) toast(ctx, "No RUN instructions found", "warning");
        else copyText(ctx, out, "RUN script copied");
      },
    });
    add({
      id: "easyrf.dataDockerCopyEnv", label: "Copy ENV as .env", order: 74,
      run: () => {
        const out = dockerEnvToDotenv(wholeText(ed));
        if (out == null) toast(ctx, "No ENV instructions found", "warning");
        else copyText(ctx, out, ".env copied");
      },
    });
  }

  if (kind === "compose") {
    add({
      id: "easyrf.dataComposeValidate", label: "Validate Compose File", order: 70,
      run: () => {
        const info = parseComposeOverview(wholeText(ed));
        if (!info.services.length) {
          toast(ctx, "No services found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `Compose looks good — ${info.services.length} services`, "success");
      },
    });
    add({
      id: "easyrf.dataComposeCopySummary", label: "Copy Service Summary", order: 71,
      run: () => {
        const summary = composeSummary(wholeText(ed));
        if (summary == null) toast(ctx, "No services found", "warning");
        else copyText(ctx, summary, "Service summary copied");
      },
    });
    add({
      id: "easyrf.dataComposeCopyImages", label: "Copy Image List", order: 72,
      run: () => {
        const out = composeImages(wholeText(ed));
        if (out == null) toast(ctx, "No service images found", "warning");
        else copyText(ctx, out, "Image list copied");
      },
    });
  }

  if (kind === "requirements") {
    add({
      id: "easyrf.dataReqValidate", label: "Validate Requirements", order: 70,
      run: () => {
        const info = parseRequirements(wholeText(ed));
        if (!info.reqs.length && !info.directives.length) {
          toast(ctx, "No requirements found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.reqs.length} requirements — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataReqCopyNames", label: "Copy Package Names", order: 71,
      run: () => {
        const info = parseRequirements(wholeText(ed));
        if (!info.reqs.length) toast(ctx, "No requirements found", "warning");
        else copyText(ctx, info.reqs.map((r) => r.name).join("\n"), "Package names copied");
      },
    });
    add({
      id: "easyrf.dataReqInstall", label: "Copy pip Install Command", order: 72,
      run: () => {
        const out = requirementsInstallCmd(wholeText(ed));
        if (out == null) toast(ctx, "No installable requirements found", "warning");
        else copyText(ctx, out, "Install command copied");
      },
    });
  }

  if (kind === "ignore") {
    add({
      id: "easyrf.dataIgnoreValidate", label: "Validate Ignore File", order: 70,
      run: () => {
        const info = parseIgnorePatterns(wholeText(ed));
        if (!info.rules.length && !info.warnings.length) {
          toast(ctx, "No patterns found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.rules.length} patterns — looks good`, "success");
      },
    });
  }

  if (kind === "codeowners") {
    add({
      id: "easyrf.dataCodeownersValidate", label: "Validate CODEOWNERS", order: 70,
      run: () => {
        const info = parseCodeowners(wholeText(ed));
        if (!info.rules.length && !info.warnings.length) {
          toast(ctx, "No ownership rules found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.rules.length} rules — looks good`, "success");
      },
    });
  }

  if (kind === "brewfile") {
    add({
      id: "easyrf.dataBrewValidate", label: "Validate Brewfile", order: 70,
      run: () => {
        const info = parseBrewfile(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No packages found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} packages — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataBrewCopyNames", label: "Copy Package Names", order: 71,
      run: () => {
        const info = parseBrewfile(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No packages found", "warning");
        else copyText(ctx, info.entries.map((e) => e.name).join("\n"), "Package names copied");
      },
    });
  }

  if (kind === "yarnlock") {
    add({
      id: "easyrf.dataYarnValidate", label: "Validate yarn.lock", order: 70,
      run: () => {
        const info = parseYarnLock(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No packages found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} packages — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataYarnCopyNames", label: "Copy Package Names", order: 71,
      run: () => {
        const info = parseYarnLock(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No packages found", "warning");
        else copyText(ctx, [...new Set(info.entries.map((e) => e.name))].join("\n"), "Package names copied");
      },
    });
  }

  if (kind === "gemfile") {
    add({
      id: "easyrf.dataGemValidate", label: "Validate Gemfile", order: 70,
      run: () => {
        const info = parseGemfile(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No gems found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} gems — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataGemCopyNames", label: "Copy Gem Names", order: 71,
      run: () => {
        const info = parseGemfile(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No gems found", "warning");
        else copyText(ctx, [...new Set(info.entries.map((e) => e.name))].join("\n"), "Gem names copied");
      },
    });
  }

  if (kind === "gemlock") {
    add({
      id: "easyrf.dataGemLockValidate", label: "Validate Gemfile.lock", order: 70,
      run: () => {
        const info = parseGemfileLock(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No gems found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} gems — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataGemLockCopyNames", label: "Copy Gem Names", order: 71,
      run: () => {
        const info = parseGemfileLock(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No gems found", "warning");
        else copyText(ctx, [...new Set(info.entries.map((e) => e.name))].join("\n"), "Gem names copied");
      },
    });
  }

  if (kind === "manifest") {
    add({
      id: "easyrf.dataManifestValidate", label: "Validate MANIFEST.in", order: 70,
      run: () => {
        const info = parseManifest(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No include rules found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} rules — looks good`, "success");
      },
    });
  }

  if (kind === "gomod") {
    add({
      id: "easyrf.dataGoValidate", label: "Validate go.mod", order: 70,
      run: () => {
        const info = parseGoMod(wholeText(ed));
        if (!info.module && !info.requires.length && !info.warnings.length) {
          toast(ctx, "No module or requires found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.requires.length} requires — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataGoCopyDeps", label: "Copy Module Paths", order: 71,
      run: () => {
        const info = parseGoMod(wholeText(ed));
        if (!info.requires.length) toast(ctx, "No requires found", "warning");
        else copyText(ctx, [...new Set(info.requires.map((r) => r.path))].join("\n"), "Module paths copied");
      },
    });
  }

  if (kind === "htaccess") {
    add({
      id: "easyrf.dataHtaccessValidate", label: "Validate .htaccess", order: 70,
      run: () => {
        const info = parseHtaccess(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No directives found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} directives — looks good`, "success");
      },
    });
  }

  if (kind === "podfile") {
    add({
      id: "easyrf.dataPodValidate", label: "Validate Podfile", order: 70,
      run: () => {
        const info = parsePodfile(wholeText(ed));
        if (!info.entries.length && !info.warnings.length && !info.sources.length) {
          toast(ctx, "No pods found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} pods — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataPodCopyNames", label: "Copy Pod Names", order: 71,
      run: () => {
        const info = parsePodfile(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No pods found", "warning");
        else copyText(ctx, [...new Set(info.entries.map((e) => e.name))].join("\n"), "Pod names copied");
      },
    });
  }

  if (kind === "cmake") {
    add({
      id: "easyrf.dataCmakeValidate", label: "Validate CMake File", order: 70,
      run: () => {
        const info = parseCmake(wholeText(ed));
        if (!info.entries.length && !info.warnings.length) {
          toast(ctx, "No commands found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.entries.length} commands — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataCmakeCopyCmds", label: "Copy Command Names", order: 71,
      run: () => {
        const info = parseCmake(wholeText(ed));
        if (!info.entries.length) toast(ctx, "No commands found", "warning");
        else copyText(ctx, [...new Set(info.entries.map((e) => e.cmd))].join("\n"), "Command names copied");
      },
    });
  }

  if (kind === "terraform") {
    add({
      id: "easyrf.dataTfValidate", label: "Validate Terraform File", order: 70,
      run: () => {
        const info = parseTerraform(wholeText(ed));
        if (!info.blocks.length && !info.warnings.length) {
          toast(ctx, "No blocks found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.blocks.length} blocks — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataTfCopyBlocks", label: "Copy Block Headers", order: 71,
      run: () => {
        const info = parseTerraform(wholeText(ed));
        if (!info.blocks.length) toast(ctx, "No blocks found", "warning");
        else copyText(ctx, [...new Set(info.blocks.map((b) => `${b.type}${b.labels.length ? ` "${b.labels.join('" "')}"` : ""}`))].join("\n"), "Block headers copied");
      },
    });
  }

  if (kind === "graphql") {
    add({
      id: "easyrf.dataGqlValidate", label: "Validate GraphQL", order: 70,
      run: () => {
        const info = parseGraphql(wholeText(ed));
        if (!info.defs.length && !info.warnings.length) {
          toast(ctx, "No operations or types found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.defs.length} definitions — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataGqlCopyNames", label: "Copy Definition Names", order: 71,
      run: () => {
        const info = parseGraphql(wholeText(ed));
        if (!info.defs.length) toast(ctx, "No operations or types found", "warning");
        else copyText(ctx, [...new Set(info.defs.map((d) => d.name))].join("\n"), "Names copied");
      },
    });
  }

  if (kind === "proto") {
    add({
      id: "easyrf.dataProtoValidate", label: "Validate Protobuf", order: 70,
      run: () => {
        const info = parseProto(wholeText(ed));
        if (!info.defs.length && !info.warnings.length && !info.imports.length) {
          toast(ctx, "No messages, enums or services found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.defs.length} definitions — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataProtoCopyNames", label: "Copy Definition Names", order: 71,
      run: () => {
        const info = parseProto(wholeText(ed));
        if (!info.defs.length) toast(ctx, "No messages, enums or services found", "warning");
        else copyText(ctx, [...new Set(info.defs.filter((d) => d.kind !== "rpc").map((d) => d.name))].join("\n"), "Names copied");
      },
    });
  }

  if (kind === "gradle") {
    add({
      id: "easyrf.dataGradleValidate", label: "Validate Gradle File", order: 70,
      run: () => {
        const info = parseGradle(wholeText(ed));
        if (!info.plugins.length && !info.deps.length && !info.warnings.length) {
          toast(ctx, "No plugins or dependencies found", "warning");
          return;
        }
        if (info.warnings.length) toast(ctx, info.warnings.slice(0, 3).join(" · "), "warning");
        else toast(ctx, `${info.plugins.length} plugins, ${info.deps.length} dependencies — looks good`, "success");
      },
    });
    add({
      id: "easyrf.dataGradleCopyDeps", label: "Copy Dependency Notations", order: 71,
      run: () => {
        const info = parseGradle(wholeText(ed));
        if (!info.deps.length) toast(ctx, "No dependencies found", "warning");
        else copyText(ctx, [...new Set(info.deps.map((d) => d.notation))].join("\n"), "Dependencies copied");
      },
    });
  }

  if (kind === "log") {
    const logRows = (sev: "err" | "warn" | null) => {
      const lines = wholeText(ed).split("\n");
      const out: string[] = [];
      for (const line of lines) {
        const s = classifyLogLine(line);
        if (s === "err" || (sev === "warn" && s === "warn")) out.push(line);
      }
      return out;
    };
    add({
      id: "easyrf.dataLogCopyErrors", label: "Copy Error Lines", order: 70,
      run: () => {
        const errs = logRows("err");
        if (!errs.length) toast(ctx, "No error lines found", "warning");
        else copyText(ctx, errs.join("\n"), "Error lines copied");
      },
    });
    add({
      id: "easyrf.dataLogCopyProblems", label: "Copy Errors + Warnings", order: 71,
      run: () => {
        const probs = logRows("warn");
        if (!probs.length) toast(ctx, "No error or warning lines found", "warning");
        else copyText(ctx, probs.join("\n"), "Problem lines copied");
      },
    });
  }

  if (kind === "makefile") {
    add({
      id: "easyrf.dataMakeCopyTargets", label: "Copy Target Names", order: 70,
      run: () => {
        const info = parseMakefile(wholeText(ed));
        if (!info.targets.length) toast(ctx, "No runnable targets found", "warning");
        else copyText(ctx, info.targets.map((x) => x.name).join("\n"), "Target names copied");
      },
    });
  }

  if (kind === "html") {
    add({
      id: "easyrf.dataHtmlCopyLinks", label: "Copy Link List", order: 70,
      run: () => {
        const info = parseHtmlOverview(wholeText(ed));
        if (!info.links.length) toast(ctx, "No links found", "warning");
        else copyText(ctx, info.links.map((l) => `${l.href}${l.text ? ` — ${l.text}` : ""}`).join("\n"), "Link list copied");
      },
    });
    add({
      id: "easyrf.dataHtmlCopyHeadings", label: "Copy Headings", order: 71,
      run: () => {
        const info = parseHtmlOverview(wholeText(ed));
        if (!info.headings.length) toast(ctx, "No headings found", "warning");
        else copyText(ctx, info.headings.map((h) => `${"#".repeat(h.level)} ${h.text}`).join("\n"), "Headings copied");
      },
    });
    add({
      id: "easyrf.dataHtmlCopyImages", label: "Copy Image List", order: 72,
      run: () => {
        const info = parseHtmlOverview(wholeText(ed));
        if (!info.images.length) toast(ctx, "No images found", "warning");
        else copyText(ctx, info.images.join("\n"), "Image list copied");
      },
    });
  }
}
