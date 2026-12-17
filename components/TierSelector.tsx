"use client";

import React from "react";
import { Compass, Feather, Flame, Microscope } from "lucide-react";
import { TIERS, TIER_ORDER } from "@/lib/tiers";
import { triggerHaptic } from "@/lib/haptics";
import type { TierId } from "@/types/game";

const TIER_ICONS: Record<TierId, React.ComponentType<{ className?: string }>> = {
  kindergarten: Feather,
  explorer: Compass,
  curious: Flame,
  deep_diver: Microscope,
};

interface TierSelectorProps {
  activeTier: TierId;
  onChangeTier: (tier: TierId) => void;
  disabled?: boolean;
}

export function TierSelector({
  activeTier,
  onChangeTier,
  disabled = false,
}: TierSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {TIER_ORDER.map((tierId) => {
        const cfg = TIERS[tierId];
        const Icon = TIER_ICONS[tierId];
        const isActive = activeTier === tierId;

        return (
          <button
            key={tierId}
            type="button"
            disabled={disabled}
            onClick={() => {
              if (tierId === activeTier) return;
              void triggerHaptic("light");
              onChangeTier(tierId);
            }}
            className={`group relative flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
              isActive
                ? "border-ink-900 bg-ink-900 text-parchment-50 shadow-sm"
                : "border-parchment-300 bg-parchment-50/90 text-ink-900 hover:border-ink-500/50 hover:bg-parchment-50"
            } disabled:opacity-60`}
          >
            <div className="mb-1 flex w-full items-center justify-between gap-1">
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${
                  isActive
                    ? "bg-parchment-50/15 text-gold-400"
                    : "bg-parchment-200 text-ink-700 group-hover:bg-parchment-300/70"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isActive ? "text-parchment-300" : "text-ink-500"
                }`}
              >
                Tier {cfg.number}
              </span>
            </div>
            <div className="font-serif text-sm font-bold leading-snug">
              {cfg.shortName}
            </div>
            <div
              className={`mt-0.5 text-[11px] ${
                isActive ? "text-parchment-200" : "text-ink-500"
              }`}
            >
              {cfg.ageRange}
            </div>
          </button>
        );
      })}
    </div>
  );
}
