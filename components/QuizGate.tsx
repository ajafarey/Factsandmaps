"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Compass,
  Globe2,
  History,
  MapPin,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { PinDropDrawer } from "@/components/PinDropDrawer";
import type { PinDropResult } from "@/lib/geo";
import { triggerHaptic } from "@/lib/haptics";
import type { QuizItemWithStory } from "@/types/game";

export type QuizSessionMode = "batch" | "memory" | "series";

export interface QuizAnswerFeedback {
  baseXpAwarded: number;
  longTermRecallXpAwarded: number;
  totalXpAwarded: number;
  alreadyMastered: boolean;
}

interface QuizGateProps {
  mode: QuizSessionMode;
  items: QuizItemWithStory[];
  awardedPinDropTitles: string[];
  onAnswerRecorded: (
    item: QuizItemWithStory,
    isCorrect: boolean
  ) => QuizAnswerFeedback;
  onPinDropRecorded: (
    item: QuizItemWithStory,
    result: PinDropResult
  ) => { xpAwarded: number; alreadyAwarded: boolean };
  onQuizRoundCompleted: (payload: {
    storyTitles: string[];
    isFlawless: boolean;
  }) => number;
  onFinishQuiz: () => void;
  onPlayMemoryQuizAgain?: () => void;
  onOpenMemoryHub?: () => void;
  onOpenPassport: () => void;
  onAbandonQuiz?: () => void;
}

export function QuizGate({
  mode,
  items,
  awardedPinDropTitles,
  onAnswerRecorded,
  onPinDropRecorded,
  onQuizRoundCompleted,
  onFinishQuiz,
  onPlayMemoryQuizAgain,
  onOpenMemoryHub,
  onOpenPassport,
  onAbandonQuiz,
}: QuizGateProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [answerFeedback, setAnswerFeedback] =
    useState<QuizAnswerFeedback | null>(null);
  const [showPinDrop, setShowPinDrop] = useState(false);
  const [pinDropDoneForCurrent, setPinDropDoneForCurrent] = useState(false);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [roundXp, setRoundXp] = useState(0);
  const [roundMapBonus, setRoundMapBonus] = useState(0);
  const [flawlessBonusEarned, setFlawlessBonusEarned] = useState(0);
  const [longTermRecallCount, setLongTermRecallCount] = useState(0);
  const [stampedLocations, setStampedLocations] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);

  // Scroll to top when entering the dedicated quiz screen so focus is clean
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentIndex, completed]);

  const currentItem = items[currentIndex];
  const hasAnswered = selectedIdx !== null;
  const isCorrect =
    hasAnswered &&
    currentItem &&
    selectedIdx === currentItem.question.correct_index;

  // Keyboard 1-4 selection for crisp desktop flow
  useEffect(() => {
    if (completed || hasAnswered || showPinDrop || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < currentItem.question.options.length) {
        handleSelectOption(idx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completed, hasAnswered, showPinDrop, currentIndex]);

  const handleSelectOption = (idx: number) => {
    if (hasAnswered || !currentItem) return;
    setSelectedIdx(idx);
    const correct = idx === currentItem.question.correct_index;
    const feedback = onAnswerRecorded(currentItem, correct);
    setAnswerFeedback(feedback);
    if (correct) setRoundCorrect((c) => c + 1);
    if (feedback.longTermRecallXpAwarded > 0) {
      setLongTermRecallCount((n) => n + 1);
    }
    setRoundXp((x) => x + feedback.totalXpAwarded);
    void triggerHaptic(correct ? "success" : "warning");
  };

  const advanceQuestion = () => {
    if (currentIndex + 1 >= items.length) {
      const isFlawless = items.length > 0 && roundCorrect === items.length;
      const bonus = onQuizRoundCompleted({
        storyTitles: items.map((i) => i.storyTitle),
        isFlawless,
      });
      if (bonus > 0) {
        setFlawlessBonusEarned(bonus);
        setRoundXp((x) => x + bonus);
      }
      setCompleted(true);
      void triggerHaptic("success");
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedIdx(null);
      setAnswerFeedback(null);
      setPinDropDoneForCurrent(false);
    }
  };

  const handlePinDropComplete = (result: PinDropResult) => {
    if (!currentItem) return;
    setShowPinDrop(false);
    setPinDropDoneForCurrent(true);
    const { xpAwarded } = onPinDropRecorded(currentItem, result);
    setRoundMapBonus((b) => b + xpAwarded);
    setRoundXp((x) => x + xpAwarded);
    setStampedLocations((prev) =>
      prev.includes(currentItem.question.location_pin.location_name)
        ? prev
        : [...prev, currentItem.question.location_pin.location_name]
    );
    advanceQuestion();
  };

  if (completed || !currentItem) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-3xl border border-parchment-300 bg-parchment-50 p-6 text-center shadow-card sm:p-10"
      >
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-atlas-100 text-atlas-800">
          {mode === "memory" ? (
            <Brain className="h-9 w-9" />
          ) : (
            <Award className="h-9 w-9" />
          )}
        </div>
        <div className="text-xs font-bold uppercase tracking-widest text-terracotta-600">
          {mode === "memory"
            ? "Memory Quiz Complete"
            : mode === "series"
              ? "Series Quiz Complete"
              : "Discovery Quiz Complete"}
        </div>
        <h2 className="mt-1 font-serif text-3xl font-bold text-ink-900">
          {mode === "memory"
            ? "Sharp Memory, Explorer!"
            : mode === "series"
              ? "5-Story Milestone Complete!"
              : "Bravo, Time Traveler!"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">
          {mode === "memory"
            ? "Memory Quizzes test stories across your full Facts&Maps history—helping facts stick for the long run."
            : mode === "series"
              ? `Great work tracing How the World Came to Be! You just tested your recall across ${items.length} chronological stories.`
              : "Discovery Quizzes test the 3 stories you just completed. Want to challenge your recall across older stories too? Try a Memory Quiz anytime!"}
        </p>

        <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3">
          <div className="rounded-2xl border border-parchment-300 bg-parchment-100 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              Recall
            </div>
            <div className="mt-1 font-serif text-2xl font-bold text-ink-900">
              {roundCorrect}/{items.length}
            </div>
          </div>
          <div className="rounded-2xl border border-parchment-300 bg-parchment-100 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              Pin Drop Bonus
            </div>
            <div className="mt-1 font-serif text-2xl font-bold text-atlas-800">
              +<AnimatedCounter value={roundMapBonus} />
            </div>
          </div>
          <div className="rounded-2xl border border-terracotta-500/30 bg-orange-50 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-600">
              Recall XP
            </div>
            <div className="mt-1 font-serif text-2xl font-bold text-terracotta-600">
              +<AnimatedCounter value={roundXp} />
            </div>
          </div>
        </div>

        {(flawlessBonusEarned > 0 || longTermRecallCount > 0) && (
          <div className="mx-auto mt-4 flex max-w-lg flex-wrap items-center justify-center gap-2">
            {flawlessBonusEarned > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Flawless Quiz Bonus: +{flawlessBonusEarned} Recall XP!
              </span>
            )}
            {longTermRecallCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                <History className="h-3.5 w-3.5 text-amber-700" />
                7+ Day Long-Term Memory Recall Bonus!
              </span>
            )}
          </div>
        )}

        {stampedLocations.length > 0 && (
          <div className="mx-auto mt-5 max-w-lg rounded-2xl border border-atlas-500/20 bg-atlas-50 px-4 py-3 text-left">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <MapPin className="h-3.5 w-3.5" />
              Passport Stamps Earned
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stampedLocations.map((loc) => (
                <span
                  key={loc}
                  className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink-900 shadow-sm"
                >
                  {loc}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          {mode === "memory" && onPlayMemoryQuizAgain ? (
            <button
              type="button"
              onClick={onPlayMemoryQuizAgain}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-atlas-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-atlas-800"
            >
              <RotateCcw className="h-4 w-4" />
              Another Memory Quiz
            </button>
          ) : mode === "batch" && onOpenMemoryHub ? (
            <button
              type="button"
              onClick={onOpenMemoryHub}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-atlas-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-atlas-800"
            >
              <Brain className="h-4 w-4" />
              Try Memory Quiz (Past Stories)
            </button>
          ) : null}

          <button
            type="button"
            onClick={onFinishQuiz}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600"
          >
            {mode === "series"
              ? "Continue How the World Came to Be"
              : "Discover Next 3 Stories"}
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-parchment-300 bg-parchment-100 px-6 py-3 text-sm font-bold text-ink-900 transition hover:bg-parchment-200"
          >
            <Globe2 className="h-4 w-4 text-atlas-600" />
            View Passport
          </button>
        </div>
      </motion.div>
    );
  }

  const canTriggerPinDrop =
    hasAnswered &&
    currentItem.question.location_pin.eligible &&
    !pinDropDoneForCurrent;

  const isThrowbackQuestion = mode === "memory" || Boolean(currentItem.isThrowback);
  const isLittleExplorer = currentItem.tier === "kindergarten";
  const isAdventurer = currentItem.tier === "explorer";
  const isDeepDiver = currentItem.tier === "deep_diver";

  return (
    <>
      {/* Dedicated Quiz Screen Header Banner */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink-900/10 bg-ink-900 px-4 py-3 text-parchment-50">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-parchment-50/15 text-gold-400">
            {mode === "memory" ? (
              <Brain className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gold-400">
              {mode === "memory"
                ? "Memory Quiz • Past Stories Across Your History"
                : mode === "series"
                  ? `Series Quiz • How the World Came to Be (${items.length} Stories)`
                  : "Discovery Quiz • Your Latest 3 Stories"}
            </div>
            <div className="text-xs text-parchment-200">
              {mode === "memory"
                ? "Prioritizing questions you missed before and older stories—no peeking!"
                : mode === "series"
                  ? `Testing ${items.length} chronological stories from this milestone—story cards stay hidden while you answer.`
                  : "Testing the 3 stories you just completed—story cards stay hidden while you answer."}
            </div>
          </div>
        </div>

        {onAbandonQuiz && (
          <button
            type="button"
            onClick={onAbandonQuiz}
            className="rounded-xl border border-parchment-50/20 px-3 py-1.5 text-xs font-semibold text-parchment-200 transition hover:bg-parchment-50/10 hover:text-white"
          >
            Exit Quiz
          </button>
        )}
      </div>

      {/* Progress Dots */}
      <div className="mb-4 flex items-center gap-1.5">
        {items.map((_, idx) => (
          <div
            key={idx}
            className={`h-2 flex-1 rounded-full transition-all ${
              idx < currentIndex
                ? "bg-atlas-600"
                : idx === currentIndex
                  ? "bg-terracotta-500"
                  : "bg-parchment-300"
            }`}
          />
        ))}
      </div>

      <motion.div
        key={`${currentItem.storyId}-${currentIndex}`}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className={`border bg-parchment-50 p-5 shadow-card sm:p-8 ${
          isLittleExplorer
            ? "rounded-[2rem] border-2 border-amber-300/90"
            : isAdventurer
              ? "rounded-3xl border-2 border-emerald-400/60"
              : isDeepDiver
                ? "rounded-2xl border-atlas-600/35"
                : "rounded-3xl border-parchment-300"
        }`}
      >
        {/* Top Progress Header — Deliberately hides story title before answering so nothing spoils the answer! */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-atlas-800">
              Question {currentIndex + 1} of {items.length}
            </span>
            <span className="inline-flex items-center rounded-full border border-parchment-300 bg-parchment-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
              {currentItem.eraLabel}
            </span>
            {isThrowbackQuestion && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  currentItem.memoryReason === "missed_before"
                    ? "bg-orange-100 text-terracotta-600"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                <History className="h-3 w-3" />
                {currentItem.memoryReason === "missed_before"
                  ? "Missed Before — Retry!"
                  : currentItem.memoryReason === "revisit_due" &&
                      currentItem.daysSinceLastSeen
                    ? `Revisit • ${currentItem.daysSinceLastSeen}d ago`
                    : "Past Story Memory"}
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              Round XP
            </div>
            <div className="font-serif text-xl font-bold text-terracotta-600">
              +<AnimatedCounter value={roundXp} />
            </div>
          </div>
        </div>

        {/* Question */}
        <h2
          className={`font-serif font-bold leading-snug text-ink-900 ${
            isLittleExplorer ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
          }`}
        >
          {currentItem.question.question}
        </h2>

        {/* 4 Multiple Choice Options — Larger touch targets for Little Explorer */}
        <div className={`mt-5 grid ${isLittleExplorer ? "gap-3.5" : "gap-3"}`}>
          {currentItem.question.options.map((option, idx) => {
            const isSelected = selectedIdx === idx;
            const isRightOption = idx === currentItem.question.correct_index;

            let styleClass =
              "border-parchment-300 bg-parchment-50 text-ink-900 hover:border-ink-900/40 hover:bg-parchment-100";

            if (hasAnswered) {
              if (isRightOption) {
                styleClass =
                  "border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/30";
              } else if (isSelected) {
                styleClass = "border-terracotta-500 bg-orange-50 text-ink-900";
              } else {
                styleClass =
                  "border-parchment-200 bg-parchment-100/40 text-ink-500 opacity-70";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`flex items-center justify-between gap-3 rounded-2xl border text-left font-medium transition-all ${
                  isLittleExplorer
                    ? "border-2 px-5 py-4 text-base sm:text-lg"
                    : "px-4 py-3.5 text-sm sm:text-base"
                } ${styleClass}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex shrink-0 items-center justify-center font-bold ${
                      isLittleExplorer
                        ? "h-8 w-8 rounded-full text-sm"
                        : "h-6 w-6 rounded-lg text-xs"
                    } ${
                      hasAnswered && isRightOption
                        ? "bg-emerald-600 text-white"
                        : hasAnswered && isSelected
                          ? "bg-terracotta-500 text-white"
                          : isLittleExplorer
                            ? "bg-amber-200 text-ink-900"
                            : "bg-parchment-200 text-ink-700"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span>{option}</span>
                </div>

                {hasAnswered && isRightOption && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {hasAnswered && isSelected && !isRightOption && (
                  <XCircle className="h-5 w-5 shrink-0 text-terracotta-500" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Friendly 1-Sentence Rationale + Story Title Reveal AFTER answering */}
        <AnimatePresence>
          {hasAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-5 rounded-2xl border p-4 ${
                isCorrect
                  ? "border-emerald-300 bg-emerald-50/90"
                  : "border-amber-300 bg-amber-50/90"
              }`}
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  {isCorrect
                    ? answerFeedback?.longTermRecallXpAwarded
                      ? `7+ Day Memory Recall! (+${answerFeedback.totalXpAwarded} Recall XP)`
                      : answerFeedback?.alreadyMastered
                        ? "Spot on! (Already mastered — 0 repeat XP)"
                        : `Spot on! (+${answerFeedback?.totalXpAwarded ?? 20} Recall XP)`
                    : "Good guess — here's the twist! (0 XP)"}
                </span>
                <span className="text-xs font-semibold text-ink-500">
                  Story: <strong className="text-ink-700">{currentItem.storyTitle}</strong>
                </span>
              </div>
              <p className="text-sm leading-relaxed text-ink-700">
                {currentItem.question.rationale}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                {canTriggerPinDrop ? (
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHaptic("medium");
                      setShowPinDrop(true);
                    }}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl font-bold text-white shadow-sm transition active:scale-[0.98] sm:w-auto ${
                      isLittleExplorer
                        ? "bg-atlas-600 px-6 py-4 text-base hover:bg-atlas-800"
                        : isAdventurer
                          ? "bg-emerald-600 px-5 py-3 text-sm hover:bg-emerald-700"
                          : "bg-atlas-600 px-5 py-3 text-sm hover:bg-atlas-800"
                    }`}
                  >
                    <Compass className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
                    {isLittleExplorer
                      ? "Find It on the Map! (+10–50 XP)"
                      : isAdventurer
                        ? "Launch Pin Drop Mission (+10–50 XP)"
                        : "Play Pin Drop Challenge (+10–50 XP)"}
                    <ArrowRight className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={advanceQuestion}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink-900 font-bold text-parchment-50 transition hover:bg-ink-700 sm:w-auto ${
                      isLittleExplorer
                        ? "px-6 py-4 text-base"
                        : "px-5 py-3 text-sm"
                    }`}
                  >
                    {currentIndex + 1 >= items.length
                      ? isLittleExplorer
                        ? "See My Score!"
                        : "See Quiz Results"
                      : isLittleExplorer
                        ? "Next Question!"
                        : "Next Question"}
                    <ArrowRight className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Slide-up Pin Drop Bonus Drawer */}
      <AnimatePresence>
        {showPinDrop && (
          <PinDropDrawer
            storyTitle={currentItem.storyTitle}
            eraLabel={currentItem.eraLabel}
            tier={currentItem.tier}
            locationPin={currentItem.question.location_pin}
            alreadyAwardedXp={awardedPinDropTitles.includes(
              currentItem.storyTitle.trim().toLowerCase().replace(/\s+/g, " ")
            )}
            onComplete={handlePinDropComplete}
          />
        )}
      </AnimatePresence>
    </>
  );
}
