"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { CountryDiscoveryGame } from "@/components/CountryDiscoveryGame";
import { LeftNavSidebar, type NavScreen } from "@/components/LeftNavSidebar";
import { MeanwhileDrawer } from "@/components/MeanwhileDrawer";
import {
  MemoryQuizHub,
  type MemoryQuizLaunchOptions,
} from "@/components/MemoryQuizHub";
import { OriginsSeriesView } from "@/components/OriginsSeriesView";
import { PassportView } from "@/components/PassportView";
import { QuizGate, type QuizSessionMode } from "@/components/QuizGate";
import { StoryDeckCard } from "@/components/StoryDeckCard";
import { TierSelector } from "@/components/TierSelector";
import { TimelineExplorer } from "@/components/TimelineExplorer";
import { fetchNewStory } from "@/lib/api";
import { buildExclusionTokensForStory, isDuplicateStory } from "@/lib/dedup";
import { getStoryLocation, type PinDropResult } from "@/lib/geo";
import { chooseRecommendationDirective } from "@/lib/interests";
import { initNativeIOSExperience } from "@/lib/ios-native";
import {
  createInitialProgress,
  normalizeKey,
  recordCountryQuizCompleted,
  recordFollowUpAsked,
  recordInterestSignal,
  recordOriginsChapterCompleted,
  recordOriginsRippleExplored,
  recordPinDropStamp,
  recordQuizAnswer,
  recordQuizCompleted,
  recordStoryCompleted,
  recordStoryKnownAndSkipped,
  recordStoryOpened,
  resetInterestPreferences,
  selectPrioritizedMemoryQuizItems,
  storageAdapter,
} from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type {
  MeanwhileEvent,
  PlayerProgress,
  QuizItemWithStory,
  StoryCard,
  TierId,
} from "@/types/game";

const QUIZ_GATE_TARGET = 3;

type ActiveScreen = NavScreen;

const NAV_COLLAPSED_STORAGE_KEY = "facts_and_maps_nav_collapsed_v1";

interface ReturnAnchor {
  label: string;
  targetScreen: ActiveScreen;
  story?: StoryCard;
  batch?: StoryCard[];
  arrivedContext?: {
    locationName: string;
    yearLabel: string;
    title: string;
  };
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
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loadingContextLabel, setLoadingContextLabel] = useState<string | null>(
    null
  );
  const [quizReturnScreen, setQuizReturnScreen] = useState<
    "discover" | "memory" | "series"
  >("discover");
  const [currentStory, setCurrentStory] = useState<StoryCard | null>(null);

  const scrollToPageTop = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    void initNativeIOSExperience();
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(NAV_COLLAPSED_STORAGE_KEY);
      if (saved === "1") setNavCollapsed(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleNavCollapse = useCallback(() => {
    setNavCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(NAV_COLLAPSED_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const [storyBatch, setStoryBatch] = useState<StoryCard[]>([]);
  const [seriesStoryBatch, setSeriesStoryBatch] = useState<StoryCard[]>([]);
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
    async (
      tier: TierId,
      options?: {
        topic?: string;
        resetBatch?: boolean;
        clearCurrentWhileLoading?: boolean;
        loadingLabel?: string;
        scrollTopOnStart?: boolean;
        scrollTopOnComplete?: boolean;
      }
    ) => {
      const hasTopic = Boolean(options?.topic?.trim());

      if (options?.scrollTopOnStart) {
        scrollToPageTop();
      }

      // Instant 0ms swap if we already prefetched an unseen story for this tier!
      if (
        !hasTopic &&
        prefetchedRef.current &&
        prefetchedRef.current.tier === tier &&
        !isDuplicateStory(
          prefetchedRef.current.story.title,
          prefetchedRef.current.story.image_search_query,
          progressRef.current.seenTitles
        )
      ) {
        const ready = prefetchedRef.current;
        prefetchedRef.current = null;
        setErrorMessage(null);
        setLoadingContextLabel(null);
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

        if (options?.scrollTopOnComplete) {
          scrollToPageTop();
        }

        prefetchNextStory(tier, ready.story.title);
        return;
      }

      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      if (options?.clearCurrentWhileLoading) {
        setCurrentStory(null);
      }
      setLoadingContextLabel(options?.loadingLabel ?? null);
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

        if (options?.scrollTopOnComplete) {
          scrollToPageTop();
        }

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
          setLoadingContextLabel(null);
        }
      }
    },
    [prefetchNextStory, scrollToPageTop, updateProgress]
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
    if (tier === "kindergarten") {
      setShowTopicBar(false);
    }
    updateProgress((prev) => ({ ...prev, activeTier: tier }));
    if (activeScreen !== "series" && activeScreen !== "countries") {
      setActiveScreen("discover");
      void loadStory(tier, { resetBatch: true });
    } else {
      // Keep user in Series or Countries while refreshing Discover prefetch in background
      prefetchNextStory(tier);
    }
  };

  const handleCountryQuizCompleted = useCallback(
    (payload: {
      countryId: string;
      countryName: string;
      recallXpEarned: number;
      discoveryXpEarned: number;
      correctCount: number;
      totalCount: number;
    }): number => {
      const { progress: next, xpAwarded } = recordCountryQuizCompleted(
        progressRef.current,
        payload
      );
      progressRef.current = next;
      setProgress(next);
      void storageAdapter.saveProgress(next);
      if (xpAwarded > 0) {
        showXpNotification(
          xpAwarded,
          "Recall XP",
          `${payload.countryName} Country Challenge`
        );
      }
      return xpAwarded;
    },
    [showXpNotification]
  );

  const handleSeriesStoryOpened = useCallback(
    (story: StoryCard) => {
      updateProgress((prev) => recordStoryOpened(prev, story));
      setSeriesStoryBatch((prev) => {
        if (
          prev.some(
            (s) =>
              s.id === story.id ||
              normalizeKey(s.title) === normalizeKey(story.title)
          )
        ) {
          return prev;
        }
        return [...prev, story];
      });
    },
    [updateProgress]
  );

  const handleSeriesChapterFinished = useCallback(
    (chapterId: string, story: StoryCard) => {
      const { progress: afterXp, xpAwarded } = recordStoryCompleted(
        progressRef.current,
        story
      );
      const loc = getStoryLocation(story);
      const withInterest = recordInterestSignal(afterXp, {
        type: "story_completed",
        story,
        region: loc?.region,
      });
      const next = recordOriginsChapterCompleted(withInterest, chapterId);
      progressRef.current = next;
      setProgress(next);
      void storageAdapter.saveProgress(next);
      if (xpAwarded > 0) {
        showXpNotification(xpAwarded, "Discovery XP", "Chapter completed");
      }
    },
    [showXpNotification]
  );

  const handleSeriesRippleFinished = useCallback(
    (rippleId: string, chapterId: string, story: StoryCard) => {
      const { progress: afterXp, xpAwarded } = recordStoryCompleted(
        progressRef.current,
        story
      );
      const loc = getStoryLocation(story);
      const withInterest = recordInterestSignal(afterXp, {
        type: "story_completed",
        story,
        region: loc?.region,
      });
      const next = recordOriginsRippleExplored(
        withInterest,
        rippleId,
        chapterId
      );
      progressRef.current = next;
      setProgress(next);
      void storageAdapter.saveProgress(next);
      if (xpAwarded > 0) {
        showXpNotification(xpAwarded, "Discovery XP", "Future ripple explored");
      }
    },
    [showXpNotification]
  );

  const handleLaunchSeriesBatchQuiz = useCallback((stories: StoryCard[]) => {
    const questions: QuizItemWithStory[] = [];
    for (const story of stories) {
      const item = pickPrimaryQuestion(story, true, false);
      if (item) questions.push(item);
    }
    const shuffled = shuffleArray(questions);
    if (shuffled.length === 0) return;

    setActiveQuizMode("series");
    setQuizReturnScreen("series");
    setActiveQuizItems(shuffled);
    setActiveQuizKey((k) => k + 1);
    setActiveScreen("quiz");
  }, []);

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
      const nextProgress = recordStoryKnownAndSkipped(
        progressRef.current,
        story,
        loc?.region
      );
      progressRef.current = nextProgress;
      setProgress(nextProgress);
      void storageAdapter.saveProgress(nextProgress);

      // Discard stale prefetch if it overlaps the known/seen list
      if (
        prefetchedRef.current &&
        isDuplicateStory(
          prefetchedRef.current.story.title,
          prefetchedRef.current.story.image_search_query,
          nextProgress.seenTitles
        )
      ) {
        prefetchedRef.current = null;
      }

      // Remove skipped story from the Discovery Quiz batch so it NEVER counts toward the quiz
      setStoryBatch((prev) =>
        prev.filter(
          (s) =>
            s.id !== story.id &&
            normalizeKey(s.title) !== normalizeKey(story.title)
        )
      );

      // Also pass its exclusion tokens right into the next story load
      const extraSeen = buildExclusionTokensForStory(story);
      progressRef.current = {
        ...nextProgress,
        seenTitles: Array.from(
          new Set([...nextProgress.seenTitles, ...extraSeen])
        ).slice(-500),
      };

      void loadStory(progressRef.current.activeTier, {
        topic: topicInput.trim() || undefined,
        clearCurrentWhileLoading: true,
        loadingLabel: "Got it — finding a brand-new story you haven't seen yet...",
        scrollTopOnStart: true,
        scrollTopOnComplete: true,
      });
    },
    [loadStory, topicInput]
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
      const arrivedContext = {
        locationName: event.location_name,
        yearLabel: event.year_label,
        title: event.title,
      };
      if (activeScreen === "series") {
        setReturnAnchor({
          label: "Return to How the World Came to Be",
          targetScreen: "series",
          arrivedContext,
        });
      } else if (currentStory) {
        setReturnAnchor({
          label: `Return to Starting Story: ${currentStory.title}`,
          targetScreen: "discover",
          story: currentStory,
          batch: storyBatch,
          arrivedContext,
        });
      }
      setMeanwhileStory(null);
      setActiveScreen("discover");
      scrollToPageTop();
      updateProgress((prev) =>
        recordInterestSignal(prev, {
          type: "topic_selected",
          topic: event.topic_query,
        })
      );
      void loadStory(progressRef.current.activeTier, {
        topic: `${event.title} (${event.year_label}, ${event.location_name})`,
        resetBatch: false,
        clearCurrentWhileLoading: true,
        loadingLabel: `Traveling to ${event.location_name} (${event.year_label}) — ${event.title}`,
        scrollTopOnStart: true,
        scrollTopOnComplete: true,
      });
    },
    [
      activeScreen,
      currentStory,
      storyBatch,
      loadStory,
      scrollToPageTop,
      updateProgress,
    ]
  );

  const handleOpenTimelineStory = useCallback(
    (payload: { topic: string; savedStory?: StoryCard }) => {
      setReturnAnchor({
        label: "Return to History Timeline",
        targetScreen: "timeline",
      });
      setActiveScreen("discover");
      scrollToPageTop();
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
        clearCurrentWhileLoading: true,
        loadingLabel: `Opening from History Timeline: ${payload.topic}`,
        scrollTopOnStart: true,
        scrollTopOnComplete: true,
      });
    },
    [loadStory, scrollToPageTop, updateProgress]
  );

  const handleReturnToAnchor = () => {
    if (!returnAnchor) return;
    scrollToPageTop();
    if (returnAnchor.targetScreen === "timeline") {
      setReturnAnchor(null);
      setActiveScreen("timeline");
      return;
    }
    if (returnAnchor.targetScreen === "series") {
      setReturnAnchor(null);
      setActiveScreen("series");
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
    setQuizReturnScreen("discover");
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
    setQuizReturnScreen("memory");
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
    if (quizReturnScreen === "series") {
      setSeriesStoryBatch([]);
      setActiveScreen("series");
      return;
    }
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

  const activeTierCfg = TIERS[progress.activeTier];

  return (
    <div
      className={`min-h-screen bg-parchment-100 text-ink-900 lg:transition-[padding] lg:duration-200 ${
        navCollapsed ? "lg:pl-[76px]" : "lg:pl-64"
      }`}
    >
      {/* Responsive Left Navigation Sidebar (Collapsible on Desktop + Drawer on Mobile) */}
      <LeftNavSidebar
        activeScreen={activeScreen}
        activeQuizMode={activeQuizMode}
        progress={progress}
        collapsed={navCollapsed}
        onToggleCollapse={handleToggleNavCollapse}
        mobileOpen={mobileNavOpen}
        onOpenMobile={() => setMobileNavOpen(true)}
        onCloseMobile={() => setMobileNavOpen(false)}
        onSelectScreen={(screen) => {
          setActiveScreen(screen);
          scrollToPageTop();
        }}
      />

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
            className={`pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 lg:top-6 ${
              navCollapsed
                ? "lg:left-[calc(50%+2.375rem)]"
                : "lg:left-[calc(50%+8rem)]"
            }`}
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
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:pb-16">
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
            onAbandonQuiz={() => setActiveScreen(quizReturnScreen)}
          />
        ) : activeScreen === "countries" ? (
          /* GAME 2: DISCOVER COUNTRIES: CITIES, FACTS, & FLAGS */
          <CountryDiscoveryGame
            progress={progress}
            onChangeTier={handleTierChange}
            onCountryQuizCompleted={handleCountryQuizCompleted}
          />
        ) : activeScreen === "series" ? (
          /* GUIDED CHRONOLOGICAL SERIES: "HOW THE WORLD CAME TO BE" */
          <OriginsSeriesView
            progress={progress}
            seriesBatch={seriesStoryBatch}
            onChangeTier={handleTierChange}
            onSeriesStoryOpened={handleSeriesStoryOpened}
            onSeriesChapterFinished={handleSeriesChapterFinished}
            onSeriesRippleFinished={handleSeriesRippleFinished}
            onFollowUpAsked={handleFollowUpAsked}
            onExploreCountry={handleExploreCountry}
            onOpenMeanwhile={(s) => setMeanwhileStory(s)}
            onLaunchSeriesBatchQuiz={handleLaunchSeriesBatchQuiz}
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
              <motion.div
                key={`${returnAnchor.label}-${returnAnchor.arrivedContext?.title ?? ""}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-atlas-500/40 bg-atlas-50 px-4 py-3 text-xs shadow-2xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReturnToAnchor}
                    className="inline-flex items-center gap-1.5 font-bold text-atlas-800 hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    {returnAnchor.label}
                  </button>
                  {returnAnchor.arrivedContext && !loadingStory && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Loaded: {returnAnchor.arrivedContext.locationName} (
                      {returnAnchor.arrivedContext.yearLabel})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setReturnAnchor(null)}
                  className="text-ink-500 hover:text-ink-900"
                >
                  Dismiss
                </button>
              </motion.div>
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
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex min-h-[380px] flex-col items-center justify-center gap-3 rounded-3xl border border-parchment-300 bg-parchment-50 p-8 text-center shadow-card"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta-500/10 text-terracotta-600">
                  {loadingContextLabel ? (
                    <MapPin className="h-6 w-6 animate-bounce" />
                  ) : (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  )}
                </div>
                <div className="max-w-md font-serif text-lg font-bold text-ink-900">
                  {loadingContextLabel ?? "Unrolling your next historical story..."}
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-ink-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta-500" />
                  Calibrating depth for {activeTierCfg.name} ({activeTierCfg.ageRange})
                </p>
              </motion.div>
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
                      scrollTopOnComplete: true,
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
