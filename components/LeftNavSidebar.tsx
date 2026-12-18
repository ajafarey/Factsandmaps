"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookMarked,
  Brain,
  Clock,
  Compass,
  Flame,
  Globe2,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { ORIGINS_CHAPTERS } from "@/lib/origins-series";
import { TIERS, getExplorerLevel } from "@/lib/tiers";
import type { PlayerProgress } from "@/types/game";

export type NavScreen =
  | "discover"
  | "timeline"
  | "quiz"
  | "memory"
  | "passport"
  | "series";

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
  const isMemoryActive =
    activeScreen === "memory" ||
    (activeScreen === "quiz" && activeQuizMode === "memory");
  const isSeriesActive =
    activeScreen === "series" ||
    (activeScreen === "quiz" && activeQuizMode === "series");

  const regularItems: Array<{
    id: Exclude<NavScreen, "quiz" | "series">;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: string | number;
  }> = [
    {
      id: "discover",
      label: "Discover",
      subtitle: "Stories & Discovery Quiz",
      icon: <Compass className="h-4 w-4" />,
      active: isDiscoverActive,
    },
    {
      id: "timeline",
      label: "History Timeline",
      subtitle: "Move through eras & maps",
      icon: <Clock className="h-4 w-4" />,
      active: activeScreen === "timeline",
    },
    {
      id: "memory",
      label: "Memory Quiz",
      subtitle: "Recall past stories",
      icon: <Brain className="h-4 w-4" />,
      active: isMemoryActive,
    },
    {
      id: "passport",
      label: "Passport",
      subtitle: "Stamps, XP & interests",
      icon: <Globe2 className="h-4 w-4" />,
      active: activeScreen === "passport",
      badge:
        progress.passportStamps.length > 0
          ? progress.passportStamps.length
          : undefined,
    },
  ];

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

        {/* Section 1: Regular Game */}
        <nav aria-label="Regular Game navigation" className="space-y-1.5">
          <div className="px-2 text-[10px] font-extrabold uppercase tracking-widest text-ink-500">
            Regular Game
          </div>
          {regularItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={item.active ? "page" : undefined}
              className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                item.active
                  ? "bg-ink-900 text-parchment-50 shadow-sm"
                  : "text-ink-700 hover:bg-parchment-200/70 hover:text-ink-900"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                  item.active
                    ? "bg-white/15 text-gold-400"
                    : "bg-parchment-200/80 text-ink-700 group-hover:bg-parchment-300/70"
                }`}
              >
                {item.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold leading-tight">
                  {item.label}
                </span>
                <span
                  className={`block truncate text-[11px] ${
                    item.active ? "text-parchment-300" : "text-ink-500"
                  }`}
                >
                  {item.subtitle}
                </span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    item.active
                      ? "bg-gold-500 text-ink-900"
                      : "bg-atlas-100 text-atlas-800"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Section 2: Guided Chronological Series */}
        <nav aria-label="Guided Series navigation" className="space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-ink-500">
              Series
            </span>
            <span className="rounded-full bg-terracotta-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-terracotta-600">
              New
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate("series")}
            aria-current={isSeriesActive ? "page" : undefined}
            className={`w-full rounded-2xl border p-3 text-left transition ${
              isSeriesActive
                ? "border-terracotta-500 bg-ink-900 text-parchment-50 shadow-md"
                : "border-amber-300/80 bg-gradient-to-br from-amber-50 via-parchment-50 to-orange-50/70 text-ink-900 hover:border-terracotta-500/70 hover:shadow-sm"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  isSeriesActive
                    ? "bg-terracotta-500 text-white"
                    : "bg-terracotta-500/15 text-terracotta-600"
                }`}
              >
                <BookMarked className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-serif text-sm font-extrabold leading-snug">
                  How the World Came to Be
                </div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    isSeriesActive ? "text-parchment-300" : "text-ink-600"
                  }`}
                >
                  5 Epochs • 100 chronological stories • Quizzes every 5 stories
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1">
              <div
                className={`flex items-center justify-between text-[10px] font-bold ${
                  isSeriesActive ? "text-parchment-200" : "text-ink-600"
                }`}
              >
                <span>
                  {completedChapters === 0
                    ? "Start at Story #1 (2.5M BCE)"
                    : `${completedChapters} of ${totalChapters} Stories`}
                </span>
                <span>{seriesPct}%</span>
              </div>
              <div
                className={`h-1.5 w-full overflow-hidden rounded-full ${
                  isSeriesActive ? "bg-white/15" : "bg-parchment-300/80"
                }`}
              >
                <div
                  className="h-full rounded-full bg-terracotta-500 transition-all duration-300"
                  style={{ width: `${Math.max(4, seriesPct)}%` }}
                />
              </div>
            </div>
          </button>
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
      <div className="flex flex-col items-center gap-3">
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

        {/* Clean Expand Sidebar Button */}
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

        <div className="my-1 h-px w-8 bg-parchment-300" />

        {/* Compact Regular Game Icons */}
        <nav aria-label="Regular Game navigation" className="flex flex-col items-center gap-2">
          {regularItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              title={`${item.label} — ${item.subtitle}`}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                item.active
                  ? "bg-ink-900 text-gold-400 shadow-sm"
                  : "bg-parchment-100 text-ink-700 hover:bg-parchment-200 hover:text-ink-900"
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

        <div className="my-1 h-px w-8 bg-parchment-300" />

        {/* Compact Series Icon: How the World Came to Be */}
        <button
          type="button"
          onClick={() => handleNavigate("series")}
          title={`Series: How the World Came to Be (${completedChapters}/${totalChapters} stories)`}
          aria-label="How the World Came to Be Series"
          aria-current={isSeriesActive ? "page" : undefined}
          className={`relative flex h-11 w-11 items-center justify-center rounded-2xl border transition ${
            isSeriesActive
              ? "border-terracotta-500 bg-ink-900 text-terracotta-400 shadow-md"
              : "border-amber-300 bg-amber-50 text-terracotta-600 hover:border-terracotta-500 hover:bg-orange-50"
          }`}
        >
          <BookMarked className="h-5 w-5" />
          <span className="absolute -bottom-1 rounded-full bg-terracotta-500 px-1 text-[8px] font-extrabold text-white">
            {seriesPct}%
          </span>
        </button>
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenMobile}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-parchment-300 bg-parchment-100 text-ink-900 transition hover:bg-parchment-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("discover")}
              className="flex items-center gap-2 text-left"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink-900 text-gold-400">
                <Compass className="h-4 w-4" />
              </div>
              <div>
                <div className="font-serif text-base font-extrabold leading-none tracking-tight text-ink-900">
                  Facts&amp;Maps
                </div>
                <div className="mt-0.5 text-[10px] font-semibold text-ink-500">
                  {isSeriesActive
                    ? "Series • How the World Came to Be"
                    : "Regular Game"}
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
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
    </>
  );
}
