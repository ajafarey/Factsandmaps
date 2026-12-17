/**
 * Capacitor configuration for wrapping Facts&Maps into an iOS / TestFlight app.
 *
 * Two deployment modes are supported:
 * 1. Hosted Production URL (Recommended for full Next.js API routes):
 *    Set `CAPACITOR_SERVER_URL=https://your-factsandmaps-domain.vercel.app` before running `npm run cap:sync`.
 * 2. Offline Static Shell + Remote API:
 *    Set `NEXT_PUBLIC_API_BASE_URL=https://your-factsandmaps-domain.vercel.app`, then run `npm run build:ios`
 *    (which exports static assets to `./out` and syncs into `./ios`).
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config = {
  appId: "com.factsandmaps.app",
  appName: "Facts&Maps",
  webDir: "out",
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: false,
        },
      }
    : {}),
  ios: {
    contentInset: "automatic",
    backgroundColor: "#FAF5EB",
    preferredContentMode: "mobile",
    allowsLinkPreview: false,
  },
  plugins: {
    Haptics: {
      enabled: true,
    },
  },
};

export default config;
