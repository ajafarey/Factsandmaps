import { ACHIEVEMENTS, inferWorldRegion } from "@/lib/tiers";
import type { PassportStamp, PlayerProgress, StoryCard, TierId } from "@/types/game";

const STORAGE_KEY = "facts_and_maps_progress_v1";

export function createInitialProgress(): PlayerProgress {
  return {
    xp: 0,
    streak: 0,
    lastPlayedDate: null,
    activeTier: "curious",
    totalStoriesRead: 0,
    totalQuizzesCompleted: 0,
    totalCorrectAnswers: 0,
    totalQuestionsAnswered: 0,
    pinDropAttempts: 0,
    bestPinDropKm: null,
    seenTitles: [],
    passportStamps: [],
    savedStories: [],
    unlockedAchievements: [],
  };
}

/**
 * Storage adapter interface designed so LocalStorage can be swapped cleanly
 * for a Supabase-backed adapter with zero UI changes.
 */
export interface StorageAdapter {
  loadProgress(): Promise<PlayerProgress>;
  saveProgress(progress: PlayerProgress): Promise<void>;
  resetProgress(): Promise<PlayerProgress>;
}

class LocalStorageAdapter implements StorageAdapter {
  async loadProgress(): Promise<PlayerProgress> {
    if (typeof window === "undefined") {
      return createInitialProgress();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialProgress();
      const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
      return {
        ...createInitialProgress(),
        ...parsed,
      };
    } catch {
      return createInitialProgress();
    }
  }

  async saveProgress(progress: PlayerProgress): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (err) {
      console.warn("[Facts&Maps] Failed to persist progress to localStorage:", err);
    }
  }

  async resetProgress(): Promise<PlayerProgress> {
    const fresh = createInitialProgress();
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    return fresh;
  }
}

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function touchDailyStreak(progress: PlayerProgress): PlayerProgress {
  const today = getTodayDateString();
  if (progress.lastPlayedDate === today) {
    return progress;
  }
  const yesterday = getYesterdayDateString();
  const nextStreak =
    progress.lastPlayedDate === yesterday ? progress.streak + 1 : 1;

  return {
    ...progress,
    streak: nextStreak,
    lastPlayedDate: today,
  };
}

function evaluateAchievements(progress: PlayerProgress): PlayerProgress {
  const current = new Set(progress.unlockedAchievements);
  for (const ach of ACHIEVEMENTS) {
    if (!current.has(ach.id) && ach.check(progress)) {
      current.add(ach.id);
    }
  }
  return {
    ...progress,
    unlockedAchievements: Array.from(current),
  };
}

export function recordStoryDiscovered(
  progress: PlayerProgress,
  story: StoryCard
): PlayerProgress {
  const withStreak = touchDailyStreak(progress);
  const alreadySeen = withStreak.seenTitles.some(
    (t) => t.toLowerCase() === story.title.toLowerCase()
  );
  const seenTitles = alreadySeen
    ? withStreak.seenTitles
    : [...withStreak.seenTitles, story.title].slice(-80);

  const savedStories = withStreak.savedStories.some(
    (s) => s.title.toLowerCase() === story.title.toLowerCase()
  )
    ? withStreak.savedStories
    : [story, ...withStreak.savedStories].slice(0, 40);

  const geoQ = story.quiz_questions.find((q) => q.location_pin?.eligible);
  let passportStamps = withStreak.passportStamps;

  if (geoQ) {
    const existingIdx = passportStamps.findIndex(
      (s) => s.title.toLowerCase() === story.title.toLowerCase()
    );
    if (existingIdx === -1) {
      const stamp: PassportStamp = {
        id: `stamp-${story.id}`,
        storyId: story.id,
        title: story.title,
        era_label: story.era_label,
        tier: story.tier,
        location_name: geoQ.location_pin.location_name,
        latitude: geoQ.location_pin.latitude,
        longitude: geoQ.location_pin.longitude,
        region: inferWorldRegion(
          geoQ.location_pin.latitude,
          geoQ.location_pin.longitude
        ),
        bestDistanceKm: null,
        bestBonusPoints: 0,
        discoveredAt: new Date().toISOString(),
      };
      passportStamps = [stamp, ...passportStamps];
    }
  }

  return evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + 30,
    totalStoriesRead: withStreak.totalStoriesRead + 1,
    seenTitles,
    savedStories,
    passportStamps,
  });
}

export function recordQuizAnswer(
  progress: PlayerProgress,
  isCorrect: boolean
): PlayerProgress {
  const withStreak = touchDailyStreak(progress);
  const xpGain = isCorrect ? 100 : 25;
  return evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + xpGain,
    totalQuestionsAnswered: withStreak.totalQuestionsAnswered + 1,
    totalCorrectAnswers: withStreak.totalCorrectAnswers + (isCorrect ? 1 : 0),
  });
}

export function recordPinDropStamp(
  progress: PlayerProgress,
  payload: {
    storyId: string;
    title: string;
    era_label: string;
    tier: TierId;
    location_name: string;
    latitude: number;
    longitude: number;
    distanceKm: number;
    bonusPoints: number;
  }
): PlayerProgress {
  const withStreak = touchDailyStreak(progress);
  const existingIdx = withStreak.passportStamps.findIndex(
    (s) => s.title.toLowerCase() === payload.title.toLowerCase()
  );

  const nextStamps = [...withStreak.passportStamps];
  if (existingIdx >= 0) {
    const prev = nextStamps[existingIdx];
    nextStamps[existingIdx] = {
      ...prev,
      bestDistanceKm:
        prev.bestDistanceKm === null
          ? payload.distanceKm
          : Math.min(prev.bestDistanceKm, payload.distanceKm),
      bestBonusPoints: Math.max(prev.bestBonusPoints, payload.bonusPoints),
    };
  } else {
    nextStamps.unshift({
      id: `stamp-${payload.storyId}`,
      storyId: payload.storyId,
      title: payload.title,
      era_label: payload.era_label,
      tier: payload.tier,
      location_name: payload.location_name,
      latitude: payload.latitude,
      longitude: payload.longitude,
      region: inferWorldRegion(payload.latitude, payload.longitude),
      bestDistanceKm: payload.distanceKm,
      bestBonusPoints: payload.bonusPoints,
      discoveredAt: new Date().toISOString(),
    });
  }

  const bestPinDropKm =
    withStreak.bestPinDropKm === null
      ? payload.distanceKm
      : Math.min(withStreak.bestPinDropKm, payload.distanceKm);

  return evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + payload.bonusPoints,
    pinDropAttempts: withStreak.pinDropAttempts + 1,
    bestPinDropKm,
    passportStamps: nextStamps,
  });
}

export function recordQuizCompleted(progress: PlayerProgress): PlayerProgress {
  return evaluateAchievements({
    ...touchDailyStreak(progress),
    totalQuizzesCompleted: progress.totalQuizzesCompleted + 1,
  });
}
