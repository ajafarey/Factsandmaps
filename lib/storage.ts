import {
  buildExclusionTokensForStory,
  normalizeDedupText,
} from "@/lib/dedup";
import {
  applyInterestSignal,
  createEmptyInterestProfile,
  type InterestSignal,
} from "@/lib/interests";
import { ACHIEVEMENTS, inferWorldRegion } from "@/lib/tiers";
import type {
  OriginsSeriesProgress,
  PassportStamp,
  PlayerProgress,
  QuestionMemoryRecord,
  QuizItemWithStory,
  StoryCard,
  TierId,
  XpLedger,
} from "@/types/game";

const STORAGE_KEY = "facts_and_maps_progress_v1";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;
const MAX_REWARDED_FOLLOWUPS_PER_STORY = 3;

export const XP_RULES = {
  OPEN_STORY: 0,
  COMPLETE_STORY: 10,
  ASK_FOLLOW_UP: 5,
  QUIZ_CORRECT: 20,
  QUIZ_FLAWLESS_BONUS: 50,
  PIN_DROP_MIN: 10,
  PIN_DROP_MAX: 50,
  LONG_TERM_RECALL_7D: 30,
} as const;

export function createEmptyXpLedger(): XpLedger {
  return {
    completedStoryKeys: [],
    followUpKeys: [],
    quizCorrectKeys: [],
    longTermRecallKeys: [],
    pinDropAwardedKeys: [],
    perfectQuizBatchKeys: [],
  };
}

export function createEmptyOriginsSeriesProgress(): OriginsSeriesProgress {
  return {
    completedChapterIds: [],
    exploredRippleIds: [],
    lastChapterId: null,
  };
}

export function createInitialProgress(): PlayerProgress {
  return {
    xp: 0,
    discoveryXp: 0,
    recallXp: 0,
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
    storyDiscoveredAt: {},
    storyLastReviewedAt: {},
    questionMemory: {},
    interestProfile: createEmptyInterestProfile(),
    originsSeries: createEmptyOriginsSeriesProgress(),
    countriesMastered: [],
    xpLedger: createEmptyXpLedger(),
    passportStamps: [],
    savedStories: [],
    unlockedAchievements: [],
  };
}

export function normalizeKey(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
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
      const initial = createInitialProgress();

      // Backfill storyDiscoveredAt cleanly from existing passportStamps if migrating older progress
      const backfilledDates: Record<string, string> = {
        ...(parsed.storyDiscoveredAt ?? {}),
      };
      for (const stamp of parsed.passportStamps ?? []) {
        const key = normalizeKey(stamp.title);
        if (!backfilledDates[key] && stamp.discoveredAt) {
          backfilledDates[key] = stamp.discoveredAt;
        }
      }

      return {
        ...initial,
        ...parsed,
        discoveryXp:
          typeof parsed.discoveryXp === "number" ? parsed.discoveryXp : 0,
        recallXp: typeof parsed.recallXp === "number" ? parsed.recallXp : 0,
        storyDiscoveredAt: backfilledDates,
        storyLastReviewedAt: {
          ...backfilledDates,
          ...(parsed.storyLastReviewedAt ?? {}),
        },
        questionMemory: parsed.questionMemory ?? {},
        interestProfile: {
          ...createEmptyInterestProfile(),
          ...(parsed.interestProfile ?? {}),
        },
        originsSeries: {
          ...createEmptyOriginsSeriesProgress(),
          ...(parsed.originsSeries ?? {}),
        },
        countriesMastered: Array.isArray(parsed.countriesMastered)
          ? parsed.countriesMastered
          : [],
        xpLedger: {
          ...createEmptyXpLedger(),
          ...(parsed.xpLedger ?? {}),
        },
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
      console.warn(
        "[Facts&Maps] Failed to persist progress to localStorage:",
        err
      );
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

/**
 * Opening a story awards 0 XP (discovering vs. completing), while recording the story
 * in the player's Passport, archive, and first-seen timestamp (for 7+ day recall tracking).
 */
export function recordStoryOpened(
  progress: PlayerProgress,
  story: StoryCard,
  nowIso: string = new Date().toISOString()
): PlayerProgress {
  const withStreak = touchDailyStreak(progress);
  const storyKey = normalizeKey(story.title);

  const newTokens = buildExclusionTokensForStory(story);
  const existingNorm = new Set(
    withStreak.seenTitles.map((t) => normalizeDedupText(t))
  );
  const additions = newTokens.filter(
    (tok) => !existingNorm.has(normalizeDedupText(tok))
  );
  const seenTitles =
    additions.length === 0
      ? withStreak.seenTitles
      : [...withStreak.seenTitles, ...additions].slice(-500);

  const savedStories = withStreak.savedStories.some(
    (s) => normalizeKey(s.title) === storyKey
  )
    ? withStreak.savedStories
    : [story, ...withStreak.savedStories].slice(0, 40);

  const storyDiscoveredAt = withStreak.storyDiscoveredAt[storyKey]
    ? withStreak.storyDiscoveredAt
    : { ...withStreak.storyDiscoveredAt, [storyKey]: nowIso };
  const storyLastReviewedAt = withStreak.storyLastReviewedAt[storyKey]
    ? withStreak.storyLastReviewedAt
    : { ...withStreak.storyLastReviewedAt, [storyKey]: nowIso };

  const geoQ = story.quiz_questions.find((q) => q.location_pin?.eligible);
  let passportStamps = withStreak.passportStamps;

  if (geoQ) {
    const existingIdx = passportStamps.findIndex(
      (s) => normalizeKey(s.title) === storyKey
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
        discoveredAt: nowIso,
      };
      passportStamps = [stamp, ...passportStamps];
    }
  }

  return evaluateAchievements({
    ...withStreak,
    seenTitles,
    storyDiscoveredAt,
    storyLastReviewedAt,
    savedStories,
    passportStamps,
  });
}

/**
 * Completing a story (finishing reading/listening and moving forward) awards +10 Discovery XP
 * once per unique story.
 */
export function recordStoryCompleted(
  progress: PlayerProgress,
  story: StoryCard
): { progress: PlayerProgress; xpAwarded: number } {
  const withStreak = touchDailyStreak(progress);
  const storyKey = normalizeKey(story.title);
  const alreadyCompleted =
    withStreak.xpLedger.completedStoryKeys.includes(storyKey);

  if (alreadyCompleted) {
    return { progress: withStreak, xpAwarded: 0 };
  }

  const xpAwarded = XP_RULES.COMPLETE_STORY;
  const next = evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + xpAwarded,
    discoveryXp: withStreak.discoveryXp + xpAwarded,
    totalStoriesRead: withStreak.totalStoriesRead + 1,
    xpLedger: {
      ...withStreak.xpLedger,
      completedStoryKeys: [...withStreak.xpLedger.completedStoryKeys, storyKey],
    },
  });

  return { progress: next, xpAwarded };
}

/**
 * Asking a follow-up question awards +5 Discovery XP once per unique question
 * (capped at 3 rewarded follow-ups per story to prevent XP farming).
 */
export function recordFollowUpAsked(
  progress: PlayerProgress,
  storyTitle: string,
  question: string
): { progress: PlayerProgress; xpAwarded: number } {
  const withStreak = touchDailyStreak(progress);
  const storyKey = normalizeKey(storyTitle);
  const qKey = `${storyKey}::${normalizeKey(question)}`;

  if (withStreak.xpLedger.followUpKeys.includes(qKey)) {
    return { progress: withStreak, xpAwarded: 0 };
  }

  const storyFollowUpCount = withStreak.xpLedger.followUpKeys.filter((k) =>
    k.startsWith(`${storyKey}::`)
  ).length;
  if (storyFollowUpCount >= MAX_REWARDED_FOLLOWUPS_PER_STORY) {
    return { progress: withStreak, xpAwarded: 0 };
  }

  const xpAwarded = XP_RULES.ASK_FOLLOW_UP;
  const next = evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + xpAwarded,
    discoveryXp: withStreak.discoveryXp + xpAwarded,
    xpLedger: {
      ...withStreak.xpLedger,
      followUpKeys: [...withStreak.xpLedger.followUpKeys, qKey],
    },
  });

  return { progress: next, xpAwarded };
}

export interface QuizAnswerAward {
  progress: PlayerProgress;
  baseXpAwarded: number;
  longTermRecallXpAwarded: number;
  totalXpAwarded: number;
  alreadyMastered: boolean;
}

/**
 * Answering a quiz question:
 * - Correct (first time for this question): +20 Recall XP
 * - Correct on a fact first learned > 7 days ago (first time for 7-day recall): +30 Recall XP
 * - Incorrect or repeat within 7 days: 0 XP (prevents repeated point farming)
 */
export function recordQuizAnswer(
  progress: PlayerProgress,
  payload: {
    storyTitle: string;
    questionText: string;
    isCorrect: boolean;
    nowMs?: number;
  }
): QuizAnswerAward {
  const withStreak = touchDailyStreak(progress);
  const storyKey = normalizeKey(payload.storyTitle);
  const questionKey = `${storyKey}::${normalizeKey(payload.questionText)}`;
  const nowMs = payload.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const prevMem: QuestionMemoryRecord = withStreak.questionMemory[
    questionKey
  ] ?? {
    wrongCount: 0,
    correctCount: 0,
    lastAnsweredAt: null,
    lastOutcome: null,
  };

  const nextQuestionMemory: Record<string, QuestionMemoryRecord> = {
    ...withStreak.questionMemory,
    [questionKey]: {
      wrongCount: prevMem.wrongCount + (payload.isCorrect ? 0 : 1),
      correctCount: prevMem.correctCount + (payload.isCorrect ? 1 : 0),
      lastAnsweredAt: nowIso,
      lastOutcome: payload.isCorrect ? "correct" : "incorrect",
    },
  };

  const nextStoryLastReviewedAt: Record<string, string> = {
    ...withStreak.storyLastReviewedAt,
    [storyKey]: nowIso,
  };

  if (!payload.isCorrect) {
    const next = evaluateAchievements({
      ...withStreak,
      totalQuestionsAnswered: withStreak.totalQuestionsAnswered + 1,
      questionMemory: nextQuestionMemory,
      storyLastReviewedAt: nextStoryLastReviewedAt,
    });
    return {
      progress: next,
      baseXpAwarded: 0,
      longTermRecallXpAwarded: 0,
      totalXpAwarded: 0,
      alreadyMastered: false,
    };
  }

  const alreadyAwardedBase =
    withStreak.xpLedger.quizCorrectKeys.includes(questionKey);
  const alreadyAwarded7d =
    withStreak.xpLedger.longTermRecallKeys.includes(questionKey);

  // Check if story was originally discovered more than 7 days ago
  const discoveredIso =
    withStreak.storyDiscoveredAt[storyKey] ??
    withStreak.passportStamps.find((s) => normalizeKey(s.title) === storyKey)
      ?.discoveredAt;
  const discoveredMs = discoveredIso ? Date.parse(discoveredIso) : NaN;
  const isOlderThan7Days =
    Number.isFinite(discoveredMs) && nowMs - discoveredMs > SEVEN_DAYS_MS;

  const baseXpAwarded = alreadyAwardedBase ? 0 : XP_RULES.QUIZ_CORRECT;
  const longTermRecallXpAwarded =
    isOlderThan7Days && !alreadyAwarded7d ? XP_RULES.LONG_TERM_RECALL_7D : 0;
  const totalXpAwarded = baseXpAwarded + longTermRecallXpAwarded;

  const nextQuizCorrectKeys =
    baseXpAwarded > 0
      ? [...withStreak.xpLedger.quizCorrectKeys, questionKey]
      : withStreak.xpLedger.quizCorrectKeys;

  const nextLongTermRecallKeys =
    longTermRecallXpAwarded > 0
      ? [...withStreak.xpLedger.longTermRecallKeys, questionKey]
      : withStreak.xpLedger.longTermRecallKeys;

  const next = evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + totalXpAwarded,
    recallXp: withStreak.recallXp + totalXpAwarded,
    totalQuestionsAnswered: withStreak.totalQuestionsAnswered + 1,
    totalCorrectAnswers: withStreak.totalCorrectAnswers + 1,
    questionMemory: nextQuestionMemory,
    storyLastReviewedAt: nextStoryLastReviewedAt,
    xpLedger: {
      ...withStreak.xpLedger,
      quizCorrectKeys: nextQuizCorrectKeys,
      longTermRecallKeys: nextLongTermRecallKeys,
    },
  });

  return {
    progress: next,
    baseXpAwarded,
    longTermRecallXpAwarded,
    totalXpAwarded,
    alreadyMastered: totalXpAwarded === 0,
  };
}

/**
 * Completing a Pin Drop challenge awards 10–50 Recall XP based on accuracy once per story.
 * Replaying Pin Drop for the same story updates personal best distance without re-awarding XP.
 */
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
): { progress: PlayerProgress; xpAwarded: number; alreadyAwarded: boolean } {
  const withStreak = touchDailyStreak(progress);
  const storyKey = normalizeKey(payload.title);
  const alreadyAwarded =
    withStreak.xpLedger.pinDropAwardedKeys.includes(storyKey);
  const xpAwarded = alreadyAwarded ? 0 : payload.bonusPoints;

  const existingIdx = withStreak.passportStamps.findIndex(
    (s) => normalizeKey(s.title) === storyKey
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

  const nextPinDropKeys = alreadyAwarded
    ? withStreak.xpLedger.pinDropAwardedKeys
    : [...withStreak.xpLedger.pinDropAwardedKeys, storyKey];

  const next = evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + xpAwarded,
    recallXp: withStreak.recallXp + xpAwarded,
    pinDropAttempts: withStreak.pinDropAttempts + 1,
    bestPinDropKm,
    xpLedger: {
      ...withStreak.xpLedger,
      pinDropAwardedKeys: nextPinDropKeys,
    },
    passportStamps: nextStamps,
  });

  return { progress: next, xpAwarded, alreadyAwarded };
}

/**
 * Completing a quiz without mistakes awards a +50 Recall XP bonus once per unique story set.
 */
export function recordQuizCompleted(
  progress: PlayerProgress,
  payload?: { storyTitles: string[]; isFlawless: boolean }
): { progress: PlayerProgress; flawlessBonusXp: number } {
  const withStreak = touchDailyStreak(progress);
  let flawlessBonusXp = 0;
  let nextPerfectKeys = withStreak.xpLedger.perfectQuizBatchKeys;

  if (payload?.isFlawless && payload.storyTitles.length > 0) {
    const batchKey = Array.from(
      new Set(payload.storyTitles.map(normalizeKey))
    )
      .sort()
      .join("|");

    if (!nextPerfectKeys.includes(batchKey)) {
      flawlessBonusXp = XP_RULES.QUIZ_FLAWLESS_BONUS;
      nextPerfectKeys = [...nextPerfectKeys, batchKey];
    }
  }

  const next = evaluateAchievements({
    ...withStreak,
    xp: withStreak.xp + flawlessBonusXp,
    recallXp: withStreak.recallXp + flawlessBonusXp,
    totalQuizzesCompleted: withStreak.totalQuizzesCompleted + 1,
    xpLedger: {
      ...withStreak.xpLedger,
      perfectQuizBatchKeys: nextPerfectKeys,
    },
  });

  return { progress: next, flawlessBonusXp };
}

export interface MemoryBankInsights {
  totalPastStories: number;
  totalQuestions: number;
  pinDropQuestions: number;
  missedQuestionsCount: number;
  revisitDueStoriesCount: number;
}

function getStoryAgeDays(
  progress: PlayerProgress,
  storyTitle: string,
  nowMs: number
): number {
  const storyKey = normalizeKey(storyTitle);
  const lastIso =
    progress.storyLastReviewedAt[storyKey] ??
    progress.storyDiscoveredAt[storyKey] ??
    progress.passportStamps.find((s) => normalizeKey(s.title) === storyKey)
      ?.discoveredAt;
  const parsed = lastIso ? Date.parse(lastIso) : NaN;
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, (nowMs - parsed) / ONE_DAY_MS);
}

/**
 * Summarizes the player's Memory Quiz bank (missed questions & older stories due for revisit).
 */
export function getMemoryBankInsights(
  progress: PlayerProgress,
  tierFilter: TierId | "all" = "all",
  nowMs: number = Date.now()
): MemoryBankInsights {
  const stories = progress.savedStories.filter(
    (s) =>
      Array.isArray(s.quiz_questions) &&
      s.quiz_questions.length > 0 &&
      (tierFilter === "all" || s.tier === tierFilter)
  );

  let totalQuestions = 0;
  let pinDropQuestions = 0;
  let missedQuestionsCount = 0;
  let revisitDueStoriesCount = 0;

  for (const story of stories) {
    const storyKey = normalizeKey(story.title);
    const ageDays = getStoryAgeDays(progress, story.title, nowMs);
    if (ageDays >= 2) revisitDueStoriesCount += 1;

    for (const q of story.quiz_questions) {
      totalQuestions += 1;
      if (q.location_pin?.eligible) pinDropQuestions += 1;
      const qKey = `${storyKey}::${normalizeKey(q.question)}`;
      const mem = progress.questionMemory[qKey];
      if (mem && (mem.lastOutcome === "incorrect" || (mem.wrongCount > 0 && mem.correctCount === 0))) {
        missedQuestionsCount += 1;
      }
    }
  }

  return {
    totalPastStories: stories.length,
    totalQuestions,
    pinDropQuestions,
    missedQuestionsCount,
    revisitDueStoriesCount,
  };
}

/**
 * Selects Memory Quiz questions across past stories, gradually prioritizing:
 * 1. Questions the player previously answered incorrectly (highest priority)
 * 2. Stories the player hasn't revisited in some time (especially 2+ and 7+ days old)
 * 3. Unquizzed past stories before recently mastered ones
 */
export function selectPrioritizedMemoryQuizItems(
  progress: PlayerProgress,
  options: {
    tierFilter: TierId | "all";
    questionCount: number;
    prioritizePinDrop: boolean;
    deterministic?: boolean;
  },
  nowMs: number = Date.now()
): QuizItemWithStory[] {
  const pool = progress.savedStories.filter(
    (s) =>
      Array.isArray(s.quiz_questions) &&
      s.quiz_questions.length > 0 &&
      (options.tierFilter === "all" || s.tier === options.tierFilter)
  );

  interface ScoredCandidate {
    item: QuizItemWithStory;
    storyKey: string;
    score: number;
  }

  const candidates: ScoredCandidate[] = [];

  for (const story of pool) {
    const storyKey = normalizeKey(story.title);
    const daysSinceLastSeen = getStoryAgeDays(progress, story.title, nowMs);

    for (const q of story.quiz_questions) {
      if (options.prioritizePinDrop && !q.location_pin?.eligible) continue;

      const qKey = `${storyKey}::${normalizeKey(q.question)}`;
      const mem = progress.questionMemory[qKey];

      let score = 0;
      let memoryReason: "missed_before" | "revisit_due" | "past_story" =
        "past_story";

      // 1. Strongly prioritize questions previously answered incorrectly
      if (mem?.lastOutcome === "incorrect") {
        score += 120 + mem.wrongCount * 25;
        memoryReason = "missed_before";
      } else if (mem && mem.wrongCount > 0) {
        score += 35 + mem.wrongCount * 10;
        memoryReason = "missed_before";
      } else if (!mem) {
        // Past story question not quizzed yet
        score += 30;
      }

      // 2. Gradually prioritize stories not revisited recently
      score += Math.min(70, daysSinceLastSeen * 8);
      if (daysSinceLastSeen >= 7) {
        score += 25; // Bonus bump when 7+ day recall XP is eligible
      }
      if (memoryReason === "past_story" && daysSinceLastSeen >= 2) {
        memoryReason = "revisit_due";
      }

      // 3. Mild tie-breaking jitter so repeated quizzes stay varied
      if (!options.deterministic) {
        score += Math.random() * 8;
      }

      candidates.push({
        storyKey,
        score,
        item: {
          storyId: story.id,
          storyTitle: story.title,
          eraLabel: story.era_label,
          tier: story.tier,
          isThrowback: true,
          memoryReason,
          daysSinceLastSeen: Math.floor(daysSinceLastSeen),
          question: q,
        },
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  // First pass: prefer distinct stories for breadth
  const selected: QuizItemWithStory[] = [];
  const usedStories = new Set<string>();
  const usedQuestions = new Set<string>();

  for (const c of candidates) {
    if (usedStories.has(c.storyKey)) continue;
    selected.push(c.item);
    usedStories.add(c.storyKey);
    usedQuestions.add(c.item.question.question);
    if (selected.length >= options.questionCount) return selected;
  }

  // Second pass: top up with secondary questions if player has fewer stories than questionCount
  for (const c of candidates) {
    if (usedQuestions.has(c.item.question.question)) continue;
    selected.push(c.item);
    usedQuestions.add(c.item.question.question);
    if (selected.length >= options.questionCount) break;
  }

  return selected;
}

export function recordInterestSignal(
  progress: PlayerProgress,
  signal: InterestSignal
): PlayerProgress {
  return {
    ...progress,
    interestProfile: applyInterestSignal(progress.interestProfile, signal),
  };
}

export function resetInterestPreferences(
  progress: PlayerProgress
): PlayerProgress {
  return {
    ...progress,
    interestProfile: createEmptyInterestProfile(),
  };
}

export function recordOriginsChapterCompleted(
  progress: PlayerProgress,
  chapterId: string
): PlayerProgress {
  const existing = progress.originsSeries ?? createEmptyOriginsSeriesProgress();
  const completedChapterIds = existing.completedChapterIds.includes(chapterId)
    ? existing.completedChapterIds
    : [...existing.completedChapterIds, chapterId];

  return {
    ...progress,
    originsSeries: {
      ...existing,
      completedChapterIds,
      lastChapterId: chapterId,
    },
  };
}

export function recordOriginsRippleExplored(
  progress: PlayerProgress,
  rippleId: string,
  chapterId?: string
): PlayerProgress {
  const existing = progress.originsSeries ?? createEmptyOriginsSeriesProgress();
  const exploredRippleIds = existing.exploredRippleIds.includes(rippleId)
    ? existing.exploredRippleIds
    : [...existing.exploredRippleIds, rippleId];

  return {
    ...progress,
    originsSeries: {
      ...existing,
      exploredRippleIds,
      lastChapterId: chapterId ?? existing.lastChapterId,
    },
  };
}

export function recordStoryKnownAndSkipped(
  progress: PlayerProgress,
  story: StoryCard,
  region?: string
): PlayerProgress {
  const storyKey = normalizeKey(story.title);
  const newTokens = buildExclusionTokensForStory(story);
  const existingNorm = new Set(
    progress.seenTitles.map((t) => normalizeDedupText(t))
  );
  const additions = newTokens.filter(
    (tok) => !existingNorm.has(normalizeDedupText(tok))
  );
  const seenTitles =
    additions.length === 0
      ? progress.seenTitles
      : [...progress.seenTitles, ...additions].slice(-500);

  // If this story was never actually completed or pin-dropped before, remove it from savedStories
  // so skipping it via "I know this already" won't surface it in Memory Quiz either.
  const wasCompleted = progress.xpLedger.completedStoryKeys.includes(storyKey);
  const wasPinDropped = progress.xpLedger.pinDropAwardedKeys.includes(storyKey);
  const savedStories =
    wasCompleted || wasPinDropped
      ? progress.savedStories
      : progress.savedStories.filter((s) => normalizeKey(s.title) !== storyKey);
  const passportStamps =
    wasCompleted || wasPinDropped
      ? progress.passportStamps
      : progress.passportStamps.filter(
          (s) => normalizeKey(s.title) !== storyKey || s.bestDistanceKm !== null
        );

  return {
    ...progress,
    seenTitles,
    savedStories,
    passportStamps,
    interestProfile: applyInterestSignal(progress.interestProfile, {
      type: "story_skipped",
      story,
      region,
    }),
  };
}

export function recordCountryQuizCompleted(
  progress: PlayerProgress,
  payload: {
    countryId: string;
    countryName: string;
    recallXpEarned: number;
    discoveryXpEarned: number;
    correctCount: number;
    totalCount: number;
  }
): { progress: PlayerProgress; xpAwarded: number } {
  const touched = touchDailyStreak(progress);
  const existingMastered = touched.countriesMastered ?? [];
  const alreadyMastered = existingMastered.includes(payload.countryId);

  // Prevent repeated farming: full XP on first mastery; modest practice credit if replaying
  const discXp = alreadyMastered ? 0 : Math.max(0, payload.discoveryXpEarned);
  const recXp = alreadyMastered
    ? Math.min(20, Math.round(payload.recallXpEarned * 0.25))
    : Math.max(0, payload.recallXpEarned);
  const totalXpAwarded = discXp + recXp;

  const countriesMastered = alreadyMastered
    ? existingMastered
    : [...existingMastered, payload.countryId];

  return {
    xpAwarded: totalXpAwarded,
    progress: {
      ...touched,
      xp: touched.xp + totalXpAwarded,
      discoveryXp: touched.discoveryXp + discXp,
      recallXp: touched.recallXp + recXp,
      totalQuizzesCompleted: touched.totalQuizzesCompleted + 1,
      totalCorrectAnswers: touched.totalCorrectAnswers + payload.correctCount,
      totalQuestionsAnswered: touched.totalQuestionsAnswered + payload.totalCount,
      countriesMastered,
    },
  };
}
