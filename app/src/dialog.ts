/** Native-dialog helpers. Tauri webviews block window.confirm/alert/prompt,
 *  which is why several actions silently did nothing. These use the Tauri
 *  dialog plugin on desktop and fall back to window.* in the browser. */
export async function confirmNative(message: string, title?: string): Promise<boolean> {
  try {
    const mod: any = await import("@tauri-apps/plugin-dialog").catch(() => null);
    if (mod?.confirm) return await mod.confirm(message, { title: title ?? "EasyRF" });
  } catch { /* fall through */ }
  try {
    return window.confirm(message);
  } catch {
    return false;
  }
}

export async function alertNative(message: string, title?: string): Promise<void> {
  try {
    const mod: any = await import("@tauri-apps/plugin-dialog").catch(() => null);
    if (mod?.message) {
      await mod.message(message, { title: title ?? "EasyRF" });
      return;
    }
  } catch { /* fall through */ }
  try { window.alert(message); } catch { /* ignore */ }
}

export async function copyFallback(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    await alertNative(text);
    return false;
  }
}
