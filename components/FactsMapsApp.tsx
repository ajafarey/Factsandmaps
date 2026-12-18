"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Brain,
  Clock,
  Compass,
  Flame,
  Globe2,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { MeanwhileDrawer } from "@/components/MeanwhileDrawer";
import {
  MemoryQuizHub,
  type MemoryQuizLaunchOptions,
} from "@/components/MemoryQuizHub";
import { PassportView } from "@/components/PassportView";
import { QuizGate, type QuizSessionMode } from "@/components/QuizGate";
import { StoryDeckCard } from "@/components/StoryDeckCard";
import { TierSelector } from "@/components/TierSelector";
import { TimelineExplorer } from "@/components/TimelineExplorer";
import { fetchNewStory } from "@/lib/api";
import { getStoryLocation, type PinDropResult } from "@/lib/geo";
import { chooseRecommendationDirective } from "@/lib/interests";
import {
  createInitialProgress,
  normalizeKey,
  recordFollowUpAsked,
  recordInterestSignal,
  recordPinDropStamp,
  recordQuizAnswer,
  recordQuizCompleted,
  recordStoryCompleted,
  recordStoryOpened,
  resetInterestPreferences,
  selectPrioritizedMemoryQuizItems,
  storageAdapter,
} from "@/lib/storage";
import { TIERS, getExplorerLevel } from "@/lib/tiers";
import type {
  MeanwhileEvent,
  PlayerProgress,
  QuizItemWithStory,
  StoryCard,
  TierId,
} from "@/types/game";

const QUIZ_GATE_TARGET = 3;

type ActiveScreen = "discover" | "timeline" | "quiz" | "memory" | "passport";

interface ReturnAnchor {
  label: string;
  targetScreen: ActiveScreen;
  story?: StoryCard;
  batch?: StoryCard[];
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickPrimaryQuestion(
  story: StoryCard,
  prioritizePinDrop: boolean,
  isThrowback: boolean
): QuizItemWithStory | null {
  if (!story.quiz_questions || story.quiz_questions.length === 0) return null;
  const sorted = prioritizePinDrop
    ? [...story.quiz_questions].sort(
        (a, b) =>
          Number(Boolean(b.location_pin?.eligible)) -
          Number(Boolean(a.location_pin?.eligible))
      )
    : shuffleArray(story.quiz_questions);

  const chosen = sorted[0];
  if (!chosen) return null;
  return {
    storyId: story.id,
    storyTitle: story.title,
    eraLabel: story.era_label,
    tier: story.tier,
    isThrowback,
    question: chosen,
  };
}

export function FactsMapsApp() {
  const [progress, setProgress] = useState<PlayerProgress>(createInitialProgress);
  const [hydrated, setHydrated] = useState(false);

  const [activeScreen, setActiveScreen] = useState<ActiveScreen>("discover");
  const [currentStory, setCurrentStory] = useState<StoryCard | null>(null);

  const [storyBatch, setStoryBatch] = useState<StoryCard[]>([]);
  const [activeQuizMode, setActiveQuizMode] = useState<QuizSessionMode>("batch");
  const [activeQuizItems, setActiveQuizItems] = useState<QuizItemWithStory[]>([]);
  const [activeQuizKey, setActiveQuizKey] = useState(0);
  const [lastMemoryOptions, setLastMemoryOptions] =
    useState<MemoryQuizLaunchOptions>({
      tierFilter: "all",
      questionCount: 5,
      prioritizePinDrop: false,
    });

  const [loadingStory, setLoadingStory] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [topicInput, setTopicInput] = useState("");
  const [showTopicBar, setShowTopicBar] = useState(false);
  const [meanwhileStory, setMeanwhileStory] = useState<StoryCard | null>(null);
  const [returnAnchor, setReturnAnchor] = useState<ReturnAnchor | null>(null);
  const [xpToast, setXpToast] = useState<{
    id: number;
    amount: number;
    category: "Discovery XP" | "Recall XP";
    label: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showXpNotification = useCallback(
    (amount: number, category: "Discovery XP" | "Recall XP", label: string) => {
      if (amount <= 0) return;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setXpToast({ id: Date.now(), amount, category, label });
      toastTimerRef.current = setTimeout(() => {
        setXpToast(null);
      }, 2800);
    },
    []
  );

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const activeAbortRef = useRef<AbortController | null>(null);
  const prefetchAbortRef = useRef<AbortController | null>(null);
  const prefetchedRef = useRef<{
    tier: TierId;
    story: StoryCard;
    mode: "gemini" | "curated";
    notice?: string;
  } | null>(null);

  const updateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        void storageAdapter.saveProgress(next);
        return next;
      });
    },
    []
  );

  const prefetchNextStory = useCallback(
    (tier: TierId, extraExcludedTitle?: string) => {
      prefetchAbortRef.current?.abort();
      prefetchedRef.current = null;

      const controller = new AbortController();
      prefetchAbortRef.current = controller;

      const seen = extraExcludedTitle
        ? [...progressRef.current.seenTitles, extraExcludedTitle]
        : progressRef.current.seenTitles;
      const directive = chooseRecommendationDirective(
        progressRef.current.interestProfile
      );

      void fetchNewStory({
        tier,
        excludeTitles: seen,
        recommendationHint: directive?.hint,
        preferredSubject: directive?.targetSubject,
        signal: controller.signal,
      })
        .then((res) => {
          if (!controller.signal.aborted) {
            prefetchedRef.current = { tier, ...res };
          }
        })
        .catch(() => {
          // Silent background prefetch failure is safe to ignore
        });
    },
    []
  );

  const loadStory = useCallback(
    async (tier: TierId, options?: { topic?: string; resetBatch?: boolean }) => {
      const hasTopic = Boolean(options?.topic?.trim());

      // Instant 0ms swap if we already prefetched a story for this tier!
      if (
        !hasTopic &&
        prefetchedRef.current &&
        prefetchedRef.current.tier === tier
      ) {
        const ready = prefetchedRef.current;
        prefetchedRef.current = null;
        setErrorMessage(null);
        setLoadingStory(false);
        setCurrentStory(ready.story);

        setStoryBatch((prev) => {
          const base = options?.resetBatch ? [] : prev;
          if (base.some((s) => s.id === ready.story.id)) return base;
          return [...base, ready.story];
        });

        updateProgress((prev) =>
          recordStoryOpened({ ...prev, activeTier: tier }, ready.story)
        );

        prefetchNextStory(tier, ready.story.title);
        return;
      }

      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      setLoadingStory(true);
      setErrorMessage(null);
      try {
        const seen = progressRef.current.seenTitles;
        const directive = !hasTopic
          ? chooseRecommendationDirective(progressRef.current.interestProfile)
          : null;
        const { story } = await fetchNewStory({
          tier,
          excludeTitles: seen,
          topic: options?.topic,
          recommendationHint: directive?.hint,
          preferredSubject: directive?.targetSubject,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setCurrentStory(story);

        setStoryBatch((prev) => {
          const base = options?.resetBatch ? [] : prev;
          if (base.some((s) => s.id === story.id)) return base;
          return [...base, story];
        });

        updateProgress((prev) =>
          recordStoryOpened({ ...prev, activeTier: tier }, story)
        );

        if (!hasTopic) {
          prefetchNextStory(tier, story.title);
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        console.error(err);
        setErrorMessage(
          "Could not load a new historical story. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingStory(false);
        }
      }
    },
    [prefetchNextStory, updateProgress]
  );

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort();
      prefetchAbortRef.current?.abort();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await storageAdapter.loadProgress();
      if (!active) return;
      setProgress(saved);
      progressRef.current = saved;
      setHydrated(true);
      await loadStory(saved.activeTier, { resetBatch: true });
    })();
    return () => {
      active = false;
    };
  }, [loadStory]);

  const handleTierChange = (tier: TierId) => {
    setActiveScreen("discover");
    if (tier === "kindergarten") {
      setShowTopicBar(false);
    }
    updateProgress((prev) => ({ ...prev, activeTier: tier }));
    void loadStory(tier, { resetBatch: true });
  };

  const markStoryFinished = useCallback(
    (story: StoryCard | null) => {
      if (!story) return;
      const { progress: afterXp, xpAwarded } = recordStoryCompleted(
        progressRef.current,
        story
      );
      const loc = getStoryLocation(story);
      const next = recordInterestSignal(afterXp, {
        type: "story_completed",
        story,
        region: loc?.region,
      });
      progressRef.current = next;
      setProgress(next);
      void storageAdapter.saveProgress(next);
      if (xpAwarded > 0) {
        showXpNotification(xpAwarded, "Discovery XP", "Story completed");
      }
    },
    [showXpNotification]
  );

  const handleSkipStory = useCallback(
    (story: StoryCard) => {
      const loc = getStoryLocation(story);
      updateProgress((prev) =>
        recordInterestSignal(prev, {
          type: "story_skipped",
          story,
          region: loc?.region,
        })
      );
      // Replace current card without counting it toward completion XP
      setStoryBatch((prev) => prev.filter((s) => s.id !== story.id));
      void loadStory(progressRef.current.activeTier, {
        topic: topicInput.trim() || undefined,
      });
    },
    [loadStory, topicInput, updateProgress]
  );

  const handleExploreCountry = useCallback(
    (countryName: string) => {
      updateProgress((prev) =>
        recordInterestSignal(prev, {
          type: "country_explored",
          country: countryName,
        })
      );
    },
    [updateProgress]
  );

  const handleOpenMeanwhileEvent = useCallback(
    (event: MeanwhileEvent) => {
      if (currentStory) {
        setReturnAnchor({
          label: `Return to Starting Story: ${currentStory.title}`,
          targetScreen: "discover",
          story: currentStory,
          batch: storyBatch,
        });
      }
      setMeanwhileStory(null);
      setActiveScreen("discover");
      updateProgress((prev) =>
        recordInterestSignal(prev, {
          type: "topic_selected",
          topic: event.topic_query,
        })
      );
      void loadStory(progressRef.current.activeTier, {
        topic: `${event.title} (${event.year_label}, ${event.location_name})`,
        resetBatch: false,
      });
    },
    [currentStory, storyBatch, loadStory, updateProgress]
  );

  const handleOpenTimelineStory = useCallback(
    (payload: { topic: string; savedStory?: StoryCard }) => {
      setReturnAnchor({
        label: "Return to History Timeline",
        targetScreen: "timeline",
      });
      setActiveScreen("discover");
      if (payload.savedStory) {
        setCurrentStory(payload.savedStory);
        setStoryBatch([payload.savedStory]);
        setLoadingStory(false);
        return;
      }
      updateProgress((prev) =>
        recordInterestSignal(prev, {
          type: "topic_selected",
          topic: payload.topic,
        })
      );
      void loadStory(progressRef.current.activeTier, {
        topic: payload.topic,
        resetBatch: true,
      });
    },
    [loadStory, updateProgress]
  );

  const handleReturnToAnchor = () => {
    if (!returnAnchor) return;
    if (returnAnchor.targetScreen === "timeline") {
      setReturnAnchor(null);
      setActiveScreen("timeline");
      return;
    }
    if (returnAnchor.story) {
      setCurrentStory(returnAnchor.story);
      if (returnAnchor.batch) setStoryBatch(returnAnchor.batch);
    }
    setReturnAnchor(null);
    setActiveScreen("discover");
  };

  const handleResetInterests = () => {
    updateProgress((prev) => resetInterestPreferences(prev));
  };

  const handleFollowUpAsked = useCallback(
    (story: StoryCard, question: string): number => {
      const { progress: afterXp, xpAwarded } = recordFollowUpAsked(
        progressRef.current,
        story.title,
        question
      );
      const loc = getStoryLocation(story);
      const next = recordInterestSignal(afterXp, {
        type: "follow_up_asked",
        story,
        region: loc?.region,
      });
      progressRef.current = next;
      setProgress(next);
      void storageAdapter.saveProgress(next);
      if (xpAwarded > 0) {
        showXpNotification(xpAwarded, "Discovery XP", "Follow-up curiosity");
      }
      return xpAwarded;
    },
    [showXpNotification]
  );

  /**
   * Discovery Quiz: transitions from the 3-story Discover screen to the dedicated,
   * spoiler-free Quiz Screen testing strictly the 3 stories the player just completed.
   */
  const handleLaunchBatchQuiz = () => {
    if (storyBatch.length === 0) return;
    markStoryFinished(currentStory);

    const batchQuestions: QuizItemWithStory[] = [];
    for (const story of storyBatch) {
      const item = pickPrimaryQuestion(story, true, false);
      if (item) batchQuestions.push(item);
    }

    const shuffled = shuffleArray(batchQuestions);
    if (shuffled.length === 0) return;

    setActiveQuizMode("batch");
    setActiveQuizItems(shuffled);
    setActiveQuizKey((k) => k + 1);
    setActiveScreen("quiz");
  };

  /**
   * Memory Quiz: tests recall across the player's full history of past stories,
   * prioritizing questions previously answered incorrectly and older stories.
   */
  const handleStartMemoryQuiz = (options: MemoryQuizLaunchOptions) => {
    setLastMemoryOptions(options);

    const items = selectPrioritizedMemoryQuizItems(progressRef.current, {
      tierFilter: options.tierFilter,
      questionCount: options.questionCount,
      prioritizePinDrop: options.prioritizePinDrop,
    });

    if (items.length === 0) return;

    setActiveQuizMode("memory");
    setActiveQuizItems(items);
    setActiveQuizKey((k) => k + 1);
    setActiveScreen("quiz");
  };

  const handleQuizAnswerRecorded = (
    item: QuizItemWithStory,
    isCorrect: boolean
  ) => {
    const result = recordQuizAnswer(progressRef.current, {
      storyTitle: item.storyTitle,
      questionText: item.question.question,
      isCorrect,
    });
    const matchedStory = progressRef.current.savedStories.find(
      (s) => normalizeKey(s.title) === normalizeKey(item.storyTitle)
    );
    const withSignal = matchedStory
      ? recordInterestSignal(result.progress, {
          type: "quiz_participated",
          story: matchedStory,
          region: getStoryLocation(matchedStory)?.region,
        })
      : result.progress;
    progressRef.current = withSignal;
    setProgress(withSignal);
    void storageAdapter.saveProgress(withSignal);
    if (result.totalXpAwarded > 0) {
      showXpNotification(
        result.totalXpAwarded,
        "Recall XP",
        result.longTermRecallXpAwarded > 0
          ? "7+ day memory recall!"
          : "Correct answer"
      );
    }
    return {
      baseXpAwarded: result.baseXpAwarded,
      longTermRecallXpAwarded: result.longTermRecallXpAwarded,
      totalXpAwarded: result.totalXpAwarded,
      alreadyMastered: result.alreadyMastered,
    };
  };

  const handlePinDropRecorded = (
    item: QuizItemWithStory,
    result: PinDropResult
  ) => {
    const outcome = recordPinDropStamp(progressRef.current, {
      storyId: item.storyId,
      title: item.storyTitle,
      era_label: item.eraLabel,
      tier: item.tier,
      location_name: item.question.location_pin.location_name,
      latitude: item.question.location_pin.latitude,
      longitude: item.question.location_pin.longitude,
      distanceKm: result.distanceKm,
      bonusPoints: result.bonusPoints,
    });
    progressRef.current = outcome.progress;
    setProgress(outcome.progress);
    void storageAdapter.saveProgress(outcome.progress);
    if (outcome.xpAwarded > 0) {
      showXpNotification(outcome.xpAwarded, "Recall XP", "Pin Drop accuracy");
    }
    return {
      xpAwarded: outcome.xpAwarded,
      alreadyAwarded: outcome.alreadyAwarded,
    };
  };

  const handleQuizRoundCompleted = (payload: {
    storyTitles: string[];
    isFlawless: boolean;
  }): number => {
    const { progress: next, flawlessBonusXp } = recordQuizCompleted(
      progressRef.current,
      payload
    );
    progressRef.current = next;
    setProgress(next);
    void storageAdapter.saveProgress(next);
    if (flawlessBonusXp > 0) {
      showXpNotification(flawlessBonusXp, "Recall XP", "Flawless quiz bonus!");
    }
    return flawlessBonusXp;
  };

  const handleFinishQuiz = () => {
    setActiveScreen("discover");
    void loadStory(progressRef.current.activeTier, { resetBatch: true });
  };

  const handleOpenPassportFromQuiz = () => {
    if (activeQuizMode === "batch") {
      setStoryBatch([]);
    }
    setActiveScreen("passport");
  };

  const handleReopenSavedStory = (story: StoryCard) => {
    setCurrentStory(story);
    setStoryBatch([story]);
    setActiveScreen("discover");
  };

  const handleResetProgress = async () => {
    const fresh = await storageAdapter.resetProgress();
    setProgress(fresh);
    progressRef.current = fresh;
    setStoryBatch([]);
    setActiveScreen("discover");
    void loadStory(fresh.activeTier, { resetBatch: true });
  };

  const level = getExplorerLevel(progress.xp);
  const activeTierCfg = TIERS[progress.activeTier];

  return (
    <div className="min-h-screen bg-parchment-100 text-ink-900">
      {/* Sticky Editorial Top Navigation & HUD */}
      <header className="sticky top-0 z-30 border-b border-parchment-300/80 bg-parchment-50/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveScreen("discover")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink-900 text-gold-400 shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="font-serif text-lg font-extrabold leading-none tracking-tight text-ink-900">
                Facts&amp;Maps
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-ink-500">
                Global History &amp; Atlas Discovery
              </div>
            </div>
          </button>

          {/* HUD Pills: Streak + XP + Screen Nav */}
          <div className="flex items-center gap-2">
            <div
              title="Daily Discovery Streak"
              className="hidden items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-terracotta-600 md:inline-flex"
            >
              <Flame className="h-3.5 w-3.5 fill-terracotta-500 text-terracotta-500" />
              <span>{progress.streak}d</span>
            </div>

            <div
              title={`Level ${level.level}: ${level.title} • Discovery: ${progress.discoveryXp} XP | Recall: ${progress.recallXp} XP`}
              className="hidden items-center gap-1.5 rounded-full border border-parchment-300 bg-parchment-100 px-3 py-1 text-xs font-bold text-ink-900 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              <AnimatedCounter value={progress.xp} suffix=" XP" />
            </div>

            <nav
              aria-label="Primary screens"
              className="flex items-center rounded-full border border-parchment-300 bg-parchment-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setActiveScreen("discover")}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition sm:px-3 ${
                  activeScreen === "discover"
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen("timeline")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition sm:px-3 ${
                  activeScreen === "timeline"
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Timeline</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen("memory")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition sm:px-3 ${
                  activeScreen === "memory" ||
                  (activeScreen === "quiz" && activeQuizMode === "memory")
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                <Brain className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Memory Quiz</span>
                <span className="sm:hidden">Quiz</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen("passport")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition sm:px-3 ${
                  activeScreen === "passport"
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Passport</span>
                {progress.passportStamps.length > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 text-[10px] ${
                      activeScreen === "passport"
                        ? "bg-gold-500 text-ink-900"
                        : "bg-atlas-100 text-atlas-800"
                    }`}
                  >
                    {progress.passportStamps.length}
                  </span>
                )}
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Floating XP Toast — Distinguishes Discovery XP vs. Recall XP */}
      <AnimatePresence>
        {xpToast && (
          <motion.div
            key={xpToast.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2"
          >
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold shadow-lg backdrop-blur ${
                xpToast.category === "Recall XP"
                  ? "border-atlas-600/30 bg-atlas-800/95 text-parchment-50"
                  : "border-amber-400/50 bg-ink-900/95 text-parchment-50"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-400" />
              <span>
                +{xpToast.amount} {xpToast.category}
              </span>
              <span className="text-parchment-300">• {xpToast.label}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Editorial Stage — Completely Separate Screens */}
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
        {activeScreen === "quiz" ? (
          /* DEDICATED QUIZ SCREEN — Story cards are completely unmounted/hidden! */
          <QuizGate
            key={activeQuizKey}
            mode={activeQuizMode}
            items={activeQuizItems}
            awardedPinDropTitles={progress.xpLedger.pinDropAwardedKeys}
            onAnswerRecorded={handleQuizAnswerRecorded}
            onPinDropRecorded={handlePinDropRecorded}
            onQuizRoundCompleted={handleQuizRoundCompleted}
            onFinishQuiz={handleFinishQuiz}
            onPlayMemoryQuizAgain={() => handleStartMemoryQuiz(lastMemoryOptions)}
            onOpenMemoryHub={() => setActiveScreen("memory")}
            onOpenPassport={handleOpenPassportFromQuiz}
            onAbandonQuiz={() =>
              setActiveScreen(
                activeQuizMode === "memory" ? "memory" : "discover"
              )
            }
          />
        ) : activeScreen === "timeline" ? (
          /* DEDICATED INTERACTIVE HISTORY TIMELINE SCREEN */
          <TimelineExplorer
            progress={progress}
            onOpenTimelineStory={handleOpenTimelineStory}
            onCountryExplored={handleExploreCountry}
          />
        ) : activeScreen === "memory" ? (
          /* DEDICATED MEMORY QUIZ HUB — Quiz across past stories */
          <MemoryQuizHub
            progress={progress}
            onStartMemoryQuiz={handleStartMemoryQuiz}
            onGoDiscover={() => setActiveScreen("discover")}
          />
        ) : activeScreen === "passport" ? (
          /* PASSPORT WORLD MAP SCREEN */
          <PassportView
            progress={progress}
            onSelectSavedStory={handleReopenSavedStory}
            onOpenMemoryQuiz={() => setActiveScreen("memory")}
            onResetInterests={handleResetInterests}
            onResetProgress={handleResetProgress}
          />
        ) : (
          /* DISCOVER SCREEN — Read/Listen to 3 stories before entering Discovery Quiz */
          <div className="space-y-5">
            {returnAnchor && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-atlas-500/35 bg-atlas-50 px-4 py-2.5 text-xs">
                <button
                  type="button"
                  onClick={handleReturnToAnchor}
                  className="inline-flex items-center gap-1.5 font-bold text-atlas-800 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {returnAnchor.label}
                </button>
                <button
                  type="button"
                  onClick={() => setReturnAnchor(null)}
                  className="text-ink-500 hover:text-ink-900"
                >
                  Dismiss
                </button>
              </div>
            )}
            <section
              aria-label="Difficulty tier selection"
              className="space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                    Choose Your Discovery Tier
                  </span>
                  <span className="ml-2 hidden text-xs text-ink-500 sm:inline">
                    — {activeTierCfg.tagline}
                  </span>
                </div>
                {progress.activeTier !== "kindergarten" && (
                  <button
                    type="button"
                    onClick={() => setShowTopicBar((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-parchment-300 bg-parchment-50 px-3 py-1 text-xs font-semibold text-ink-700 transition hover:border-atlas-500 hover:text-atlas-800"
                  >
                    <Search className="h-3 w-3" />
                    {showTopicBar ? "Hide Topic Filter" : "Pick a Topic"}
                  </button>
                )}
              </div>

              <TierSelector
                activeTier={progress.activeTier}
                onChangeTier={handleTierChange}
                disabled={loadingStory}
              />

              <AnimatePresence>
                {showTopicBar && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (topicInput.trim()) {
                        updateProgress((prev) =>
                          recordInterestSignal(prev, {
                            type: "topic_selected",
                            topic: topicInput.trim(),
                          })
                        );
                      }
                      void loadStory(progress.activeTier, {
                        topic: topicInput,
                      });
                    }}
                    className="flex items-center gap-2 overflow-hidden pt-1"
                  >
                    <input
                      type="text"
                      value={topicInput}
                      onChange={(e) => setTopicInput(e.target.value)}
                      placeholder="e.g., Silk Road inventions, ancient Japan, strange Olympics, space race..."
                      className="w-full rounded-2xl border border-parchment-300 bg-parchment-50 px-4 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus:border-atlas-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loadingStory || !topicInput.trim()}
                      className="shrink-0 rounded-2xl bg-ink-900 px-4 py-2.5 text-sm font-bold text-parchment-50 transition hover:bg-ink-700 disabled:opacity-50"
                    >
                      Explore
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </section>

            {errorMessage ? (
              <div className="rounded-3xl border border-terracotta-500/30 bg-parchment-50 p-8 text-center shadow-card">
                <p className="text-sm font-semibold text-terracotta-600">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => void loadStory(progress.activeTier)}
                  className="mt-4 rounded-2xl bg-terracotta-500 px-5 py-2.5 text-sm font-bold text-white"
                >
                  Try Again
                </button>
              </div>
            ) : !hydrated || (loadingStory && !currentStory) ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 rounded-3xl border border-parchment-300 bg-parchment-50 p-8 shadow-card">
                <Loader2 className="h-8 w-8 animate-spin text-terracotta-500" />
                <div className="font-serif text-lg font-bold text-ink-900">
                  Unrolling your next historical story...
                </div>
                <p className="text-xs text-ink-500">
                  Calibrating depth for {activeTierCfg.name} ({activeTierCfg.ageRange})
                </p>
              </div>
            ) : currentStory ? (
              <AnimatePresence mode="wait">
                <StoryDeckCard
                  key={currentStory.id}
                  story={currentStory}
                  storiesInBatch={storyBatch.length}
                  quizGateTarget={QUIZ_GATE_TARGET}
                  loadingNext={loadingStory}
                  isPinDropCompleted={progress.passportStamps.some(
                    (s) =>
                      normalizeKey(s.title) ===
                        normalizeKey(currentStory.title) &&
                      s.bestDistanceKm !== null
                  )}
                  isStoryCompleted={progress.xpLedger.completedStoryKeys.includes(
                    normalizeKey(currentStory.title)
                  )}
                  onFollowUpAsked={handleFollowUpAsked}
                  onStoryAudioFinished={markStoryFinished}
                  onExploreCountry={handleExploreCountry}
                  onOpenMeanwhile={(s) => {
                    markStoryFinished(s);
                    setMeanwhileStory(s);
                  }}
                  onSkipStory={handleSkipStory}
                  onNextStory={() => {
                    markStoryFinished(currentStory);
                    void loadStory(progress.activeTier, {
                      topic: topicInput.trim() || undefined,
                    });
                  }}
                  onLaunchQuiz={handleLaunchBatchQuiz}
                />
              </AnimatePresence>
            ) : null}
          </div>
        )}
      </main>

      {/* Request 9: Meanwhile, Around the World Slide-Up Drawer */}
      <AnimatePresence>
        {meanwhileStory && (
          <MeanwhileDrawer
            story={meanwhileStory}
            onOpenEventStory={handleOpenMeanwhileEvent}
            onClose={() => setMeanwhileStory(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
