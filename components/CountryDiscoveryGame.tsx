"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Factory,
  Flag,
  Globe2,
  Loader2,
  MapPin,
  PawPrint,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Utensils,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { CountryFlag } from "@/components/CountryFlag";
import { TierSelector } from "@/components/TierSelector";
import { WorldMapCanvas, type MapCoordinate } from "@/components/WorldMapCanvas";
import {
  fetchEnrichedCountryProfile,
  fetchStoryAudioBlob,
} from "@/lib/api";
import {
  COUNTRY_PROFILES,
  COUNTRY_REGIONS,
  evaluateCountryCityPinDrop,
  formatPopulationLabel,
  pickFlagQuizChoices,
  type CountryCity,
  type CountryProfile,
} from "@/lib/countries-game";
import { formatDistance } from "@/lib/geo";
import { triggerHaptic } from "@/lib/haptics";
import { TIERS } from "@/lib/tiers";
import type { PlayerProgress, TierId } from "@/types/game";

interface CountryDiscoveryGameProps {
  progress: PlayerProgress;
  onChangeTier: (tier: TierId) => void;
  onCountryQuizCompleted: (payload: {
    countryId: string;
    countryName: string;
    recallXpEarned: number;
    discoveryXpEarned: number;
    correctCount: number;
    totalCount: number;
  }) => number;
}

type GamePhase = "tiles" | "study" | "quiz" | "summary";

type CountryQuizStep =
  | { kind: "flag"; label: string }
  | { kind: "capital"; label: string }
  | {
      kind: "mc";
      label: string;
      category: string;
      question: string;
      options: Array<{ text: string; isCorrect: boolean }>;
      rationale: string;
    }
  | {
      kind: "pin";
      label: string;
      city: CountryCity;
      isCapitalRound: boolean;
    };

interface PinRoundOutcome {
  cityName: string;
  isCapital: boolean;
  distanceKm: number;
  distanceMiles: number;
  xpEarned: number;
  rating: string;
}

function shuffleDeterministic<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 7;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildQuizStepsForTier(
  country: CountryProfile,
  tier: TierId,
  pickedCity: CountryCity | null
): CountryQuizStep[] {
  const steps: CountryQuizStep[] = [
    { kind: "flag", label: "Flag" },
    { kind: "capital", label: "Capital" },
  ];

  // Little Explorer (5-7): Simple & joyful — Flag, Capital, and friendly Capital Pin Drop!
  if (tier === "kindergarten") {
    steps.push({
      kind: "pin",
      label: "Find Capital",
      city: country.capital,
      isCapitalRound: true,
    });
    return steps;
  }

  // Primary country fact question (Adventurer, Curious, Deep Diver)
  const primaryOpts = shuffleDeterministic(
    country.factQuiz.options.map((text, idx) => ({
      text,
      isCorrect: idx === country.factQuiz.correctIndex,
    })),
    `${country.id}-primary-fact`
  );
  steps.push({
    kind: "mc",
    label: "Country Fact",
    category: "Country Fact",
    question: country.factQuiz.question,
    options: primaryOpts,
    rationale: country.factQuiz.rationale,
  });

  // Deep Diver: 6 multiple-choice questions total (Flag + Capital + Fact + 3 Almanac questions!)
  if (tier === "deep_diver") {
    const extras = (country.extraQuizQuestions ?? []).slice(0, 3);
    extras.forEach((eq, idx) => {
      const shuffled = shuffleDeterministic(
        eq.options.map((text, oIdx) => ({
          text,
          isCorrect: oIdx === eq.correctIndex,
        })),
        `${country.id}-extra-${idx}`
      );
      steps.push({
        kind: "mc",
        label: eq.category,
        category: eq.category,
        question: eq.question,
        options: shuffled,
        rationale: eq.rationale,
      });
    });
  }

  // Border Map Pin Drop rounds
  steps.push({
    kind: "pin",
    label: "Capital Map",
    city: country.capital,
    isCapitalRound: true,
  });

  if (pickedCity) {
    steps.push({
      kind: "pin",
      label: "City Map",
      city: pickedCity,
      isCapitalRound: false,
    });
  }

  return steps;
}

export function CountryDiscoveryGame({
  progress,
  onChangeTier,
  onCountryQuizCompleted,
}: CountryDiscoveryGameProps) {
  const [regionFilter, setRegionFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [phase, setPhase] = useState<GamePhase>("tiles");
  const [selectedCountry, setSelectedCountry] = useState<CountryProfile | null>(
    null
  );
  const [enrichingCountry, setEnrichingCountry] = useState(false);
  const enrichedCacheRef = useRef<Map<string, CountryProfile>>(new Map());
  const enrichAbortRef = useRef<AbortController | null>(null);

  // Dynamic tier-calibrated quiz state
  const [quizSteps, setQuizSteps] = useState<CountryQuizStep[]>([]);
  const [quizStepIndex, setQuizStepIndex] = useState(0);
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(null);
  const [selectedCapitalName, setSelectedCapitalName] = useState<string | null>(
    null
  );
  const [selectedMcOption, setSelectedMcOption] = useState<number | null>(null);
  const [guessPin, setGuessPin] = useState<MapCoordinate | null>(null);
  const [pinRevealed, setPinRevealed] = useState(false);
  const [pinStepOutcome, setPinStepOutcome] = useState<PinRoundOutcome | null>(
    null
  );

  // Round accumulators
  const [mcCorrectCount, setMcCorrectCount] = useState(0);
  const [pinOutcomes, setPinOutcomes] = useState<PinRoundOutcome[]>([]);
  const [totalXpAwarded, setTotalXpAwarded] = useState(0);

  // Narration audio state for Study Card
  const [audioState, setAudioState] = useState<"idle" | "loading" | "playing">(
    "idle"
  );
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioAbortRef = useRef<AbortController | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);

  const activeTier = progress.activeTier;
  const activeTierCfg = TIERS[activeTier];
  const isLittleExplorer = activeTier === "kindergarten";
  const isAdventurer = activeTier === "explorer";
  const isDeepDiver = activeTier === "deep_diver";

  const masteredSet = useMemo(
    () => new Set(progress.countriesMastered ?? []),
    [progress.countriesMastered]
  );

  const stopAudio = useCallback(() => {
    audioAbortRef.current?.abort();
    audioAbortRef.current = null;
    try {
      audioSourceRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    audioSourceRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState("idle");
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
      enrichAbortRef.current?.abort();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopAudio]);

  const scrollTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const loadCountryForStudy = useCallback(
    async (country: CountryProfile, tier: TierId) => {
      stopAudio();
      enrichAbortRef.current?.abort();

      if (country.hasCuratedDeepProfile) {
        setSelectedCountry(country);
        setEnrichingCountry(false);
        setPhase("study");
        scrollTop();
        return;
      }

      const cacheKey = `${country.id}::${tier}`;
      const cached = enrichedCacheRef.current.get(cacheKey);
      if (cached) {
        setSelectedCountry(cached);
        setEnrichingCountry(false);
        setPhase("study");
        scrollTop();
        return;
      }

      setSelectedCountry(country);
      setPhase("study");
      setEnrichingCountry(true);
      scrollTop();

      const controller = new AbortController();
      enrichAbortRef.current = controller;
      try {
        const enriched = await fetchEnrichedCountryProfile({
          countryId: country.id,
          tier,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        enrichedCacheRef.current.set(cacheKey, enriched);
        setSelectedCountry(enriched);
      } catch {
        // Baseline verified country card remains fully playable offline
      } finally {
        if (!controller.signal.aborted) {
          setEnrichingCountry(false);
        }
      }
    },
    [stopAudio]
  );

  const prevTierRef = useRef<TierId>(activeTier);
  useEffect(() => {
    if (prevTierRef.current !== activeTier) {
      prevTierRef.current = activeTier;
      if (
        phase === "study" &&
        selectedCountry &&
        !selectedCountry.hasCuratedDeepProfile
      ) {
        void loadCountryForStudy(selectedCountry, activeTier);
      }
    }
  }, [activeTier, phase, selectedCountry, loadCountryForStudy]);

  const openCountryStudy = (country: CountryProfile) => {
    void loadCountryForStudy(country, activeTier);
  };

  const openSurpriseCountry = () => {
    const unmastered = COUNTRY_PROFILES.filter((c) => !masteredSet.has(c.id));
    const pool = unmastered.length > 0 ? unmastered : COUNTRY_PROFILES;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) openCountryStudy(pick);
  };

  const startCountryQuiz = (country: CountryProfile) => {
    stopAudio();
    const cityIdx =
      country.cities.length > 0
        ? Math.floor(Math.random() * country.cities.length)
        : -1;
    const pickedCity = cityIdx >= 0 ? country.cities[cityIdx] : null;
    const steps = buildQuizStepsForTier(country, activeTier, pickedCity);

    setQuizSteps(steps);
    setQuizStepIndex(0);
    setSelectedFlagId(null);
    setSelectedCapitalName(null);
    setSelectedMcOption(null);
    setGuessPin(null);
    setPinRevealed(false);
    setPinStepOutcome(null);
    setMcCorrectCount(0);
    setPinOutcomes([]);
    setTotalXpAwarded(0);
    setPhase("quiz");
    scrollTop();
  };

  const handleToggleListen = async () => {
    if (!selectedCountry) return;
    if (audioState === "playing" || audioState === "loading") {
      stopAudio();
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current?.state === "suspended") {
        await audioCtxRef.current.resume();
      }
    } catch {
      // continue to fallback if needed
    }

    const facts = selectedCountry.factsByTier[activeTier];
    const parts = [
      `${selectedCountry.name}, in ${selectedCountry.subregion ?? selectedCountry.region}.`,
      `Its capital city is ${selectedCountry.capital.name}. ${selectedCountry.capital.clue}`,
    ];
    if (selectedCountry.cities.length > 0) {
      parts.push(
        `Other cities to know include ${selectedCountry.cities.map((c) => c.name).join(", ")}.`
      );
    }
    parts.push(`About its flag: ${selectedCountry.flagSummary}`);
    if (!isLittleExplorer && selectedCountry.almanac) {
      parts.push(
        `Population: ${formatPopulationLabel(selectedCountry.population)}.`,
        `Wildlife: ${selectedCountry.almanac.wildlife}`,
        `Sports: ${selectedCountry.almanac.sports}`,
        `Famous people: ${selectedCountry.almanac.famousPeople}`
      );
      if (isDeepDiver) {
        parts.push(`Resources and economy: ${selectedCountry.almanac.resources}`);
      }
    }
    parts.push(...(isLittleExplorer ? facts.slice(0, 2) : facts));
    const narrationText = parts.join(" ");

    const controller = new AbortController();
    audioAbortRef.current = controller;
    setAudioState("loading");

    try {
      const blob = await fetchStoryAudioBlob({
        text: narrationText,
        tier: activeTier,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      const arrayBuffer = await blob.arrayBuffer();
      const ctx = audioCtxRef.current;
      if (ctx) {
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        if (controller.signal.aborted) return;
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        source.onended = () => setAudioState("idle");
        audioSourceRef.current = source;
        setAudioState("playing");
        source.start(0);
      } else {
        setAudioState("idle");
      }
    } catch {
      if (controller.signal.aborted) return;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(narrationText);
        utter.onend = () => setAudioState("idle");
        utter.onerror = () => setAudioState("idle");
        setAudioState("playing");
        window.speechSynthesis.speak(utter);
      } else {
        setAudioState("idle");
      }
    }
  };

  const flagChoices = useMemo(
    () => (selectedCountry ? pickFlagQuizChoices(selectedCountry) : []),
    [selectedCountry]
  );

  const capitalChoices = useMemo(() => {
    if (!selectedCountry) return [];
    const uniqueNames = new Set<string>([selectedCountry.capital.name]);
    for (const c of selectedCountry.cities) {
      if (uniqueNames.size < 4) uniqueNames.add(c.name);
    }
    if (uniqueNames.size < 4) {
      const regionalCaps = COUNTRY_PROFILES.filter(
        (p) =>
          p.id !== selectedCountry.id && p.region === selectedCountry.region
      ).map((p) => p.capital.name);
      for (const cap of shuffleDeterministic(
        regionalCaps,
        `${selectedCountry.id}-pad`
      )) {
        if (uniqueNames.size >= 4) break;
        uniqueNames.add(cap);
      }
    }
    return shuffleDeterministic(
      Array.from(uniqueNames),
      `${selectedCountry.id}-cap`
    );
  }, [selectedCountry]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: COUNTRY_PROFILES.length };
    for (const c of COUNTRY_PROFILES) {
      counts[c.region] = (counts[c.region] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COUNTRY_PROFILES.filter((c) => {
      if (regionFilter !== "All" && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.capital.name.toLowerCase().includes(q) ||
        (c.subregion ?? "").toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const handleLockInPinDrop = (targetCity: CountryCity, isCapitalRound: boolean) => {
    if (!selectedCountry || !guessPin || pinRevealed) return;
    const evalResult = evaluateCountryCityPinDrop({
      guessLat: guessPin.latitude,
      guessLng: guessPin.longitude,
      targetLat: targetCity.latitude,
      targetLng: targetCity.longitude,
      countrySpanKm: selectedCountry.spanKm,
      tier: activeTier,
    });
    const outcome: PinRoundOutcome = {
      cityName: targetCity.name,
      isCapital: isCapitalRound,
      ...evalResult,
    };
    setPinStepOutcome(outcome);
    setPinRevealed(true);
    setPinOutcomes((prev) => [...prev, outcome]);
    void triggerHaptic(evalResult.xpEarned >= 36 ? "success" : "medium");
  };

  const handleAdvanceQuizStep = () => {
    if (!selectedCountry) return;
    if (quizStepIndex + 1 < quizSteps.length) {
      setQuizStepIndex((idx) => idx + 1);
      setSelectedFlagId(null);
      setSelectedCapitalName(null);
      setSelectedMcOption(null);
      setGuessPin(null);
      setPinRevealed(false);
      setPinStepOutcome(null);
      scrollTop();
      return;
    }

    // Complete Country Quiz!
    const totalMcSteps = quizSteps.filter((s) => s.kind !== "pin").length;
    const pinXpSum = pinOutcomes.reduce((acc, p) => acc + p.xpEarned, 0);
    const mcXp = mcCorrectCount * 20;
    const allPinsSharp =
      pinOutcomes.length > 0 && pinOutcomes.every((p) => p.xpEarned >= 36);
    const flawlessBonus =
      mcCorrectCount === totalMcSteps && allPinsSharp ? 50 : 0;
    const recallXpEarned = mcXp + pinXpSum + flawlessBonus;
    const discoveryXpEarned = 10;

    const awarded = onCountryQuizCompleted({
      countryId: selectedCountry.id,
      countryName: selectedCountry.name,
      recallXpEarned,
      discoveryXpEarned,
      correctCount: mcCorrectCount + pinOutcomes.length,
      totalCount: quizSteps.length,
    });
    setTotalXpAwarded(awarded);
    setPhase("summary");
    scrollTop();
  };

  // =========================================================================
  // PHASE 4: COUNTRY MASTERY SUMMARY
  // =========================================================================
  if (phase === "summary" && selectedCountry) {
    const totalMcSteps = quizSteps.filter((s) => s.kind !== "pin").length;
    const capitalPinOutcome = pinOutcomes.find((p) => p.isCapital);
    const cityPinOutcome = pinOutcomes.find((p) => !p.isCapital);

    return (
      <div ref={topRef} className="space-y-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 text-center shadow-card sm:p-8"
        >
          <div className="mx-auto mb-4 flex justify-center">
            <CountryFlag
              countryId={selectedCountry.id}
              iso2={selectedCountry.iso2}
              countryName={selectedCountry.name}
              className="h-20 w-[120px]"
            />
          </div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-atlas-700">
            {activeTierCfg.name} Challenge Complete
          </div>
          <h2 className="mt-1 font-serif text-3xl font-extrabold text-ink-900">
            {selectedCountry.name} Mastered!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-600">
            {isLittleExplorer
              ? `Awesome job learning ${selectedCountry.name}'s flag, capital, and map!`
              : isDeepDiver
                ? `You completed the full 6-question Deep Diver dossier quiz and precision border map challenge for ${selectedCountry.name}.`
                : `You tested its flag, capital, facts, and pinpointed cities inside ${selectedCountry.name}'s borders.`}
          </p>

          <div className="mx-auto mt-6 grid max-w-xl gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
                Quiz Questions
              </div>
              <div className="mt-1 font-serif text-2xl font-extrabold text-ink-900">
                {mcCorrectCount}/{totalMcSteps}
              </div>
            </div>
            <div className="rounded-2xl border border-parchment-300 bg-parchment-100 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
                Capital Pin ({selectedCountry.capital.name})
              </div>
              <div className="mt-1 font-serif text-lg font-extrabold text-atlas-800">
                {capitalPinOutcome
                  ? formatDistance(
                      capitalPinOutcome.distanceKm,
                      capitalPinOutcome.distanceMiles
                    )
                  : "—"}
              </div>
            </div>
            <div className="rounded-2xl border border-terracotta-500/30 bg-orange-50 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
                XP Earned
              </div>
              <div className="mt-1 font-serif text-2xl font-extrabold text-terracotta-600">
                +<AnimatedCounter value={totalXpAwarded} suffix=" XP" />
              </div>
            </div>
          </div>

          {cityPinOutcome && (
            <div className="mx-auto mt-3 max-w-xl rounded-2xl border border-atlas-500/25 bg-atlas-50 px-4 py-2.5 text-xs font-semibold text-atlas-900">
              City Pin ({cityPinOutcome.cityName}): landed{" "}
              <strong>
                {formatDistance(
                  cityPinOutcome.distanceKm,
                  cityPinOutcome.distanceMiles
                )}
              </strong>{" "}
              away — {cityPinOutcome.rating} (+{cityPinOutcome.xpEarned} XP)
            </div>
          )}

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={openSurpriseCountry}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600"
            >
              <Shuffle className="h-4 w-4" />
              Explore Next Country
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase("tiles");
                setSelectedCountry(null);
                scrollTop();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-parchment-300 bg-parchment-100 px-6 py-3 text-sm font-bold text-ink-900 transition hover:bg-parchment-200"
            >
              <Globe2 className="h-4 w-4 text-atlas-600" />
              All {COUNTRY_PROFILES.length} Country Tiles
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // =========================================================================
  // PHASE 3: SPOILER-FREE TIER-ADAPTED COUNTRY QUIZ
  // - Little Explorer: 2 questions (Flag + Capital) + 1 Capital Map Pin
  // - Adventurer & Curious: 3 questions (Flag + Capital + Fact) + 2 Map Pins
  // - Deep Diver: 6 questions (Flag + Capital + Fact + 3 Almanac) + 2 Map Pins
  // =========================================================================
  if (phase === "quiz" && selectedCountry && quizSteps[quizStepIndex]) {
    const currentStep = quizSteps[quizStepIndex];
    const totalSteps = quizSteps.length;
    const isLastStep = quizStepIndex + 1 >= totalSteps;
    const nextStepLabel = quizSteps[quizStepIndex + 1]?.label ?? "Final Score";

    return (
      <div ref={topRef} className="space-y-5">
        {/* Quiz Header Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ink-900 px-4 py-3 text-parchment-50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-gold-400">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-gold-400">
                {activeTierCfg.name} Quiz • {selectedCountry.name} (
                {quizStepIndex + 1} of {totalSteps})
              </div>
              <div className="text-xs text-parchment-200">
                {currentStep.label} — Study card stays hidden while you answer!
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPhase("study");
              scrollTop();
            }}
            className="rounded-xl border border-white/20 px-3 py-1.5 text-xs font-semibold text-parchment-200 transition hover:bg-white/10 hover:text-white"
          >
            Back to Study Card
          </button>
        </div>

        {/* Dynamic Multi-Step Progress Bar */}
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))`,
          }}
        >
          {quizSteps.map((st, idx) => (
            <div key={`${st.label}-${idx}`} className="space-y-1">
              <div
                className={`h-2 rounded-full transition-colors ${
                  idx < quizStepIndex
                    ? "bg-emerald-500"
                    : idx === quizStepIndex
                      ? "bg-terracotta-500"
                      : "bg-parchment-300"
                }`}
              />
              <div className="hidden truncate text-center text-[10px] font-bold text-ink-500 sm:block">
                {st.label}
              </div>
            </div>
          ))}
        </div>

        {/* STEP KIND: FLAG MATCH */}
        {currentStep.kind === "flag" && (
          <motion.div
            key={`step-${quizStepIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 shadow-card sm:p-8"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              <Flag className="h-3.5 w-3.5" />
              Round {quizStepIndex + 1} of {totalSteps} • Flag Challenge
            </span>
            <h2 className="mt-3 font-serif text-2xl font-extrabold text-ink-900">
              Which flag belongs to {selectedCountry.name}?
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-4">
              {flagChoices.map((choice) => {
                const isPicked = selectedFlagId === choice.id;
                const isCorrect = choice.id === selectedCountry.id;
                const answered = selectedFlagId !== null;

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedFlagId(choice.id);
                      if (isCorrect) {
                        setMcCorrectCount((c) => c + 1);
                        void triggerHaptic("success");
                      } else {
                        void triggerHaptic("medium");
                      }
                    }}
                    className={`flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 p-4 transition ${
                      !answered
                        ? "border-parchment-300 bg-parchment-100/70 hover:border-terracotta-500 hover:bg-white"
                        : isCorrect
                          ? "border-emerald-500 bg-emerald-50"
                          : isPicked
                            ? "border-terracotta-500 bg-orange-50"
                            : "border-parchment-200 bg-parchment-100/50 opacity-55"
                    }`}
                  >
                    <CountryFlag
                      countryId={choice.id}
                      iso2={choice.iso2}
                      countryName={answered ? choice.name : "Flag option"}
                      className="h-20 w-[120px] sm:h-24 sm:w-[144px]"
                    />
                    {answered && (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-ink-900">
                        {isCorrect && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                        {isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 text-terracotta-600" />
                        )}
                        {choice.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedFlagId && (
              <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-parchment-300 bg-parchment-100 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-ink-700">
                  <strong className="text-ink-900">
                    {selectedFlagId === selectedCountry.id
                      ? "Spot on! (+20 XP) "
                      : "Good try! "}
                  </strong>
                  {selectedCountry.flagSummary}
                </p>
                <button
                  type="button"
                  onClick={handleAdvanceQuizStep}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700"
                >
                  Next: {nextStepLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP KIND: CAPITAL NAME */}
        {currentStep.kind === "capital" && (
          <motion.div
            key={`step-${quizStepIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 shadow-card sm:p-8"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-atlas-800">
              <Star className="h-3.5 w-3.5" />
              Round {quizStepIndex + 1} of {totalSteps} • Capital City
            </span>
            <h2 className="mt-3 font-serif text-2xl font-extrabold text-ink-900">
              What is the capital city of {selectedCountry.name}?
            </h2>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {capitalChoices.map((cityName) => {
                const isPicked = selectedCapitalName === cityName;
                const isCorrect = cityName === selectedCountry.capital.name;
                const answered = selectedCapitalName !== null;

                return (
                  <button
                    key={cityName}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedCapitalName(cityName);
                      if (isCorrect) {
                        setMcCorrectCount((c) => c + 1);
                        void triggerHaptic("success");
                      } else {
                        void triggerHaptic("medium");
                      }
                    }}
                    className={`flex items-center justify-between rounded-2xl border-2 px-4 py-4 text-left font-bold transition ${
                      !answered
                        ? "border-parchment-300 bg-parchment-100/70 text-ink-900 hover:border-terracotta-500 hover:bg-white"
                        : isCorrect
                          ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                          : isPicked
                            ? "border-terracotta-500 bg-orange-50 text-terracotta-900"
                            : "border-parchment-200 bg-parchment-100/50 text-ink-500 opacity-60"
                    }`}
                  >
                    <span className={isLittleExplorer ? "text-base" : "text-sm"}>
                      {cityName}
                    </span>
                    {answered && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    )}
                    {answered && isPicked && !isCorrect && (
                      <XCircle className="h-5 w-5 text-terracotta-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedCapitalName && (
              <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-parchment-300 bg-parchment-100 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-ink-700">
                  <strong className="text-ink-900">
                    {selectedCapitalName === selectedCountry.capital.name
                      ? "Correct! (+20 XP) "
                      : `The capital is ${selectedCountry.capital.name}. `}
                  </strong>
                  {selectedCountry.capital.clue}
                </p>
                <button
                  type="button"
                  onClick={handleAdvanceQuizStep}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700"
                >
                  Next: {nextStepLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP KIND: FACT / ALMANAC MULTIPLE CHOICE (1 in Adventurer/Curious, 4 in Deep Diver!) */}
        {currentStep.kind === "mc" && (
          <motion.div
            key={`step-${quizStepIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 shadow-card sm:p-8"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-terracotta-700">
              <Sparkles className="h-3.5 w-3.5" />
              Round {quizStepIndex + 1} of {totalSteps} • {currentStep.category}
            </span>
            <h2 className="mt-3 font-serif text-xl font-extrabold text-ink-900 sm:text-2xl">
              {currentStep.question}
            </h2>

            <div className="mt-5 space-y-2.5">
              {currentStep.options.map((opt, idx) => {
                const isPicked = selectedMcOption === idx;
                const answered = selectedMcOption !== null;

                return (
                  <button
                    key={opt.text}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedMcOption(idx);
                      if (opt.isCorrect) {
                        setMcCorrectCount((c) => c + 1);
                        void triggerHaptic("success");
                      } else {
                        void triggerHaptic("medium");
                      }
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition ${
                      !answered
                        ? "border-parchment-300 bg-parchment-100/70 text-ink-900 hover:border-terracotta-500 hover:bg-white"
                        : opt.isCorrect
                          ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                          : isPicked
                            ? "border-terracotta-500 bg-orange-50 text-terracotta-900"
                            : "border-parchment-200 bg-parchment-100/50 text-ink-500 opacity-60"
                    }`}
                  >
                    <span>{opt.text}</span>
                    {answered && opt.isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    {answered && isPicked && !opt.isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-terracotta-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedMcOption !== null && (
              <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-parchment-300 bg-parchment-100 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-ink-700">
                  <strong className="text-ink-900">
                    {currentStep.options[selectedMcOption]?.isCorrect
                      ? "Nice recall! (+20 XP) "
                      : "Good to know: "}
                  </strong>
                  {currentStep.rationale}
                </p>
                <button
                  type="button"
                  onClick={handleAdvanceQuizStep}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-terracotta-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-terracotta-600"
                >
                  Next: {nextStepLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP KIND: BORDER-ZOOMED MAP PIN DROP */}
        {currentStep.kind === "pin" && (
          <motion.div
            key={`step-${quizStepIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-atlas-800">
                  <MapPin className="h-3.5 w-3.5" />
                  Round {quizStepIndex + 1} of {totalSteps} •{" "}
                  {currentStep.isCapitalRound
                    ? "Capital Location Map"
                    : "City Inside Borders Map"}
                </span>
                <h2 className="mt-2 font-serif text-xl font-extrabold text-ink-900 sm:text-2xl">
                  {currentStep.isCapitalRound
                    ? `Where is the capital ${currentStep.city.name} inside ${selectedCountry.name}?`
                    : `Drop your pin on ${currentStep.city.name} inside ${selectedCountry.name}!`}
                </h2>
              </div>
              <CountryFlag
                countryId={selectedCountry.id}
                iso2={selectedCountry.iso2}
                countryName={selectedCountry.name}
                className="h-10 w-[60px]"
              />
            </div>

            <div className="flex items-start gap-2 rounded-2xl border border-gold-400/40 bg-amber-50/80 px-3.5 py-2.5 text-sm text-ink-700">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              <div>
                <span className="font-semibold text-ink-900">Clue: </span>
                {currentStep.city.clue}
              </div>
            </div>

            <WorldMapCanvas
              mode="country_quiz"
              focusCountryName={selectedCountry.atlasName}
              focusCountryViewport={selectedCountry.focusOverride ?? null}
              interactive={!pinRevealed}
              guessPin={guessPin}
              targetPin={
                pinRevealed
                  ? {
                      latitude: currentStep.city.latitude,
                      longitude: currentStep.city.longitude,
                      label: currentStep.city.isCapital
                        ? `★ ${currentStep.city.name} (Capital)`
                        : currentStep.city.name,
                    }
                  : null
              }
              revealed={pinRevealed}
              onSelectCoordinate={(coord) => {
                setGuessPin(coord);
                void triggerHaptic("light");
              }}
            />

            {!pinRevealed ? (
              <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-sm text-ink-700">
                  <MapPin className="h-4 w-4 text-terracotta-500" />
                  {guessPin ? (
                    <span>
                      Pin ready at{" "}
                      <strong className="font-mono text-xs text-ink-900">
                        {guessPin.latitude.toFixed(2)}°,{" "}
                        {guessPin.longitude.toFixed(2)}°
                      </strong>
                    </span>
                  ) : (
                    <span>
                      Tap inside {selectedCountry.name}&apos;s highlighted borders
                      to place your pin.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!guessPin}
                  onClick={() =>
                    handleLockInPinDrop(
                      currentStep.city,
                      currentStep.isCapitalRound
                    )
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-sm transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:bg-parchment-300 disabled:text-ink-500 ${
                    isLittleExplorer ? "px-7 py-4 text-base" : "px-6 py-3 text-sm"
                  }`}
                >
                  <Target className="h-4 w-4" />
                  Lock In Pin
                </button>
              </div>
            ) : (
              pinStepOutcome && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-atlas-500/30 bg-atlas-50 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-atlas-600 px-2.5 py-0.5 text-xs font-bold uppercase text-white">
                        {pinStepOutcome.rating}
                      </span>
                      <span className="font-serif text-lg font-extrabold text-ink-900">
                        +{pinStepOutcome.xpEarned} Recall XP
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-700">
                      Your pin landed{" "}
                      <strong className="text-ink-900">
                        {formatDistance(
                          pinStepOutcome.distanceKm,
                          pinStepOutcome.distanceMiles
                        )}
                      </strong>{" "}
                      from {pinStepOutcome.cityName}!
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdvanceQuizStep}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700"
                  >
                    {isLastStep ? "See Final Score" : `Next: ${nextStepLabel}`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )
            )}
          </motion.div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PHASE 2: COUNTRY STUDY CARD (Adapted to Discovery Tier!)
  // - Little Explorer: Big Flag, Zoomed Cities & Capital Map, 2 short playful facts
  // - Adventurer: + Population, Wildlife, Sports, Famous People cards
  // - Curious: + Resources & Economy card
  // - Deep Diver: Full 6-category Dossier (Population/Area/Borders/Languages, Resources,
  //   Famous People, Wildlife, Sports, Food & Culture) + 6-Question Deep Dive Quiz!
  // =========================================================================
  if (phase === "study" && selectedCountry) {
    const facts = selectedCountry.factsByTier[activeTier];
    const displayedFacts = isLittleExplorer ? facts.slice(0, 2) : facts;
    const allCities = [selectedCountry.capital, ...selectedCountry.cities];
    const displayedCities = isLittleExplorer
      ? allCities.slice(0, 3)
      : allCities;
    const almanac = selectedCountry.almanac;
    const popLabel = formatPopulationLabel(selectedCountry.population);
    const quizPreviewCount = isLittleExplorer
      ? "Flag, Capital & Map (3 Rounds)"
      : isDeepDiver
        ? "Deep Dive Quiz: 6 Questions + 2 Map Pins"
        : "Country Quiz: 3 Questions + 2 Map Pins";

    return (
      <div ref={topRef} className="space-y-5">
        {/* Study Card Top Nav Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-parchment-300 bg-parchment-50 px-4 py-3 shadow-xs">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setPhase("tiles");
              setSelectedCountry(null);
              scrollTop();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-parchment-200/80 px-3 py-1.5 text-xs font-bold text-ink-800 transition hover:bg-parchment-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Country Tiles
          </button>

          <button
            type="button"
            onClick={() => void handleToggleListen()}
            className={`inline-flex items-center gap-1.5 rounded-full font-bold transition ${
              isLittleExplorer ? "px-4 py-2 text-sm" : "px-3.5 py-1.5 text-xs"
            } ${
              audioState === "playing"
                ? "bg-terracotta-500 text-white"
                : "border border-parchment-300 bg-parchment-100 text-ink-800 hover:bg-parchment-200"
            }`}
          >
            {audioState === "loading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : audioState === "playing" ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-terracotta-600" />
            )}
            {audioState === "loading"
              ? "Preparing audio..."
              : audioState === "playing"
                ? "Stop Listening"
                : "Listen"}
          </button>
        </div>

        {/* Tier Selector */}
        <section aria-label="Adapt country study depth" className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-500">
            Learning Tier: {activeTierCfg.name} ({activeTierCfg.ageRange}) —{" "}
            {isLittleExplorer
              ? "Flags, cities & capital"
              : isDeepDiver
                ? "Full Country Dossier & 6-question quiz"
                : "Cities, almanac & 3-question quiz"}
          </div>
          <TierSelector activeTier={activeTier} onChangeTier={onChangeTier} />
        </section>

        {/* Country Study Editorial Card */}
        <article className="space-y-6 rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-8">
          {/* Flag + Title Header */}
          <div className="flex flex-col gap-4 border-b border-parchment-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <CountryFlag
                countryId={selectedCountry.id}
                iso2={selectedCountry.iso2}
                countryName={selectedCountry.name}
                className={
                  isLittleExplorer
                    ? "h-20 w-[120px] shrink-0 sm:h-24 sm:w-[144px]"
                    : "h-16 w-24 shrink-0 sm:h-20 sm:w-[120px]"
                }
              />
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-2.5 py-0.5 text-[11px] font-bold text-atlas-800">
                    {selectedCountry.subregion ?? selectedCountry.region}
                  </span>
                  {!isLittleExplorer && selectedCountry.population ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-parchment-200 px-2.5 py-0.5 text-[11px] font-bold text-ink-700">
                      <Users className="h-3 w-3" />
                      {popLabel}
                    </span>
                  ) : null}
                  {enrichingCountry && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading cities, wildlife &amp; almanac...
                    </span>
                  )}
                </div>
                <h1 className="mt-1 font-serif text-2xl font-extrabold text-ink-900 sm:text-3xl">
                  {selectedCountry.name}
                </h1>
                <p className="mt-0.5 text-xs font-semibold text-terracotta-600">
                  Capital: ★ {selectedCountry.capital.name}
                </p>
              </div>
            </div>

            {masteredSet.has(selectedCountry.id) && (
              <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Mastered
              </span>
            )}
          </div>

          {/* Flag Meaning */}
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              <Flag className="h-3.5 w-3.5" />
              {isLittleExplorer
                ? "Look at the Flag!"
                : "About the Flag (Remember for the Quiz!)"}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-800">
              {selectedCountry.flagSummary}
            </p>
          </div>

          {/* Zoomed-In Country Border Map with Capital & Major Cities */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-extrabold text-ink-900">
                Map of {selectedCountry.name}: Capital &amp; Cities
              </h2>
              <span className="text-xs text-ink-500">
                {isLittleExplorer
                  ? "Spot the red star for the capital!"
                  : "Study where each city sits inside the borders"}
              </span>
            </div>

            <WorldMapCanvas
              mode="country_study"
              focusCountryName={selectedCountry.atlasName}
              focusCountryViewport={selectedCountry.focusOverride ?? null}
              countryCities={displayedCities}
            />
          </div>

          {/* Cities to Know */}
          <div className="space-y-2.5">
            <h2 className="font-serif text-lg font-extrabold text-ink-900">
              {isLittleExplorer ? "Capital & Big Cities" : "Cities to Know"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {displayedCities.map((city) => (
                <div
                  key={city.name}
                  className={`rounded-2xl border p-3.5 ${
                    city.isCapital
                      ? "border-terracotta-500/40 bg-orange-50/60"
                      : "border-parchment-300 bg-parchment-100/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-extrabold text-ink-900">
                      {city.isCapital ? `★ ${city.name}` : city.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                        city.isCapital
                          ? "bg-terracotta-500 text-white"
                          : "bg-atlas-100 text-atlas-800"
                      }`}
                    >
                      {city.isCapital ? "Capital" : "City"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-700">
                    {city.clue}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* RICH COUNTRY ALMANAC (Hidden for Little Explorer to keep it simple; progressively richer for Adventurer -> Curious -> Deep Diver!) */}
          {!isLittleExplorer && almanac && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-lg font-extrabold text-ink-900">
                  {isDeepDiver
                    ? `Deep Dive Country Dossier: ${selectedCountry.name}`
                    : `${selectedCountry.name} Country Almanac`}
                </h2>
                <span className="text-[11px] font-semibold text-ink-500">
                  {isDeepDiver
                    ? "Study all 6 sections — tested in your 6-question quiz!"
                    : isAdventurer
                      ? "Population, wildlife, sports & famous people"
                      : "Population, wildlife, sports, people & resources"}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {/* Population & Geography */}
                <div className="rounded-2xl border border-parchment-300 bg-parchment-100/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-atlas-800">
                    <Users className="h-3.5 w-3.5" />
                    Population &amp; Geography
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                    <strong>Population:</strong> {popLabel}
                    {selectedCountry.areaKm2
                      ? ` • Area: ${selectedCountry.areaKm2.toLocaleString("en-US")} km²`
                      : ""}
                    {selectedCountry.languages &&
                    selectedCountry.languages.length > 0
                      ? ` • Languages: ${selectedCountry.languages.join(", ")}`
                      : ""}
                    {isDeepDiver && selectedCountry.borderCount !== undefined
                      ? selectedCountry.landlocked
                        ? ` • Landlocked (${selectedCountry.borderCount} land borders)`
                        : selectedCountry.borderCount === 0
                          ? " • Island nation (0 land borders)"
                          : ` • Coastal (${selectedCountry.borderCount} land border${selectedCountry.borderCount === 1 ? "" : "s"})`
                      : ""}
                  </p>
                </div>

                {/* Wildlife */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                    <PawPrint className="h-3.5 w-3.5" />
                    Wildlife &amp; Nature
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                    {almanac.wildlife}
                  </p>
                </div>

                {/* Sports */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-900">
                    <Trophy className="h-3.5 w-3.5" />
                    Sports &amp; Games
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                    {almanac.sports}
                  </p>
                </div>

                {/* Famous People */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                    <Award className="h-3.5 w-3.5" />
                    Famous People
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                    {almanac.famousPeople}
                  </p>
                </div>

                {/* Resources & Economy (Curious & Deep Diver) */}
                {!isAdventurer && (
                  <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-terracotta-700">
                      <Factory className="h-3.5 w-3.5" />
                      Resources &amp; Economy
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                      {almanac.resources}
                    </p>
                  </div>
                )}

                {/* Food & Culture (Deep Diver + Curious) */}
                {isDeepDiver && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
                      <Utensils className="h-3.5 w-3.5" />
                      Food, Culture &amp; Heritage
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-800">
                      {almanac.foodAndCulture}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tier-Adapted Country Facts */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-extrabold text-ink-900">
                {isLittleExplorer
                  ? "Fun Country Facts!"
                  : isDeepDiver
                    ? "Historical & Geopolitical Insights"
                    : "Fascinating Facts"}
              </h2>
              <span className="text-[11px] font-semibold text-ink-500">
                Tailored for {activeTierCfg.name}
              </span>
            </div>
            <ul className="space-y-2">
              {displayedFacts.map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-2xl border border-parchment-200 bg-parchment-100/60 px-4 py-3 text-sm leading-relaxed text-ink-800"
                >
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-500" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Launch Tier-Calibrated Country Quiz & Border Map Challenge */}
          <div className="flex flex-col items-stretch justify-between gap-3 border-t border-parchment-200 pt-5 sm:flex-row sm:items-center">
            <div className="text-xs text-ink-600">
              <strong className="text-ink-900">{quizPreviewCount}</strong>
              <div className="mt-0.5">
                {isLittleExplorer
                  ? `Match ${selectedCountry.name}'s flag, pick its capital, and tap it on the map!`
                  : isDeepDiver
                    ? "Test your recall on the flag, capital, resources, famous figures, wildlife, sports & exact city borders."
                    : `Match the flag, name the capital, recall a fact, and pinpoint cities inside ${selectedCountry.name}'s borders!`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => startCountryQuiz(selectedCountry)}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-atlas-600 font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] ${
                isLittleExplorer ? "px-7 py-4 text-base" : "px-6 py-3 text-sm"
              }`}
            >
              <Trophy className="h-4 w-4" />
              {isLittleExplorer
                ? "Play Country Quiz!"
                : isDeepDiver
                  ? "Start 6-Question Deep Dive Quiz"
                  : "Start Country Quiz & Map"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>
      </div>
    );
  }

  // =========================================================================
  // PHASE 1: COUNTRY TILE GALLERY (ALL 197 COUNTRIES)
  // =========================================================================
  const masteredCount = masteredSet.size;
  const pctMastered = Math.round(
    (masteredCount / COUNTRY_PROFILES.length) * 100
  );

  return (
    <div ref={topRef} className="space-y-6">
      {/* Editorial Hero */}
      <section className="rounded-3xl border border-atlas-500/30 bg-gradient-to-br from-atlas-800 via-atlas-800 to-ink-900 p-6 text-parchment-50 shadow-card sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold-400">
              <Flag className="h-3.5 w-3.5" />
              All {COUNTRY_PROFILES.length} Countries • Flags, Cities, Almanac &amp; Border Maps
            </div>
            <h1 className="font-serif text-2xl font-extrabold leading-tight sm:text-4xl">
              Discover Countries: Cities, Facts, &amp; Flags
            </h1>
            <p className="text-sm leading-relaxed text-parchment-200">
              {isLittleExplorer
                ? "Tap any country flag to see its big cities, capital star, and fun facts — then play a playful flag & map game!"
                : isDeepDiver
                  ? "Explore full country dossiers covering population, resources, famous figures, wildlife, sports, and cities — then face a 6-question Deep Dive Quiz plus precision border Pin Drops."
                  : "Pick any country tile below to explore its flag, capital, cities, population, wildlife, sports, famous people, and resources — then test yourself on the quiz and border map!"}
            </p>
          </div>

          <button
            type="button"
            onClick={openSurpriseCountry}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-md transition hover:bg-terracotta-600 active:scale-[0.98] ${
              isLittleExplorer ? "px-6 py-4 text-base" : "px-5 py-3 text-sm"
            }`}
          >
            <Shuffle className="h-4 w-4" />
            Surprise Country
          </button>
        </div>

        {/* Mastery Progress Bar */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>
              World Country Mastery: {masteredCount} of{" "}
              {COUNTRY_PROFILES.length} Countries
            </span>
            <span className="text-gold-400">{pctMastered}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-gold-400 to-emerald-400"
              initial={false}
              animate={{ width: `${Math.max(3, pctMastered)}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </section>

      {/* Discovery Tier Selector */}
      <section aria-label="Difficulty tier selection" className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Learning Tier &amp; Quiz Depth ({activeTierCfg.name})
          </span>
          <span className="text-xs text-ink-500">
            {isLittleExplorer
              ? "Simple: Flags, cities & capital"
              : isDeepDiver
                ? "Deep Dive: Full dossier + 6-question quiz + 2 map pins"
                : "Standard: Almanac + 3-question quiz + 2 map pins"}
          </span>
        </div>
        <TierSelector activeTier={activeTier} onChangeTier={onChangeTier} />
      </section>

      {/* Search & Region Filter Controls for all 197 Countries */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search all ${COUNTRY_PROFILES.length} countries or capitals (e.g., Iceland, Nairobi, Bhutan, Brazil)...`}
            className="w-full rounded-2xl border border-parchment-300 bg-parchment-50 py-3 pl-11 pr-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-atlas-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-400 hover:bg-parchment-200 hover:text-ink-900"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {COUNTRY_REGIONS.map((region) => {
            const active = regionFilter === region;
            const count = regionCounts[region] ?? 0;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-ink-900 text-parchment-50 shadow-xs"
                    : "border border-parchment-300 bg-parchment-50 text-ink-700 hover:border-atlas-500"
                }`}
              >
                {region} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Country Tile Grid */}
      {filteredCountries.length === 0 ? (
        <div className="rounded-3xl border border-parchment-300 bg-parchment-50 p-8 text-center">
          <p className="text-sm font-semibold text-ink-700">
            No countries matched &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setRegionFilter("All");
            }}
            className="mt-3 rounded-xl bg-ink-900 px-4 py-2 text-xs font-bold text-parchment-50"
          >
            Show All {COUNTRY_PROFILES.length} Countries
          </button>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCountries.map((country) => {
            const isMastered = masteredSet.has(country.id);
            return (
              <button
                key={country.id}
                type="button"
                onClick={() => openCountryStudy(country)}
                className={`group flex flex-col justify-between rounded-2xl border bg-parchment-50 p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-atlas-500 hover:shadow-md ${
                  isMastered ? "border-emerald-300" : "border-parchment-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <CountryFlag
                    countryId={country.id}
                    iso2={country.iso2}
                    countryName={country.name}
                    className="h-14 w-[84px] shrink-0"
                  />
                  {isMastered ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Mastered
                    </span>
                  ) : (
                    <span className="rounded-full bg-parchment-200/80 px-2.5 py-0.5 text-[10px] font-bold text-ink-600">
                      {country.region}
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <h2 className="font-serif text-lg font-extrabold text-ink-900 group-hover:text-atlas-800">
                    {country.name}
                  </h2>
                  <div className="mt-1 truncate text-xs text-ink-600">
                    ★ {country.capital.name}
                    {!isLittleExplorer && country.population
                      ? ` • ${formatPopulationLabel(country.population)}`
                      : country.cities.length > 0
                        ? ` • ${country.cities.slice(0, 2).map((c) => c.name).join(", ")}`
                        : ` • ${country.subregion ?? country.region}`}
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-parchment-200 pt-2.5 text-xs font-bold text-atlas-700">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500">
                    <Compass className="h-3.5 w-3.5" />
                    {isLittleExplorer
                      ? "Flag & Map"
                      : isDeepDiver
                        ? "Dossier & 6-Q Quiz"
                        : "Almanac & Quiz"}
                  </span>
                  <span className="inline-flex items-center gap-1 transition-transform group-hover:translate-x-0.5">
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
