import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor configuration for the Facts&Maps iOS app (TestFlight & App Store).
 *
 * Default (App Store Recommended):
 *   Packages the full offline-capable static bundle (`./out`) directly inside the iOS `.ipa`,
 *   while calling `https://factsandmaps.vercel.app/api/*` whenever online (with automatic
 *   offline fallbacks for all 3 games so it passes Apple Review Guideline 4.2).
 *
 * Optional Live-Reload Development Mode:
 *   Set `CAPACITOR_SERVER_URL=https://factsandmaps.vercel.app` (or local LAN URL)
 *   before running `npm run cap:sync`.
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.factsandmaps.app",
  appName: "Facts&Maps",
  webDir: "out",
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: serverUrl.startsWith("http://"),
        },
      }
    : {
        server: {
          iosScheme: "capacitor",
          hostname: "app.factsandmaps.local",
        },
      }),
  ios: {
    contentInset: "automatic",
    backgroundColor: "#FAF5EB",
    preferredContentMode: "mobile",
    allowsLinkPreview: false,
    limitsNavigationsToAppBoundDomains: false,
    scrollEnabled: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      launchFadeOutDuration: 260,
      backgroundColor: "#FAF5EB",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#FAF5EB",
      overlaysWebView: false,
    },
  },
};

export default config;
