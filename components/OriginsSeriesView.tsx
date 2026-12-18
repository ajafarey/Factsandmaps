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
  Trophy,
  User,
  Zap,
} from "lucide-react";
import { StoryDeckCard } from "@/components/StoryDeckCard";
import { TierSelector } from "@/components/TierSelector";
import { WorldMapCanvas, type TimelineMapMarker } from "@/components/WorldMapCanvas";
import { fetchNewStory } from "@/lib/api";
import {
  ORIGINS_CHAPTERS,
  ORIGINS_EPOCHS,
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
  onLaunchSeriesQuiz: (story: StoryCard) => void;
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
  onChangeTier,
  onSeriesStoryOpened,
  onSeriesChapterFinished,
  onSeriesRippleFinished,
  onFollowUpAsked,
  onExploreCountry,
  onOpenMeanwhile,
  onLaunchSeriesQuiz,
}: OriginsSeriesViewProps) {
  const [activeEpisode, setActiveEpisode] =
    useState<ActiveEpisodeState | null>(null);
  const [episodeStory, setEpisodeStory] = useState<StoryCard | null>(null);
  const [loadingEpisode, setLoadingEpisode] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAtlas, setShowAtlas] = useState(true);
  const [selectedAtlasId, setSelectedAtlasId] = useState<string | null>(
    ORIGINS_CHAPTERS[0]?.id ?? null
  );

  const storyCacheRef = useRef<Map<string, StoryCard>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);

  const completedIds = useMemo(
    () => new Set(progress.originsSeries?.completedChapterIds ?? []),
    [progress.originsSeries?.completedChapterIds]
  );
  const exploredRippleIds = useMemo(
    () => new Set(progress.originsSeries?.exploredRippleIds ?? []),
    [progress.originsSeries?.exploredRippleIds]
  );

  const activeTier = progress.activeTier;
  const activeTierCfg = TIERS[activeTier];
  const isLittleExplorer = activeTier === "kindergarten";
  const isAdventurer = activeTier === "explorer";
  const isDeepDiver = activeTier === "deep_diver";

  const nextRecommendedChapter = useMemo(() => {
    const firstUnfinished = ORIGINS_CHAPTERS.find(
      (c) => !completedIds.has(c.id)
    );
    return firstUnfinished ?? ORIGINS_CHAPTERS[0];
  }, [completedIds]);

  const atlasMarkers: TimelineMapMarker[] = useMemo(
    () =>
      ORIGINS_CHAPTERS.map((ch) => ({
        id: ch.id,
        latitude: ch.latitude,
        longitude: ch.longitude,
        label: `Ch. ${ch.chapterNumber}: ${ch.title}`,
        yearLabel: ch.yearLabel,
        discovered: completedIds.has(ch.id),
      })),
    [completedIds]
  );

  const selectedAtlasChapter = useMemo(
    () =>
      (selectedAtlasId ? getOriginsChapterById(selectedAtlasId) : undefined) ??
      ORIGINS_CHAPTERS[0],
    [selectedAtlasId]
  );

  const loadEpisode = useCallback(
    async (
      chapter: OriginsChapter,
      ripple: OriginsFutureRipple | null,
      tier: TierId
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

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
        setLoadError(
          "Could not unroll this chapter right now. Please try again."
        );
        setLoadingEpisode(false);
      }
    },
    [onSeriesStoryOpened]
  );

  // If the user switches discovery tier while reading a chapter/ripple, recalibrate it immediately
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

  const completedCount = completedIds.size;
  const totalChapters = ORIGINS_CHAPTERS.length;
  const pctComplete = Math.round((completedCount / totalChapters) * 100);

  // EPISODE READER VIEW (Chapter or Future Ripple Story)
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
                Back to Ch. {chapter.chapterNumber}: {chapter.title}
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
                All 15 Chapters
              </button>
            )}

            <span className="hidden text-ink-400 sm:inline">/</span>
            <span className="font-semibold text-ink-600">
              {ripple
                ? `Future Ripple • ${ripple.yearLabel}`
                : `${epoch?.title ?? "Series"} • Chapter ${chapter.chapterNumber} of ${totalChapters}`}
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
                title="Previous chapter"
                className="inline-flex items-center gap-1 rounded-xl border border-parchment-300 bg-parchment-100 px-2.5 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={!nextChapter || loadingEpisode}
                onClick={handleContinueNextChapter}
                title="Next chapter"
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
            Adapting this chapter for: {activeTierCfg.name} ({activeTierCfg.ageRange})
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
                  Future Ripple Sparked by Chapter {chapter.chapterNumber} ({chapter.yearLabel})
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
                Ch. {prev.chapterNumber}: {prev.title} ({prev.yearLabel})
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Chapter 1 — The earliest spark of human technology (~1,000,000 BCE). Every future chapter grows from here.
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
                : `Opening Chapter ${chapter.chapterNumber}: ${chapter.title}...`}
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
                storiesInBatch={1}
                quizGateTarget={1}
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
                  onLaunchSeriesQuiz(episodeStory);
                }}
              />
            </AnimatePresence>

            {/* CAUSAL FUTURE RIPPLES PANEL: "What This Sparked Next in the Future" */}
            <section
              aria-label="Subsequent future events sparked by this chapter"
              className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-terracotta-600">
                    <GitBranch className="h-3.5 w-3.5" />
                    What This Sparked Next in the Future
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-extrabold text-ink-900">
                    {ripple
                      ? `More Future Ripples from Chapter ${chapter.chapterNumber}: ${chapter.title}`
                      : `Follow the Future Chain from ${chapter.title}`}
                  </h3>
                  <p className="mt-1 text-xs text-ink-600 sm:text-sm">
                    {isLittleExplorer
                      ? "Tap a glowing future card to see what big adventure came next!"
                      : "Every breakthrough echoes forward. Pick a future event directly sparked by this milestone—or move on to the next chapter."}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
                              Ch. {linkedChapter.chapterNumber}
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
                              ? `Jump to Ch. ${linkedChapter.chapterNumber}`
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

              {/* Episode Action Bar: Chapter Quiz + Continue Chronological Saga */}
              <div className="mt-5 flex flex-col gap-2.5 border-t border-parchment-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    markCurrentComplete();
                    onLaunchSeriesQuiz(episodeStory);
                  }}
                  className={`inline-flex items-center justify-center gap-2 rounded-2xl border border-atlas-600/35 bg-atlas-50 font-bold text-atlas-800 transition hover:bg-atlas-100 ${
                    isLittleExplorer ? "px-5 py-3.5 text-sm" : "px-4 py-2.5 text-xs"
                  }`}
                >
                  <Trophy className="h-4 w-4" />
                  Quick Chapter Quiz &amp; Pin Drop (+Recall XP)
                </button>

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={handleContinueNextChapter}
                    className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-sm transition hover:bg-terracotta-600 active:scale-[0.98] ${
                      isLittleExplorer
                        ? "px-6 py-4 text-base"
                        : "px-5 py-3 text-sm"
                    }`}
                  >
                    <span>
                      Next Chapter: Ch. {nextChapter.chapterNumber} —{" "}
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
                    Complete Series &amp; View All Chapters
                  </button>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    );
  }

  // SERIES OVERVIEW VIEW
  return (
    <div ref={topRef} className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-300/80 bg-gradient-to-br from-ink-900 via-ink-900 to-stone-800 p-6 text-parchment-50 shadow-card sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold-400">
              <BookMarked className="h-3.5 w-3.5" />
              Chronological Discovery Series • 5 Epochs • 15 Chapters
            </div>
            <h1 className="font-serif text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              How the World Came to Be
            </h1>
            <p className="text-sm leading-relaxed text-parchment-200">
              {isLittleExplorer
                ? "Travel all the way back to the very first campfires! Meet amazing inventors and follow how each big idea sparked the next."
                : isAdventurer
                  ? "Journey from humanity's first sparks of fire (~1,000,000 BCE) to the modern Web—meeting world-changing inventors and tracing the chain reactions they set off."
                  : isDeepDiver
                    ? "A causal macro-history of human civilization: examine 15 pivotal breakthroughs, trailblazers, and institutional turning points from the Paleolithic to the Information Age, and trace their downstream historical ripples."
                    : "Start at the earliest chapter of human history and travel forward through the inventors, inventions, people, and events that built our modern world—following every breakthrough into the future events it sparked."}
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
                  ? "Begin at Chapter 1: Taming Fire"
                  : completedCount >= totalChapters
                    ? "Replay from Chapter 1"
                    : `Continue Ch. ${nextRecommendedChapter.chapterNumber}: ${nextRecommendedChapter.title}`}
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

        {/* Series Progress Meter */}
        <div className="relative z-10 mt-6 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="text-parchment-100">
              Journey Progress: {completedCount} / {totalChapters} Core Chapters
              {exploredRippleIds.size > 0 &&
                ` • ${exploredRippleIds.size} Future Ripples Explored`}
            </span>
            <span className="text-gold-400">{pctComplete}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-gold-400 to-terracotta-500"
              initial={false}
              animate={{ width: `${Math.max(3, pctComplete)}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </section>

      {/* Discovery Tier Selector */}
      <section aria-label="Series tier selection" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Story Depth &amp; Style ({activeTierCfg.name})
          </span>
          <span className="text-xs text-ink-500">
            Every chapter &amp; future ripple adapts to your tier
          </span>
        </div>
        <TierSelector activeTier={activeTier} onChangeTier={onChangeTier} />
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
                  Atlas of Human Breakthroughs
                </h2>
                <p className="text-xs text-ink-500">
                  Tap any marker to see where a pivotal chapter began—gold pins mark chapters you&apos;ve completed.
                </p>
              </div>
              {selectedAtlasChapter && (
                <button
                  type="button"
                  onClick={() =>
                    void loadEpisode(selectedAtlasChapter, null, activeTier)
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3.5 py-1.5 text-xs font-bold text-parchment-50 transition hover:bg-ink-700"
                >
                  Open Ch. {selectedAtlasChapter.chapterNumber}:{" "}
                  {selectedAtlasChapter.title}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <WorldMapCanvas
              mode="timeline"
              showContinentLabels={activeTierCfg.showContinentLabels}
              timelineMarkers={atlasMarkers}
              selectedTimelineId={selectedAtlasId}
              onSelectTimelineMarker={(id) => setSelectedAtlasId(id)}
              onExploreCountry={onExploreCountry}
              showHistoricalTerritories={false}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* 5-Epoch Chronological Chapter Spine */}
      <div className="space-y-6">
        {ORIGINS_EPOCHS.map((epoch) => {
          const epochChapters = ORIGINS_CHAPTERS.filter(
            (c) => c.epochId === epoch.id
          );
          const epochDone = epochChapters.filter((c) =>
            completedIds.has(c.id)
          ).length;

          return (
            <section
              key={epoch.id}
              aria-label={`Epoch ${epoch.number}: ${epoch.title}`}
              className="space-y-3"
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 ${epoch.accentBg}`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider ${epoch.accentText}`}
                    >
                      Epoch {epoch.number} • {epoch.spanLabel}
                    </span>
                  </div>
                  <h2 className="mt-0.5 font-serif text-lg font-extrabold text-ink-900">
                    {epoch.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-700">
                    {epoch.description}
                  </p>
                </div>
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-ink-800 shadow-2xs">
                  {epochDone}/{epochChapters.length} done
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {epochChapters.map((chapter) => {
                  const isDone = completedIds.has(chapter.id);
                  const cat = CATEGORY_LABELS[chapter.category];

                  return (
                    <article
                      key={chapter.id}
                      className={`flex flex-col justify-between rounded-2xl border bg-parchment-50 p-4 shadow-xs transition hover:border-terracotta-500/70 hover:shadow-md ${
                        isDone
                          ? "border-emerald-300/80"
                          : "border-parchment-300"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2.5 py-0.5 text-[11px] font-extrabold text-parchment-50">
                            Ch. {chapter.chapterNumber}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-parchment-200/80 px-2 py-0.5 text-[10px] font-bold text-ink-700">
                            {cat.icon}
                            {cat.label}
                          </span>
                        </div>

                        <div className="mt-2.5 text-[11px] font-bold text-terracotta-600">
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

                        {/* Preview of subsequent future events sparked by this chapter */}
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

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-parchment-200 pt-3">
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
            </section>
          );
        })}
      </div>
    </div>
  );
}
