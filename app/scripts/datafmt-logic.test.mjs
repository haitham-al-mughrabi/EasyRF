// Preview data-format vectors: pure parser/transform/routing checks for the
// rich file previews (datafmt.ts, dataActions.ts, filePreview.ts).
// Run: node scripts/datafmt-logic.test.mjs (also wired into npm run test:logic)
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");
execSync("npx esbuild src/datafmt.ts --bundle --platform=node --format=esm --log-level=error --outfile=/tmp/easyrf-datafmt.mjs", { cwd: appDir });
execSync("npx esbuild src/dataActions.ts --bundle --platform=node --format=esm --log-level=error --outfile=/tmp/easyrf-dataactions.mjs", { cwd: appDir });
execSync("npx esbuild src/filePreview.ts --bundle --platform=node --format=esm --log-level=error --outfile=/tmp/easyrf-filepreview.mjs", { cwd: appDir });
const f = await import("/tmp/easyrf-datafmt.mjs");
const a = await import("/tmp/easyrf-dataactions.mjs");
const fp = await import("/tmp/easyrf-filepreview.mjs");

let n = 0;
const eq = (a, b, msg) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { console.error("FAIL", msg, JSON.stringify(a), "!==", JSON.stringify(b)); process.exitCode = 1; } };
const ok = (c, msg) => { n++; if (!c) { console.error("FAIL", msg); process.exitCode = 1; } };

// --- CSV basics
{
  const t = f.parseCsv('a,b\n1,"x,y"\n');
  eq(t.rows, [["a", "b"], ["1", "x,y"]], "csv quotes");
  eq(t.delimiter, ",", "csv delim comma");
  eq(f.parseCsv('a;b\n1;2\n').delimiter, ";", "csv delim semi");
  eq(f.parseCsv('a\tb\n1\t2\n').delimiter, "\t", "csv delim tab");
  const stats = f.csvColumnStats([["a", "b"], ["1", "x"], ["2", "y"], ["3", "y"]], true);
  eq(stats.length, 2, "csv stats cols");
  eq([stats[0].numeric, stats[0].min, stats[0].max], [3, 1, 3], "csv stats numeric");
  eq([stats[1].numeric, stats[1].min, stats[1].distinct], [0, null, 2], "csv stats text");
  eq(f.csvColumnStats([], true), [], "csv stats empty");
}

// --- YAML -> JSON (conservative subset)
{
  eq(JSON.parse(f.yamlToJson('a: 1\nb: two\nc: true\nd: ~') || "{}"), { a: 1, b: "two", c: true, d: null }, "yaml flat");
  eq(f.yamlToJson('- a\n- 1'), JSON.stringify(["a", 1], null, 2), "yaml seq root");
  eq(JSON.parse(f.yamlToJson('outer:\n  list:\n    - 1\n    - k: v\n') || "{}").outer.list.length, 2, "yaml nested");
  eq(JSON.parse(f.yamlToJson('a: "x: y"\nb: \'it\'\'s\'') || "{}"), { a: "x: y", b: "it's" }, "yaml quotes");
  eq(JSON.parse(f.yamlToJson('a: 0xFF\nb: 1_000\nc: .inf') || "{}"), { a: 255, b: 1000, c: null }, "yaml numbers");
  eq(JSON.parse(f.yamlToJson('a: yes\nb: OFF\nc: on') || "{}"), { a: true, b: false, c: true }, "yaml bools");
  eq(JSON.parse(f.yamlToJson('a: 9999999999999999999') || "{}").a, "9999999999999999999", "yaml big int stays string");
  eq(JSON.parse(f.yamlToJson('k:\n  sub: 1') || "{}"), { k: { sub: 1 } }, "yaml nested map");
  eq(JSON.parse(f.yamlToJson('- a: 1\n  b: 2\n- a: 3') || "[]").length, 2, "yaml dash map");
  eq(JSON.parse(f.yamlToJson('# c\na: 1 # x') || "{}").a, 1, "yaml comments");
  eq(JSON.parse(f.yamlToJson('---\na: 1') || "{}").a, 1, "yaml doc start");
  for (const bad of [
    "a: [1, 2]", "a: {x: 1}", "k: &a v", "k: *a", "k: !t v",
    "k: |\n  x", "k: >\n  x", "- - a", "a: 1\n---\nb: 2",
    "key:\n\tsub: 1", "a: 1\n  bad: 2", "a: \"unterminated",
    "a: `x`", "a: @x", "a: ? x", "- a: 1\n  - x", "",
  ]) ok(f.yamlToJson(bad) === null, "yaml rejects " + JSON.stringify(bad.slice(0, 24)));
  eq(f.yamlToJson('a: $x'), '{\n  "a": "$x"\n}', "yaml dollar plain");
  eq(f.splitYamlDocs('a: 1\n---\nb: 2\n').length, 2, "yaml split docs");
  eq(f.splitYamlDocs('---\na: 1\n').length, 1, "yaml split leading sep");
  eq(f.parseYamlOverview('a: 1\nb:\n  c: 2\n').topKeys.length, 2, "yaml overview keys");
}

// --- TOML / INI
{
  const t = f.parseTomlOverview('title = "x"\n[tool]\nkey = 1\n');
  ok(t.valid === true, "toml valid");
  eq(t.sections.length, 1, "toml sections");
  eq(JSON.parse(f.tomlToJson('a = 1\n') || "{}").a, 1, "toml to json");
  eq(f.tomlToJson('a = [1,'), null, "toml invalid null");
  const ini = f.parseIniOverview('[s]\nkey = v\n');
  eq(ini.sections.length, 1, "ini sections");
  eq(JSON.parse(f.iniToJson('[s]\nkey = v\n') || "{}").s.key, "v", "ini to json");
}

// --- Requirements (marker split out, spec intact)
{
  const r = f.parseRequirements('req==1.0; python_version>"3.8"\nplain>=2\nname @ https://x.com/a.zip; sys_platform=="win32"\n-e ./local#egg=loc\n');
  eq(r.reqs[0].marker, 'python_version>"3.8"', "req marker");
  eq(r.reqs[0].spec, '==1.0 ; python_version>"3.8"', "req spec intact");
  eq(r.reqs[1].marker, "", "req no marker");
  eq(r.reqs[3].spec, "(editable)", "req editable");
  eq(f.parseRequirements('pkg[extra]>=1\n').reqs[0].extras, "[extra]", "req extras");
}

// --- Ignore / CODEOWNERS matching (last match wins, ! re-includes)
{
  const R = (text, negated, dirOnly) => ({ line: 1, text, negated: !!negated, dirOnly: !!dirOnly });
  ok(f.matchIgnoreRule(R("*.log", false, false), "a/b.log") === true, "ignore star");
  ok(f.matchIgnoreRule(R("*.log", false, false), "a/b.log/c") === true, "ignore parent dir");
  ok(f.matchIgnoreRule(R("/root.txt", false, false), "a/root.txt") === false, "ignore anchored");
  ok(f.matchIgnoreRule(R("doc/**/*.log", false, false), "doc/a/b.log") === true, "ignore doublestar");
  ok(f.testIgnorePath([R("*.log", false, false), R("keep.log", true, false)], "keep.log").ignored === false, "ignore negate");
  ok(f.testIgnorePath([R("*.log", false, false)], "x.txt").rule === null, "ignore no match");
  const co = f.parseCodeowners("# t\n*.js @frontend @bob\n/docs/ @docs\n*.js @frontend\nbadline\nno-at-sign @\n[Section]\n");
  eq(co.rules.length, 4, "codeowners rules (sections skipped)");
  ok(co.warnings.some((w) => w.includes("duplicate")), "codeowners dup warn");
  ok(co.warnings.some((w) => w.includes("not a @user")), "codeowners owner warn");
}

// --- Makefile (targets, recipes, phony)
{
  const m = f.parseMakefile('build: main.o\n\tgcc -o app main.o\n\tstrip app\n\nclean:\n\trm -f *.o\nVAR = 1\n.PHONY: all clean\n');
  eq(m.targets[0].recipe, ["gcc -o app main.o", "strip app"], "make recipe");
  ok(m.phony.join(",") === "all,clean", "make phony");
  ok(m.vars.some((v) => v.name === "VAR"), "make vars");
}

// --- Shell / Python / Docker
{
  const s = f.parseShellScript('#!/bin/bash\nset -euo pipefail\nfoo() {\n  :\n}\nsource lib.sh\nexport K=v\n# TODO x\n');
  ok(s.functions.length === 1 && s.sources.length === 1, "shell outline");
  ok(s.exports.length === 1 && s.exports[0].name === "K", "shell exports");
  ok(s.todos.length === 1, "shell todos");
  const py = f.parsePyVariables('"""Doc."""\nimport os, sys\nfrom pathlib import Path\nX = 1\ndef foo():\n  pass\nclass Bar:\n  pass\n');
  ok(py.imports.map((i) => i.name).join(",") === "os,sys,pathlib", "py imports");
  ok(py.funcs.length === 1 && py.classes.length === 1, "py outline");
  const d = f.parseDockerfile('FROM ubuntu:22.04\nUSER app\nVOLUME ["/data"]\nENV A=b\nRUN echo hi\n', "Dockerfile");
  eq(d.user, "app", "docker user");
  eq(d.volumes, ["/data"], "docker volumes");
  ok(f.lintDockerfile('FROM ubuntu\nRUN apt-get update\n', "Dockerfile").length > 0, "docker lint flags");
  ok(f.parseComposeOverview('services:\n  web:\n    image: x\n').services.length === 1, "compose services");
}

// --- JSON shapes (OpenAPI / GeoJSON / packages / schemas / notebooks / HAR)
{
  ok(f.parseOpenApi({ openapi: "3.0.0", info: { title: "T" }, paths: { "/x": { get: { summary: "S" } } } })?.endpoints.length === 1, "openapi");
  ok(f.parseOpenApi({ a: 1 }) === null, "openapi reject");
  const g = f.parseGeoJson({ type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [1, 2] }, properties: {} }] });
  ok(g !== null && g.features === 1 && g.bbox !== null, "geojson");
  ok(f.parseGeoJson({ type: "Topology", objects: { a: { type: "X" } }, arcs: [] })?.kind === "Topology", "topojson");
  const p = f.parsePackageScripts({ scripts: { build: "tsc" }, dependencies: { a: "1" } });
  ok(p !== null && p.scripts.length === 1 && p.depCount === 1, "package.json");
  const sc = f.parseJsonSchemaOverview({ $schema: "http://json-schema.org/draft-07/schema#", type: "object", properties: { a: { type: "string" } }, required: ["a"] });
  ok(sc !== null && sc.props.length === 1 && sc.required === 1, "json schema");
  const nb = f.parseNotebook({ nbformat: 4, metadata: { kernelspec: { display_name: "Py" } }, cells: [{ cell_type: "code", execution_count: 1, source: ["x"], outputs: [] }] });
  ok(nb !== null && nb.cells.length === 1 && nb.kernel === "Py", "notebook");
  const h = f.parseHarOverview({ log: { entries: [{ request: { method: "get", url: "https://a.com/x" }, response: { status: 500 } }] } });
  ok(h !== null && h.total === 1 && h.failed === 1, "har");
}

// --- XML / SVG / YAML outlines, markdown, diff, log lines
{
  const x = f.parseXmlOutline('<root a="1"><a><b/></a></root>');
  ok(x !== null && x.total === 3 && x.attrs.some((a) => a.name === "a"), "xml outline");
  ok(f.analyzeXml("<a><b/></a>").ok === true, "xml valid");
  ok(f.analyzeXml("<a>").ok === false, "xml invalid");
  const s = f.parseSvgOverview('<svg width="10" height="20"><g id="a"><rect/></g></svg>');
  ok(s !== null && s.total === 3 && s.ids === 1 && s.idNames[0] === "a", "svg census");
  eq(f.parseYamlOverview('a: 1\nb:\n  c: 2\n').topKeys.length, 2, "yaml overview");
  ok(f.parseMdFrontmatter('---\ntitle: Hi\n---\n\n# Doc\n')?.data.length === 1, "frontmatter");
  ok(f.parseMdLinks('See [a](https://x.com) and ![i](p.png)').length === 2, "md links");
  const ds = f.parseDiffStat('diff --git a/f b/f\n@@ -1 +1 @@\n-a\n+b\n');
  ok(ds.files.length === 1 && ds.adds === 1 && ds.dels === 1, "diff stat");
  eq(f.classifyLogLine("ERROR boom"), "err", "log err");
  eq(f.classifyLogLine("WARN w"), "warn", "log warn");
  const jl = f.parseJsonLines('{"a":1}\nbad\n');
  ok(jl.valid === 1 && jl.invalid === 1, "jsonl lines");
  const sch = f.parseJsonlSchema('{"a":1,"b":null}\n{"a":2}\n');
  ok(sch.total === 2 && sch.props.find((p) => p.name === "b")?.nullable === true, "jsonl schema");
  ok(f.jsonlSchemaToJson('{"a":1}\n') !== null, "jsonl schema doc");
}

// --- dataActions transforms
{
  eq(a.csvToJson('a,b\n1,2\n', true), JSON.stringify([{ a: "1", b: "2" }], null, 2), "csv to json");
  ok((a.csvToYaml('a,b\n1,2\n') || "").includes("a:"), "csv to yaml");
  eq(a.jsonlToCsv('{"a":1,"b":2}\n{"a":3,"b":4}'), "a,b\n1,2\n3,4", "jsonl to csv");
  eq(a.jsonlToCsv('[1]'), null, "jsonl to csv reject");
  ok(a.csvToMarkdownTable('a,b\n1,2\n', true)?.startsWith("| a | b |"), "csv to md");
  eq(a.csvSortByColumn('b,a\n2,x\n1,y', "b"), "b,a\n1,y\n2,x", "csv sort");
  eq(a.csvSortByColumn('b,a\n1,y\n2,x', "b", true, true), "b,a\n2,x\n1,y", "csv sort desc");
  eq(a.csvRowsToText([["a", "x,y"]], ","), 'a,"x,y"', "csv rows quoting");
  ok((a.dockerEnvToDotenv('FROM x\nENV A=b C="d e"\n') || "") === 'A=b\nC="d e"', "docker env");
  ok((a.requirementsInstallCmd("req==1.0\n") || "").startsWith("pip install req==1.0"), "req install");
  ok((a.mdToc("# A\n## B\n") || "").includes("[A](#a)"), "md toc");
  eq(a.jsonPretty('{"b":2,"a":1}'), '{\n  "b": 2,\n  "a": 1\n}', "json pretty preserves order");
  eq(a.jsonSortKeys('{"b":2,"a":1}'), '{\n  "a": 1,\n  "b": 2\n}', "json sort keys");
}

// --- filePreview routing
{
  const K = (p) => fp.previewKindFor(p);
  eq([K("a.csv"), K("a.tsv"), K("a.psv"), K("a.md"), K("a.json"), K("a.jsonl"), K("a.xml"), K("a.yml"), K("a.toml"), K("a.ini"), K("a.log")], ["csv", "tsv", "csv", "markdown", "json", "jsonl", "xml", "yaml", "toml", "ini", "log"], "ext routing");
  eq([K("a.py"), K("Dockerfile"), K("Makefile"), K("a.diff"), K(".gitignore"), K("requirements.txt"), K("a.sh")], ["python", "dockerfile", "makefile", "diff", "ignore", "requirements", "shell"], "special routing");
  eq([K("map.geojson"), K("net.har"), K("nb.ipynb"), K("a.topojson"), K("x.code-workspace"), K("s.avsc"), K("x.submission")], ["json", "json", "json", "json", "json", "json", "text"], "json family");
  eq([K("Cargo.lock"), K("Pipfile"), K("poetry.lock"), K("a.odt"), K("a.ods"), K("a.ps1")], ["toml", "toml", "toml", "docx", "excel", "text"], "more routing");
  eq([K("Podfile"), K("CMakeLists.txt"), K("FindX.cmake"), K("go.mod"), K(".htaccess"), K("MANIFEST.in"), K("a.proto"), K("a.graphql"), K("build.gradle"), K("main.tf"), K("CODEOWNERS"), K("Brewfile"), K("yarn.lock"), K("Gemfile"), K("Gemfile.lock"), K("x.rej")], ["podfile", "cmake", "cmake", "gomod", "htaccess", "manifest", "proto", "graphql", "gradle", "terraform", "codeowners", "brewfile", "yarnlock", "gemfile", "gemlock", "diff"], "new kinds");
  eq([K("CITATION.cff"), K("robots.txt"), K("x.service"), K("x.desktop")], ["yaml", "ini", "ini", "ini"], "ini/yaml routing");
  ok(fp.hasPreviewToggle(".gitignore") === true && fp.hasPreviewToggle("a.txt") === false, "toggle");
  ok(fp.defaultPreviewOn("README.md") === true && fp.defaultPreviewOn("x.py") === false, "default view");
  ok(fp.isJsoncPath("tsconfig.json") === true && fp.isJsoncPath("a.json") === false, "jsonc");
}

// --- remaining kind parsers
{
  const p = f.parsePodfile("source 'https://x'\nplatform :ios, '14.0'\ntarget 'App' do\n  pod 'Alamofire', '~> 5.0'\nend\n");
  ok(p.entries.length === 1 && p.entries[0].target === "App" && p.platform === "ios 14.0", "podfile");
  const c = f.parseCmake("cmake_minimum_required(VERSION 3.20)\nproject(X)\nadd_executable(a\n  main.cpp\n)\n");
  ok(c.entries.length === 3 && c.entries[2].args === "a main.cpp", "cmake outline");
  const g = f.parseGoMod("module example.com/m\n\ngo 1.21\n\nrequire github.com/a/b v1.2.3\n");
  ok(g.module === "example.com/m" && g.requires.length === 1, "gomod");
  const h = f.parseHtaccess("RewriteEngine On\n<Files x>\nRequire all granted\n</Files>\n");
  ok(h.entries.length === 2 && h.entries[1].section === "Files x" && h.warnings.length === 0, "htaccess");
  const m = f.parseManifest("include README.md\nbogus line here\n");
  ok(m.entries.length === 1 && m.warnings.length === 1, "manifest");
  const tf = f.parseTerraform('resource "aws_x" "y" {\n  a = 1\n}\n');
  ok(tf.blocks.length === 1 && tf.blocks[0].labels.join(",") === "aws_x,y", "terraform");
}

// --- structured [Documentation] fields (Name:/Module:/Type:/Description:)
{
  const s1 = f.parseRobotStructuredDoc("Name: Health Check Service Is Up By API Type: [API-Action Keyword] Description: Composed health check built from single-action Calls");
  eq(s1.name, "Health Check Service Is Up By API", "structured name");
  eq(s1.type, "API-Action Keyword", "structured type strips brackets");
  eq(s1.description, "Composed health check built from single-action Calls", "structured description");
  const s2 = f.parseRobotStructuredDoc("Just a plain doc");
  eq(s2.summary, "Just a plain doc", "structured fallback summary");
  eq(f.cleanRobotDocType("Type: [ Generic Keyword ]"), "Generic Keyword", "clean type");
  const s3 = f.parseRobotStructuredDoc("Name: Login As Training Provider Module: Login Type: [Module-Keyword] Arguments:    ${training_provider_credentials}");
  eq(s3.name, "Login As Training Provider", "structured name with module");
  eq(s3.module, "Login", "structured module");
  eq(s3.type, "Module-Keyword", "structured module type");
  const ov = f.parseRobotOverview("*** Keywords ***\nHealth Check Service Is Up By API\n    [Documentation]    Name: Health Check Service Is Up By API\n    ...    Type: [API-Action Keyword]\n    ...    Description: Composed health check built from single-action Calls\n    No Operation\n");
  ok(ov.keywords.length === 1 && ov.keywords[0].docType === "API-Action Keyword", "overview docType");
  ok(ov.keywords[0].docDescription.includes("Composed health"), "overview docDescription");
  const ov2 = f.parseRobotOverview("*** Keywords ***\nLogin As Training Provider\n    [Documentation]\n    ...    Name: Login As Training Provider\n    ...    Module: Login\n    ...    Type: [Module-Keyword]\n    No Operation\n");
  ok(ov2.keywords.length === 1 && ov2.keywords[0].docType === "Module-Keyword", "overview module type");
  eq(ov2.keywords[0].docModule, "Login", "overview docModule");
  eq(ov2.keywords[0].docName, "Login As Training Provider", "overview docName");
}

console.log(`datafmt-vectors: ${n} assertions, ${process.exitCode ? "FAILURES" : "all passing"}`);
