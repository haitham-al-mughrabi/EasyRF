import { useCallback, useEffect, useRef, useState } from "react";
import { checkForUpdate, updateErrorMessage, updaterRuntimeAvailable, type AvailableUpdate, type UpdateProgress } from "./updater";

export type UpdaterPhase = "idle" | "checking" | "available" | "up-to-date" | "downloading" | "installing" | "error";

export type AppUpdater = {
  phase: UpdaterPhase;
  update: AvailableUpdate | null;
  progress: UpdateProgress | null;
  error: string | null;
  lastCheckedAt: number | null;
  /** Run a manual check (shows checking/up-to-date/error in the Updates tab). */
  check: () => Promise<void>;
  /** Download + install the available update and relaunch. */
  install: () => Promise<void>;
  /** Dismiss the available update or an install error. */
  dismiss: () => void;
};

export function useUpdater(autoCheck: boolean, enabled = true): AppUpdater {
  const [phase, setPhase] = useState<UpdaterPhase>("idle");
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const busyRef = useRef(false);
  const autoCheckedRef = useRef(false);
  const aliveRef = useRef(true);
  const updateRef = useRef<AvailableUpdate | null>(null);
  updateRef.current = update;

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const runCheck = useCallback(async (silent: boolean) => {
    if (busyRef.current) return;
    busyRef.current = true;
    if (!silent) {
      setPhase("checking");
      setError(null);
    }
    try {
      const next = await checkForUpdate();
      if (!aliveRef.current) {
        if (next) void next.dismiss();
        return;
      }
      setLastCheckedAt(Date.now());
      if (next) {
        setUpdate(next);
        setError(null);
        setProgress(null);
        setPhase("available");
      } else {
        setUpdate(null);
        setError(null);
        setPhase("up-to-date");
      }
    } catch (e) {
      if (!aliveRef.current) return;
      setLastCheckedAt(Date.now());
      if (silent) {
        // Startup/offline checks stay quiet; the app keeps working normally.
        setPhase("idle");
      } else {
        setError(updateErrorMessage(e));
        setPhase("error");
      }
    } finally {
      busyRef.current = false;
    }
  }, []);

  const check = useCallback(async () => {
    await runCheck(false);
  }, [runCheck]);

  useEffect(() => {
    if (!enabled || !autoCheck || autoCheckedRef.current) return;
    if (!updaterRuntimeAvailable()) {
      autoCheckedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      if (autoCheckedRef.current) return;
      autoCheckedRef.current = true;
      void runCheck(true);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [enabled, autoCheck, runCheck]);

  const install = useCallback(async () => {
    const cur = updateRef.current;
    if (!cur || busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setProgress({ downloaded: 0, percent: 0 });
    setPhase("downloading");
    try {
      await cur.install((p) => {
        if (!aliveRef.current) return;
        setProgress(p);
        if (p.percent === 100) setPhase("installing");
      });
      if (aliveRef.current) {
        // Relaunch normally replaces this process; if it returned/failed,
        // tell the user to restart manually rather than pretending nothing happened.
        setUpdate(null);
        setError("Update installed — restart Robo-H to finish.");
        setPhase("error");
      }
    } catch (e) {
      if (!aliveRef.current) return;
      setError(updateErrorMessage(e));
      setPhase("error");
    } finally {
      busyRef.current = false;
    }
  }, []);

  const dismiss = useCallback(() => {
    const cur = updateRef.current;
    if (cur) void cur.dismiss();
    setUpdate(null);
    setProgress(null);
    setError(null);
    setPhase("idle");
  }, []);

  return { phase, update, progress, error, lastCheckedAt, check, install, dismiss };
}
