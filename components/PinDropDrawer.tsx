"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Compass, MapPin, Sparkles, ArrowRight, Target } from "lucide-react";
import { WorldMapCanvas, type MapCoordinate } from "@/components/WorldMapCanvas";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { evaluatePinDrop, formatDistance, type PinDropResult } from "@/lib/geo";
import { triggerHaptic } from "@/lib/haptics";
import { TIERS } from "@/lib/tiers";
import type { LocationPinInfo, TierId } from "@/types/game";

interface PinDropDrawerProps {
  storyTitle: string;
  eraLabel: string;
  tier: TierId;
  locationPin: LocationPinInfo;
  alreadyAwardedXp?: boolean;
  onComplete: (result: PinDropResult) => void;
}

export function PinDropDrawer({
  storyTitle,
  eraLabel,
  tier,
  locationPin,
  alreadyAwardedXp = false,
  onComplete,
}: PinDropDrawerProps) {
  const [guessPin, setGuessPin] = useState<MapCoordinate | null>(null);
  const [result, setResult] = useState<PinDropResult | null>(null);
  const tierCfg = TIERS[tier];
  const isLittleExplorer = tier === "kindergarten";

  const handleSelectCoord = (coord: MapCoordinate) => {
    setGuessPin(coord);
    void triggerHaptic("light");
  };

  const handleLockIn = () => {
    if (!guessPin || result) return;
    const evaluated = evaluatePinDrop(
      guessPin.latitude,
      guessPin.longitude,
      locationPin.latitude,
      locationPin.longitude,
      tier
    );
    setResult(evaluated);
    void triggerHaptic(evaluated.bonusPoints >= 35 ? "success" : "medium");
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-y-auto rounded-t-3xl border border-parchment-300 bg-parchment-50 p-4 shadow-drawer sm:rounded-3xl sm:p-6"
      >
        {/* Header */}
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-atlas-800">
              <Compass className="h-3.5 w-3.5" />
              {alreadyAwardedXp
                ? "PIN DROP PRACTICE • PERSONAL BEST MODE"
                : "PIN DROP CHALLENGE • 10–50 RECALL XP"}
            </div>
            <h2 className="font-serif text-xl font-bold text-ink-900 sm:text-2xl">
              Where in the world did this happen?
            </h2>
            <p className="text-sm text-ink-500">
              {storyTitle} <span className="mx-1">•</span> {eraLabel}
            </p>
          </div>
          <div className="rounded-xl border border-parchment-300 bg-parchment-100 px-3 py-1.5 text-right text-xs">
            <div className="font-semibold text-ink-700">{tierCfg.name} Calibration</div>
            <div className="text-ink-500">{tierCfg.mapCalibration}</div>
          </div>
        </div>

        {/* Tier-calibrated Geographic Clue */}
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-gold-400/40 bg-amber-50/80 px-3.5 py-2.5 text-sm text-ink-700">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
            <div>
              <span className="font-semibold text-ink-900">Clue: </span>
              {locationPin.hint}
            </div>
          </div>
          {!result && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
              <span className="h-2.5 w-2.5 rounded-sm border border-[#B57B1C] bg-[#F4D990]" />
              4 clue countries highlighted
            </span>
          )}
        </div>

        {/* Interactive Vector World Map */}
        <WorldMapCanvas
          mode="guess"
          showContinentLabels={tierCfg.showContinentLabels}
          interactive={!result}
          guessPin={guessPin}
          clueTarget={{
            latitude: locationPin.latitude,
            longitude: locationPin.longitude,
          }}
          targetPin={
            result
              ? {
                  latitude: locationPin.latitude,
                  longitude: locationPin.longitude,
                  label: locationPin.location_name,
                }
              : null
          }
          revealed={Boolean(result)}
          onSelectCoordinate={handleSelectCoord}
        />

        {/* Footer action / Result reveal */}
        <div className="mt-4">
          {!result ? (
            <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-sm text-ink-700">
                <MapPin className="h-4 w-4 text-terracotta-500" />
                {guessPin ? (
                  <span>
                    Selected:{" "}
                    <strong className="font-mono text-xs text-ink-900">
                      {guessPin.latitude.toFixed(1)}°, {guessPin.longitude.toFixed(1)}°
                    </strong>
                  </span>
                ) : (
                  <span>Tap the map to drop your terracotta pin.</span>
                )}
              </div>
              <button
                type="button"
                disabled={!guessPin}
                onClick={handleLockIn}
                className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta-500 font-bold text-white shadow-sm transition hover:bg-terracotta-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-parchment-300 disabled:text-ink-500 ${
                  isLittleExplorer ? "px-7 py-4 text-base" : "px-6 py-3 text-sm"
                }`}
              >
                <Target className={isLittleExplorer ? "h-5 w-5" : "h-4 w-4"} />
                {isLittleExplorer ? "Lock In My Pin!" : "Lock In Pin"}
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-atlas-500/25 bg-atlas-50 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-atlas-600 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
                    {result.rating}
                  </span>
                  <span className="font-serif text-lg font-bold text-ink-900">
                    {locationPin.location_name}
                  </span>
                </div>
                <p className="text-sm text-ink-700">
                  Your pin landed{" "}
                  <strong className="text-ink-900">
                    {formatDistance(result.distanceKm, result.distanceMiles)}
                  </strong>{" "}
                  from history! Passport stamped.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-atlas-800">
                    {alreadyAwardedXp ? "Practice Round" : "Recall XP"}
                  </div>
                  <div className="font-serif text-2xl font-extrabold text-terracotta-600">
                    {alreadyAwardedXp ? (
                      <span className="text-sm font-bold text-ink-500">
                        Already earned
                      </span>
                    ) : (
                      <AnimatedCounter
                        value={result.bonusPoints}
                        prefix="+"
                        suffix=" XP"
                      />
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onComplete(result)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-parchment-50 transition hover:bg-ink-700 active:scale-[0.98]"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
