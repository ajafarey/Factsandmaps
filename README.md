# Facts&Maps — Global History & Atlas Discovery Game

**Facts&Maps** is a cross-platform (Web & Capacitor iOS) historical discovery game pairing bite-sized, age-calibrated stories with soothing neural read-aloud narration, interactive comprehension quizzes, **"Tell Me More"** curiosity threads, a **Pin Drop Bonus** round, and a persistent **World Passport**.

## Features
- **4 Adaptive Difficulty Tiers** (switchable anytime):
  1. **Little Explorer** (Ages 5–7) — Playful comparisons, continent labels on the map, generous scoring radius, soothing Read-Aloud narration.
  2. **Young Adventurer** (Ages 8–12) — Energetic twists, engineering & voyages, country/region precision.
  3. **Everyday Curious** (Teens & Adults) — Witty human drama, weird historical mishaps, city/regional precision.
  4. **Deep Diver** (History Buffs) — Systemic cause-and-effect, primary sources, exact city/landmark precision.
- **Gemini 3.8 Flash Strict JSON + Neural TTS Engine** (`@google/genai`):
  - `POST /api/generate-story` returns the strict `StoryCard` schema via `responseSchema`.
  - `POST /api/follow-up` powers live **"Tell Me More"** threads tailored to the active tier.
  - `POST /api/speak` streams soothing neural female narration (`gemini-3.8-flash-lite-tts`, `Vindemiatrix` voice).
  - **Zero-Key Offline Fallback:** Ships with 16 original curated stories (4 per tier) and pre-written deep-dives so the full game plays immediately even before adding a `GEMINI_API_KEY`.
- **Pin Drop Geolocation Bonus Round**:
  - Offline-ready vector world map (`d3-geo` + `topojson-client` + `world-atlas`) with pan/zoom, spring pin drops, and animated great-circle geodesic reveal lines.
  - Exact Haversine distance calculation via `@turf/distance` in miles & km, awarding up to **+500 Bonus XP** calibrated by tier.
- **Interactive Passport & Storage Adapter**:
  - Clean `StorageAdapter` abstraction in `lib/storage.ts` backed by `localStorage` for instant zero-auth play, ready to swap in Supabase later.
- **Capacitor iOS Ready**:
  - Pre-configured `capacitor.config.ts` (`com.factsandmaps.app`), safe-area viewport CSS, and `@capacitor/haptics` wrapper in `lib/haptics.ts`.

---

## Quick Start (Local Web)

```bash
npm install
cp .env.example .env.local
# Optional: add your GEMINI_API_KEY to .env.local for live Gemini stories & neural narration
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Packaging for iOS (Xcode / TestFlight)

Once your Next.js app is deployed (e.g., `https://factsandmaps.vercel.app`):

### Option A — Hosted Production Bundle (Recommended)
```bash
npx cap add ios
CAPACITOR_SERVER_URL=https://factsandmaps.vercel.app npm run cap:sync
npm run cap:open:ios
```

### Option B — Static Offline Shell + Remote API
```bash
npx cap add ios
NEXT_PUBLIC_API_BASE_URL=https://factsandmaps.vercel.app npm run build:ios
npm run cap:open:ios
```
