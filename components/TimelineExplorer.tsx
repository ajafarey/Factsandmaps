"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Filter,
  Globe2,
  Layers,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import {
  WorldMapCanvas,
  type TimelineMapMarker,
} from "@/components/WorldMapCanvas";
import { getStoryLocation } from "@/lib/geo";
import {
  ALL_SUBJECT_TAGS,
  inferSubjectsFromStory,
  parseStoryYear,
} from "@/lib/interests";
import { normalizeKey } from "@/lib/storage";
import {
  TIMELINE_ERAS,
  TIMELINE_EVENTS,
  formatYearDisplay,
  getActiveHistoricalTerritories,
  type TimelineEraId,
  type TimelineEvent,
} from "@/lib/timeline-data";
import { triggerHaptic } from "@/lib/haptics";
import type { PlayerProgress, StoryCard, SubjectTag } from "@/types/game";

type TimeScale = "era" | "century" | "decade" | "year";

interface TimelineExplorerProps {
  progress: PlayerProgress;
  onOpenTimelineStory: (payload: {
    topic: string;
    savedStory?: StoryCard;
  }) => void;
  onCountryExplored?: (countryName: string) => void;
}

export function TimelineExplorer({
  progress,
  onOpenTimelineStory,
  onCountryExplored,
}: TimelineExplorerProps) {
  const [scale, setScale] = useState<TimeScale>("era");
  const [selectedEraId, setSelectedEraId] = useState<TimelineEraId>("modern");
  const [selectedCentury, setSelectedCentury] = useState<number>(20); // 20 = 1900-1999; -1 = 100-1 BCE
  const [selectedDecade, setSelectedDecade] = useState<number>(1910);
  const [selectedYear, setSelectedYear] = useState<number>(1919);

  const [subjectFilter, setSubjectFilter] = useState<SubjectTag | "all">("all");
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [showHistoricalTerritories, setShowHistoricalTerritories] =
    useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const discoveredTitleSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of progress.seenTitles) set.add(normalizeKey(t));
    for (const s of progress.savedStories) set.add(normalizeKey(s.title));
    return set;
  }, [progress.seenTitles, progress.savedStories]);

  // Merge built-in historical atlas events with every story the player has discovered
  const allEvents = useMemo(() => {
    const merged: Array<
      TimelineEvent & { discovered: boolean; savedStory?: StoryCard }
    > = TIMELINE_EVENTS.map((ev) => {
      const savedMatch = progress.savedStories.find(
        (s) =>
          normalizeKey(s.title) === normalizeKey(ev.title) ||
          normalizeKey(s.title).includes(normalizeKey(ev.title).slice(0, 18))
      );
      return {
        ...ev,
        discovered:
          Boolean(savedMatch) || discoveredTitleSet.has(normalizeKey(ev.title)),
        savedStory: savedMatch,
      };
    });

    // Include additional player-discovered live stories not already represented
    for (const story of progress.savedStories) {
      const alreadyPresent = merged.some(
        (m) =>
          normalizeKey(m.title) === normalizeKey(story.title) ||
          m.savedStory?.id === story.id
      );
      if (alreadyPresent) continue;
      const loc = getStoryLocation(story);
      if (!loc) continue;
      const year = parseStoryYear(story.era_label, story.year);
      const eraMatch =
        TIMELINE_ERAS.find((e) => year >= e.startYear && year <= e.endYear) ??
        TIMELINE_ERAS[TIMELINE_ERAS.length - 1];
      const subjects = inferSubjectsFromStory(story);
      const countryGuess =
        loc.location_name.split(",").pop()?.trim() || loc.region;

      merged.push({
        id: `saved-${story.id}`,
        title: story.title,
        year,
        yearLabel: formatYearDisplay(year),
        eraId: eraMatch.id,
        subject: subjects[0] ?? "Turning Points & Mysteries",
        location_name: loc.location_name,
        modern_country: countryGuess,
        historical_territory: story.era_label,
        latitude: loc.latitude,
        longitude: loc.longitude,
        summary: story.hook,
        topic_query: story.title,
        discovered: true,
        savedStory: story,
      });
    }

    return merged.sort((a, b) => a.year - b.year);
  }, [progress.savedStories, discoveredTitleSet]);

  // Compute active [startYear, endYear] window from selected time scale
  const timeWindow = useMemo(() => {
    if (scale === "era") {
      const era =
        TIMELINE_ERAS.find((e) => e.id === selectedEraId) ?? TIMELINE_ERAS[0];
      return {
        startYear: era.startYear,
        endYear: era.endYear,
        label: `${era.label} (${era.rangeLabel})`,
      };
    }
    if (scale === "century") {
      const start =
        selectedCentury < 0
          ? selectedCentury * 100
          : (selectedCentury - 1) * 100;
      const end = start + 99;
      const ordinal =
        selectedCentury < 0
          ? `${Math.abs(selectedCentury)}th Century BCE`
          : `${selectedCentury}th Century CE`;
      return { startYear: start, endYear: end, label: `${ordinal} (${formatYearDisplay(start)} – ${formatYearDisplay(end)})` };
    }
    if (scale === "decade") {
      return {
        startYear: selectedDecade,
        endYear: selectedDecade + 9,
        label: `${selectedDecade < 0 ? `${Math.abs(selectedDecade)}s BCE` : `${selectedDecade}s CE`}`,
      };
    }
    return {
      startYear: selectedYear,
      endYear: selectedYear,
      label: formatYearDisplay(selectedYear),
    };
  }, [scale, selectedEraId, selectedCentury, selectedDecade, selectedYear]);

  // Step backward / forward through time cleanly
  const stepTime = (direction: -1 | 1) => {
    void triggerHaptic("light");
    if (scale === "era") {
      const idx = TIMELINE_ERAS.findIndex((e) => e.id === selectedEraId);
      const nextIdx = Math.max(
        0,
        Math.min(TIMELINE_ERAS.length - 1, idx + direction)
      );
      setSelectedEraId(TIMELINE_ERAS[nextIdx].id);
    } else if (scale === "century") {
      setSelectedCentury((prev) => {
        let next = prev + direction;
        if (next === 0) next = direction > 0 ? 1 : -1;
        return Math.max(-26, Math.min(21, next));
      });
    } else if (scale === "decade") {
      setSelectedDecade((prev) =>
        Math.max(-2600, Math.min(2020, prev + direction * 10))
      );
    } else {
      setSelectedYear((prev) => Math.max(-2600, Math.min(2025, prev + direction)));
    }
  };

  // Filter events by time window (unless exploring a specific country across all time when window has 0 matches? Let's show window matches + toggle!)
  const visibleEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      const inSubject =
        subjectFilter === "all" || ev.subject === subjectFilter;
      if (!inSubject) return false;

      if (selectedCountry) {
        const normSel = selectedCountry.toLowerCase();
        const normEventCountry = ev.modern_country.toLowerCase();
        const normLoc = ev.location_name.toLowerCase();
        const countryMatch =
          normEventCountry === normSel ||
          normLoc.includes(normSel) ||
          (normSel === "united states of america" &&
            (normLoc.includes("usa") || normEventCountry.includes("united states"))) ||
          (normSel === "united kingdom" &&
            (normLoc.includes("uk") || normEventCountry.includes("united kingdom")));
        if (!countryMatch) return false;
        // When a specific country is selected, show its full history across time so users can explore that country's timeline!
        return true;
      }

      return ev.year >= timeWindow.startYear && ev.year <= timeWindow.endYear;
    });
  }, [allEvents, subjectFilter, selectedCountry, timeWindow]);

  const activeTerritories = useMemo(
    () => getActiveHistoricalTerritories(timeWindow.startYear, timeWindow.endYear),
    [timeWindow]
  );

  const mapMarkers: TimelineMapMarker[] = useMemo(
    () =>
      visibleEvents.map((ev) => ({
        id: ev.id,
        latitude: ev.latitude,
        longitude: ev.longitude,
        label: ev.title,
        yearLabel: ev.yearLabel,
        discovered: ev.discovered,
      })),
    [visibleEvents]
  );

  const selectedEvent = useMemo(
    () =>
      visibleEvents.find((e) => e.id === selectedEventId) ??
      visibleEvents[0] ??
      null,
    [visibleEvents, selectedEventId]
  );

  const discoveredVisibleCount = visibleEvents.filter((e) => e.discovered).length;

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-parchment-300 bg-parchment-50 p-5 shadow-card sm:p-7">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <Clock className="h-3.5 w-3.5" />
              Interactive History Timeline
            </div>
            <h1 className="mt-2 font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              Travel Through Time &amp; Borders
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Move forward and backward by era, century, decade, or year—and click any country on the map to explore its history.
            </p>
          </div>

          <div className="rounded-2xl border border-parchment-300 bg-parchment-100 px-3.5 py-2 text-right text-xs">
            <div className="font-bold text-ink-900">
              {visibleEvents.length} {visibleEvents.length === 1 ? "Event" : "Events"} Shown
            </div>
            <div className="text-emerald-700 font-semibold">
              {discoveredVisibleCount} already discovered
            </div>
          </div>
        </div>

        {/* Time Scale Switcher + Forward / Backward Controls */}
        <div className="mt-5 rounded-2xl border border-parchment-300 bg-parchment-100/80 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Scale Tabs */}
            <div className="flex items-center rounded-full border border-parchment-300 bg-parchment-50 p-0.5">
              {(["era", "century", "decade", "year"] as TimeScale[]).map(
                (s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setScale(s);
                      setSelectedCountry(null);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition ${
                      scale === s
                        ? "bg-ink-900 text-parchment-50"
                        : "text-ink-700 hover:text-ink-900"
                    }`}
                  >
                    {s}
                  </button>
                )
              )}
            </div>

            {/* Backward / Forward Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepTime(-1)}
                aria-label="Move backward in time"
                className="inline-flex items-center gap-1 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-parchment-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Earlier
              </button>
              <span className="min-w-[140px] text-center font-serif text-sm font-bold text-ink-900">
                {selectedCountry
                  ? `All Eras • ${selectedCountry}`
                  : timeWindow.label}
              </span>
              <button
                type="button"
                onClick={() => stepTime(1)}
                aria-label="Move forward in time"
                className="inline-flex items-center gap-1 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 text-xs font-bold text-ink-900 transition hover:bg-parchment-200"
              >
                Later
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Selector for the Chosen Time Scale */}
          <div className="mt-3">
            {scale === "era" && (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-6">
                {TIMELINE_ERAS.map((era) => {
                  const active = !selectedCountry && selectedEraId === era.id;
                  return (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => {
                        setSelectedCountry(null);
                        setSelectedEraId(era.id);
                      }}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        active
                          ? "border-ink-900 bg-ink-900 text-parchment-50"
                          : "border-parchment-300 bg-parchment-50 text-ink-900 hover:bg-parchment-200/70"
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">
                        {era.label}
                      </div>
                      <div
                        className={`mt-0.5 text-[10px] ${
                          active ? "text-parchment-300" : "text-ink-500"
                        }`}
                      >
                        {era.rangeLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {scale === "century" && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="range"
                  min={-26}
                  max={21}
                  step={1}
                  value={selectedCentury}
                  onChange={(e) => {
                    let v = Number(e.target.value);
                    if (v === 0) v = 1;
                    setSelectedCountry(null);
                    setSelectedCentury(v);
                  }}
                  aria-label="Select century"
                  className="w-full accent-terracotta-500"
                />
                <div className="flex shrink-0 gap-1.5">
                  {[-26, -1, 1, 15, 19, 20].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedCountry(null);
                        setSelectedCentury(c);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        selectedCentury === c
                          ? "border-ink-900 bg-ink-900 text-parchment-50"
                          : "border-parchment-300 bg-parchment-50 text-ink-700"
                      }`}
                    >
                      {c < 0 ? `${Math.abs(c)}c BCE` : `${c}c`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {scale === "decade" && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="range"
                  min={1400}
                  max={2020}
                  step={10}
                  value={Math.max(1400, selectedDecade)}
                  onChange={(e) => {
                    setSelectedCountry(null);
                    setSelectedDecade(Number(e.target.value));
                  }}
                  aria-label="Select decade"
                  className="w-full accent-terracotta-500"
                />
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  {[1450, 1510, 1750, 1850, 1910, 1940, 1990].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSelectedCountry(null);
                        setSelectedDecade(d);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        selectedDecade === d
                          ? "border-ink-900 bg-ink-900 text-parchment-50"
                          : "border-parchment-300 bg-parchment-50 text-ink-700"
                      }`}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>
            )}

            {scale === "year" && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold text-ink-700">
                  Jump to year (use negative for BCE):
                </label>
                <input
                  type="number"
                  min={-3000}
                  max={2026}
                  value={selectedYear}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v)) {
                      setSelectedCountry(null);
                      setSelectedYear(v);
                    }
                  }}
                  className="w-28 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-1.5 font-mono text-xs font-bold text-ink-900"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[-2560, -100, 1450, 1518, 1858, 1919, 1969].map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setSelectedCountry(null);
                        setSelectedYear(yr);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        selectedYear === yr
                          ? "border-ink-900 bg-ink-900 text-parchment-50"
                          : "border-parchment-300 bg-parchment-50 text-ink-700"
                      }`}
                    >
                      {formatYearDisplay(yr)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Subject Filters + Historical Territories Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink-500">
              <Filter className="h-3.5 w-3.5" />
              Subject:
            </span>
            <button
              type="button"
              onClick={() => setSubjectFilter("all")}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                subjectFilter === "all"
                  ? "border-ink-900 bg-ink-900 text-parchment-50"
                  : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
              }`}
            >
              All
            </button>
            {ALL_SUBJECT_TAGS.slice(0, 7).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  subjectFilter === subj
                    ? "border-ink-900 bg-ink-900 text-parchment-50"
                    : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
                }`}
              >
                {subj.split("&")[0].trim()}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-parchment-300 bg-parchment-100 px-3 py-1 text-xs font-semibold text-ink-900">
            <input
              type="checkbox"
              checked={showHistoricalTerritories}
              onChange={(e) => setShowHistoricalTerritories(e.target.checked)}
              className="accent-atlas-600"
            />
            <Layers className="h-3.5 w-3.5 text-atlas-600" />
            Show Historical Territories
          </label>
        </div>

        {/* Active Country Filter Pill */}
        {selectedCountry && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold-500/40 bg-amber-50/70 px-3.5 py-2 text-xs">
            <span className="font-semibold text-ink-900">
              Exploring history within modern borders of{" "}
              <strong>{selectedCountry}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenTimelineStory({
                    topic: `Historical turning point in ${selectedCountry} during ${timeWindow.label}`,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-terracotta-500 px-3 py-1 font-bold text-white hover:bg-terracotta-600"
              >
                <Sparkles className="h-3 w-3" />
                Explore {selectedCountry} Story
              </button>
              <button
                type="button"
                onClick={() => setSelectedCountry(null)}
                className="inline-flex items-center gap-1 rounded-full bg-parchment-200 px-2.5 py-1 font-bold text-ink-700 hover:bg-parchment-300"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Map Legend: Modern Borders vs. Historical Territories + Discovered Status */}
        <div className="mt-4 mb-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-ink-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-sm border border-[#B7A684] bg-[#F4ECDC]" />
            Today&apos;s Country Borders
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-full border border-dashed border-terracotta-600 bg-terracotta-500/20" />
            Historical Territories of Period
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Discovered
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-terracotta-500" />
            Undiscovered
          </span>
        </div>

        {/* Connected World Map */}
        <WorldMapCanvas
          mode="timeline"
          showContinentLabels={progress.activeTier === "kindergarten"}
          timelineMarkers={mapMarkers}
          selectedTimelineId={selectedEvent?.id ?? null}
          onSelectTimelineMarker={(id) => {
            void triggerHaptic("light");
            setSelectedEventId(id);
          }}
          historicalTerritories={activeTerritories}
          showHistoricalTerritories={showHistoricalTerritories}
          selectedCountry={selectedCountry}
          onSelectCountry={(country) => {
            setSelectedCountry(country);
            if (country) onCountryExplored?.(country);
          }}
        />

        {/* Selected Event Inspector */}
        {selectedEvent ? (
          <div className="mt-4 rounded-2xl border border-parchment-300 bg-parchment-100/80 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-ink-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-parchment-50">
                    {selectedEvent.yearLabel}
                  </span>
                  <span className="rounded-full bg-atlas-100 px-2.5 py-0.5 text-[11px] font-bold text-atlas-800">
                    {selectedEvent.subject}
                  </span>
                  {selectedEvent.discovered && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                      <CheckCircle2 className="h-3 w-3" />
                      Discovered
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 font-serif text-lg font-bold text-ink-900">
                  {selectedEvent.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  void triggerHaptic("medium");
                  onOpenTimelineStory({
                    topic: selectedEvent.topic_query,
                    savedStory: selectedEvent.savedStory,
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-terracotta-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-terracotta-600 sm:text-sm"
              >
                {selectedEvent.discovered ? "Reopen Story" : "Discover Full Story"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              {selectedEvent.summary}
            </p>

            {/* Clear distinction between historical territory then vs modern country today */}
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-1.5 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2">
                <Compass className="h-3.5 w-3.5 shrink-0 text-terracotta-600" />
                <span>
                  <strong className="text-ink-900">Territory then:</strong>{" "}
                  {selectedEvent.historical_territory}
                </span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl border border-parchment-300 bg-parchment-50 px-3 py-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-atlas-600" />
                <span>
                  <strong className="text-ink-900">Modern-day:</strong>{" "}
                  {selectedEvent.location_name} ({selectedEvent.modern_country})
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-parchment-300 bg-parchment-100/60 p-5 text-center">
            <Globe2 className="mx-auto mb-1.5 h-6 w-6 text-atlas-600" />
            <div className="text-sm font-bold text-ink-900">
              No saved timeline markers for this exact slice yet.
            </div>
            <p className="mt-1 text-xs text-ink-500">
              Move earlier/later, broaden your time scale, or explore a fresh story from this exact moment!
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenTimelineStory({
                  topic: selectedCountry
                    ? `History of ${selectedCountry} around ${timeWindow.label}`
                    : `World history turning point during ${timeWindow.label}${
                        subjectFilter !== "all" ? ` about ${subjectFilter}` : ""
                      }`,
                })
              }
              className="mt-3 inline-flex items-center gap-1.5 rounded-2xl bg-terracotta-500 px-4 py-2 text-xs font-bold text-white hover:bg-terracotta-600"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Discover a Story from {selectedCountry || timeWindow.label}
            </button>
          </div>
        )}

        {/* Chronological Event Strip */}
        {visibleEvents.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map((ev) => {
              const active = selectedEvent?.id === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-ink-900 bg-parchment-100 shadow-sm"
                      : "border-parchment-200 bg-parchment-50 hover:border-parchment-300 hover:bg-parchment-100/60"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-atlas-800">
                      {ev.yearLabel}
                    </span>
                    {ev.discovered ? (
                      <span className="font-bold text-emerald-700">✓ Seen</span>
                    ) : (
                      <span className="text-ink-500">{ev.modern_country}</span>
                    )}
                  </div>
                  <div className="mt-1 font-serif text-sm font-bold leading-snug text-ink-900">
                    {ev.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-500">
                    {ev.historical_territory}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
