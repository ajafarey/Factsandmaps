"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  MessageCircleQuestion,
  Send,
  Sparkles,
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
  mode: "gemini" | "curated";
  storiesInBatch: number;
  quizGateTarget: number;
  loadingNext: boolean;
  isPinDropCompleted?: boolean;
  onNextStory: () => void;
  onLaunchQuiz: () => void;
}

export function StoryDeckCard({
  story,
  mode,
  storiesInBatch,
  quizGateTarget,
  loadingNext,
  isPinDropCompleted = false,
  onNextStory,
  onLaunchQuiz,
}: StoryDeckCardProps) {
  const [followUps, setFollowUps] = useState<FollowUpEntry[]>([]);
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

  const tierCfg = TIERS[story.tier];
  const quizReady = storiesInBatch >= quizGateTarget;
  const storyLocation = getStoryLocation(story);
  const hasGeoLocation = Boolean(storyLocation?.hasPinDropChallenge);
  const revealExactPin = Boolean(
    storyLocation && (!storyLocation.hasPinDropChallenge || isPinDropCompleted)
  );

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
      setFollowUps((prev) => [...prev, entry]);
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

  return (
    <motion.article
      key={story.id}
      initial={{ opacity: 0, y: 18, rotateX: -4 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={{ opacity: 0, y: -14, scale: 0.98 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-8"
    >
      {/* Subtle decorative corner ribbon */}
      <div
        className="pointer-events-none absolute right-0 top-0 h-24 w-24 opacity-[0.07]"
        style={{
          background: `radial-gradient(circle at top right, ${tierCfg.accentHex}, transparent 70%)`,
        }}
      />

      {/* Top Meta Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-ink-900 px-3 py-1 text-xs font-bold tracking-wide text-parchment-50">
            {story.era_label}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tierCfg.badgeBg} ${tierCfg.badgeText}`}
          >
            {tierCfg.name}
          </span>
          {hasGeoLocation && (
            <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-2.5 py-0.5 text-xs font-semibold text-atlas-800">
              <MapPin className="h-3 w-3" />
              Pin Drop Bonus
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            title={
              mode === "gemini"
                ? "Generated live by Gemini 3.8 Flash"
                : "Curated offline-ready atlas story"
            }
            className="rounded-full border border-parchment-300 bg-parchment-100 px-2.5 py-0.5 text-[11px] font-semibold text-ink-500"
          >
            {mode === "gemini" ? "✦ Gemini Live" : "✦ Curated Atlas"}
          </span>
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
        </div>
      </div>

      {/* Story Title */}
      <h1 className="font-serif text-2xl font-bold leading-tight tracking-tight text-ink-900 sm:text-3xl">
        {story.title}
      </h1>

      {/* Did You Know Hook */}
      <div className="mt-4 rounded-2xl border-l-4 border-terracotta-500 bg-parchment-100/90 px-4 py-3">
        <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
          <Sparkles className="h-3.5 w-3.5" />
          Did You Know?
        </div>
        <p className="text-sm font-medium leading-relaxed text-ink-900 sm:text-base">
          {story.hook}
        </p>
      </div>

      {/* Authentic Archival / Museum Story Image with Attribution (gracefully omitted if unavailable) */}
      {story.image && !imageFailed && (
        <figure className="mt-5 overflow-hidden rounded-2xl border border-parchment-300 bg-parchment-100/80 shadow-sm">
          <div className="relative bg-parchment-200/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={story.image.url}
              alt={story.image.alt}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="max-h-[340px] w-full object-cover object-center sm:max-h-[380px]"
            />
            <button
              type="button"
              onClick={() => setImageExpanded(true)}
              aria-label="Inspect full historical image"
              title="Inspect full image"
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl border border-parchment-300/80 bg-parchment-50/90 px-2.5 py-1.5 text-xs font-semibold text-ink-900 shadow-sm backdrop-blur transition hover:bg-parchment-50"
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
      )}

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

      {/* Story Bullets */}
      <ul className="mt-5 space-y-3">
        {story.story_bullets.map((bullet, idx) => (
          <motion.li
            key={idx}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.06 * idx }}
            className="flex items-start gap-3 text-[15px] leading-relaxed text-ink-700 sm:text-base"
          >
            <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-terracotta-500" />
            <span>{bullet}</span>
          </motion.li>
        ))}
      </ul>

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

      {/* Credible Source Credit */}
      <div className="mt-5 flex items-center gap-2 border-t border-parchment-200 pt-3.5 text-xs text-ink-500">
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-atlas-600" />
        <span>
          <strong className="font-semibold text-ink-700">Source:</strong>{" "}
          {story.source_credit}
        </span>
      </div>

      {/* Optional "Tell Me More" Thread */}
      <div className="mt-5 rounded-2xl border border-parchment-300/80 bg-parchment-100/60 p-4">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
          <MessageCircleQuestion className="h-4 w-4 text-atlas-600" />
          Tell Me More
        </div>

        {/* Suggested Follow-Up Chips */}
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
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
                  <div className="mb-1 text-xs font-bold text-atlas-800">
                    {entry.question}
                  </div>
                  <p className="leading-relaxed text-ink-700">{entry.answer}</p>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Custom Curiosity Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askFollowUp(customQuestion);
          }}
          className="mt-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            placeholder="Ask your own follow-up question..."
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
      </div>

      {/* Quiz Gate Progress & Action Bar */}
      <div className="mt-6 flex flex-col gap-3 border-t border-parchment-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-700">
            <span>
              {quizReady
                ? `All ${quizGateTarget} stories complete — ready for the Quiz Screen!`
                : `Story ${storiesInBatch} of ${quizGateTarget} — read or listen to ${quizGateTarget - storiesInBatch} more to unlock the Quiz`}
            </span>
            <span className="text-ink-500">
              {Math.min(storiesInBatch, quizGateTarget)}/{quizGateTarget}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-parchment-200">
            <motion.div
              className={`h-full rounded-full ${
                quizReady ? "bg-atlas-600" : "bg-terracotta-500"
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
          {quizReady ? (
            <button
              type="button"
              onClick={() => {
                void triggerHaptic("medium");
                onLaunchQuiz();
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-atlas-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] sm:flex-initial"
            >
              Start Quiz Screen
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loadingNext}
              onClick={() => {
                void triggerHaptic("light");
                onNextStory();
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-terracotta-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600 active:scale-[0.98] disabled:opacity-60 sm:flex-initial"
            >
              {loadingNext ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading Next Story...
                </>
              ) : (
                <>
                  Next Story ({storiesInBatch + 1}/{quizGateTarget})
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
