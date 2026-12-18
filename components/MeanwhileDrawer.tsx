"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Globe2,
  Link2,
  Loader2,
  MapPin,
  Unlink2,
  X,
} from "lucide-react";
import { WorldMapCanvas } from "@/components/WorldMapCanvas";
import { fetchMeanwhileEvents } from "@/lib/api";
import { getStoryLocation } from "@/lib/geo";
import { parseStoryYear } from "@/lib/interests";
import { triggerHaptic } from "@/lib/haptics";
import type { MeanwhileEvent, StoryCard } from "@/types/game";

interface MeanwhileDrawerProps {
  story: StoryCard;
  onOpenEventStory: (event: MeanwhileEvent) => void;
  onClose: () => void;
}

export function MeanwhileDrawer({
  story,
  onOpenEventStory,
  onClose,
}: MeanwhileDrawerProps) {
  const [events, setEvents] = useState<MeanwhileEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<MeanwhileEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const originLoc = getStoryLocation(story);
  const storyYear = parseStoryYear(story.era_label, story.year);
  const displayYear =
    storyYear < 0 ? `${Math.abs(storyYear)} BCE` : `${storyYear} CE`;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    void fetchMeanwhileEvents({
      story,
      region: originLoc?.region ?? "Global",
      signal: controller.signal,
    })
      .then((list) => {
        if (controller.signal.aborted) return;
        setEvents(list);
        setSelectedEvent(list[0] ?? null);
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError") return;
        setError("Could not load contemporaneous world events right now.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [story, originLoc?.region]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Meanwhile, Around the World"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0.7 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-y-auto rounded-t-3xl border border-parchment-300 bg-parchment-50 p-4 shadow-drawer sm:rounded-3xl sm:p-6"
      >
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-atlas-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-atlas-800">
              <Globe2 className="h-3.5 w-3.5" />
              Meanwhile, Around the World • {displayYear}
            </div>
            <h2 className="font-serif text-xl font-bold text-ink-900 sm:text-2xl">
              What else was happening at the same time?
            </h2>
            <p className="mt-0.5 text-xs text-ink-500 sm:text-sm">
              Starting point: <strong className="text-ink-700">{story.title}</strong> ({story.era_label}).
              Tap any marker on the map to explore and open its full story.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Meanwhile Around the World"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-parchment-300 bg-parchment-100 text-ink-700 transition hover:bg-parchment-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Map Legend */}
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-ink-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-terracotta-500 ring-2 ring-white" />
            Starting Story
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-atlas-600 ring-2 ring-white" />
            Historically Connected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-gold-500 ring-2 ring-white" />
            Same Era (Independent)
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-parchment-300 bg-parchment-100/60 p-8">
            <Loader2 className="h-7 w-7 animate-spin text-atlas-600" />
            <div className="font-serif text-base font-bold text-ink-900">
              Scanning the globe around {displayYear}...
            </div>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-terracotta-500/30 bg-parchment-100 p-6 text-center text-sm text-terracotta-600">
            {error}
          </div>
        ) : (
          <>
            {/* Interactive World Map with Clickable Markers */}
            <WorldMapCanvas
              mode="meanwhile"
              showContinentLabels={story.tier === "kindergarten"}
              meanwhileAnchor={
                originLoc
                  ? {
                      latitude: originLoc.latitude,
                      longitude: originLoc.longitude,
                      label: story.title,
                    }
                  : null
              }
              meanwhileEvents={events}
              selectedMeanwhileId={selectedEvent?.id ?? null}
              onSelectMeanwhileEvent={(ev) => {
                void triggerHaptic("light");
                setSelectedEvent(ev);
              }}
            />

            {/* Quick Marker Selector Strip */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {events.map((ev) => {
                const active = selectedEvent?.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      void triggerHaptic("light");
                      setSelectedEvent(ev);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-ink-900 bg-ink-900 text-parchment-50"
                        : "border-parchment-300 bg-parchment-100 text-ink-700 hover:bg-parchment-200"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        ev.relationship_type === "connected"
                          ? "bg-atlas-500"
                          : "bg-gold-500"
                      }`}
                    />
                    {ev.location_name}
                  </button>
                );
              })}
            </div>

            {/* Selected Event Detail Card */}
            {selectedEvent && (
              <div className="mt-4 rounded-2xl border border-parchment-300 bg-parchment-100/80 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2.5 py-0.5 text-[11px] font-bold text-parchment-50">
                        <Clock className="h-3 w-3" />
                        {selectedEvent.year_label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-700">
                        <MapPin className="h-3.5 w-3.5 text-terracotta-500" />
                        {selectedEvent.location_name}
                      </span>
                      {selectedEvent.relationship_type === "connected" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-atlas-100 px-2.5 py-0.5 text-[11px] font-bold text-atlas-800">
                          <Link2 className="h-3 w-3" />
                          Historically Connected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          <Unlink2 className="h-3 w-3" />
                          Same Era • Independent
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-serif text-lg font-bold text-ink-900">
                      {selectedEvent.title}
                    </h3>
                  </div>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {selectedEvent.summary}
                </p>

                <div
                  className={`mt-3 rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                    selectedEvent.relationship_type === "connected"
                      ? "border-atlas-500/25 bg-atlas-50 text-atlas-800"
                      : "border-amber-300/70 bg-amber-50/70 text-amber-950"
                  }`}
                >
                  <strong>
                    {selectedEvent.relationship_type === "connected"
                      ? "How they connected: "
                      : "Same time, separate threads: "}
                  </strong>
                  {selectedEvent.relationship_note}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-2xl border border-parchment-300 bg-parchment-50 px-4 py-2.5 text-xs font-bold text-ink-700 transition hover:bg-parchment-200"
                  >
                    Stay on Starting Story
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void triggerHaptic("medium");
                      onOpenEventStory(selectedEvent);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-terracotta-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-terracotta-600 sm:text-sm"
                  >
                    Open Full Story
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
