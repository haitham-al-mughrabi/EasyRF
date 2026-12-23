// Desktop auto-update bridge (Tauri updater + process plugins).
// The plugin validates and installs signed bundles from the configured
// endpoint (GitHub Releases latest.json); the first installed release that
// includes this module is the only one users ever install manually.

export type UpdateProgress = {
  downloaded: number;
  total?: number;
  percent?: number;
};

export type AvailableUpdate = {
  version: string;
  currentVersion: string;
  date?: string;
  body?: string;
  /** Download + install the update, then relaunch (Windows exits itself). */
  install: (onProgress?: (p: UpdateProgress) => void) => Promise<void>;
  /** Release the backend resource when the user chooses "Later". */
  dismiss: () => Promise<void>;
};

/** True only inside the desktop (Tauri) runtime, not the Vite browser preview. */
export function updaterRuntimeAvailable(): boolean {
  try {
    return typeof window !== "undefined" && Boolean((window as any).__TAURI_INTERNALS__ ?? (window as any).__TAURI__);
  } catch {
    return false;
  }
}

/** Human-readable message from a Tauri invoke/update error. */
export function updateErrorMessage(err: unknown): string {
  const raw =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err
        ? String((err as { message?: unknown }).message ?? "")
        : String(err ?? "");
  const clean = raw.replace(/^(Error|Internal error|Command failed)\s*:\s*/i, "").trim();
  if (!clean) return "Couldn't check for updates.";
  if (/fetch|network|dns|connect|timed? ?out|offline/i.test(clean)) {
    return `Could not reach the update server (${clean.slice(0, 140)})`;
  }
  return clean.slice(0, 220);
}

/**
 * Ask the configured endpoint for a newer version.
 * Returns `null` when the app is already up to date.
 */
export async function checkForUpdate(): Promise<AvailableUpdate | null> {
  if (!updaterRuntimeAvailable()) {
    throw new Error("Updates are only available in the installed Robo-H desktop app.");
  }
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = await check({ timeout: 15000 });
  if (!update) return null;
  return {
    version: update.version,
    currentVersion: update.currentVersion,
    date: update.date,
    body: update.body,
    install: async (onProgress) => {
      let downloaded = 0;
      let total: number | undefined;
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength;
          onProgress?.({ downloaded: 0, total, percent: 0 });
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          onProgress?.({
            downloaded,
            total,
            percent: total && total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : undefined,
          });
        } else if (event.event === "Finished") {
          onProgress?.({ downloaded, total: total ?? downloaded, percent: 100 });
        }
      });
      // On Windows the installer exits the app automatically; macOS/Linux need
      // the explicit relaunch to run the newly installed bundle.
      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    },
    dismiss: async () => {
      try {
        await update.close();
      } catch {
        /* resource may already be released */
      }
    },
  };
}
