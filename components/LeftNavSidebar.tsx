"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookMarked,
  Brain,
  Clock,
  Compass,
  Flag,
  Flame,
  Globe2,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { COUNTRY_PROFILES } from "@/lib/countries-game";
import { triggerHaptic } from "@/lib/haptics";
import { ORIGINS_CHAPTERS } from "@/lib/origins-series";
import { TIERS, getExplorerLevel } from "@/lib/tiers";
import type { PlayerProgress } from "@/types/game";

export type NavScreen =
  | "discover"
  | "countries"
  | "series"
  | "timeline"
  | "quiz"
  | "memory"
  | "passport";

interface LeftNavSidebarProps {
  activeScreen: NavScreen;
  activeQuizMode: "batch" | "memory" | "series";
  progress: PlayerProgress;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onSelectScreen: (screen: Exclude<NavScreen, "quiz">) => void;
}

export function LeftNavSidebar({
  activeScreen,
  activeQuizMode,
  progress,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onSelectScreen,
}: LeftNavSidebarProps) {
  const level = getExplorerLevel(progress.xp);
  const activeTierCfg = TIERS[progress.activeTier];
  const completedChapters =
    progress.originsSeries?.completedChapterIds.length ?? 0;
  const totalChapters = ORIGINS_CHAPTERS.length;
  const seriesPct = Math.round((completedChapters / totalChapters) * 100);
  const masteredCountries = progress.countriesMastered?.length ?? 0;
  const totalCountries = COUNTRY_PROFILES.length;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleNavigate = (screen: Exclude<NavScreen, "quiz">) => {
    onSelectScreen(screen);
    onCloseMobile();
  };

  const isDiscoverActive =
    activeScreen === "discover" ||
    (activeScreen === "quiz" && activeQuizMode === "batch");
  const isCountriesActive = activeScreen === "countries";
  const isSeriesActive =
    activeScreen === "series" ||
    (activeScreen === "quiz" && activeQuizMode === "series");
  const isMemoryActive =
    activeScreen === "memory" ||
    (activeScreen === "quiz" && activeQuizMode === "memory");

  // Primary 3 Games in the exact requested order:
  // 1. Discover
  // 2. Discover: Cities, Facts, & Flags
  // 3. How The World Came To Be
  const gameItems: Array<{
    id: "discover" | "countries" | "series";
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: string;
    progressPct?: number;
  }> = [
    {
      id: "discover",
      label: "Discover",
      subtitle: "Stories & Quizzes",
      icon: <Compass className="h-4 w-4" />,
      active: isDiscoverActive,
    },
    {
      id: "countries",
      label: "Discover: Cities, Facts, & Flags",
      subtitle: "Countries, capitals & border maps",
      icon: <Flag className="h-4 w-4" />,
      active: isCountriesActive,
      badge: `${masteredCountries}/${totalCountries}`,
    },
    {
      id: "series",
      label: "How The World Came To Be",
      subtitle: "5 Epochs • 100 chronological stories",
      icon: <BookMarked className="h-4 w-4" />,
      active: isSeriesActive,
      badge: `${completedChapters}/${totalChapters}`,
      progressPct: seriesPct,
    },
  ];

  // Compact secondary tools so existing progress & screens stay 1 click away without crowding the 3 games
  const secondaryItems: Array<{
    id: "timeline" | "memory" | "passport";
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: number;
  }> = [
    {
      id: "timeline",
      label: "History Timeline",
      icon: <Clock className="h-3.5 w-3.5" />,
      active: activeScreen === "timeline",
    },
    {
      id: "memory",
      label: "Memory Quiz",
      icon: <Brain className="h-3.5 w-3.5" />,
      active: isMemoryActive,
    },
    {
      id: "passport",
      label: "Passport",
      icon: <Globe2 className="h-3.5 w-3.5" />,
      active: activeScreen === "passport",
      badge:
        progress.passportStamps.length > 0
          ? progress.passportStamps.length
          : undefined,
    },
  ];

  const activeMobileLabel = isCountriesActive
    ? "Discover: Cities, Facts, & Flags"
    : isSeriesActive
      ? "How The World Came To Be"
      : activeScreen === "timeline"
        ? "History Timeline"
        : isMemoryActive
          ? "Memory Quiz"
          : activeScreen === "passport"
            ? "Passport"
            : "Discover";

  const renderFullNavContent = (isDesktopRail: boolean) => (
    <div className="flex h-full flex-col justify-between bg-parchment-50 text-ink-900">
      <div className="space-y-5 overflow-y-auto p-4">
        {/* Brand Wordmark + Clean Collapse / Close Button */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigate("discover")}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-gold-400 shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate font-serif text-lg font-extrabold leading-none tracking-tight text-ink-900">
                Facts&amp;Maps
              </div>
              <div className="mt-0.5 truncate text-[11px] font-medium text-ink-500">
                Global History &amp; Atlas
              </div>
            </div>
          </button>

          {isDesktopRail ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse navigation sidebar"
              aria-label="Collapse navigation sidebar"
              aria-expanded={true}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-parchment-300 bg-parchment-100 text-ink-600 transition hover:border-ink-400 hover:bg-parchment-200 hover:text-ink-900"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-xl p-1.5 text-ink-500 transition hover:bg-parchment-200 hover:text-ink-900 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Explorer HUD Card */}
        <div className="rounded-2xl border border-parchment-300 bg-parchment-100/80 p-3">
          <div className="flex items-center justify-between gap-2">
            <div
              title={`Level ${level.level}: ${level.title} • Discovery: ${progress.discoveryXp} XP | Recall: ${progress.recallXp} XP`}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-900"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              <AnimatedCounter value={progress.xp} suffix=" XP" />
            </div>
            <div
              title="Daily Discovery Streak"
              className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-terracotta-600"
            >
              <Flame className="h-3 w-3 fill-terracotta-500 text-terracotta-500" />
              <span>{progress.streak}d</span>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-500">
            <span className="truncate font-semibold text-ink-700">
              Lv.{level.level} {level.title}
            </span>
            <span className="shrink-0">
              {progress.discoveryXp}D / {progress.recallXp}R
            </span>
          </div>
        </div>

        {/* Primary 3 Games — Simple Starting Point */}
        <nav aria-label="Games navigation" className="space-y-2">
          <div className="px-2 text-[10px] font-extrabold uppercase tracking-widest text-ink-500">
            Games
          </div>
          {gameItems.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => handleNavigate(game.id)}
              aria-current={game.active ? "page" : undefined}
              className={`group w-full rounded-2xl border p-3 text-left transition ${
                game.active
                  ? "border-ink-900 bg-ink-900 text-parchment-50 shadow-sm"
                  : "border-parchment-300/80 bg-parchment-100/50 text-ink-900 hover:border-terracotta-500/60 hover:bg-white"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                    game.active
                      ? "bg-terracotta-500 text-white"
                      : "bg-parchment-200/90 text-ink-800 group-hover:bg-terracotta-500/15 group-hover:text-terracotta-600"
                  }`}
                >
                  {game.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="font-serif text-[13px] font-extrabold leading-snug">
                      {game.label}
                    </span>
                    {game.badge && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          game.active
                            ? "bg-white/15 text-gold-400"
                            : "bg-parchment-200 text-ink-700"
                        }`}
                      >
                        {game.badge}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] leading-snug ${
                      game.active ? "text-parchment-300" : "text-ink-500"
                    }`}
                  >
                    {game.subtitle}
                  </div>
                </div>
              </div>

              {game.progressPct !== undefined && (
                <div
                  className={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${
                    game.active ? "bg-white/15" : "bg-parchment-300/80"
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-terracotta-500 transition-all duration-300"
                    style={{ width: `${Math.max(4, game.progressPct)}%` }}
                  />
                </div>
              )}
            </button>
          ))}
        </nav>

        {/* Secondary Compact Tools & Progress */}
        <nav
          aria-label="Atlas and progress"
          className="space-y-1 border-t border-parchment-300/70 pt-3.5"
        >
          <div className="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-widest text-ink-400">
            Atlas &amp; Progress
          </div>
          {secondaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={item.active ? "page" : undefined}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                item.active
                  ? "bg-atlas-100 text-atlas-900"
                  : "text-ink-600 hover:bg-parchment-200/60 hover:text-ink-900"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="rounded-full bg-atlas-600/15 px-1.5 py-0.5 text-[10px] font-extrabold text-atlas-800">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Bottom Active Tier Indicator */}
      <div className="border-t border-parchment-300/80 px-4 py-3">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-ink-500">Active Tier</span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-bold ${activeTierCfg.badgeBg} ${activeTierCfg.badgeText}`}
          >
            {activeTierCfg.shortName}
          </span>
        </div>
      </div>
    </div>
  );

  const collapsedRailContent = (
    <div className="flex h-full flex-col items-center justify-between bg-parchment-50 py-4 text-ink-900">
      <div className="flex flex-col items-center gap-2.5">
        {/* Brand Emblem */}
        <button
          type="button"
          onClick={() => handleNavigate("discover")}
          title="Facts&Maps — Discover"
          aria-label="Facts&Maps Home"
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink-900 text-gold-400 shadow-sm transition hover:scale-105"
        >
          <Compass className="h-5 w-5" />
        </button>

        {/* Expand Sidebar Button */}
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand navigation sidebar"
          aria-label="Expand navigation sidebar"
          aria-expanded={false}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-parchment-300 bg-parchment-100 text-ink-700 transition hover:border-terracotta-500 hover:bg-parchment-200 hover:text-ink-900"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>

        <div className="my-0.5 h-px w-8 bg-parchment-300" />

        {/* 3 Primary Games Icons (exact order) */}
        <nav aria-label="Games navigation" className="flex flex-col items-center gap-2">
          {gameItems.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => handleNavigate(game.id)}
              title={`${game.label} — ${game.subtitle}`}
              aria-label={game.label}
              aria-current={game.active ? "page" : undefined}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                game.active
                  ? "border-ink-900 bg-ink-900 text-gold-400 shadow-sm"
                  : "border-parchment-300 bg-parchment-100 text-ink-700 hover:border-terracotta-500 hover:bg-white"
              }`}
            >
              {game.icon}
            </button>
          ))}
        </nav>

        <div className="my-0.5 h-px w-8 bg-parchment-300" />

        {/* Secondary Compact Icons */}
        <nav aria-label="Atlas and progress" className="flex flex-col items-center gap-1.5">
          {secondaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition ${
                item.active
                  ? "bg-atlas-100 text-atlas-900"
                  : "text-ink-500 hover:bg-parchment-200 hover:text-ink-900"
              }`}
            >
              {item.icon}
              {item.badge !== undefined && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-extrabold text-ink-900">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Compact Bottom XP & Streak */}
      <div className="flex flex-col items-center gap-1.5 border-t border-parchment-300/80 pt-3">
        <div
          title={`${progress.xp} XP • Lv.${level.level} ${level.title}`}
          className="flex flex-col items-center rounded-xl bg-parchment-100 px-2 py-1 text-[10px] font-extrabold text-ink-900"
        >
          <Sparkles className="h-3 w-3 text-gold-600" />
          <span>{progress.xp}</span>
        </div>
        <div
          title={`${progress.streak}-day streak`}
          className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-terracotta-600"
        >
          <Flame className="h-2.5 w-2.5 fill-terracotta-500 text-terracotta-500" />
          <span>{progress.streak}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Left Navigation Sidebar (Smoothly Collapsible) */}
      <aside
        aria-label="Facts&Maps Navigation"
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:border-r lg:border-parchment-300/90 lg:transition-[width] lg:duration-200 ${
          collapsed ? "lg:w-[76px]" : "lg:w-64"
        }`}
      >
        {collapsed ? collapsedRailContent : renderFullNavContent(true)}
      </aside>

      {/* Mobile / Tablet Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-parchment-300/80 bg-parchment-50/95 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenMobile}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-parchment-300 bg-parchment-100 text-ink-900 transition hover:bg-parchment-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("discover")}
              className="flex min-w-0 items-center gap-2 text-left"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-gold-400">
                <Compass className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="font-serif text-base font-extrabold leading-none tracking-tight text-ink-900">
                  Facts&amp;Maps
                </div>
                <div className="mt-0.5 truncate text-[10px] font-semibold text-ink-500">
                  {activeMobileLabel}
                </div>
              </div>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              title="Daily Discovery Streak"
              className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-1 text-[11px] font-bold text-terracotta-600"
            >
              <Flame className="h-3 w-3 fill-terracotta-500 text-terracotta-500" />
              <span>{progress.streak}d</span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full border border-parchment-300 bg-parchment-100 px-2.5 py-1 text-[11px] font-bold text-ink-900">
              <Sparkles className="h-3 w-3 text-gold-600" />
              <AnimatedCounter value={progress.xp} suffix=" XP" />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Slide-Over Left Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-ink-900/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[85vw] border-r border-parchment-300 shadow-2xl"
            >
              {renderFullNavContent(false)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Native-Style Mobile & iOS Bottom Tab Bar (3 Core Games + Atlas Drawer) */}
      <nav
        aria-label="Mobile quick navigation"
        className="ios-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-parchment-300/90 bg-parchment-50/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-1.5">
          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              handleNavigate("discover");
            }}
            aria-current={isDiscoverActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              isDiscoverActive
                ? "text-terracotta-600"
                : "text-ink-500 active:scale-95"
            }`}
          >
            <Compass
              className={`h-5 w-5 ${
                isDiscoverActive ? "text-terracotta-500" : "text-ink-500"
              }`}
            />
            <span>Discover</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              handleNavigate("countries");
            }}
            aria-current={isCountriesActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              isCountriesActive
                ? "text-atlas-700"
                : "text-ink-500 active:scale-95"
            }`}
          >
            <Flag
              className={`h-5 w-5 ${
                isCountriesActive ? "text-atlas-600" : "text-ink-500"
              }`}
            />
            <span>Countries</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              handleNavigate("series");
            }}
            aria-current={isSeriesActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              isSeriesActive
                ? "text-terracotta-600"
                : "text-ink-500 active:scale-95"
            }`}
          >
            <BookMarked
              className={`h-5 w-5 ${
                isSeriesActive ? "text-terracotta-500" : "text-ink-500"
              }`}
            />
            <span>Origins</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic("light");
              onOpenMobile();
            }}
            aria-label="Open Atlas, Timeline, Memory Quiz & Passport"
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              activeScreen === "timeline" ||
              isMemoryActive ||
              activeScreen === "passport"
                ? "text-ink-900"
                : "text-ink-500 active:scale-95"
            }`}
          >
            <Globe2 className="h-5 w-5" />
            <span>Atlas</span>
          </button>
        </div>
      </nav>
    </>
  );
}
