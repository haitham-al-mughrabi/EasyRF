// Location-aware default template for new files.
// Extracted from Tree.tsx so Tree.tsx only exports components (Fast Refresh).
export function suggestTemplate(dir: string): { template: string; ext: string } {
  const p = dir.replace(/\\/g, "/");
  if (p.includes("UI/Pages")) return { template: "page", ext: ".resource" };
  if (p.includes("UI/Modules")) return { template: "module", ext: ".resource" };
  if (p.includes("API/Calls")) return { template: "calls", ext: ".resource" };
  if (p.includes("API/Actions")) return { template: "actions", ext: ".resource" };
  if (p.includes("Keywords/DB")) return { template: "db-command", ext: ".resource" };
  if (p.includes("Locators")) return { template: "locators", ext: ".py" };
  if (p.includes("Variables") || p.includes("DataSources")) return { template: "constants", ext: ".py" };
  if (p.includes("/Tests")) return { template: "test", ext: ".robot" };
  return { template: "blank", ext: ".resource" };
}
