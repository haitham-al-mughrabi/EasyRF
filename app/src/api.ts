import { invoke } from "@tauri-apps/api/core";
import type { AiProvider } from "./settings";

export type TreeNode = { path: string; name: string; is_dir: boolean; children?: TreeNode[] };
export type ImportKind = "Resource" | "Library" | "Variables";
export type Diag = { message: string; line: number; fix?: string };
export type KwDef = { name: string; source: string; docType?: string; line: number; args: string[]; doc?: string };
export type VarDef = { name: string; source: string; line: number; value: string };
export type GraphCommit = { hash: string; parents: string[]; refs: string[]; author: string; date: string; message: string };
export type ChangedFile = { status: string; path: string; old_path?: string | null };
export type GitFileCommit = {
  hash: string;
  author: string;
  date: string;
  message: string;
  /** File's name at that commit (differs after a rename). */
  path?: string;
  /** Previous name, set only on the commit that renamed the file. */
  renamed_from?: string | null;
};

export type ReportTest = { name: string; status: string; elapsed_ms: number; message: string; tags: string[]; doc: string };
export type ReportSuite = { name: string; tests: ReportTest[]; suites: ReportSuite[] };
export type ReportTree = { root: ReportSuite; total_tests: number; truncated: boolean };
export type RunRecord = { ts: number; suites: string[]; vars: string[]; log_level: string; passed: number; failed: number; skipped: number; elapsed_secs: number; output_xml: string; code: number };
export type SuiteTests = { suite: string; file: string; tests: { name: string; line: number; tags: string[] }[]; missing: boolean; truncated: boolean };
export type RobotSuites = { files: string[]; truncated: boolean };
export type ProjectTag = { tag: string; count: number; files: { file: string; tests: string[] }[] };
export type DiskUsage = {
  totalBytes: number;
  fileCount: number;
  dirCount: number;
  byExt: Record<string, number>;
  largest: { path: string; size: number }[];
  truncated: boolean;
};
export type SystemStats = {
  cpu_count: number;
  cpuUsage: number;
  cpuPerCore: number[];
  memTotal: number;
  memUsed: number;
  memAvailable: number;
  swapTotal: number;
  swapUsed: number;
  uptime: number;
  os: string;
  osVersion?: string | null;
  appPid: number;
  appCpu: number;
  appMem: number;
  appVirtualMem: number;
};
export type ProcessInfo = {
  pid: number;
  ppid?: number | null;
  name: string;
  cmd: string;
  cpuUsage: number;
  memBytes: number;
  virtualMem: number;
  status: string;
  runTime: number;
  kind: string;
};
export type VarSet = { name: string; vars: string[] };
export type ExecVar = { name: string; token: string; default: string; line: number };
export type ExecSchema = { path: string; vars: ExecVar[] };
export type AiAnswer = { text: string; prompt_tokens: number; completion_tokens: number };
export type EnvPreset = {
  name: string;
  python: string;
  log_level: string;
  output_dir: string;
  suites: string[];
  tests: string[];
  include_tags: string[];
  exclude_tags: string[];
  parallel: number;
  vars: string[];
};
export type EasyrfConfig = {
  python: { path: string };
  run: { log_level: string; output_dir: string; env: string; variable_set: string; main_library: string };
  variable_sets: VarSet[];
  envs: EnvPreset[];
};
export type ProjectConfig = {
  easyrf: EasyrfConfig;
  easyrf_exists: boolean;
  robot_toml: { pythonpath: string[]; loglevel?: string; logtitle?: string; outputdir?: string; variables: string[] } | null;
  robot_toml_path?: string;
};

/** "Open in Robo-H" target resolved by the backend. */
export type OpenTarget = { root: string; file?: string | null };
export type IntegrationStatus = {
  platform: string;
  app_path: string;
  cli_path: string;
  cli_supported: boolean;
  cli_installed: boolean;
  cli_in_path: boolean;
  context_menu_supported: boolean;
  context_menu_builtin: boolean;
  context_menu_installed: boolean;
};

export type OpenedFile = {
  content: string;
  /** File size when the file is binary (non-UTF8): content is empty, show a placeholder. */
  binary?: number | null;
  diagnostics: Diag[];
  keywords: { name: string; docType?: string; line: number; args: string[]; doc: string }[];
  imports: { kind: ImportKind; path: string; line: number }[];
  tests: { name: string; line: number; tags: string[] }[];
};

export type FileInfo = {
  path: string;
  name: string;
  extension: string;
  is_dir: boolean;
  size: number;
  modified: number | null;
  created: number | null;
};

export type DirEntry = {
  name: string;
  path: string;
  is_dir: boolean;
  /** File size in bytes (0 for directories). */
  size: number;
  /** Seconds since the Unix epoch (null when the platform won't say). */
  modified: number | null;
  /** Direct child count for directories (0 for files). */
  child_count: number;
  /** Up to 6 direct subdirectory names, for directories. */
  subfolders: string[];
};

export const api = {
  listTree: (root: string) => invoke<TreeNode>("list_tree", { root }),
  listDir: (path: string) => invoke<DirEntry[]>("list_dir", { path }),
  readFile: (path: string) => invoke<string>("read_file", { path }),
  readFileBase64: (path: string) => invoke<string>("read_file_base64", { path }),
  fileInfo: (path: string) => invoke<FileInfo>("file_info", { path }),
  pathsExist: (paths: string[]) => invoke<boolean[]>("paths_exist", { paths }),
  openFileFull: (path: string, projectRoot?: string) => invoke<OpenedFile>("open_file_full", { path, projectRoot: projectRoot || null }),
  writeFile: (path: string, content: string) => invoke<void>("write_file", { path, content }),
  parseFile: (path: string) => invoke<{ keywords: { name: string; docType?: string; line: number; args: string[]; doc?: string }[]; imports: { kind: ImportKind; path: string; line: number }[] }>("parse_file", { path }),
  validateLayer: (file: string, projectRoot?: string) => invoke<Diag[]>("validate_layer", { file, projectRoot: projectRoot || null }),
  validateProject: (projectRoot: string) => invoke<{ file: string; diagnostics: Diag[] }[]>("validate_project", { projectRoot }),
  resolveImportFile: (importingFile: string, importPath: string, projectRoot?: string) => invoke<string | null>("resolve_import_file", { importingFile, importPath, projectRoot: projectRoot || null }),
  resolveImport: (source: string, hint?: string) =>
    invoke<{ kind: ImportKind; statement: string }>("resolve_import", { source, hint }),
  prepareInsert: (content: string, source: string, hint: string | undefined, lineText: string) =>
    invoke<{ statement: string; alreadyImported: boolean; content: string }>("prepare_insert", { content, source, hint, lineText }),
  scaffoldNewProject: (dest: string, template?: string, exclude?: string[]) => invoke<void>("scaffold_new_project", { dest, template, exclude: exclude ?? [] }),
  gitInit: (projectRoot: string, remote?: string, author?: string, email?: string, branch?: string) => invoke<string>("git_init", { projectRoot, remote, author, email, branch }),
  gitStatus: (projectRoot: string) => invoke<{ branch: string; ahead: number; behind: number; staged: { path: string; code: string }[]; unstaged: { path: string; code: string }[]; untracked: string[]; clean: boolean }>("git_status", { projectRoot }),
  gitLog: (projectRoot: string, cap?: number) => invoke<{ hash: string; author: string; date: string; message: string }[]>("git_log", { projectRoot, cap: cap ?? null }),
  gitGraph: (projectRoot: string, cap?: number) => invoke<GraphCommit[]>("git_graph", { projectRoot, cap: cap ?? null }),
  gitCommitFiles: (projectRoot: string, hash: string) => invoke<ChangedFile[]>("git_commit_files", { projectRoot, hash }),
  gitStage: (projectRoot: string, paths: string[]) => invoke<string>("git_stage", { projectRoot, paths }),
  gitUnstage: (projectRoot: string, paths: string[]) => invoke<string>("git_unstage", { projectRoot, paths }),
  gitCommit: (projectRoot: string, message: string, author?: string, email?: string) => invoke<string>("git_commit", { projectRoot, message, author: author?.trim() ? author.trim() : null, email: email?.trim() ? email.trim() : null }),
  gitPush: (projectRoot: string) => invoke<string>("git_push", { projectRoot }),
  gitPull: (projectRoot: string) => invoke<string>("git_pull", { projectRoot }),
  gitBranches: (projectRoot: string) => invoke<{ name: string; current: boolean }[]>("git_branches", { projectRoot }),
  gitDeleteBranch: (projectRoot: string, name: string) => invoke<string>("git_delete_branch", { projectRoot, name }),
  gitCheckout: (projectRoot: string, branch: string, create: boolean) => invoke<string>("git_checkout", { projectRoot, branch, create }),
  gitDiff: (projectRoot: string, path?: string, staged?: boolean) => invoke<string>("git_diff", { projectRoot, path: path ?? null, staged: staged ?? false }),
  gitDiscard: (projectRoot: string, paths: string[]) => invoke<string>("git_discard", { projectRoot, paths }),
  gitStashList: (projectRoot: string) => invoke<{ index: number; message: string }[]>("git_stash_list", { projectRoot }),
  gitStashPush: (projectRoot: string, message?: string) => invoke<string>("git_stash_push", { projectRoot, message: message ?? null }),
  gitStashApply: (projectRoot: string, index?: number) => invoke<string>("git_stash_apply", { projectRoot, index: index ?? null }),
  gitPushTags: (projectRoot: string) => invoke<string>("git_push_tags", { projectRoot }),
  gitStashPop: (projectRoot: string) => invoke<string>("git_stash_pop", { projectRoot }),
  gitStashDrop: (projectRoot: string, index?: number) => invoke<string>("git_stash_drop", { projectRoot, index: index ?? null }),
  gitAmend: (projectRoot: string, message?: string) => invoke<string>("git_amend", { projectRoot, message: message ?? null }),
  gitUncommit: (projectRoot: string) => invoke<string>("git_uncommit", { projectRoot }),
  gitRevert: (projectRoot: string, hash: string) => invoke<string>("git_revert", { projectRoot, hash }),
  gitTags: (projectRoot: string) => invoke<{ name: string; date: string }[]>("git_tags", { projectRoot }),
  gitCreateTag: (projectRoot: string, name: string, message?: string) => invoke<string>("git_create_tag", { projectRoot, name, message: message ?? null }),
  gitFetch: (projectRoot: string) => invoke<string>("git_fetch", { projectRoot }),
  gitPushUpstream: (projectRoot: string) => invoke<string>("git_push_upstream", { projectRoot }),
  gitShow: (projectRoot: string, hash: string) => invoke<string>("git_show", { projectRoot, hash }),
  gitFileLog: (projectRoot: string, relPath: string, cap?: number) => invoke<GitFileCommit[]>("git_file_log", { projectRoot, relPath, cap: cap ?? null }),
  /** Text of the file at one commit (refuses binary blobs). */
  gitFileContent: (projectRoot: string, relPath: string, hash: string) => invoke<string>("git_file_content", { projectRoot, relPath, hash }),
  /** Patch of one commit scoped to the file's lineage (rename-aware). */
  gitFileDiff: (projectRoot: string, relPath: string, hash: string) => invoke<string>("git_file_diff", { projectRoot, relPath, hash }),
  /** Restore the worktree file to one commit (unstaged, byte-exact). */
  gitFileRestore: (projectRoot: string, relPath: string, hash: string) => invoke<string>("git_file_restore", { projectRoot, relPath, hash }),
  /** Write one committed version to a new worktree path (byte-exact). */
  gitFileSaveAs: (projectRoot: string, relPath: string, hash: string, destRel: string) => invoke<string>("git_file_save_as", { projectRoot, relPath, hash, destRel }),
  scanTodos: (projectRoot: string, cap?: number) => invoke<{ file: string; line: number; kind: string; text: string }[]>("scan_todos", { projectRoot, cap: cap ?? null }),
  detectPython: () => invoke<{ python: string; robot: boolean }>("detect_python"),
  runTests: (projectRoot: string, suites: string[], extraVars: string[], logLevel: string, python: string, outputDir: string, tests: string[], tagsInclude: string[], tagsExclude: string[], dryRun: boolean, parallel: number) =>
    invoke<string>("run_tests", { projectRoot, suites, extraVars, logLevel, python, outputDir, tests, tagsInclude, tagsExclude, dryRun, parallel }),
  runTestsLive: (projectRoot: string, suites: string[], extraVars: string[], logLevel: string, python: string, outputDir: string, tests: string[], tagsInclude: string[], tagsExclude: string[], dryRun: boolean, parallel: number, runId: string) =>
    invoke<string>("run_tests_live", { projectRoot, suites, extraVars, logLevel, python, outputDir, tests, tagsInclude, tagsExclude, dryRun, parallel, runId }),
  searchReplace: (projectRoot: string, query: string, replacement: string, caseSensitive: boolean, wholeWord: boolean, dryRun: boolean) =>
    invoke<{ file: string; line: number; before: string; after: string }[]>("search_replace", { projectRoot, query, replacement, caseSensitive, wholeWord, dryRun }),
  aiAsk: (provider: string, endpoint: string, model: string, key: string, system: string, prompt: string, opts?: { temperature?: number; maxTokens?: number; requestId?: string }) =>
    invoke<AiAnswer>("ai_ask", {
      provider, endpoint, model, key, system, prompt,
      temperature: opts?.temperature ?? null,
      maxTokens: opts?.maxTokens ?? null,
      requestId: opts?.requestId ?? null,
    }).then((r) => (typeof r === "string" ? r : r.text)),
  aiAskDetailed: (provider: string, endpoint: string, model: string, key: string, system: string, prompt: string, opts?: { temperature?: number; maxTokens?: number; requestId?: string }) =>
    invoke<AiAnswer>("ai_ask", {
      provider, endpoint, model, key, system, prompt,
      temperature: opts?.temperature ?? null,
      maxTokens: opts?.maxTokens ?? null,
      requestId: opts?.requestId ?? null,
    }),
  aiAskStream: (provider: string, endpoint: string, model: string, key: string, system: string, prompt: string, streamId: string, opts?: { temperature?: number; maxTokens?: number }) =>
    invoke<AiAnswer>("ai_ask_stream", {
      provider, endpoint, model, key, system, prompt,
      streamId,
      temperature: opts?.temperature ?? null,
      maxTokens: opts?.maxTokens ?? null,
    }).then((r) => (typeof r === "string" ? r : r.text)),
  aiAskStreamDetailed: (provider: string, endpoint: string, model: string, key: string, system: string, prompt: string, streamId: string, opts?: { temperature?: number; maxTokens?: number }) =>
    invoke<AiAnswer>("ai_ask_stream", {
      provider, endpoint, model, key, system, prompt,
      streamId,
      temperature: opts?.temperature ?? null,
      maxTokens: opts?.maxTokens ?? null,
    }),
  aiStop: (streamId: string) => invoke<string>("ai_stop", { streamId }),
  aiModels: (provider: string, endpoint: string) => invoke<string[]>("ai_models", { provider, endpoint }),
  aiTest: (provider: string, endpoint: string, model: string, key: string) =>
    invoke<string>("ai_test", { provider, endpoint, model, key }),
  stopRun: () => invoke<string>("stop_run"),
  openNewWindow: (path?: string) => invoke<string>("open_new_window", { path: path ?? null }),
  takeInitialRoot: () => invoke<string | null>("take_initial_root"),
  takeLaunchTargets: () => invoke<OpenTarget[]>("take_launch_targets"),
  resolveOpenTarget: (path: string) => invoke<OpenTarget>("resolve_open_target", { path }),
  integrationStatus: () => invoke<IntegrationStatus>("integration_status"),
  integrationInstallCli: () => invoke<IntegrationStatus>("integration_install_cli"),
  integrationUninstallCli: () => invoke<IntegrationStatus>("integration_uninstall_cli"),
  integrationInstallContextMenu: () => invoke<IntegrationStatus>("integration_install_context_menu"),
  integrationUninstallContextMenu: () => invoke<IntegrationStatus>("integration_uninstall_context_menu"),
  keywordTemplate: (layer: string, name: string) =>
    invoke<string>("keyword_template", { layer, name }),
  indexWorkspace: (projectRoot: string) =>
    invoke<{ keywords: KwDef[]; variables: VarDef[] }>("index_workspace", { projectRoot }),
  listResults: (projectRoot: string) => invoke<string[]>("list_results", { projectRoot }),
  reportTree: (outputXml: string) => invoke<ReportTree>("report_tree", { outputXml, cap: null }),
  listRuns: (projectRoot: string) => invoke<RunRecord[]>("list_runs", { projectRoot }),
  resultsSummary: (outputXml: string) =>
    invoke<{ passed: number; failed: number; skipped: number; suites: { name: string; passed: number; failed: number }[] }>("results_summary", { outputXml }),
  searchText: (projectRoot: string, query: string) =>
    invoke<{ file: string; line: number; preview: string }[]>("search_text", { projectRoot, query }),
  findUsages: (projectRoot: string, name: string) =>
    invoke<{ file: string; line: number; preview: string }[]>("find_usages", { projectRoot, name }),
  findUnused: (projectRoot: string) =>
    invoke<{ kind: string; name: string; source: string; line: number; occurrences: number }[]>("find_unused", { projectRoot }),
  updateImports: (projectRoot: string, oldPath: string, newPath: string) =>
    invoke<{ file: string; replacements: number }[]>("update_imports", { projectRoot, oldPath, newPath }),
  addVariable: (path: string, name: string, value: string) => invoke<void>("add_variable", { path, name, value }),
  failedTests: (outputXml: string) => invoke<string[]>("failed_tests", { outputXml, cap: null }),
  removeBlock: (path: string, kind: string, name: string) => invoke<boolean>("remove_block", { path, kind, name }),
  renameKeyword: (projectRoot: string, oldName: string, newName: string, dryRun?: boolean) =>
    invoke<{ file: string; replacements: number }[]>("rename_keyword", { projectRoot, old: oldName, new: newName, dryRun: dryRun ?? false }),
  renameVariable: (projectRoot: string, oldName: string, newName: string, dryRun?: boolean) =>
    invoke<{ file: string; replacements: number }[]>("rename_variable", { projectRoot, old: oldName, new: newName, dryRun: dryRun ?? false }),
  organizeImports: (projectRoot: string, path: string) =>
    invoke<{ kept: string[]; removed: string[] }>("organize_imports", { projectRoot, path }),
  projectStats: (projectRoot: string) =>
    invoke<{ files: Record<string, number>; keywords_by_layer: Record<string, number>; variables: number; violation_total: number; violations: { file: string; message: string; line: number }[] }>("project_stats", { projectRoot }),
  projectTags: (projectRoot: string) =>
    invoke<{ tag: string; count: number; files: { file: string; tests: string[] }[] }[]>("project_tags", { projectRoot }),
  projectImports: (projectRoot: string) =>
    invoke<{ file: string; imports: { kind: string; path: string; line: number; broken: boolean }[] }[]>("project_imports", { projectRoot }),
  projectDocs: (projectRoot: string) =>
    invoke<{ keywords_total: number; keywords_missing: { kind: string; name: string; file: string; line: number }[]; tests_total: number; tests_missing: { kind: string; name: string; file: string; line: number }[] }>("project_docs", { projectRoot }),
  projectDuplicates: (projectRoot: string) =>
    invoke<{ kind: string; name: string; defs: { file: string; line: number }[] }[]>("project_duplicates", { projectRoot }),
  tidyRobot: (content: string) =>
    invoke<{ formatted: string; changed: number }>("tidy_robot", { content }),
  robotidyFormat: (content: string, python?: string) =>
    invoke<string>("robotidy_format", { content, python: python ?? null }),
  robocopLint: (projectRoot: string, target?: string, python?: string) =>
    invoke<string>("robocop_lint", { projectRoot, target: target ?? null, python: python ?? null }),
  toolVersions: (python?: string) =>
    invoke<{ robot: string | null; robocop: string | null; robotidy: string | null; pabot: string | null }>("tool_versions", { python: python ?? null }),
  libKeywords: (python: string | undefined, library: string) =>
    invoke<{ name: string; version: string; doc: string; keywords: { name: string; args: string[]; doc: string }[] }>("lib_keywords", { python: python ?? null, library }),
  createDir: (path: string) => invoke<void>("create_dir", { path }),
  createFile: (path: string, template?: string | null, content?: string | null) =>
    invoke<void>("create_file", { path, template: template ?? null, content: content ?? null }),
  generateSizedFile: (path: string, sizeBytes: number, fill?: string | null, overwrite?: boolean | null, magicHeader?: boolean | null, pattern?: string | null, embedText?: string | null) =>
    invoke<{ path: string; sizeBytes: number }>("generate_sized_file", { path, sizeBytes, fill: fill ?? null, overwrite: overwrite ?? null, magicHeader: magicHeader ?? null, pattern: pattern ?? null, embedText: embedText ?? null }),
  createStubFile: (path: string) => invoke<string>("create_stub_file", { path }),
  renamePath: (old: string, next: string) => invoke<void>("rename_path", { old, new: next }),
  movePath: (src: string, destDir: string) => invoke<string>("move_path", { src, destDir }),
  deletePath: (path: string) => invoke<void>("delete_path", { path }),
  listPythons: (projectRoot: string) => invoke<{ path: string; version: string; source: string }[]>("list_pythons", { projectRoot }),
  createVenv: (projectRoot: string, python: string, name?: string) => invoke<string>("create_venv", { projectRoot, python, name: name ?? null }),
  pipInstall: (python: string, packages: string[]) => invoke<string>("pip_install", { python, packages }),
  robotVersion: (python: string) => invoke<string>("robot_version", { python }),
  rfbrowserInit: (python: string) => invoke<string>("rfbrowser_init", { python }),
  readProjectConfig: (projectRoot: string) => invoke<ProjectConfig>("read_project_config", { projectRoot }),
  writeEasyrfConfig: (projectRoot: string, config: EasyrfConfig) => invoke<void>("write_easyrf_config", { projectRoot, config }),
  executionSchema: (projectRoot: string) => invoke<ExecSchema>("execution_schema", { projectRoot }),
  runShell: (projectRoot: string, command: string) => invoke<{ code: number; output: string }>("run_shell", { projectRoot, command }),
  runShellTracked: (projectRoot: string, command: string, runId: string) => invoke<{ code: number; output: string }>("run_shell_tracked", { projectRoot, command, runId }),
  stopShell: (runId: string) => invoke<string>("stop_shell", { runId }),
  openPath: (path: string) => invoke<string>("open_path", { path }),
  makeExecutable: (path: string) => invoke<string>("make_executable", { path }),
  downloadAudio: (url: string) => invoke<string>("download_audio", { url }),
  revealInManager: (path: string) => invoke<string>("reveal_in_manager", { path }),
  keywordBlock: (layer: string, name: string, doc: string, args: string, steps: { keyword: string; args: string }[], returns: string) =>
    invoke<string>("keyword_block", { layer, name, doc, args, steps, returns }),
  getKeywordBlock: (path: string, name: string) => invoke<string | null>("get_keyword_block", { path, name }),
  upsertKeywordInFile: (path: string, target: string | null, block: string) =>
    invoke<void>("upsert_keyword_in_file", { path, target, block }),
  importsForBody: (projectRoot: string, targetFile: string, body: string) =>
    invoke<string[]>("imports_for_body", { projectRoot, targetFile, body }),
  applyImportStatements: (targetFile: string, statements: string[]) =>
    invoke<string[]>("apply_import_statements", { targetFile, statements }),
  testBlock: (layer: string, name: string, doc: string, tags: string[], timeout: string, setup: string, steps: { keyword: string; args: string }[], teardown: string) =>
    invoke<string>("test_block", { layer, name, doc, tags, timeout, setup, steps, teardown }),
  getTestBlock: (path: string, name: string) => invoke<string | null>("get_test_block", { path, name }),
  upsertTestInFile: (path: string, target: string | null, block: string) =>
    invoke<void>("upsert_test_in_file", { path, target, block }),
  listTests: (path: string) => invoke<{ name: string; line: number; tags: string[] }[]>("list_tests", { path }),
  listSuiteTests: (projectRoot: string, suites: string[]) => invoke<SuiteTests[]>("list_suite_tests", { projectRoot, suites }),
  listRobotSuites: (projectRoot: string) => invoke<RobotSuites>("list_robot_suites", { projectRoot }),
  upsertLocator: (path: string, name: string, selector: string, params?: string | null) =>
    invoke<void>("upsert_locator_in_file", { path, name, selector, params: params ?? null }),
  getLocator: (path: string, name: string) =>
    invoke<{ selector: string; params: string[] } | null>("get_locator", { path, name }),
  removeLocator: (path: string, name: string) => invoke<boolean>("remove_locator", { path, name }),
  bridgeStart: (port?: number) => invoke<number>("bridge_start", { port: port ?? null }),
  bridgeStatus: () => invoke<{ running: boolean; port: number; clients: { id: string; browser: string; extension_version: string; url: string; title: string; tabs: { tab_id?: number | null; url: string; title: string }[]; connected_at: number; last_seen: number; active_tab?: number | null; instance_id?: string }[] }>("bridge_status"),
  bridgeStop: () => invoke<string>("bridge_stop"),
  bridgeRequest: (clientId: string, action: string, payload?: any, tabId?: number | null, timeoutMs?: number) =>
    invoke<any>("bridge_request", { clientId, action, payload: payload ?? null, tabId: tabId ?? null, timeoutMs: timeoutMs ?? null }),
  projectDiskUsage: (projectRoot: string) => invoke<DiskUsage>("project_disk_usage", { projectRoot }),
  systemStats: () => invoke<SystemStats>("system_stats"),
  processSnapshot: () => invoke<ProcessInfo[]>("process_snapshot"),
};

// Re-export settings provider type for convenience.
export type { AiProvider };
