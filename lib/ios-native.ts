/**
 * Native iOS / Capacitor runtime helpers for Facts&Maps.
 * Safe to call in both standard web browsers and native iOS WKWebView builds.
 */

export const DEFAULT_PRODUCTION_API_BASE = "https://factsandmaps.vercel.app";

/**
 * Returns true when running inside the packaged native iOS / Android Capacitor shell.
 */
export function isCapacitorNativeRuntime(): boolean {
  if (typeof window === "undefined") return false;
  const protocol = window.location?.protocol ?? "";
  if (protocol === "capacitor:" || protocol === "ionic:" || protocol === "file:") {
    return true;
  }
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  try {
    return Boolean(win.Capacitor?.isNativePlatform?.());
  } catch {
    return false;
  }
}

/**
 * Resolves the API base URL:
 * - If NEXT_PUBLIC_API_BASE_URL is set at build time (e.g. iOS static bundle), use it.
 * - If running inside Capacitor native shell without an explicit env var, default to
 *   the live Facts&Maps production backend so all API calls work out of the box.
 * - On standard web deployments (Vercel / localhost), use relative `/api/*` paths.
 */
export function resolveApiBaseUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "")
    .trim()
    .replace(/\/$/, "");
  if (configured) return configured;
  if (isCapacitorNativeRuntime()) {
    return DEFAULT_PRODUCTION_API_BASE;
  }
  return "";
}

/**
 * Configures native iOS Status Bar and gracefully hides the Splash Screen
 * once the React tree hydrates. No-op on standard web browsers.
 */
export async function initNativeIOSExperience(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;

    // Style iOS status bar to match Facts&Maps warm parchment theme (#FAF5EB)
    try {
      const { StatusBar, Style } = await import("@capacitor/status-bar");
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setBackgroundColor({ color: "#FAF5EB" });
    } catch {
      // Ignore if status bar plugin is unavailable
    }

    // Smoothly fade out the native iOS Launch Splash once UI is ready
    try {
      const { SplashScreen } = await import("@capacitor/splash-screen");
      await SplashScreen.hide({ fadeOutDuration: 260 });
    } catch {
      // Ignore if splash screen plugin is unavailable
    }
  } catch {
    // Non-native browser environment
  }
}
