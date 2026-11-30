// Env presets: named run configurations that control the run completely.
// Each env owns python, log level, output dir, suites, tests, tags,
// parallel workers and variables. The Runner derives everything from the
// active env; ad-hoc fields in the Runner are temporary overrides.
import type { EasyrfConfig, EnvPreset } from "./api";

export function blankEnv(name: string): EnvPreset {
  return {
    name,
    python: "",
    log_level: "",
    output_dir: "",
    suites: ["Tests"],
    tests: [],
    include_tags: [],
    exclude_tags: [],
    parallel: 0,
    vars: [],
  };
}

function cleanList(v: unknown): string[] {
  return Array.isArray(v)
    ? (v as unknown[]).filter((x): x is string => typeof x === "string").map((s) => s.trim()).filter(Boolean)
    : [];
}

/** Normalize a raw preset from the backend (blanks stay blank). */
export function sanitizeEnv(raw: unknown, fallbackName: string): EnvPreset {
  const r = (raw ?? {}) as Partial<EnvPreset>;
  const name = typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 40) : fallbackName;
  const suites = cleanList(r.suites);
  return {
    name,
    python: typeof r.python === "string" ? r.python.trim() : "",
    log_level: typeof r.log_level === "string" ? r.log_level.trim().toUpperCase() : "",
    output_dir: typeof r.output_dir === "string" ? r.output_dir.trim() : "",
    suites: suites.length ? suites.slice(0, 50) : ["Tests"],
    tests: cleanList(r.tests).slice(0, 100),
    include_tags: cleanList(r.include_tags).slice(0, 50),
    exclude_tags: cleanList(r.exclude_tags).slice(0, 50),
    parallel: typeof r.parallel === "number" && Number.isFinite(r.parallel) ? Math.min(32, Math.max(0, Math.round(r.parallel))) : 0,
    vars: cleanList(r.vars).slice(0, 200),
  };
}

/** Active env preset with blanks filled from global run + legacy sets. */
export function getActiveEnv(config: EasyrfConfig | null | undefined): EnvPreset {
  const fb = blankEnv("local");
  if (!config) return fb;
  const list = Array.isArray((config as any).envs) ? (config.envs as EnvPreset[]) : [];
  const activeName = config.run?.env?.trim() || "local";
  const found = list.find((e) => e?.name === activeName);
  const base = found ? sanitizeEnv(found, activeName) : sanitizeEnv(blankEnv(activeName), activeName);
  // Legacy fallback: vars from the matching variable_set when preset has none.
  if (!base.vars.length) {
    const sets = Array.isArray(config.variable_sets) ? config.variable_sets : [];
    const match =
      sets.find((s) => s.name === base.name) ??
      sets.find((s) => s.name === config.run?.variable_set) ??
      sets[0];
    if (match) base.vars = [...match.vars];
  }
  if (!base.log_level) base.log_level = config.run?.log_level || "INFO";
  if (!base.output_dir) base.output_dir = config.run?.output_dir || "Results/Reports";
  return base;
}

/** All envs normalized (legacy configs synthesize from variable_sets). */
export function getAllEnvs(config: EasyrfConfig): EnvPreset[] {
  const list = Array.isArray((config as any).envs) ? (config.envs as EnvPreset[]) : [];
  if (list.length) return list.map((e, i) => sanitizeEnv(e, e?.name || `env-${i + 1}`));
  const sets = Array.isArray(config.variable_sets) ? config.variable_sets : [];
  if (!sets.length) return [getActiveEnv(config)];
  return sets.map((s) =>
    sanitizeEnv(
      {
        ...blankEnv(s.name),
        log_level: config.run?.log_level || "INFO",
        output_dir: config.run?.output_dir || "Results/Reports",
        vars: s.vars,
      },
      s.name
    )
  );
}

export function effectivePython(config: EasyrfConfig | null | undefined, active?: EnvPreset, settingsPython?: string): string {
  const a = active ?? getActiveEnv(config);
  return (a.python || config?.python.path || settingsPython || "").trim();
}

export function effectiveLogLevel(config: EasyrfConfig | null | undefined, active?: EnvPreset, fallback = "INFO"): string {
  const a = active ?? getActiveEnv(config);
  return (a.log_level || config?.run.log_level || fallback).toUpperCase();
}

export function effectiveOutputDir(config: EasyrfConfig | null | undefined, active?: EnvPreset, fallback = "Results/Reports"): string {
  const a = active ?? getActiveEnv(config);
  return a.output_dir || config?.run.output_dir || fallback;
}

/** Effective --variable list: DEVELOPMENT_ENVIRONMENT + preset vars + adhoc (last wins). */
export function mergeVars(env: string, setVars: string[]): string[] {
  const base = [`DEVELOPMENT_ENVIRONMENT:${env}`, "EXECUTION_ENV:local"];
  const seen = new Map<string, string>();
  for (const v of [...base, ...setVars]) {
    const key = v.split(":")[0].trim();
    if (key) seen.set(key, v);
  }
  return [...seen.values()];
}

export function effectiveVars(active: EnvPreset, adhoc: string[] = []): string[] {
  return mergeVars(active.name, [...active.vars, ...adhoc]);
}

/** One-line human summary for pills and tooltips. */
export function envSummary(e: EnvPreset): string {
  const bits: string[] = [];
  bits.push(`${e.suites.length} suite${e.suites.length === 1 ? "" : "s"}`);
  if (e.tests.length) bits.push(`${e.tests.length} test filter${e.tests.length === 1 ? "" : "s"}`);
  const tags = e.include_tags.length + e.exclude_tags.length;
  if (tags) bits.push(`${tags} tag${tags === 1 ? "" : "s"}`);
  if (e.parallel > 1) bits.push(`×${e.parallel}`);
  bits.push(`${e.vars.length} var${e.vars.length === 1 ? "" : "s"}`);
  return bits.join(" · ");
}
