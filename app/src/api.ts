import { invoke } from "@tauri-apps/api/core";

export type TreeNode = { path: string; name: string; is_dir: boolean; children?: TreeNode[] };
export type ImportKind = "Resource" | "Library" | "Variables";
export type AiProvider = "openai" | "anthropic" | "ollama" | "custom";

export const api = {
  listTree: (root: string) => invoke<TreeNode>("list_tree", { root }),
  readFile: (path: string) => invoke<string>("read_file", { path }),
  writeFile: (path: string, content: string) => invoke<void>("write_file", { path, content }),
  parseFile: (path: string) => invoke<{ keywords: { name: string; docType?: string }[]; imports: { kind: ImportKind; path: string }[] }>("parse_file", { path }),
  validateLayer: (file: string) => invoke<string[]>("validate_layer", { file }),
  resolveImport: (source: string, hint?: string) =>
    invoke<{ kind: ImportKind; statement: string }>("resolve_import", { source, hint }),
  applyImport: (targetFile: string, source: string, hint?: string) =>
    invoke<string>("apply_import", { targetFile, source, hint }),
  scaffoldNewProject: (dest: string) => invoke<void>("scaffold_new_project", { dest }),
  detectPython: () => invoke<{ python: string; robot: boolean }>("detect_python"),
  runTests: (projectRoot: string, suites: string[], extraVars: string[]) =>
    invoke<string>("run_tests", { projectRoot, suites, extraVars }),
  keywordTemplate: (layer: string, name: string) =>
    invoke<string>("keyword_template", { layer, name }),
  indexWorkspace: (projectRoot: string) =>
    invoke<{ keywords: { name: string; source: string; docType?: string }[]; variables: { name: string; source: string }[] }>("index_workspace", { projectRoot }),
  listResults: (projectRoot: string) => invoke<string[]>("list_results", { projectRoot }),
  resultsSummary: (outputXml: string) =>
    invoke<{ passed: number; failed: number; skipped: number; suites: { name: string; passed: number; failed: number }[] }>("results_summary", { outputXml }),
  createDir: (path: string) => invoke<void>("create_dir", { path }),
  createFile: (path: string, template?: string) => invoke<void>("create_file", { path, template }),
  renamePath: (old: string, next: string) => invoke<void>("rename_path", { old, new: next }),
  movePath: (src: string, destDir: string) => invoke<string>("move_path", { src, destDir }),
  deletePath: (path: string) => invoke<void>("delete_path", { path }),
};
