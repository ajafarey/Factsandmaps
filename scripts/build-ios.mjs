#!/usr/bin/env node
/**
 * Cross-platform iOS static bundle builder for Facts&Maps.
 *
 * Next.js `output: "export"` cannot run while dynamic route handlers exist inside `app/api`.
 * This script safely parks `app/api` outside `app/` in a `try/finally` block, exports the
 * complete offline-capable static app into `./out` pointed at the live Vercel API backend,
 * restores `app/api` immediately, and syncs `./out` into the native Xcode project (`./ios`).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const appApiDir = path.join(rootDir, "app", "api");
const parkedApiDir = path.join(rootDir, ".ios-build-parked-api");
const nextCacheDir = path.join(rootDir, ".next");

const skipSync = process.argv.includes("--export-only");
const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://factsandmaps.vercel.app"
).replace(/\/$/, "");

function run(cmd, envOverrides = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    cwd: rootDir,
    stdio: "inherit",
    env: { ...process.env, ...envOverrides },
  });
}

// Recover cleanly if a previous interrupted run left the parked folder behind
if (!fs.existsSync(appApiDir) && fs.existsSync(parkedApiDir)) {
  console.log("Restoring app/api from previous interrupted run...");
  fs.renameSync(parkedApiDir, appApiDir);
}

let parked = false;
try {
  if (fs.existsSync(appApiDir)) {
    if (fs.existsSync(parkedApiDir)) {
      fs.rmSync(parkedApiDir, { recursive: true, force: true });
    }
    fs.renameSync(appApiDir, parkedApiDir);
    parked = true;
    console.log("Temporarily parked app/api for static iOS export.");
  }

  // Clear .next types cache so Next.js doesn't reference parked API route types
  const nextTypesDir = path.join(nextCacheDir, "types");
  if (fs.existsSync(nextTypesDir)) {
    fs.rmSync(nextTypesDir, { recursive: true, force: true });
  }

  console.log(`Building Facts&Maps static iOS bundle (API base: ${apiBaseUrl})...`);
  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
  run(`${npxBin} next build`, {
    CAPACITOR_BUILD: "true",
    NEXT_PUBLIC_API_BASE_URL: apiBaseUrl,
  });
} finally {
  if (parked && fs.existsSync(parkedApiDir)) {
    fs.renameSync(parkedApiDir, appApiDir);
    console.log("Restored app/api cleanly.");
  }
}

if (!skipSync && fs.existsSync(path.join(rootDir, "ios"))) {
  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
  console.log("\nSyncing static web bundle and native plugins into ./ios ...");
  run(`${npxBin} cap sync ios`);
} else if (!skipSync) {
  console.log("\nNote: ./ios directory not found yet. Run `npx cap add ios` first.");
}

console.log("\n✓ Facts&Maps iOS bundle is ready in ./out and synced to ./ios!");
