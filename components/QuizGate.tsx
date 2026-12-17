"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Globe2,
  MapPin,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { PinDropDrawer } from "@/components/PinDropDrawer";
import type { PinDropResult } from "@/lib/geo";
import { triggerHaptic } from "@/lib/haptics";
import type { QuizItemWithStory } from "@/types/game";

interface QuizGateProps {
  items: QuizItemWithStory[];
  onAnswerRecorded: (isCorrect: boolean) => void;
  onPinDropRecorded: (
    item: QuizItemWithStory,
    result: PinDropResult
  ) => void;
  onFinishQuiz: () => void;
  onOpenPassport: () => void;
}

export function QuizGate({
  items,
  onAnswerRecorded,
  onPinDropRecorded,
  onFinishQuiz,
  onOpenPassport,
}: QuizGateProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showPinDrop, setShowPinDrop] = useState(false);
  const [pinDropDoneForCurrent, setPinDropDoneForCurrent] = useState(false);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [roundXp, setRoundXp] = useState(0);
  const [roundMapBonus, setRoundMapBonus] = useState(0);
  const [stampedLocations, setStampedLocations] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);

  const currentItem = items[currentIndex];
  const hasAnswered = selectedIdx !== null;
  const isCorrect =
    hasAnswered && currentItem && selectedIdx === currentItem.question.correct_index;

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
    const earned = correct ? 100 : 25;
    if (correct) setRoundCorrect((c) => c + 1);
    setRoundXp((x) => x + earned);
    void triggerHaptic(correct ? "success" : "warning");
    onAnswerRecorded(correct);
  };

  const advanceQuestion = () => {
    if (currentIndex + 1 >= items.length) {
      setCompleted(true);
      void triggerHaptic("success");
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedIdx(null);
      setPinDropDoneForCurrent(false);
    }
  };

  const handlePinDropComplete = (result: PinDropResult) => {
    if (!currentItem) return;
    setShowPinDrop(false);
    setPinDropDoneForCurrent(true);
    setRoundMapBonus((b) => b + result.bonusPoints);
    setRoundXp((x) => x + result.bonusPoints);
    setStampedLocations((prev) =>
      prev.includes(currentItem.question.location_pin.location_name)
        ? prev
        : [...prev, currentItem.question.location_pin.location_name]
    );
    onPinDropRecorded(currentItem, result);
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
          <Award className="h-9 w-9" />
        </div>
        <div className="text-xs font-bold uppercase tracking-widest text-terracotta-600">
          Quiz Gate Complete
        </div>
        <h2 className="mt-1 font-serif text-3xl font-bold text-ink-900">
          Bravo, Time Traveler!
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">
          Every story you read and every pin you drop expands your living World Passport.
        </p>

        <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3">
          <div className="rounded-2xl border border-parchment-300 bg-parchment-100 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
              Accuracy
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
              Total XP
            </div>
            <div className="mt-1 font-serif text-2xl font-bold text-terracotta-600">
              +<AnimatedCounter value={roundXp} />
            </div>
          </div>
        </div>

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
          <button
            type="button"
            onClick={onFinishQuiz}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-terracotta-600"
          >
            Discover Next Stories
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenPassport}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-parchment-300 bg-parchment-100 px-6 py-3 text-sm font-bold text-ink-900 transition hover:bg-parchment-200"
          >
            <Globe2 className="h-4 w-4 text-atlas-600" />
            View Passport Map
          </button>
        </div>
      </motion.div>
    );
  }

  const canTriggerPinDrop =
    hasAnswered &&
    currentItem.question.location_pin.eligible &&
    !pinDropDoneForCurrent;

  return (
    <>
      <motion.div
        key={`${currentItem.storyId}-${currentIndex}`}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-8"
      >
        {/* Top Progress Header */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <Sparkles className="h-3.5 w-3.5" />
              Quiz Gate • Question {currentIndex + 1} of {items.length}
            </div>
            <div className="mt-1.5 text-xs font-medium text-ink-500">
              From: <span className="text-ink-700">{currentItem.storyTitle}</span> ({currentItem.eraLabel})
            </div>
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
        <h2 className="font-serif text-xl font-bold leading-snug text-ink-900 sm:text-2xl">
          {currentItem.question.question}
        </h2>

        {/* 4 Multiple Choice Options */}
        <div className="mt-5 grid gap-3">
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
                styleClass =
                  "border-terracotta-500 bg-orange-50 text-ink-900";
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
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-all sm:text-base ${styleClass}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      hasAnswered && isRightOption
                        ? "bg-emerald-600 text-white"
                        : hasAnswered && isSelected
                          ? "bg-terracotta-500 text-white"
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

        {/* Immediate Friendly 1-Sentence Rationale */}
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
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-ink-900">
                  {isCorrect
                    ? "Spot on! (+100 XP)"
                    : "Good guess — here's the twist! (+25 XP)"}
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
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-atlas-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-atlas-800 active:scale-[0.98] sm:w-auto"
                  >
                    <Compass className="h-4 w-4" />
                    Play Pin Drop Bonus (+500 XP)
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={advanceQuestion}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700 sm:w-auto"
                  >
                    {currentIndex + 1 >= items.length
                      ? "See Quiz Results"
                      : "Next Question"}
                    <ArrowRight className="h-4 w-4" />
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
            onComplete={handlePinDropComplete}
          />
        )}
      </AnimatePresence>
    </>
  );
}
