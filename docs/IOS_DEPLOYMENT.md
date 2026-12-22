# Facts&Maps — iOS App & Apple Deployment Guide

The native iOS Xcode project lives in [`ios/App/`](../ios/App/) and packages the complete offline-capable **Facts&Maps** experience (Discover, Discover: Cities, Facts, & Flags across all 197 countries, How The World Came To Be, History Timeline, Memory Quiz, and Passport) backed by the live production API at `https://factsandmaps.vercel.app`.

---

## What Is Already Configured in This Repo
- **Bundle ID:** `com.factsandmaps.app`
- **Display Name:** `Facts&Maps`
- **App Icon & Splash Screen:** 1024×1024 opaque App Store icon + 2732×2732 parchment launch screen in `ios/App/App/Assets.xcassets/`
- **Apple Privacy Manifest:** `ios/App/App/PrivacyInfo.xcprivacy` (wired into Xcode target; declares zero tracking and `UserDefaults` reason `CA92.1`)
- **Export Compliance:** `ITSAppUsesNonExemptEncryption = false` in `ios/App/App/Info.plist`
- **iOS Spoken Audio Session:** `AVAudioSession` configured in `AppDelegate.swift` so story narration plays even if the iPhone ringer switch is muted
- **Offline Play:** Full fallback to curated stories, 100 Origins chapters, and all 197 countries when offline
- **Privacy Policy Page:** Live at `https://factsandmaps.vercel.app/privacy`

---

## Option A — Deploy from a Mac with Xcode (Fastest First-Time Upload)
1. Clone this repository on a Mac with **Xcode 16+** and **CocoaPods** (`brew install cocoapods`).
2. Install dependencies and build the synced iOS bundle:
   ```bash
   npm ci
   npm run build:ios
   cd ios/App && pod install
   ```
3. Open Xcode:
   ```bash
   npm run cap:open:ios
   ```
4. In Xcode → **App** target → **Signing & Capabilities**:
   - Check **Automatically manage signing**
   - Select your Apple Developer **Team**
   - Confirm Bundle Identifier is `com.factsandmaps.app` (or update it to match your Apple Developer portal ID)
5. Select **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect → Upload**.

---

## Option B — Deploy from Windows via GitHub Actions (No Mac Required)
This repo includes a ready-to-use macOS TestFlight workflow template at [`docs/ios-testflight.workflow.yml`](./ios-testflight.workflow.yml) that builds on Apple macOS cloud runners and uploads straight to TestFlight.

1. In GitHub (`ajafarey/Factsandmaps`), click **Add file → Create new file**, name it `.github/workflows/ios-testflight.yml`, and paste the contents of `docs/ios-testflight.workflow.yml`.
2. Add these 8 secrets in **GitHub → Settings → Secrets and variables → Actions**:
1. `APPLE_TEAM_ID` — Your 10-character Apple Developer Team ID
2. `APPLE_CERT_BASE64` — Base64-encoded `.p12` Apple Distribution certificate
3. `APPLE_CERT_PASSWORD` — Password used when exporting the `.p12`
4. `APPLE_PROVISIONING_PROFILE_BASE64` — Base64-encoded App Store `.mobileprovision` profile for `com.factsandmaps.app`
5. `APPLE_PROVISIONING_PROFILE_NAME` — Exact Name of that provisioning profile
6. `ASC_KEY_ID` — App Store Connect API Key ID (App Manager role)
7. `ASC_ISSUER_ID` — App Store Connect Issuer ID
8. `ASC_PRIVATE_KEY_BASE64` — Base64-encoded `AuthKey_<ID>.p8` private key

Then open **GitHub → Actions → Build & Upload Facts&Maps iOS to TestFlight → Run workflow**.
