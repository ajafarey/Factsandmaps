"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Compass,
  Flame,
  Globe2,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { PassportView } from "@/components/PassportView";
import { QuizGate } from "@/components/QuizGate";
import { StoryDeckCard } from "@/components/StoryDeckCard";
import { TierSelector } from "@/components/TierSelector";
import { fetchNewStory } from "@/lib/api";
import type { PinDropResult } from "@/lib/geo";
import {
  createInitialProgress,
  recordPinDropStamp,
  recordQuizAnswer,
  recordQuizCompleted,
  recordStoryDiscovered,
  storageAdapter,
} from "@/lib/storage";
import { TIERS, getExplorerLevel } from "@/lib/tiers";
import type {
  PlayerProgress,
  QuizItemWithStory,
  StoryCard,
  TierId,
} from "@/types/game";

const QUIZ_GATE_TARGET = 3;

type ActiveTab = "discover" | "passport";

export function FactsMapsApp() {
  const [progress, setProgress] = useState<PlayerProgress>(createInitialProgress);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [currentStory, setCurrentStory] = useState<StoryCard | null>(null);
  const [storyMode, setStoryMode] = useState<"gemini" | "curated">("curated");
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  const [storyBatch, setStoryBatch] = useState<StoryCard[]>([]);
  const [inQuizGate, setInQuizGate] = useState(false);
  const [loadingStory, setLoadingStory] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [topicInput, setTopicInput] = useState("");
  const [showTopicBar, setShowTopicBar] = useState(false);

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

      void fetchNewStory({
        tier,
        excludeTitles: seen,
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
        setStoryMode(ready.mode);
        setModeNotice(ready.notice ?? null);

        setStoryBatch((prev) => {
          const base = options?.resetBatch ? [] : prev;
          if (base.some((s) => s.id === ready.story.id)) return base;
          return [...base, ready.story];
        });

        updateProgress((prev) =>
          recordStoryDiscovered({ ...prev, activeTier: tier }, ready.story)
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
        const { story, mode, notice } = await fetchNewStory({
          tier,
          excludeTitles: seen,
          topic: options?.topic,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setCurrentStory(story);
        setStoryMode(mode);
        setModeNotice(notice ?? null);

        setStoryBatch((prev) => {
          const base = options?.resetBatch ? [] : prev;
          if (base.some((s) => s.id === story.id)) return base;
          return [...base, story];
        });

        updateProgress((prev) =>
          recordStoryDiscovered({ ...prev, activeTier: tier }, story)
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
    setInQuizGate(false);
    setActiveTab("discover");
    updateProgress((prev) => ({ ...prev, activeTier: tier }));
    void loadStory(tier, { resetBatch: true });
  };

  const quizItems: QuizItemWithStory[] = useMemo(() => {
    const items: QuizItemWithStory[] = [];
    for (const story of storyBatch) {
      const sortedQs = [...story.quiz_questions].sort(
        (a, b) => Number(b.location_pin.eligible) - Number(a.location_pin.eligible)
      );
      for (const q of sortedQs.slice(0, 2)) {
        items.push({
          storyId: story.id,
          storyTitle: story.title,
          eraLabel: story.era_label,
          tier: story.tier,
          question: q,
        });
      }
    }
    return items.slice(0, 5);
  }, [storyBatch]);

  const handleLaunchQuiz = () => {
    if (quizItems.length === 0) return;
    setInQuizGate(true);
  };

  const handleQuizAnswerRecorded = (isCorrect: boolean) => {
    updateProgress((prev) => recordQuizAnswer(prev, isCorrect));
  };

  const handlePinDropRecorded = (
    item: QuizItemWithStory,
    result: PinDropResult
  ) => {
    updateProgress((prev) =>
      recordPinDropStamp(prev, {
        storyId: item.storyId,
        title: item.storyTitle,
        era_label: item.eraLabel,
        tier: item.tier,
        location_name: item.question.location_pin.location_name,
        latitude: item.question.location_pin.latitude,
        longitude: item.question.location_pin.longitude,
        distanceKm: result.distanceKm,
        bonusPoints: result.bonusPoints,
      })
    );
  };

  const handleFinishQuiz = () => {
    updateProgress((prev) => recordQuizCompleted(prev));
    setInQuizGate(false);
    void loadStory(progressRef.current.activeTier, { resetBatch: true });
  };

  const handleOpenPassportFromQuiz = () => {
    updateProgress((prev) => recordQuizCompleted(prev));
    setInQuizGate(false);
    setStoryBatch([]);
    setActiveTab("passport");
  };

  const handleReopenSavedStory = (story: StoryCard) => {
    setCurrentStory(story);
    setStoryBatch([story]);
    setInQuizGate(false);
    setActiveTab("discover");
  };

  const handleResetProgress = async () => {
    const fresh = await storageAdapter.resetProgress();
    setProgress(fresh);
    progressRef.current = fresh;
    setStoryBatch([]);
    setInQuizGate(false);
    setActiveTab("discover");
    void loadStory(fresh.activeTier, { resetBatch: true });
  };

  const level = getExplorerLevel(progress.xp);
  const activeTierCfg = TIERS[progress.activeTier];

  return (
    <div className="min-h-screen bg-parchment-100 text-ink-900">
      {/* Sticky Editorial Top Navigation & HUD */}
      <header className="sticky top-0 z-30 border-b border-parchment-300/80 bg-parchment-50/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("discover");
              setInQuizGate(false);
            }}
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

          {/* HUD Pills: Streak + XP + Nav */}
          <div className="flex items-center gap-2">
            <div
              title="Daily Discovery Streak"
              className="hidden items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-terracotta-600 sm:inline-flex"
            >
              <Flame className="h-3.5 w-3.5 fill-terracotta-500 text-terracotta-500" />
              <span>{progress.streak}d</span>
            </div>

            <div
              title={`Level ${level.level}: ${level.title}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-parchment-300 bg-parchment-100 px-3 py-1 text-xs font-bold text-ink-900"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              <AnimatedCounter value={progress.xp} suffix=" XP" />
            </div>

            <nav
              aria-label="Primary sections"
              className="flex items-center rounded-full border border-parchment-300 bg-parchment-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setActiveTab("discover")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  activeTab === "discover"
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("passport")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition ${
                  activeTab === "passport"
                    ? "bg-ink-900 text-parchment-50 shadow-sm"
                    : "text-ink-700 hover:text-ink-900"
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" />
                Passport
                {progress.passportStamps.length > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 text-[10px] ${
                      activeTab === "passport"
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

      {/* Main Editorial Stage */}
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
        {modeNotice && !dismissedNotice && activeTab === "discover" && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-parchment-50/90 px-4 py-2.5 text-xs text-ink-700">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-atlas-600" />
              <span>{modeNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedNotice(true)}
              aria-label="Dismiss notice"
              className="rounded-lg p-1 text-ink-500 hover:bg-parchment-200 hover:text-ink-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeTab === "passport" ? (
          <PassportView
            progress={progress}
            onSelectSavedStory={handleReopenSavedStory}
            onResetProgress={handleResetProgress}
          />
        ) : (
          <div className="space-y-5">
            {!inQuizGate && (
              <section aria-label="Difficulty tier selection" className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Choose Your Discovery Tier
                    </span>
                    <span className="ml-2 hidden text-xs text-ink-500 sm:inline">
                      — {activeTierCfg.tagline}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTopicBar((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-parchment-300 bg-parchment-50 px-3 py-1 text-xs font-semibold text-ink-700 transition hover:border-atlas-500 hover:text-atlas-800"
                  >
                    <Search className="h-3 w-3" />
                    {showTopicBar ? "Hide Topic Filter" : "Pick a Topic"}
                  </button>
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
            )}

            {inQuizGate ? (
              <QuizGate
                items={quizItems}
                onAnswerRecorded={handleQuizAnswerRecorded}
                onPinDropRecorded={handlePinDropRecorded}
                onFinishQuiz={handleFinishQuiz}
                onOpenPassport={handleOpenPassportFromQuiz}
              />
            ) : errorMessage ? (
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
                  mode={storyMode}
                  storiesInBatch={storyBatch.length}
                  quizGateTarget={QUIZ_GATE_TARGET}
                  loadingNext={loadingStory}
                  onNextStory={() =>
                    void loadStory(progress.activeTier, {
                      topic: topicInput.trim() || undefined,
                    })
                  }
                  onLaunchQuiz={handleLaunchQuiz}
                />
              </AnimatePresence>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
