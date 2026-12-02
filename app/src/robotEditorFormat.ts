// External formatter (robotidy / robocop) with builtin fallback.
// Tries backend tidy first, then runShell for external tools on saved file.
import { api } from "./api";
import { formatRobotText } from "./robotEditorFeatures";

export type FormatterBackend = "builtin" | "robotidy" | "robocop";

export async function formatWithBackend(
  content: string,
  file: string,
  backend: FormatterBackend,
  python?: string,
): Promise<{ text: string | null; changed: boolean; note?: string }> {
  try {
    if (backend === "builtin" || !file) {
      const t = formatRobotText(content);
      return { text: t, changed: t != null };
    }
    // External tools operate on files on disk. Only attempt when the file
    // exists on disk (best effort) — otherwise fall back to builtin.
    try {
      const py = python || "python3";
      const cmd = backend === "robotidy" ? `${py} -m robotidy --version` : `${py} -m robocop --version`;
      const root = file.split("/").slice(0, -1).join("/") || "/";
      const chk = await api.runShell(root, cmd);
      if (chk.code !== 0) {
        const t = formatRobotText(content);
        return { text: t, changed: t != null, note: `${backend} not available, used builtin` };
      }
      // Run formatter on the saved file, then re-read.
      // Caller saves first; we format the file in place.
      const fmtCmd = backend === "robotidy" ? `${py} -m robotidy "${file}"` : `${py} -m robocop format "${file}"`;
      const res = await api.runShell(root, fmtCmd);
      if (res.code !== 0) {
        const t = formatRobotText(content);
        return { text: t, changed: t != null, note: `${backend} failed, used builtin` };
      }
      const next = await api.readFile(file);
      if (next && next !== content) return { text: next, changed: true };
      return { text: null, changed: false };
    } catch {
      const t = formatRobotText(content);
      return { text: t, changed: t != null, note: "external formatter unavailable, used builtin" };
    }
  } catch {
    return { text: null, changed: false };
  }
}

export async function tidyViaBackend(content: string): Promise<string | null> {
  try {
    const r = await api.tidyRobot(content);
    if (r?.formatted && r.formatted !== content) return r.formatted;
    return null;
  } catch {
    return formatRobotText(content);
  }
}
