/** True when running inside the Tauri webview (works even if build-time env vars were not injected). */
export function isTauriApp(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
