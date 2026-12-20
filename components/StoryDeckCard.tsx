"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Flag,
  Globe2,
  Lightbulb,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  MessageCircleQuestion,
  Scale,
  Send,
  SkipForward,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { WorldMapCanvas } from "@/components/WorldMapCanvas";
import { fetchFollowUpAnswer, fetchStoryAudioBlob } from "@/lib/api";
import { getStoryLocation } from "@/lib/geo";
import { triggerHaptic } from "@/lib/haptics";
import { TIERS } from "@/lib/tiers";
import type { FollowUpEntry, StoryCard } from "@/types/game";

interface StoryDeckCardProps {
  story: StoryCard;
  storiesInBatch: number;
  quizGateTarget: number;
  loadingNext: boolean;
  isPinDropCompleted?: boolean;
  isStoryCompleted?: boolean;
  onFollowUpAsked?: (story: StoryCard, question: string) => number;
  onStoryAudioFinished?: (story: StoryCard) => void;
  onExploreCountry?: (countryName: string) => void;
  onOpenMeanwhile?: (story: StoryCard) => void;
  onSkipStory?: (story: StoryCard) => void;
  onNextStory: () => void;
  onLaunchQuiz: () => void;
  hideBatchFooter?: boolean;
}

export function StoryDeckCard({
  story,
  storiesInBatch,
  quizGateTarget,
  loadingNext,
  isPinDropCompleted = false,
  isStoryCompleted = false,
  onFollowUpAsked,
  onStoryAudioFinished,
  onExploreCountry,
  onOpenMeanwhile,
  onSkipStory,
  onNextStory,
  onLaunchQuiz,
  hideBatchFooter = false,
}: StoryDeckCardProps) {
  const [followUps, setFollowUps] = useState<
    Array<FollowUpEntry & { xpAwarded?: number }>
  >([]);
  const [loadingPrompt, setLoadingPrompt] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [imageExpanded, setImageExpanded] = useState(false);
  const [audioState, setAudioState] = useState<"idle" | "loading" | "playing">(
    "idle"
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferCacheRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const audioAbortRef = useRef<AbortController | null>(null);
  const tellMeMoreRef = useRef<HTMLDivElement | null>(null);
  const questionInputRef = useRef<HTMLInputElement | null>(null);

  const scrollToAskQuestion = () => {
    void triggerHaptic("light");
    tellMeMoreRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      questionInputRef.current?.focus();
    }, 320);
  };

  const tierCfg = TIERS[story.tier];
  const isLittleExplorer = story.tier === "kindergarten";
  const isAdventurer = story.tier === "explorer";
  const isDeepDiver = story.tier === "deep_diver";
  const quizReady = storiesInBatch >= quizGateTarget;
  const storyLocation = getStoryLocation(story);
  const hasGeoLocation = Boolean(storyLocation?.hasPinDropChallenge);
  const revealExactPin = Boolean(
    storyLocation && (!storyLocation.hasPinDropChallenge || isPinDropCompleted)
  );
  const displayedBullets = isLittleExplorer
    ? story.story_bullets.slice(0, 3)
    : story.story_bullets;

  const stopAudio = useCallback(() => {
    audioAbortRef.current?.abort();
    audioAbortRef.current = null;
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.onended = null;
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      audioSourceRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState("idle");
  }, []);

  // Reset follow-up thread, image state, and stop audio when a new story card arrives
  useEffect(() => {
    setFollowUps([]);
    setLoadingPrompt(null);
    setCustomQuestion("");
    setImageFailed(false);
    setImageExpanded(false);
    stopAudio();
  }, [story.id, stopAudio]);

  // Close expanded image lightbox on Escape key
  useEffect(() => {
    if (!imageExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImageExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [imageExpanded]);

  // Clean up audio context on unmount
  useEffect(() => {
    const cache = audioBufferCacheRef.current;
    return () => {
      stopAudio();
      cache.clear();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAudio]);

  const speakWithWarmFemaleFallback = (spokenText: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setAudioState("idle");
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const preferredPatterns = [
      /aria.*natural/i,
      /jenny.*natural/i,
      /ava.*natural/i,
      /emma.*natural/i,
      /samantha/i,
      /google uk english female/i,
      /google us english/i,
      /aria/i,
      /jenny/i,
      /karen/i,
      /moira/i,
      /serena/i,
      /victoria/i,
      /zira/i,
      /female/i,
    ];

    let chosenVoice: SpeechSynthesisVoice | undefined;
    for (const pattern of preferredPatterns) {
      chosenVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith("en") && pattern.test(v.name)
      );
      if (chosenVoice) break;
    }

    const utterance = new SpeechSynthesisUtterance(spokenText);
    if (chosenVoice) utterance.voice = chosenVoice;
    utterance.rate = story.tier === "kindergarten" ? 0.88 : 0.93;
    utterance.pitch = 1.02;
    utterance.onend = () => setAudioState("idle");
    utterance.onerror = () => setAudioState("idle");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setAudioState("playing");
  };

  const toggleReadAloud = async () => {
    if (audioState !== "idle") {
      stopAudio();
      return;
    }

    void triggerHaptic("light");

    // Unlock Web Audio synchronously inside the user tap/click gesture so playback
    // is never blocked by Chrome/Safari/iOS autoplay rules after awaiting /api/speak.
    let ctx: AudioContext | null = null;
    if (typeof window !== "undefined") {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtxCtor) {
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = new AudioCtxCtor();
        }
        ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }
      }
    }

    // Format the story cleanly with natural pauses between title, hook, and bullets
    const cleanPart = (s: string) => {
      const t = s.trim();
      return /[.!?]$/.test(t) ? t : `${t}.`;
    };
    const spokenText = [
      cleanPart(story.title),
      cleanPart(story.hook),
      ...story.story_bullets.map(cleanPart),
    ].join("\n\n");

    const playArrayBuffer = async (rawCopy: ArrayBuffer) => {
      if (ctx) {
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        // Always slice() because decodeAudioData detaches the passed ArrayBuffer
        const decoded = await ctx.decodeAudioData(rawCopy.slice(0));
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        source.onended = () => {
          if (audioSourceRef.current === source) {
            audioSourceRef.current = null;
            setAudioState("idle");
            onStoryAudioFinished?.(story);
          }
        };
        audioSourceRef.current = source;
        setAudioState("playing");
        source.start(0);
        return;
      }

      // Fallback to HTMLAudioElement if Web Audio API is unavailable
      const objectUrl = URL.createObjectURL(
        new Blob([rawCopy], { type: "audio/wav" })
      );
      const audio = new Audio(objectUrl);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(objectUrl);
        audioRef.current = null;
        setAudioState("idle");
      };
      audio.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        audioRef.current = null;
        speakWithWarmFemaleFallback(spokenText);
      };
      setAudioState("playing");
      await audio.play();
    };

    const cachedBuffer = audioBufferCacheRef.current.get(story.id);
    if (cachedBuffer) {
      try {
        await playArrayBuffer(cachedBuffer);
        return;
      } catch {
        // Fall through to re-fetch or browser fallback
      }
    }

    const controller = new AbortController();
    audioAbortRef.current = controller;
    setAudioState("loading");

    try {
      const blob = await fetchStoryAudioBlob({
        text: spokenText,
        tier: story.tier,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const arrayBuffer = await blob.arrayBuffer();
      if (controller.signal.aborted) return;
      audioBufferCacheRef.current.set(story.id, arrayBuffer);
      await playArrayBuffer(arrayBuffer);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        setAudioState("idle");
        return;
      }
      speakWithWarmFemaleFallback(spokenText);
    }
  };

  const askFollowUp = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loadingPrompt) return;
    if (followUps.some((f) => f.question === trimmed)) return;

    void triggerHaptic("light");
    setLoadingPrompt(trimmed);
    try {
      const entry = await fetchFollowUpAnswer({ story, question: trimmed });
      const xpAwarded = onFollowUpAsked?.(story, trimmed) ?? 0;
      setFollowUps((prev) => [...prev, { ...entry, xpAwarded }]);
      setCustomQuestion("");
    } catch {
      setFollowUps((prev) => [
        ...prev,
        {
          question: trimmed,
          answer:
            "Oops—our archive messenger tripped for a second! Try tapping again in a moment.",
          mode: "curated",
        },
      ]);
    } finally {
      setLoadingPrompt(null);
    }
  };

  const cardBorderStyle = isLittleExplorer
    ? "rounded-[2rem] border-2 border-amber-300/90 bg-parchment-50 p-5 shadow-card sm:p-8"
    : isAdventurer
      ? "rounded-3xl border-2 border-emerald-400/60 bg-parchment-50 p-5 shadow-card sm:p-8"
      : isDeepDiver
        ? "rounded-2xl border border-atlas-600/35 bg-parchment-50 p-5 shadow-card sm:p-8"
        : "rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-8";

  const imageFigure =
    story.image && !imageFailed ? (
      <figure
        className={`${
          isLittleExplorer ? "mt-4" : "mt-5"
        } overflow-hidden rounded-2xl border border-parchment-300 bg-parchment-100/80 shadow-sm`}
      >
        <div className="relative bg-parchment-200/70">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={story.image.url}
            alt={story.image.alt}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className={`${
              isLittleExplorer
                ? "max-h-[380px] sm:max-h-[420px]"
                : "max-h-[340px] sm:max-h-[380px]"
            } w-full object-cover object-center`}
          />
          <button
            type="button"
            onClick={() => setImageExpanded(true)}
            aria-label="Inspect full historical image"
            title="Inspect full image"
            className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl border border-parchment-300/80 bg-parchment-50/90 font-semibold text-ink-900 shadow-sm backdrop-blur transition hover:bg-parchment-50 ${
              isLittleExplorer ? "px-3.5 py-2 text-sm" : "px-2.5 py-1.5 text-xs"
            }`}
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">View Full</span>
          </button>
        </div>
        <figcaption className="flex flex-col gap-1 border-t border-parchment-200 px-3.5 py-2.5 text-xs text-ink-700 sm:flex-row sm:items-center sm:justify-between">
          <span className="line-clamp-2 font-medium text-ink-900">
            {story.image.caption}
          </span>
          <a
            href={story.image.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-atlas-800 underline-offset-2 hover:underline"
          >
            <span>
              {story.image.attribution}
              {story.image.license ? ` • ${story.image.license}` : ""} (
              {story.image.sourceName})
            </span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </figcaption>
      </figure>
    ) : null;

  return (
    <motion.article
      key={story.id}
      initial={{ opacity: 0, y: 18, rotateX: -4 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={{ opacity: 0, y: -14, scale: 0.98 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden ${cardBorderStyle}`}
    >
      {/* Subtle tier-adaptive top accent bar */}
      {isDeepDiver && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-atlas-800 via-atlas-500 to-gold-500" />
      )}
      {isAdventurer && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-500 via-atlas-500 to-gold-400" />
      )}
      {isLittleExplorer && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-amber-400 via-terracotta-400 to-gold-400" />
      )}

      {/* Subtle decorative corner ribbon */}
      <div
        className="pointer-events-none absolute right-0 top-0 h-24 w-24 opacity-[0.07]"
        style={{
          background: `radial-gradient(circle at top right, ${tierCfg.accentHex}, transparent 70%)`,
        }}
      />

      {/* Adventurer Field Mission Banner */}
      {isAdventurer && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300/70 bg-emerald-50/80 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-950">
            <Flag className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              Field Mission: Stop {storiesInBatch} of {quizGateTarget}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
            <Award className="h-3.5 w-3.5 text-gold-600" />
            <span>Complete {quizGateTarget} stops to unlock Quiz &amp; Pin Drop!</span>
          </div>
        </div>
      )}

      {/* Top Meta Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full bg-ink-900 px-3 py-1 text-xs font-bold tracking-wide text-parchment-50 ${
              isDeepDiver ? "font-mono text-[11px]" : ""
            }`}
          >
            {story.era_label}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tierCfg.badgeBg} ${tierCfg.badgeText}`}
          >
            {tierCfg.name}
          </span>
          {hasGeoLocation && !isLittleExplorer && (
            <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-2.5 py-0.5 text-xs font-semibold text-atlas-800">
              <MapPin className="h-3 w-3" />
              {isAdventurer ? "Pin Drop Challenge" : "Pin Drop Bonus"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isLittleExplorer && (
            <button
              type="button"
              onClick={scrollToAskQuestion}
              title="Jump to Tell Me More to ask a question about this story"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-atlas-500/35 bg-atlas-50 px-3 text-xs font-semibold text-atlas-800 transition hover:bg-atlas-100"
            >
              <MessageCircleQuestion className="h-3.5 w-3.5" />
              <span>Ask a Question</span>
            </button>
          )}
          {!isLittleExplorer && (
            <button
              type="button"
              onClick={() => void toggleReadAloud()}
              title={
                audioState === "playing"
                  ? "Stop narration"
                  : audioState === "loading"
                    ? "Preparing soothing narrator..."
                    : "Listen with soothing female narrator"
              }
              aria-label={
                audioState === "playing"
                  ? "Stop reading aloud"
                  : "Read story aloud"
              }
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                audioState === "playing"
                  ? "border-terracotta-500 bg-terracotta-500 text-white"
                  : audioState === "loading"
                    ? "border-atlas-500/40 bg-atlas-50 text-atlas-800"
                    : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
              }`}
            >
              {audioState === "loading" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Voice...</span>
                </>
              ) : audioState === "playing" ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Listen</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Story Title */}
      <h1
        className={`font-serif font-bold leading-tight tracking-tight text-ink-900 ${
          isLittleExplorer
            ? "text-2xl sm:text-4xl"
            : "text-2xl sm:text-3xl"
        }`}
      >
        {story.title}
      </h1>

      {/* LITTLE EXPLORER: Big, Joyful Primary Narration + Ask a Question Buttons */}
      {isLittleExplorer && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void toggleReadAloud()}
            aria-label={
              audioState === "playing"
                ? "Stop reading story aloud"
                : "Listen to this story"
            }
            className={`inline-flex flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-3.5 text-base font-extrabold shadow-sm transition active:scale-[0.98] sm:flex-initial ${
              audioState === "playing"
                ? "border-terracotta-600 bg-terracotta-500 text-white"
                : audioState === "loading"
                  ? "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-amber-400 bg-amber-100/90 text-ink-900 hover:bg-amber-200/80"
            }`}
          >
            {audioState === "loading" ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Getting Story Voice Ready...</span>
              </>
            ) : audioState === "playing" ? (
              <>
                <VolumeX className="h-5 w-5" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5 text-terracotta-600" />
                <span>Listen</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={scrollToAskQuestion}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-atlas-500/40 bg-atlas-50 px-5 py-3.5 text-base font-bold text-atlas-800 shadow-sm transition hover:bg-atlas-100 active:scale-[0.98] sm:flex-initial"
          >
            <MessageCircleQuestion className="h-5 w-5 text-atlas-600" />
            <span>Ask a Question</span>
          </button>
        </div>
      )}

      {/* LITTLE EXPLORER leads with the illustration right under the title & Listen button */}
      {isLittleExplorer && imageFigure}

      {/* Did You Know Hook */}
      <div
        className={`mt-4 rounded-2xl border-l-4 px-4 py-3 ${
          isLittleExplorer
            ? "border-amber-500 bg-amber-50/80"
            : isAdventurer
              ? "border-emerald-600 bg-emerald-50/50"
              : isDeepDiver
                ? "border-atlas-600 bg-atlas-50/50"
                : "border-terracotta-500 bg-parchment-100/90"
        }`}
      >
        <div
          className={`mb-0.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
            isLittleExplorer
              ? "text-amber-800"
              : isAdventurer
                ? "text-emerald-800"
                : isDeepDiver
                  ? "text-atlas-800"
                  : "text-terracotta-600"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {isLittleExplorer
            ? "Fun Discovery!"
            : isAdventurer
              ? "Mission Briefing"
              : isDeepDiver
                ? "Key Thesis"
                : "Did You Know?"}
        </div>
        <p
          className={`font-medium leading-relaxed text-ink-900 ${
            isLittleExplorer ? "text-base sm:text-lg" : "text-sm sm:text-base"
          }`}
        >
          {story.hook}
        </p>
      </div>

      {/* Tiers 2, 3, 4 display archival figure cleanly beneath the Hook */}
      {!isLittleExplorer && imageFigure}

      {/* Full Image Lightbox Modal */}
      <AnimatePresence>
        {imageExpanded && story.image && !imageFailed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setImageExpanded(false)}
            role="dialog"
            aria-modal="true"
            aria-label={story.image.alt}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90vh] max-w-4xl flex-col overflow-hidden rounded-3xl border border-parchment-300 bg-parchment-50 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setImageExpanded(false)}
                aria-label="Close full image view"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-ink-900/80 text-parchment-50 transition hover:bg-ink-900"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-center overflow-hidden bg-ink-900/95">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={story.image.url}
                  alt={story.image.alt}
                  referrerPolicy="no-referrer"
                  className="max-h-[72vh] w-auto max-w-full object-contain"
                />
              </div>
              <div className="space-y-1 p-4 text-xs text-ink-700">
                <div className="font-semibold text-ink-900">
                  {story.image.caption}
                </div>
                <a
                  href={story.image.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-atlas-800 hover:underline"
                >
                  <span>
                    Attribution: {story.image.attribution}
                    {story.image.license ? ` • ${story.image.license}` : ""} —{" "}
                    {story.image.sourceName}
                  </span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Story Bullets — Adapted visually per tier */}
      <ul className={`mt-5 ${isLittleExplorer ? "space-y-3.5" : "space-y-3"}`}>
        {displayedBullets.map((bullet, idx) => (
          <motion.li
            key={idx}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.06 * idx }}
            className={
              isLittleExplorer
                ? "flex items-start gap-3.5 rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5 text-base font-medium leading-relaxed text-ink-900 sm:text-lg"
                : isAdventurer
                  ? "flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-parchment-100/60 p-3 text-[15px] leading-relaxed text-ink-700 sm:text-base"
                  : "flex items-start gap-3 text-[15px] leading-relaxed text-ink-700 sm:text-base"
            }
          >
            {isLittleExplorer ? (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-extrabold text-ink-900 shadow-sm">
                {idx + 1}
              </span>
            ) : isAdventurer ? (
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
                {idx + 1}
              </span>
            ) : (
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-terracotta-500" />
            )}
            <span>{bullet}</span>
          </motion.li>
        ))}
      </ul>

      {/* Request 8: Why This Matters Today (adapted to tier, gracefully omitted on older saved stories) */}
      {story.why_it_matters_today && (
        <section
          aria-label="Why This Matters Today"
          className={`mt-5 rounded-2xl border p-4 ${
            isLittleExplorer
              ? "border-amber-300/80 bg-amber-50/70"
              : isAdventurer
                ? "border-emerald-300/70 bg-emerald-50/50"
                : isDeepDiver
                  ? "border-atlas-600/30 bg-atlas-50/50"
                  : "border-gold-400/40 bg-parchment-100/80"
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
            <Lightbulb className="h-4 w-4 text-gold-600" />
            Why This Matters Today
          </div>
          <p
            className={`leading-relaxed text-ink-700 ${
              isLittleExplorer ? "text-base font-medium text-ink-900" : "text-sm sm:text-[15px]"
            }`}
          >
            {story.why_it_matters_today}
          </p>
        </section>
      )}

      {/* DEEP DIVER EXCLUSIVE — Chronological Timeline, Historical Context, & Competing Interpretations */}
      {isDeepDiver && story.deep_dive && (
        <div className="mt-6 space-y-4">
          {/* Chronological Timeline */}
          {story.deep_dive.timeline.length > 0 && (
            <section
              aria-label="Historical timeline"
              className="rounded-2xl border border-atlas-600/25 bg-atlas-50/50 p-4"
            >
              <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
                <Clock className="h-4 w-4 text-atlas-600" />
                Chronological Timeline
              </div>
              <ol className="relative space-y-3 border-l-2 border-atlas-500/35 pl-4">
                {story.deep_dive.timeline.map((step, i) => (
                  <li key={`${step.year}-${i}`} className="relative text-sm">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-parchment-50 bg-atlas-600" />
                    <div className="font-mono text-xs font-bold text-atlas-800">
                      {step.year}
                    </div>
                    <div className="mt-0.5 leading-relaxed text-ink-700">
                      {step.label}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Broader Historical Context */}
          {story.deep_dive.historical_context && (
            <section
              aria-label="Broader historical context"
              className="rounded-2xl border border-parchment-300 bg-parchment-100/75 p-4"
            >
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-700">
                <Compass className="h-4 w-4 text-atlas-600" />
                Historical Context
              </div>
              <p className="text-sm leading-relaxed text-ink-700">
                {story.deep_dive.historical_context}
              </p>
            </section>
          )}

          {/* Competing Interpretations (Historians Debate) */}
          {story.deep_dive.competing_interpretations.length > 0 && (
            <section
              aria-label="Competing historical interpretations"
              className="rounded-2xl border border-gold-500/35 bg-amber-50/50 p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-900">
                  <Scale className="h-4 w-4 text-gold-600" />
                  Competing Interpretations
                </div>
                <button
                  type="button"
                  disabled={Boolean(loadingPrompt)}
                  onClick={() =>
                    void askFollowUp(
                      "Compare the competing historical interpretations of this event and what evidence supports each."
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 bg-parchment-50 px-2.5 py-1 text-[11px] font-bold text-ink-900 transition hover:bg-amber-100 disabled:opacity-50"
                >
                  <MessageCircleQuestion className="h-3 w-3 text-atlas-600" />
                  Debate in Tell Me More
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {story.deep_dive.competing_interpretations.map((interp, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-parchment-300 bg-parchment-50 p-3.5"
                  >
                    <div className="text-xs font-extrabold uppercase tracking-wide text-atlas-800">
                      Perspective {idx + 1}: {interp.viewpoint}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-700 sm:text-sm">
                      {interp.argument}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Interactive Story Atlas ("Where It Happened") — Spoiler-safe before Pin Drop! */}
      {storyLocation && (
        <section
          aria-label="Where this story happened"
          className="mt-6 rounded-2xl border border-parchment-300/90 bg-parchment-100/70 p-3.5 sm:p-4"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
                <Compass className="h-4 w-4 text-atlas-600" />
                Where It Happened
              </span>
              {revealExactPin ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-500/15 px-2.5 py-0.5 text-xs font-bold text-terracotta-600">
                  <MapPin className="h-3 w-3" />
                  {storyLocation.location_name}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-2.5 py-0.5 text-xs font-bold text-atlas-800">
                  {storyLocation.region} Region
                </span>
              )}
            </div>

            {!revealExactPin ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                <Lock className="h-3 w-3" />
                Exact pin unlocks after Pin Drop
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-ink-500">
                {storyLocation.region} • Tap Focus Pin or zoom to explore
              </span>
            )}
          </div>

          <WorldMapCanvas
            mode="story"
            showContinentLabels={tierCfg.showContinentLabels}
            onExploreCountry={onExploreCountry}
            storyFocus={{
              latitude: storyLocation.latitude,
              longitude: storyLocation.longitude,
              label: storyLocation.location_name,
              region: storyLocation.region,
              revealExactPin,
            }}
          />
        </section>
      )}

      {/* Request 9: Meanwhile, Around the World — Explore contemporaneous global events */}
      {onOpenMeanwhile && (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-atlas-500/30 bg-atlas-50/75 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <Globe2 className="h-4 w-4 text-atlas-600" />
              Meanwhile, Around the World
            </div>
            <p className="mt-0.5 text-xs text-ink-700 sm:text-sm">
              {isLittleExplorer
                ? "Want to peek at what else was happening on Earth at the very same time?"
                : "See what else was unfolding across other continents during this exact period—and whether the events influenced one another."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              onOpenMeanwhile(story);
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-atlas-600 font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] ${
              isLittleExplorer ? "px-5 py-3 text-sm" : "px-4 py-2.5 text-xs sm:text-sm"
            }`}
          >
            <Globe2 className="h-4 w-4" />
            Explore Same Era
          </button>
        </div>
      )}

      {/* Credible Source Credit & Deep Diver References */}
      {isDeepDiver &&
      story.deep_dive &&
      story.deep_dive.further_references.length > 0 ? (
        <section
          aria-label="References and primary sources"
          className="mt-5 rounded-2xl border border-parchment-300/80 bg-parchment-100/50 p-3.5 text-xs text-ink-700"
        >
          <div className="mb-1.5 flex items-center gap-1.5 font-bold uppercase tracking-wider text-ink-900">
            <BookOpen className="h-3.5 w-3.5 text-atlas-600" />
            References &amp; Further Reading
          </div>
          <ul className="space-y-1 pl-4 list-disc text-ink-700">
            <li>{story.source_credit}</li>
            {story.deep_dive.further_references.map((ref, idx) => (
              <li key={idx}>{ref}</li>
            ))}
          </ul>
        </section>
      ) : (
        <div
          className={`mt-5 flex items-center gap-2 border-t border-parchment-200 pt-3.5 text-xs text-ink-500 ${
            isLittleExplorer ? "opacity-75" : ""
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-atlas-600" />
          <span>
            <strong className="font-semibold text-ink-700">Source:</strong>{" "}
            {story.source_credit}
          </span>
        </div>
      )}

      {/* Optional "Tell Me More" Thread */}
      <div
        ref={tellMeMoreRef}
        className="mt-5 rounded-2xl border border-parchment-300/80 bg-parchment-100/60 p-4"
      >
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
          <MessageCircleQuestion className="h-4 w-4 text-atlas-600" />
          Tell Me More
        </div>

        {/* Suggested Follow-Up Chips — Bigger tap targets for Little Explorer */}
        <div className="flex flex-wrap gap-2">
          {story.follow_up_prompts.map((prompt) => {
            const alreadyAsked = followUps.some((f) => f.question === prompt);
            const isThisLoading = loadingPrompt === prompt;
            return (
              <button
                key={prompt}
                type="button"
                disabled={Boolean(loadingPrompt) || alreadyAsked}
                onClick={() => void askFollowUp(prompt)}
                className={`inline-flex items-center gap-1.5 rounded-full border font-semibold transition ${
                  isLittleExplorer
                    ? "px-4 py-2.5 text-sm sm:text-base"
                    : "px-3.5 py-1.5 text-xs sm:text-sm"
                } ${
                  alreadyAsked
                    ? "border-atlas-500/30 bg-atlas-50 text-atlas-800"
                    : "border-parchment-300 bg-parchment-50 text-ink-900 hover:border-atlas-500 hover:bg-atlas-50"
                }`}
              >
                {isThisLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-atlas-600" />
                ) : alreadyAsked ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-atlas-600" />
                ) : null}
                {prompt}
              </button>
            );
          })}
        </div>

        {/* Follow-up Answers Thread */}
        <AnimatePresence>
          {followUps.length > 0 && (
            <div className="mt-3 space-y-2.5">
              {followUps.map((entry, idx) => (
                <motion.div
                  key={`${entry.question}-${idx}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-parchment-300/80 bg-parchment-50 p-3 text-sm"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs font-bold text-atlas-800">
                    <span>{entry.question}</span>
                    {entry.xpAwarded && entry.xpAwarded > 0 ? (
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                        +{entry.xpAwarded} Discovery XP
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`leading-relaxed text-ink-700 ${
                      isLittleExplorer ? "text-base" : ""
                    }`}
                  >
                    {entry.answer}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Custom Curiosity Input — Hidden for ages 5-7 so the card stays uncluttered & tap-first */}
        {!isLittleExplorer && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askFollowUp(customQuestion);
            }}
            className="mt-3 flex items-center gap-2"
          >
            <input
              ref={questionInputRef}
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder={
                isDeepDiver
                  ? "Ask about primary sources, causes, or historiographical debates..."
                  : "Ask your own follow-up question..."
              }
              disabled={Boolean(loadingPrompt)}
              className="w-full rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2 text-xs text-ink-900 placeholder:text-ink-500 focus:border-atlas-500 focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={!customQuestion.trim() || Boolean(loadingPrompt)}
              aria-label="Send follow-up question"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-atlas-600 text-white transition hover:bg-atlas-800 disabled:bg-parchment-300 disabled:text-ink-500"
            >
              {loadingPrompt && loadingPrompt === customQuestion.trim() ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        )}
      </div>

      {/* Quiz Gate Progress & Action Bar */}
      {!hideBatchFooter && (
        <div className="mt-6 flex flex-col gap-3 border-t border-parchment-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-700">
            <span>
              {quizReady
                ? isLittleExplorer
                  ? "Ready for your Discovery Quiz on these 3 stories!"
                  : isAdventurer
                    ? "Discovery Quiz Unlocked — test what you learned in these 3 stories!"
                    : `Discovery Quiz Ready — tests you on the ${quizGateTarget} stories you just completed`
                : isLittleExplorer
                  ? `Story ${storiesInBatch} of ${quizGateTarget} — read ${quizGateTarget - storiesInBatch} more for the Discovery Quiz!`
                  : `Discovery Quiz: Story ${storiesInBatch} of ${quizGateTarget} (${quizGateTarget - storiesInBatch} more to unlock)`}
            </span>
            <span className="text-ink-500">
              {!isStoryCompleted ? "+10 XP on finish • " : ""}
              {Math.min(storiesInBatch, quizGateTarget)}/{quizGateTarget}
            </span>
          </div>
          <div
            className={`${
              isLittleExplorer ? "h-3" : "h-2"
            } w-full overflow-hidden rounded-full bg-parchment-200`}
          >
            <motion.div
              className={`h-full rounded-full ${
                quizReady
                  ? "bg-atlas-600"
                  : isLittleExplorer
                    ? "bg-amber-500"
                    : isAdventurer
                      ? "bg-emerald-600"
                      : "bg-terracotta-500"
              }`}
              initial={false}
              animate={{
                width: `${Math.min(100, (storiesInBatch / quizGateTarget) * 100)}%`,
              }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {onSkipStory && (
            <button
              type="button"
              disabled={loadingNext}
              onClick={() => {
                void triggerHaptic("light");
                onSkipStory(story);
              }}
              title="Skip this story — won't count toward your quiz and won't repeat again"
              className={`inline-flex items-center gap-1.5 rounded-2xl border border-parchment-300 bg-parchment-100 font-bold text-ink-700 transition hover:border-ink-400 hover:bg-parchment-200 hover:text-ink-900 disabled:opacity-50 ${
                isLittleExplorer ? "px-4 py-3.5 text-sm" : "px-3.5 py-3 text-xs"
              }`}
            >
              <SkipForward className="h-3.5 w-3.5 shrink-0" />
              I know this already
            </button>
          )}

          {quizReady ? (
            <button
              type="button"
              onClick={() => {
                void triggerHaptic("medium");
                onLaunchQuiz();
              }}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-atlas-600 font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] sm:flex-initial ${
                isLittleExplorer
                  ? "px-7 py-4 text-base"
                  : "px-6 py-3 text-sm"
              }`}
            >
              {isLittleExplorer && <Star className="h-5 w-5 fill-gold-400 text-gold-400" />}
              {isLittleExplorer
                ? "Play Discovery Quiz!"
                : isAdventurer
                  ? "Start Discovery Quiz"
                  : "Start Discovery Quiz"}
              <ArrowRight className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
            </button>
          ) : (
            <button
              type="button"
              disabled={loadingNext}
              onClick={() => {
                void triggerHaptic("light");
                onNextStory();
              }}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60 sm:flex-initial ${
                isLittleExplorer
                  ? "bg-terracotta-500 px-7 py-4 text-base hover:bg-terracotta-600"
                  : isAdventurer
                    ? "bg-emerald-600 px-6 py-3 text-sm hover:bg-emerald-700"
                    : "bg-terracotta-500 px-6 py-3 text-sm hover:bg-terracotta-600"
              }`}
            >
              {loadingNext ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading Next Story...
                </>
              ) : (
                <>
                  {isLittleExplorer
                    ? `Next Story! (${storiesInBatch + 1}/${quizGateTarget})`
                    : `Next Story (${storiesInBatch + 1}/${quizGateTarget})`}
                  <ArrowRight className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
                </>
              )}
            </button>
          )}
        </div>
        </div>
      )}
    </motion.article>
  );
}
