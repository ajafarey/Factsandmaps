"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitBranch,
  Globe2,
  Lightbulb,
  Loader2,
  MapPin,
  Sparkles,
  Star,
  Trophy,
  User,
  Zap,
} from "lucide-react";
import { StoryDeckCard } from "@/components/StoryDeckCard";
import { TierSelector } from "@/components/TierSelector";
import {
  WorldMapCanvas,
  type TimelineMapMarker,
} from "@/components/WorldMapCanvas";
import { fetchNewStory } from "@/lib/api";
import {
  ORIGINS_CHAPTERS,
  ORIGINS_EPOCHS,
  SERIES_QUIZ_GATE_TARGET,
  buildFallbackSeriesStory,
  getChaptersForEpoch,
  getMilestoneBlocksForEpoch,
  getNextOriginsChapter,
  getOriginsChapterById,
  getPreviousOriginsChapter,
  type OriginsChapter,
  type OriginsFutureRipple,
} from "@/lib/origins-series";
import { normalizeKey } from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type { PlayerProgress, StoryCard, TierId } from "@/types/game";

interface OriginsSeriesViewProps {
  progress: PlayerProgress;
  seriesBatch: StoryCard[];
  onChangeTier: (tier: TierId) => void;
  onSeriesStoryOpened: (story: StoryCard) => void;
  onSeriesChapterFinished: (chapterId: string, story: StoryCard) => void;
  onSeriesRippleFinished: (
    rippleId: string,
    chapterId: string,
    story: StoryCard
  ) => void;
  onFollowUpAsked: (story: StoryCard, question: string) => number;
  onExploreCountry: (countryName: string) => void;
  onOpenMeanwhile: (story: StoryCard) => void;
  onLaunchSeriesBatchQuiz: (stories: StoryCard[]) => void;
}

interface ActiveEpisodeState {
  chapter: OriginsChapter;
  ripple: OriginsFutureRipple | null;
}

const CATEGORY_LABELS: Record<
  OriginsChapter["category"],
  { label: string; icon: React.ReactNode }
> = {
  invention: {
    label: "Invention",
    icon: <Lightbulb className="h-3 w-3" />,
  },
  person: {
    label: "Trailblazer",
    icon: <User className="h-3 w-3" />,
  },
  event: {
    label: "Turning Point",
    icon: <Globe2 className="h-3 w-3" />,
  },
  breakthrough: {
    label: "Breakthrough",
    icon: <Zap className="h-3 w-3" />,
  },
};

export function OriginsSeriesView({
  progress,
  seriesBatch,
  onChangeTier,
  onSeriesStoryOpened,
  onSeriesChapterFinished,
  onSeriesRippleFinished,
  onFollowUpAsked,
  onExploreCountry,
  onOpenMeanwhile,
  onLaunchSeriesBatchQuiz,
}: OriginsSeriesViewProps) {
  const completedIds = useMemo(
    () => new Set(progress.originsSeries?.completedChapterIds ?? []),
    [progress.originsSeries?.completedChapterIds]
  );
  const exploredRippleIds = useMemo(
    () => new Set(progress.originsSeries?.exploredRippleIds ?? []),
    [progress.originsSeries?.exploredRippleIds]
  );

  const nextRecommendedChapter = useMemo(() => {
    const firstUnfinished = ORIGINS_CHAPTERS.find(
      (c) => !completedIds.has(c.id)
    );
    return firstUnfinished ?? ORIGINS_CHAPTERS[0];
  }, [completedIds]);

  const [selectedEpochId, setSelectedEpochId] = useState<string>(
    () => nextRecommendedChapter.epochId
  );
  const [activeEpisode, setActiveEpisode] =
    useState<ActiveEpisodeState | null>(null);
  const [episodeStory, setEpisodeStory] = useState<StoryCard | null>(null);
  const [loadingEpisode, setLoadingEpisode] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAtlas, setShowAtlas] = useState(true);
  const [atlasScope, setAtlasScope] = useState<"epoch" | "all">("epoch");
  const [selectedAtlasId, setSelectedAtlasId] = useState<string | null>(
    nextRecommendedChapter.id
  );

  const storyCacheRef = useRef<Map<string, StoryCard>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);

  const activeTier = progress.activeTier;
  const activeTierCfg = TIERS[activeTier];
  const isLittleExplorer = activeTier === "kindergarten";
  const isAdventurer = activeTier === "explorer";
  const isDeepDiver = activeTier === "deep_diver";

  const selectedEpoch = useMemo(
    () =>
      ORIGINS_EPOCHS.find((e) => e.id === selectedEpochId) ?? ORIGINS_EPOCHS[0],
    [selectedEpochId]
  );

  const epochChapters = useMemo(
    () => getChaptersForEpoch(selectedEpoch.id),
    [selectedEpoch.id]
  );

  const milestoneBlocks = useMemo(
    () => getMilestoneBlocksForEpoch(selectedEpoch.id),
    [selectedEpoch.id]
  );

  const atlasSourceChapters =
    atlasScope === "all" ? ORIGINS_CHAPTERS : epochChapters;

  const atlasMarkers: TimelineMapMarker[] = useMemo(
    () =>
      atlasSourceChapters.map((ch) => ({
        id: ch.id,
        latitude: ch.latitude,
        longitude: ch.longitude,
        label: `#${ch.chapterNumber}: ${ch.title}`,
        yearLabel: ch.yearLabel,
        discovered: completedIds.has(ch.id),
      })),
    [atlasSourceChapters, completedIds]
  );

  const selectedAtlasChapter = useMemo(() => {
    const found = selectedAtlasId
      ? getOriginsChapterById(selectedAtlasId)
      : undefined;
    if (found && (atlasScope === "all" || found.epochId === selectedEpoch.id)) {
      return found;
    }
    return epochChapters[0] ?? ORIGINS_CHAPTERS[0];
  }, [selectedAtlasId, atlasScope, selectedEpoch.id, epochChapters]);

  const loadEpisode = useCallback(
    async (
      chapter: OriginsChapter,
      ripple: OriginsFutureRipple | null,
      tier: TierId
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSelectedEpochId(chapter.epochId);
      setActiveEpisode({ chapter, ripple });
      setLoadError(null);

      const cacheKey = `${tier}::${chapter.id}::${ripple?.id ?? "core"}`;
      const cached = storyCacheRef.current.get(cacheKey);
      if (cached) {
        setEpisodeStory(cached);
        setLoadingEpisode(false);
        onSeriesStoryOpened(cached);
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      setLoadingEpisode(true);
      setEpisodeStory(null);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

      try {
        const { story } = await fetchNewStory({
          tier,
          excludeTitles: [],
          seriesChapterId: chapter.id,
          seriesRippleId: ripple?.id,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        storyCacheRef.current.set(cacheKey, story);
        setEpisodeStory(story);
        setLoadingEpisode(false);
        onSeriesStoryOpened(story);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setLoadError("Could not unroll this story right now. Please try again.");
        setLoadingEpisode(false);
      }
    },
    [onSeriesStoryOpened]
  );

  // Recalibrate active story if user changes Discovery Tier mid-series
  const prevTierRef = useRef<TierId>(activeTier);
  useEffect(() => {
    if (prevTierRef.current !== activeTier) {
      prevTierRef.current = activeTier;
      if (activeEpisode) {
        void loadEpisode(activeEpisode.chapter, activeEpisode.ripple, activeTier);
      }
    }
  }, [activeTier, activeEpisode, loadEpisode]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const markCurrentComplete = useCallback(() => {
    if (!activeEpisode || !episodeStory) return;
    if (activeEpisode.ripple) {
      onSeriesRippleFinished(
        activeEpisode.ripple.id,
        activeEpisode.chapter.id,
        episodeStory
      );
    } else {
      onSeriesChapterFinished(activeEpisode.chapter.id, episodeStory);
    }
  }, [
    activeEpisode,
    episodeStory,
    onSeriesChapterFinished,
    onSeriesRippleFinished,
  ]);

  const handleOpenRipple = (
    chapter: OriginsChapter,
    ripple: OriginsFutureRipple
  ) => {
    markCurrentComplete();
    if (ripple.linkedChapterId) {
      const linked = getOriginsChapterById(ripple.linkedChapterId);
      if (linked) {
        void loadEpisode(linked, null, activeTier);
        return;
      }
    }
    void loadEpisode(chapter, ripple, activeTier);
  };

  const handleContinueNextChapter = () => {
    if (!activeEpisode) return;
    markCurrentComplete();
    const next = getNextOriginsChapter(activeEpisode.chapter.id);
    if (next) {
      void loadEpisode(next, null, activeTier);
    } else {
      setActiveEpisode(null);
      setEpisodeStory(null);
    }
  };

  /**
   * Launches a 5-story Milestone Quiz for any 5-story block in an epoch,
   * preferring the player's cached/saved stories and falling back to structured chapter quizzes.
   */
  const handleLaunchMilestoneBlockQuiz = (chapters: OriginsChapter[]) => {
    const storiesForQuiz: StoryCard[] = chapters.map((ch) => {
      const cachedKey = `${activeTier}::${ch.id}::core`;
      const memCached = storyCacheRef.current.get(cachedKey);
      if (memCached) return memCached;

      const savedMatch = progress.savedStories.find(
        (s) =>
          normalizeKey(s.title) === normalizeKey(ch.title) &&
          s.quiz_questions?.length > 0
      );
      if (savedMatch) return savedMatch;

      return buildFallbackSeriesStory(ch, activeTier);
    });
    onLaunchSeriesBatchQuiz(storiesForQuiz);
  };

  const completedCount = completedIds.size;
  const totalStories = ORIGINS_CHAPTERS.length;
  const pctComplete = Math.round((completedCount / totalStories) * 100);
  const seriesQuizReady = seriesBatch.length >= SERIES_QUIZ_GATE_TARGET;

  // EPISODE READER VIEW (Any of the 100 Core Stories or Future Ripples)
  if (activeEpisode) {
    const { chapter, ripple } = activeEpisode;
    const epoch = ORIGINS_EPOCHS.find((e) => e.id === chapter.epochId);
    const prevChapter = getPreviousOriginsChapter(chapter.id);
    const nextChapter = getNextOriginsChapter(chapter.id);
    const sparkedByChapters = chapter.sparkedByIds
      .map((id) => getOriginsChapterById(id))
      .filter((c): c is OriginsChapter => Boolean(c));

    return (
      <div ref={topRef} className="space-y-5">
        {/* Causal Navigation Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-parchment-300 bg-parchment-50 px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {ripple ? (
              <button
                type="button"
                onClick={() => {
                  markCurrentComplete();
                  void loadEpisode(chapter, null, activeTier);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-atlas-50 px-3 py-1.5 font-bold text-atlas-800 transition hover:bg-atlas-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Story #{chapter.chapterNumber}: {chapter.title}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  markCurrentComplete();
                  setActiveEpisode(null);
                  setEpisodeStory(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-parchment-200/80 px-3 py-1.5 font-bold text-ink-800 transition hover:bg-parchment-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Epoch {epoch?.number ?? 1} (20 Stories)
              </button>
            )}

            <span className="hidden text-ink-400 sm:inline">/</span>
            <span className="font-semibold text-ink-600">
              {ripple
                ? `Future Ripple • ${ripple.yearLabel}`
                : `${epoch?.shortTitle ?? "Series"} • Story ${chapter.epochOrder} of 20 (#${chapter.chapterNumber}/100)`}
            </span>
          </div>

          {!ripple && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevChapter || loadingEpisode}
                onClick={() => {
                  if (!prevChapter) return;
                  markCurrentComplete();
                  void loadEpisode(prevChapter, null, activeTier);
                }}
                title="Previous story"
                className="inline-flex items-center gap-1 rounded-xl border border-parchment-300 bg-parchment-100 px-2.5 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={!nextChapter || loadingEpisode}
                onClick={handleContinueNextChapter}
                title="Next story"
                className="inline-flex items-center gap-1 rounded-xl border border-parchment-300 bg-parchment-100 px-2.5 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Tier Selector so users can switch age tier mid-series */}
        <section aria-label="Series tier selection" className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
            Adapting this story for: {activeTierCfg.name} ({activeTierCfg.ageRange})
          </div>
          <TierSelector
            activeTier={activeTier}
            onChangeTier={onChangeTier}
            disabled={loadingEpisode}
          />
        </section>

        {/* Causal Lineage Banner */}
        {ripple ? (
          <div className="rounded-2xl border border-atlas-500/35 bg-gradient-to-r from-atlas-50 to-parchment-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-atlas-600 text-white">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-atlas-800">
                  Future Ripple Sparked by Story #{chapter.chapterNumber} ({chapter.yearLabel})
                </div>
                <p className="mt-1 text-sm font-medium leading-relaxed text-ink-800">
                  {ripple.connectionSummary}
                </p>
              </div>
            </div>
          </div>
        ) : sparkedByChapters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300/60 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950">
            <span className="font-extrabold uppercase tracking-wider text-amber-800">
              Built Upon:
            </span>
            {sparkedByChapters.map((prev) => (
              <button
                key={prev.id}
                type="button"
                onClick={() => void loadEpisode(prev, null, activeTier)}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-0.5 font-bold text-amber-900 transition hover:bg-amber-100"
              >
                #{prev.chapterNumber}: {prev.title} ({prev.yearLabel})
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Story #1 — The earliest spark of human invention (~2,500,000 BCE). Every future chapter grows from here.
            </span>
          </div>
        )}

        {/* Story Card Stage */}
        {loadError ? (
          <div className="rounded-3xl border border-terracotta-500/30 bg-parchment-50 p-8 text-center shadow-card">
            <p className="text-sm font-semibold text-terracotta-600">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => void loadEpisode(chapter, ripple, activeTier)}
              className="mt-4 rounded-2xl bg-terracotta-500 px-5 py-2.5 text-sm font-bold text-white"
            >
              Try Again
            </button>
          </div>
        ) : loadingEpisode || !episodeStory ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-3xl border border-parchment-300 bg-parchment-50 p-8 shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-terracotta-500" />
            <div className="font-serif text-lg font-bold text-ink-900">
              {ripple
                ? `Tracing the future ripple: ${ripple.title}...`
                : `Opening Story #${chapter.chapterNumber}: ${chapter.title}...`}
            </div>
            <p className="text-xs text-ink-500">
              Tailoring story, map, and imagery for {activeTierCfg.name} (
              {activeTierCfg.ageRange})
            </p>
          </div>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <StoryDeckCard
                key={episodeStory.id}
                story={episodeStory}
                storiesInBatch={seriesBatch.length}
                quizGateTarget={SERIES_QUIZ_GATE_TARGET}
                loadingNext={false}
                hideBatchFooter={true}
                isPinDropCompleted={progress.passportStamps.some(
                  (s) =>
                    normalizeKey(s.title) ===
                      normalizeKey(episodeStory.title) &&
                    s.bestDistanceKm !== null
                )}
                isStoryCompleted={progress.xpLedger.completedStoryKeys.includes(
                  normalizeKey(episodeStory.title)
                )}
                onFollowUpAsked={onFollowUpAsked}
                onStoryAudioFinished={() => markCurrentComplete()}
                onExploreCountry={onExploreCountry}
                onOpenMeanwhile={(s) => {
                  markCurrentComplete();
                  onOpenMeanwhile(s);
                }}
                onNextStory={handleContinueNextChapter}
                onLaunchQuiz={() => {
                  markCurrentComplete();
                  onLaunchSeriesBatchQuiz(seriesBatch);
                }}
              />
            </AnimatePresence>

            {/* 5-STORY SERIES QUIZ GATE & CHRONOLOGICAL PROGRESSION BAR */}
            <section
              aria-label="Series 5-story quiz progress"
              className={`rounded-3xl border p-5 shadow-card sm:p-6 ${
                seriesQuizReady
                  ? "border-atlas-600/45 bg-gradient-to-br from-atlas-50 via-parchment-50 to-emerald-50/60"
                  : "border-parchment-300 bg-parchment-50"
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-ink-900">
                      <Trophy
                        className={`h-4 w-4 ${
                          seriesQuizReady ? "text-atlas-600" : "text-gold-600"
                        }`}
                      />
                      {seriesQuizReady
                        ? isLittleExplorer
                          ? "5 Stories Done! Time for Your Series Quiz!"
                          : `Series Quiz Unlocked — Test all ${SERIES_QUIZ_GATE_TARGET} stories you just read!`
                        : `Series Quiz Gate: Story ${Math.min(seriesBatch.length, SERIES_QUIZ_GATE_TARGET)} of ${SERIES_QUIZ_GATE_TARGET} (${Math.max(0, SERIES_QUIZ_GATE_TARGET - seriesBatch.length)} more until quiz)`}
                    </span>
                    <span className="text-ink-500">
                      {Math.min(seriesBatch.length, SERIES_QUIZ_GATE_TARGET)}/
                      {SERIES_QUIZ_GATE_TARGET}
                    </span>
                  </div>

                  {/* 5-Segment Visual Progress Bar */}
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: SERIES_QUIZ_GATE_TARGET }).map(
                      (_, idx) => {
                        const filled = idx < seriesBatch.length;
                        return (
                          <div
                            key={idx}
                            className={`h-2.5 rounded-full transition-colors ${
                              filled
                                ? seriesQuizReady
                                  ? "bg-atlas-600"
                                  : "bg-terracotta-500"
                                : "bg-parchment-200"
                            }`}
                          />
                        );
                      }
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {seriesQuizReady ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          markCurrentComplete();
                          onLaunchSeriesBatchQuiz(
                            seriesBatch.slice(0, SERIES_QUIZ_GATE_TARGET)
                          );
                        }}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-atlas-600 font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] sm:flex-initial ${
                          isLittleExplorer
                            ? "px-6 py-4 text-base"
                            : "px-5 py-3 text-sm"
                        }`}
                      >
                        {isLittleExplorer && (
                          <Star className="h-5 w-5 fill-gold-400 text-gold-400" />
                        )}
                        Start 5-Story Series Quiz &amp; Pin Drop
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                      {nextChapter && (
                        <button
                          type="button"
                          onClick={handleContinueNextChapter}
                          className="rounded-2xl border border-parchment-300 bg-parchment-100 px-3.5 py-2.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200"
                        >
                          Skip to #{nextChapter.chapterNumber}
                        </button>
                      )}
                    </>
                  ) : nextChapter ? (
                    <button
                      type="button"
                      onClick={handleContinueNextChapter}
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-sm transition hover:bg-terracotta-600 active:scale-[0.98] sm:flex-initial ${
                        isLittleExplorer
                          ? "px-6 py-4 text-base"
                          : "px-5 py-3 text-sm"
                      }`}
                    >
                      <span>
                        Next Story (#{nextChapter.chapterNumber}):{" "}
                        {nextChapter.title}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        markCurrentComplete();
                        setActiveEpisode(null);
                        setEpisodeStory(null);
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700"
                    >
                      <CheckCircle2 className="h-4 w-4 text-gold-400" />
                      Back to All Epochs
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* CAUSAL FUTURE RIPPLES PANEL: "What This Sparked Next in the Future" */}
            <section
              aria-label="Subsequent future events sparked by this story"
              className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-7"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-terracotta-600">
                  <GitBranch className="h-3.5 w-3.5" />
                  What This Sparked Next in the Future
                </div>
                <h3 className="mt-2 font-serif text-xl font-extrabold text-ink-900">
                  {ripple
                    ? `More Future Ripples from Story #${chapter.chapterNumber}: ${chapter.title}`
                    : `Follow the Future Chain from ${chapter.title}`}
                </h3>
                <p className="mt-1 text-xs text-ink-600 sm:text-sm">
                  {isLittleExplorer
                    ? "Tap a future card to see what big adventure came next!"
                    : "Every breakthrough echoes forward. Follow a subsequent future event directly sparked by this milestone."}
                </p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {chapter.futureRipples.map((r) => {
                  const linkedChapter = r.linkedChapterId
                    ? getOriginsChapterById(r.linkedChapterId)
                    : undefined;
                  const isCurrentRipple = ripple?.id === r.id;
                  const isExplored =
                    exploredRippleIds.has(r.id) ||
                    (linkedChapter ? completedIds.has(linkedChapter.id) : false);

                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={isCurrentRipple}
                      onClick={() => handleOpenRipple(chapter, r)}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        isCurrentRipple
                          ? "border-atlas-600 bg-atlas-50/70"
                          : "border-parchment-300 bg-parchment-100/60 hover:border-terracotta-500 hover:bg-white hover:shadow-sm"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="rounded-full bg-ink-900/5 px-2 py-0.5 text-ink-700">
                            {r.yearLabel}
                          </span>
                          {isExplored ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Explored
                            </span>
                          ) : linkedChapter ? (
                            <span className="text-terracotta-600">
                              Story #{linkedChapter.chapterNumber}
                            </span>
                          ) : (
                            <span className="text-atlas-700">Future Story</span>
                          )}
                        </div>
                        <div className="mt-2 font-serif text-sm font-extrabold leading-snug text-ink-900 group-hover:text-terracotta-600">
                          {r.title}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                          {r.connectionSummary}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-parchment-200 pt-2.5 text-xs font-bold text-terracotta-600">
                        <span className="truncate text-[11px] font-medium text-ink-500">
                          {r.locationName}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1">
                          {isCurrentRipple
                            ? "Reading now"
                            : linkedChapter
                              ? `Jump to #${linkedChapter.chapterNumber}`
                              : "Explore"}
                          {!isCurrentRipple && (
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    );
  }

  // SERIES OVERVIEW VIEW (5 Epochs × 20 Stories = 100 Stories, 5-Story Milestone Quizzes)
  const epochCompletedCount = epochChapters.filter((c) =>
    completedIds.has(c.id)
  ).length;

  return (
    <div ref={topRef} className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-300/80 bg-gradient-to-br from-ink-900 via-ink-900 to-stone-800 p-6 text-parchment-50 shadow-card sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-gold-500/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold-400">
              <BookMarked className="h-3.5 w-3.5" />
              5 Epochs • 20 Stories per Epoch (100 Total) • Quiz Every 5 Stories
            </div>
            <h1 className="font-serif text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              How the World Came to Be
            </h1>
            <p className="text-sm leading-relaxed text-parchment-200">
              {isLittleExplorer
                ? "Travel all the way back to the first stone tools and campfires! Explore 100 fun stories in order, play a quiz after every 5 stories, and see how each big idea sparked the next."
                : isAdventurer
                  ? "Journey across 5 Epochs and 100 chronological stories from ~2.5 million BCE to today—unlocking a 5-story Quiz & Pin Drop challenge every 5 stories."
                  : isDeepDiver
                    ? "A 100-story causal macro-history organized across 5 epochs (20 milestones each), tracing foundational inventors, institutions, and downstream historical ripples with 5-story recall checkpoints."
                    : "Start at humanity's earliest stone tools and travel forward through 100 iconic inventors, inventions, people, and events—taking a 5-story Series Quiz after every 5 stories and exploring future ripples along the way."}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
            <button
              type="button"
              onClick={() =>
                void loadEpisode(nextRecommendedChapter, null, activeTier)
              }
              className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-md transition hover:bg-terracotta-600 active:scale-[0.98] ${
                isLittleExplorer ? "px-6 py-4 text-base" : "px-5 py-3 text-sm"
              }`}
            >
              <span>
                {completedCount === 0
                  ? "Begin at Story #1: Stone Tools"
                  : completedCount >= totalStories
                    ? "Replay from Story #1"
                    : `Continue #${nextRecommendedChapter.chapterNumber}: ${nextRecommendedChapter.title}`}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowAtlas((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-parchment-100 transition hover:bg-white/20"
            >
              <Globe2 className="h-3.5 w-3.5 text-gold-400" />
              {showAtlas ? "Hide Origins World Map" : "Show Origins World Map"}
            </button>
          </div>
        </div>

        {/* Overall 100-Story Progress Meter */}
        <div className="relative z-10 mt-6 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="text-parchment-100">
              Series Progress: {completedCount} / {totalStories} Stories
              {exploredRippleIds.size > 0 &&
                ` • ${exploredRippleIds.size} Future Ripples Explored`}
            </span>
            <span className="text-gold-400">{pctComplete}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-gold-400 to-terracotta-500"
              initial={false}
              animate={{ width: `${Math.max(2, pctComplete)}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </section>

      {/* Active 5-Story Quiz Queue Banner (if player has stories in their current 5-story run) */}
      {seriesBatch.length > 0 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            seriesQuizReady
              ? "border-atlas-600/40 bg-atlas-50"
              : "border-parchment-300 bg-parchment-50"
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs">
            <Trophy
              className={`h-4 w-4 shrink-0 ${
                seriesQuizReady ? "text-atlas-600" : "text-terracotta-500"
              }`}
            />
            <span className="font-bold text-ink-900">
              {seriesQuizReady
                ? `Your 5-Story Series Quiz is ready! (${seriesBatch.length}/${SERIES_QUIZ_GATE_TARGET} stories read)`
                : `Current Series Quiz Run: ${seriesBatch.length} of ${SERIES_QUIZ_GATE_TARGET} stories read`}
            </span>
          </div>
          {seriesQuizReady && (
            <button
              type="button"
              onClick={() =>
                onLaunchSeriesBatchQuiz(
                  seriesBatch.slice(0, SERIES_QUIZ_GATE_TARGET)
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-atlas-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-atlas-800"
            >
              Start 5-Story Quiz
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Discovery Tier Selector */}
      <section aria-label="Series tier selection" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Story Depth &amp; Style ({activeTierCfg.name})
          </span>
          <span className="text-xs text-ink-500">
            All 100 stories &amp; 5-story quizzes adapt to your tier
          </span>
        </div>
        <TierSelector activeTier={activeTier} onChangeTier={onChangeTier} />
      </section>

      {/* 5-Epoch Selector Tabs */}
      <section aria-label="Select historical epoch" className="space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-ink-500">
          Choose an Epoch (20 Stories Each)
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {ORIGINS_EPOCHS.map((epoch) => {
            const chaptersInEpoch = getChaptersForEpoch(epoch.id);
            const doneInEpoch = chaptersInEpoch.filter((c) =>
              completedIds.has(c.id)
            ).length;
            const active = epoch.id === selectedEpoch.id;

            return (
              <button
                key={epoch.id}
                type="button"
                onClick={() => {
                  setSelectedEpochId(epoch.id);
                  setSelectedAtlasId(chaptersInEpoch[0]?.id ?? null);
                }}
                aria-pressed={active}
                className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                  active
                    ? "border-ink-900 bg-ink-900 text-parchment-50 shadow-sm"
                    : "border-parchment-300 bg-parchment-50 text-ink-900 hover:border-terracotta-500/70"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold uppercase tracking-wider">
                    <span
                      className={active ? "text-gold-400" : "text-terracotta-600"}
                    >
                      Epoch {epoch.number}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 ${
                        active
                          ? "bg-white/15 text-parchment-100"
                          : "bg-parchment-200 text-ink-700"
                      }`}
                    >
                      {doneInEpoch}/20
                    </span>
                  </div>
                  <div className="mt-1 font-serif text-sm font-extrabold leading-snug">
                    {epoch.shortTitle}
                  </div>
                </div>
                <div
                  className={`mt-1.5 text-[10px] ${
                    active ? "text-parchment-300" : "text-ink-500"
                  }`}
                >
                  {epoch.spanLabel}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Optional Interactive Origins Atlas */}
      <AnimatePresence>
        {showAtlas && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-3xl border border-parchment-300 bg-parchment-50 p-4 shadow-card sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-base font-extrabold text-ink-900">
                  Atlas of Human Breakthroughs —{" "}
                  {atlasScope === "all"
                    ? "All 100 Stories"
                    : `Epoch ${selectedEpoch.number}: ${selectedEpoch.shortTitle} (20 Stories)`}
                </h2>
                <p className="text-xs text-ink-500">
                  Tap any marker to preview and jump straight into that story.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-full border border-parchment-300 bg-parchment-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setAtlasScope("epoch")}
                    className={`rounded-full px-2.5 py-1 transition ${
                      atlasScope === "epoch"
                        ? "bg-ink-900 text-parchment-50"
                        : "text-ink-600"
                    }`}
                  >
                    This Epoch (20)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAtlasScope("all")}
                    className={`rounded-full px-2.5 py-1 transition ${
                      atlasScope === "all"
                        ? "bg-ink-900 text-parchment-50"
                        : "text-ink-600"
                    }`}
                  >
                    All 100
                  </button>
                </div>

                {selectedAtlasChapter && (
                  <button
                    type="button"
                    onClick={() =>
                      void loadEpisode(selectedAtlasChapter, null, activeTier)
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-terracotta-600"
                  >
                    Open #{selectedAtlasChapter.chapterNumber}:{" "}
                    {selectedAtlasChapter.title}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <WorldMapCanvas
              mode="timeline"
              showContinentLabels={activeTierCfg.showContinentLabels}
              timelineMarkers={atlasMarkers}
              selectedTimelineId={selectedAtlasChapter?.id ?? null}
              onSelectTimelineMarker={(id) => setSelectedAtlasId(id)}
              onExploreCountry={onExploreCountry}
              showHistoricalTerritories={false}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* Selected Epoch Banner + 4 Five-Story Milestone Blocks (20 Stories Total) */}
      <section
        aria-label={`Epoch ${selectedEpoch.number}: ${selectedEpoch.title}`}
        className="space-y-6"
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${selectedEpoch.accentBg}`}
        >
          <div>
            <span
              className={`text-[11px] font-extrabold uppercase tracking-wider ${selectedEpoch.accentText}`}
            >
              Epoch {selectedEpoch.number} of 5 • {selectedEpoch.spanLabel}
            </span>
            <h2 className="mt-0.5 font-serif text-xl font-extrabold text-ink-900">
              {selectedEpoch.title}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-ink-700 sm:text-sm">
              {selectedEpoch.description}
            </p>
          </div>
          <span className="rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-ink-900 shadow-2xs">
            {epochCompletedCount} / {epochChapters.length} Stories Done
          </span>
        </div>

        {milestoneBlocks.map((block) => {
          const blockDoneCount = block.chapters.filter((c) =>
            completedIds.has(c.id)
          ).length;
          const allFiveDone = blockDoneCount >= block.chapters.length;

          return (
            <div
              key={`${selectedEpoch.id}-block-${block.blockIndex}`}
              className="space-y-3 rounded-3xl border border-parchment-300/80 bg-parchment-50/70 p-4 sm:p-5"
            >
              {/* 5-Story Milestone Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-parchment-200 pb-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-terracotta-600">
                    {block.label} • {block.rangeLabel}
                  </span>
                  <div className="text-xs text-ink-500">
                    Complete these 5 chronological stories, then take the 5-Story Milestone Quiz
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    allFiveDone
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-parchment-200 text-ink-700"
                  }`}
                >
                  {blockDoneCount}/5 Read
                </span>
              </div>

              {/* 5 Story Cards */}
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {block.chapters.map((chapter) => {
                  const isDone = completedIds.has(chapter.id);
                  const cat = CATEGORY_LABELS[chapter.category];

                  return (
                    <article
                      key={chapter.id}
                      className={`flex flex-col justify-between rounded-2xl border bg-parchment-50 p-4 shadow-2xs transition hover:border-terracotta-500/70 hover:shadow-md ${
                        isDone
                          ? "border-emerald-300/80"
                          : "border-parchment-300"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2.5 py-0.5 text-[11px] font-extrabold text-parchment-50">
                            #{chapter.chapterNumber} • {chapter.epochOrder}/20
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-parchment-200/80 px-2 py-0.5 text-[10px] font-bold text-ink-700">
                            {cat.icon}
                            {cat.label}
                          </span>
                        </div>

                        <div className="mt-2 text-[11px] font-bold text-terracotta-600">
                          {chapter.yearLabel}
                        </div>
                        <h3 className="mt-0.5 font-serif text-base font-extrabold leading-snug text-ink-900">
                          {chapter.title}
                        </h3>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-ink-600">
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3 w-3 text-ink-400" />
                            {chapter.keyFigure}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-ink-400" />
                            {chapter.modernCountry}
                          </span>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-ink-700">
                          {chapter.summary}
                        </p>

                        <div className="mt-3 rounded-xl bg-parchment-100/90 p-2.5">
                          <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-atlas-800">
                            <GitBranch className="h-3 w-3" />
                            Sparks {chapter.futureRipples.length} Future Events
                          </div>
                          <ul className="mt-1 space-y-0.5 text-[11px] text-ink-600">
                            {chapter.futureRipples.slice(0, 2).map((r) => (
                              <li key={r.id} className="truncate">
                                → {r.title} ({r.yearLabel})
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-parchment-200 pt-3">
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500">
                            <Compass className="h-3.5 w-3.5" />
                            +10 Discovery XP
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            void loadEpisode(chapter, null, activeTier)
                          }
                          className={`inline-flex items-center gap-1 rounded-xl font-bold transition ${
                            isDone
                              ? "bg-parchment-200 px-3 py-1.5 text-xs text-ink-900 hover:bg-parchment-300"
                              : "bg-ink-900 px-3.5 py-2 text-xs text-parchment-50 hover:bg-terracotta-600"
                          }`}
                        >
                          {isDone ? "Revisit" : "Explore"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* 5-Story Milestone Quiz Callout Bar */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                  allFiveDone
                    ? "border-atlas-600/40 bg-atlas-50"
                    : "border-parchment-300/80 bg-parchment-100/70"
                }`}
              >
                <div className="flex items-center gap-2.5 text-xs">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      allFiveDone
                        ? "bg-atlas-600 text-white"
                        : "bg-parchment-200 text-ink-600"
                    }`}
                  >
                    <Trophy className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-bold text-ink-900">
                      Milestone Quiz {block.blockIndex}: {block.rangeLabel}
                    </div>
                    <div className="text-[11px] text-ink-600">
                      {allFiveDone
                        ? "All 5 stories completed! Test your recall & Pin Drop accuracy."
                        : `Read all 5 stories above (${blockDoneCount}/5 done) — or jump straight into the 5-story quiz anytime.`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleLaunchMilestoneBlockQuiz(block.chapters)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    allFiveDone
                      ? "bg-atlas-600 text-white shadow-xs hover:bg-atlas-800"
                      : "border border-atlas-600/35 bg-white text-atlas-800 hover:bg-atlas-50"
                  }`}
                >
                  Take 5-Story Quiz
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
