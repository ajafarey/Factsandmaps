"use client";

import React, { useMemo, useState } from "react";
import { Award, BookMarked, Brain, Compass, Globe2, MapPin, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { WorldMapCanvas } from "@/components/WorldMapCanvas";
import { getTopWeightedKeys } from "@/lib/interests";
import { ACHIEVEMENTS, TIERS, getExplorerLevel } from "@/lib/tiers";
import type { PassportStamp, PlayerProgress, StoryCard } from "@/types/game";

const WORLD_REGIONS = [
  "North America",
  "South America",
  "Europe",
  "Africa",
  "Middle East",
  "Asia",
  "Oceania",
];

interface PassportViewProps {
  progress: PlayerProgress;
  onSelectSavedStory: (story: StoryCard) => void;
  onOpenMemoryQuiz: () => void;
  onResetInterests: () => void;
  onResetProgress: () => void;
}

export function PassportView({
  progress,
  onSelectSavedStory,
  onOpenMemoryQuiz,
  onResetInterests,
  onResetProgress,
}: PassportViewProps) {
  const [selectedStamp, setSelectedStamp] = useState<PassportStamp | null>(
    progress.passportStamps[0] ?? null
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [interestsResetNotice, setInterestsResetNotice] = useState(false);

  const level = getExplorerLevel(progress.xp);
  const topSubjects = useMemo(
    () => getTopWeightedKeys(progress.interestProfile.subjects, 4),
    [progress.interestProfile.subjects]
  );
  const topRegions = useMemo(
    () => getTopWeightedKeys(progress.interestProfile.regions, 3),
    [progress.interestProfile.regions]
  );
  const topEras = useMemo(
    () => getTopWeightedKeys(progress.interestProfile.eras, 2),
    [progress.interestProfile.eras]
  );
  const unlockedRegions = useMemo(
    () => new Set(progress.passportStamps.map((s) => s.region)),
    [progress.passportStamps]
  );

  const accuracyPct =
    progress.totalQuestionsAnswered > 0
      ? Math.round(
          (progress.totalCorrectAnswers / progress.totalQuestionsAnswered) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Passport Header Card */}
      <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <Globe2 className="h-3.5 w-3.5" />
              Facts&amp;Maps Explorer Passport
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              Level {level.level}: {level.title}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Every historical story and Pin Drop round stamps a new coordinate on your global atlas.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-3.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Stamps
              </div>
              <div className="font-serif text-xl font-bold text-ink-900">
                {progress.passportStamps.length}
              </div>
            </div>
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-3.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Best Pin
              </div>
              <div className="font-serif text-xl font-bold text-atlas-800">
                {progress.bestPinDropKm !== null
                  ? `${progress.bestPinDropKm} km`
                  : "—"}
              </div>
            </div>
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-3.5 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Quiz Acc.
              </div>
              <div className="font-serif text-xl font-bold text-terracotta-600">
                {progress.totalQuestionsAnswered > 0 ? `${accuracyPct}%` : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* XP Level Progress Bar + Discovery vs. Recall Breakdown */}
        <div className="mt-5 space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-700">
              <span>{progress.xp.toLocaleString()} Total XP earned</span>
              <span>
                {level.progressPct < 100
                  ? `${(level.nextLevelXp - progress.xp).toLocaleString()} XP to Level ${level.level + 1}`
                  : "Max Explorer Rank Reached!"}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-parchment-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-terracotta-500 to-gold-500 transition-all duration-500"
                style={{ width: `${level.progressPct}%` }}
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/60 px-4 py-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  Discovery XP
                </div>
                <div className="text-[11px] text-ink-500">
                  Finishing stories (+10) &amp; asking follow-ups (+5)
                </div>
              </div>
              <div className="font-serif text-xl font-bold text-amber-900">
                {progress.discoveryXp.toLocaleString()}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-atlas-500/25 bg-atlas-50/70 px-4 py-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-atlas-800">
                  Memory &amp; Recall XP
                </div>
                <div className="text-[11px] text-ink-500">
                  Quizzes (+20), Flawless (+50), Pin Drop (10–50), 7d Recall (+30)
                </div>
              </div>
              <div className="font-serif text-xl font-bold text-atlas-800">
                {progress.recallXp.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Passport World Map */}
        <div className="mt-6">
          <WorldMapCanvas
            mode="passport"
            showContinentLabels={true}
            passportStamps={progress.passportStamps}
            selectedStampId={selectedStamp?.id ?? null}
            onSelectStamp={(stamp) => setSelectedStamp(stamp)}
          />
        </div>

        {/* Selected Stamp Inspector */}
        {selectedStamp ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-atlas-500/25 bg-atlas-50 px-4 py-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-atlas-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  <MapPin className="h-3 w-3" />
                  {selectedStamp.location_name}
                </span>
                <span className="text-xs font-semibold text-atlas-800">
                  {selectedStamp.era_label}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-700">
                  {TIERS[selectedStamp.tier].shortName}
                </span>
              </div>
              <div className="mt-1 font-serif text-base font-bold text-ink-900">
                {selectedStamp.title}
              </div>
            </div>
            <div className="text-right text-xs text-ink-700">
              {selectedStamp.bestDistanceKm !== null ? (
                <>
                  <div className="font-bold text-atlas-800">
                    Best Pin: {selectedStamp.bestDistanceKm.toLocaleString()} km off
                  </div>
                  <div>Best Bonus: +{selectedStamp.bestBonusPoints} XP</div>
                </>
              ) : (
                <div className="font-medium text-ink-500">
                  Discovered • Play Quiz Pin Drop to record pin distance!
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-parchment-300 bg-parchment-100/60 px-4 py-4 text-center text-sm text-ink-500">
            Your world map is ready! Discover stories and complete Pin Drop rounds to place glowing historical pins across the globe.
          </div>
        )}

        {/* World Regions Checklist */}
        <div className="mt-5">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-500">
            Regions Unlocked ({unlockedRegions.size}/{WORLD_REGIONS.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {WORLD_REGIONS.map((region) => {
              const unlocked = unlockedRegions.has(region);
              return (
                <span
                  key={region}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                    unlocked
                      ? "border-atlas-600/30 bg-atlas-100 text-atlas-800"
                      : "border-parchment-300 bg-parchment-100/50 text-ink-500"
                  }`}
                >
                  <Compass className="h-3 w-3" />
                  {region}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Request 7: Personalized Curiosity Profile (Local-Only, Zero Account, 60/25/15 Balance) */}
      <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-terracotta-500" />
              <h3 className="font-serif text-lg font-bold text-ink-900">
                Your Curiosity Profile
              </h3>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Stored privately on this device (no account required). Facts&amp;Maps balances future
              stories around <strong>60% your favorite interests</strong>,{" "}
              <strong>25% related themes</strong>, and <strong>15% brand-new territory</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={progress.interestProfile.totalSignals === 0}
            onClick={() => {
              onResetInterests();
              setInterestsResetNotice(true);
              setTimeout(() => setInterestsResetNotice(false), 2600);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-parchment-300 bg-parchment-100 px-3 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200 disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preferences
          </button>
        </div>

        {interestsResetNotice && (
          <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
            Interest preferences cleared! Your XP, streak, and Passport stamps stay untouched.
          </div>
        )}

        {progress.interestProfile.totalSignals === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-parchment-300 bg-parchment-100/50 px-4 py-3 text-xs text-ink-500">
            Complete stories, ask Tell Me More questions, or explore countries on the map—your
            top subjects, regions, and eras will appear here automatically.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-parchment-200 bg-parchment-100/60 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Top Subjects
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {topSubjects.length > 0 ? (
                  topSubjects.map((s) => (
                    <span
                      key={s.label}
                      className="rounded-full bg-parchment-50 px-2.5 py-0.5 text-xs font-semibold text-ink-900 shadow-sm"
                    >
                      {s.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-ink-500">Learning...</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-parchment-200 bg-parchment-100/60 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Favorite Regions
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {topRegions.length > 0 ? (
                  topRegions.map((r) => (
                    <span
                      key={r.label}
                      className="rounded-full bg-atlas-100 px-2.5 py-0.5 text-xs font-semibold text-atlas-800"
                    >
                      {r.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-ink-500">Learning...</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-parchment-200 bg-parchment-100/60 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
                Favorite Periods
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {topEras.length > 0 ? (
                  topEras.map((e) => (
                    <span
                      key={e.label}
                      className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                    >
                      {e.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-ink-500">Learning...</span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Achievements & Story Archive Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Achievements */}
        <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-gold-600" />
            <h3 className="font-serif text-lg font-bold text-ink-900">
              Explorer Stamps ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </h3>
          </div>
          <div className="space-y-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = progress.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-start gap-3 rounded-2xl border p-3 ${
                    unlocked
                      ? "border-gold-400/50 bg-amber-50/70"
                      : "border-parchment-200 bg-parchment-100/40 opacity-65"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      unlocked
                        ? "bg-gold-500 text-white"
                        : "bg-parchment-200 text-ink-500"
                    }`}
                  >
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-ink-900">{ach.title}</div>
                    <div className="text-xs text-ink-500">{ach.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Saved Stories Journal */}
        <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="h-5 w-5 text-terracotta-600" />
              <h3 className="font-serif text-lg font-bold text-ink-900">
                Discovered Stories ({progress.savedStories.length})
              </h3>
            </div>
            {progress.savedStories.length > 0 && (
              <button
                type="button"
                onClick={onOpenMemoryQuiz}
                title="Memory Quiz tests you across all your past stories (unlike Discovery Quiz for your latest 3)"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 transition hover:bg-amber-200"
              >
                <Brain className="h-3.5 w-3.5" />
                Memory Quiz
              </button>
            )}
          </div>

          {progress.savedStories.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-parchment-300 p-6 text-center text-sm text-ink-500">
              Stories you explore will be archived here so you can revisit them anytime.
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {progress.savedStories.map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => onSelectSavedStory(story)}
                  className="w-full rounded-2xl border border-parchment-200 bg-parchment-100/60 p-3 text-left transition hover:border-atlas-500 hover:bg-parchment-100"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-500">
                    <span>{story.era_label}</span>
                    <span>{TIERS[story.tier].shortName}</span>
                  </div>
                  <div className="mt-0.5 font-serif text-sm font-bold text-ink-900">
                    {story.title}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Subtle Reset Progress Control */}
          <div className="mt-5 border-t border-parchment-200 pt-4 text-right">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-terracotta-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Local Passport
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <span className="text-xs text-ink-700">Clear all progress?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setSelectedStamp(null);
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-terracotta-600 px-2.5 py-1 text-xs font-bold text-white"
                >
                  Yes, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-parchment-200 px-2.5 py-1 text-xs font-semibold text-ink-700"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
