"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Clock,
  Compass,
  History,
  Layers,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { getMemoryBankInsights } from "@/lib/storage";
import { TIERS, TIER_ORDER } from "@/lib/tiers";
import { triggerHaptic } from "@/lib/haptics";
import type { PlayerProgress, TierId } from "@/types/game";

export interface MemoryQuizLaunchOptions {
  tierFilter: TierId | "all";
  questionCount: number;
  prioritizePinDrop: boolean;
}

interface MemoryQuizHubProps {
  progress: PlayerProgress;
  onStartMemoryQuiz: (options: MemoryQuizLaunchOptions) => void;
  onGoDiscover: () => void;
}

export function MemoryQuizHub({
  progress,
  onStartMemoryQuiz,
  onGoDiscover,
}: MemoryQuizHubProps) {
  const [tierFilter, setTierFilter] = useState<TierId | "all">("all");
  const { savedStories } = progress;

  const insights = useMemo(
    () => getMemoryBankInsights(progress, tierFilter),
    [progress, tierFilter]
  );

  const countsByTier = useMemo(() => {
    const map: Record<TierId, number> = {
      kindergarten: 0,
      explorer: 0,
      curious: 0,
      deep_diver: 0,
    };
    for (const s of savedStories) {
      if (s.quiz_questions?.length) {
        map[s.tier] = (map[s.tier] ?? 0) + 1;
      }
    }
    return map;
  }, [savedStories]);

  const hasAnyPastStories = savedStories.some(
    (s) => s.quiz_questions && s.quiz_questions.length > 0
  );

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-900">
              <Brain className="h-3.5 w-3.5" />
              Memory Quiz • Your Full History
            </div>
            <h1 className="mt-2 font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              Test what stuck over time
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-500">
              Unlike the <strong>Discovery Quiz</strong> (which tests the 3 stories you just
              completed), the <strong>Memory Quiz</strong> draws across every story in your
              Facts&amp;Maps history—automatically prioritizing questions you previously missed
              and stories you haven&apos;t revisited in a while.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Past Stories
              </div>
              <div className="font-serif text-2xl font-bold text-ink-900">
                {insights.totalPastStories}
              </div>
            </div>
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Questions Ready
              </div>
              <div className="font-serif text-2xl font-bold text-atlas-800">
                {insights.totalQuestions}
              </div>
            </div>
          </div>
        </div>

        {/* Clear Comparison Between the Two Quiz Experiences */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-parchment-300 bg-parchment-100/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta-600">
              <Sparkles className="h-3.5 w-3.5" />
              Discovery Quiz
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-700">
              Unlocks automatically in <strong>Discover</strong> after every 3 stories you
              complete—testing fresh recall on those 3 stories.
            </p>
          </div>
          <div className="rounded-2xl border border-amber-300/80 bg-amber-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
              <Brain className="h-3.5 w-3.5" />
              Memory Quiz (Here)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-700">
              Tests long-term memory across all past stories—bringing back questions you missed
              and older stories (+30 Recall XP after 7+ days!).
            </p>
          </div>
        </div>

        {/* Live Adaptive Prioritization Queue Summary */}
        {hasAnyPastStories &&
          (insights.missedQuestionsCount > 0 ||
            insights.revisitDueStoriesCount > 0) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {insights.missedQuestionsCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-terracotta-500/30 bg-orange-50 px-3 py-1 text-xs font-bold text-terracotta-600">
                  <RotateCcw className="h-3.5 w-3.5" />
                  {insights.missedQuestionsCount} previously missed{" "}
                  {insights.missedQuestionsCount === 1
                    ? "question"
                    : "questions"}{" "}
                  prioritized
                </span>
              )}
              {insights.revisitDueStoriesCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-atlas-500/30 bg-atlas-50 px-3 py-1 text-xs font-bold text-atlas-800">
                  <Clock className="h-3.5 w-3.5" />
                  {insights.revisitDueStoriesCount} older{" "}
                  {insights.revisitDueStoriesCount === 1 ? "story" : "stories"}{" "}
                  ready for a revisit
                </span>
              )}
            </div>
          )}

        {!hasAnyPastStories ? (
          <div className="mt-6 rounded-2xl border border-dashed border-parchment-300 bg-parchment-100/70 p-6 text-center">
            <BookOpen className="mx-auto mb-2 h-7 w-7 text-terracotta-500" />
            <div className="font-serif text-lg font-bold text-ink-900">
              Your Memory Bank is waiting!
            </div>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-500">
              Read or listen to stories in Discover first—every story you unlock gets added
              here so you can challenge your long-term memory anytime.
            </p>
            <button
              type="button"
              onClick={onGoDiscover}
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-terracotta-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600"
            >
              Start Discovering Stories
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            {/* Tier Filter Pills */}
            <div className="mt-6">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-500">
                <Layers className="h-3.5 w-3.5" />
                Choose Past Story Pool
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTierFilter("all")}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    tierFilter === "all"
                      ? "border-ink-900 bg-ink-900 text-parchment-50"
                      : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
                  }`}
                >
                  All Tiers ({savedStories.length})
                </button>
                {TIER_ORDER.map((tid) => {
                  const count = countsByTier[tid];
                  return (
                    <button
                      key={tid}
                      type="button"
                      disabled={count === 0}
                      onClick={() => setTierFilter(tid)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        tierFilter === tid
                          ? "border-ink-900 bg-ink-900 text-parchment-50"
                          : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
                      }`}
                    >
                      {TIERS[tid].shortName} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Launch Cards */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-parchment-300 bg-parchment-100/80 p-5">
                <div>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-500/15 text-terracotta-600">
                    <History className="h-5 w-5" />
                  </div>
                  <h2 className="font-serif text-lg font-bold text-ink-900">
                    Smart Memory Mix
                  </h2>
                  <p className="mt-1 text-sm text-ink-500">
                    Up to 5 recall questions across your history—prioritizing ones you missed
                    before and stories you haven&apos;t revisited recently.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={insights.totalQuestions === 0}
                  onClick={() => {
                    void triggerHaptic("medium");
                    onStartMemoryQuiz({
                      tierFilter,
                      questionCount: Math.min(5, insights.totalQuestions),
                      prioritizePinDrop: false,
                    });
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600 active:scale-[0.98] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  Start Memory Quiz ({Math.min(5, insights.totalQuestions)} Qs)
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-atlas-500/30 bg-atlas-50/75 p-5">
                <div>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-atlas-600/15 text-atlas-800">
                    <Compass className="h-5 w-5" />
                  </div>
                  <h2 className="font-serif text-lg font-bold text-ink-900">
                    Atlas &amp; Memory Pin Drop
                  </h2>
                  <p className="mt-1 text-sm text-ink-700">
                    Focuses on past stories with world-map Pin Drop challenges—prioritizing
                    missed questions and older locations to test both recall and geography.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={insights.pinDropQuestions === 0}
                  onClick={() => {
                    void triggerHaptic("medium");
                    onStartMemoryQuiz({
                      tierFilter,
                      questionCount: Math.min(5, insights.pinDropQuestions),
                      prioritizePinDrop: true,
                    });
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-atlas-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] disabled:opacity-50"
                >
                  <Compass className="h-4 w-4" />
                  Start Atlas Recall ({Math.min(5, insights.pinDropQuestions)} Qs)
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
