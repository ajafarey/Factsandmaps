"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlasRaw from "world-atlas/countries-110m.json";
import { motion } from "framer-motion";
import { Crosshair, Globe2, Minus, Plus, RotateCcw } from "lucide-react";
import { REGION_VIEWPORTS } from "@/lib/geo";
import { TIERS } from "@/lib/tiers";
import type { HistoricalTerritoryOverlay } from "@/lib/timeline-data";
import type { MeanwhileEvent, PassportStamp } from "@/types/game";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 500;

const CONTINENT_LABELS: Array<{ name: string; lng: number; lat: number }> = [
  { name: "NORTH AMERICA", lng: -101, lat: 46 },
  { name: "SOUTH AMERICA", lng: -60, lat: -15 },
  { name: "EUROPE", lng: 16, lat: 51 },
  { name: "AFRICA", lng: 21, lat: 4 },
  { name: "ASIA", lng: 88, lat: 46 },
  { name: "AUSTRALIA", lng: 134, lat: -25 },
];

export interface MapCoordinate {
  latitude: number;
  longitude: number;
}

export interface StoryMapFocus {
  latitude: number;
  longitude: number;
  label: string;
  region: string;
  /** When false, renders only a broad region halo centered on the region (zero Pin Drop spoilers) */
  revealExactPin: boolean;
}

export interface TimelineMapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  yearLabel: string;
  discovered: boolean;
}

interface WorldMapCanvasProps {
  mode: "guess" | "passport" | "story" | "meanwhile" | "timeline";
  showContinentLabels?: boolean;
  interactive?: boolean;
  guessPin?: MapCoordinate | null;
  targetPin?: (MapCoordinate & { label: string }) | null;
  revealed?: boolean;
  onSelectCoordinate?: (coord: MapCoordinate) => void;
  passportStamps?: PassportStamp[];
  selectedStampId?: string | null;
  onSelectStamp?: (stamp: PassportStamp) => void;
  storyFocus?: StoryMapFocus | null;
  onExploreCountry?: (countryName: string) => void;
  // Meanwhile mode props
  meanwhileAnchor?: (MapCoordinate & { label: string }) | null;
  meanwhileEvents?: MeanwhileEvent[];
  selectedMeanwhileId?: string | null;
  onSelectMeanwhileEvent?: (event: MeanwhileEvent) => void;
  // Timeline mode props
  timelineMarkers?: TimelineMapMarker[];
  selectedTimelineId?: string | null;
  onSelectTimelineMarker?: (id: string) => void;
  historicalTerritories?: HistoricalTerritoryOverlay[];
  showHistoricalTerritories?: boolean;
  selectedCountry?: string | null;
  onSelectCountry?: (countryName: string | null) => void;
}

export function WorldMapCanvas({
  mode,
  showContinentLabels = false,
  interactive = true,
  guessPin = null,
  targetPin = null,
  revealed = false,
  onSelectCoordinate,
  passportStamps = [],
  selectedStampId = null,
  onSelectStamp,
  storyFocus = null,
  onExploreCountry,
  meanwhileAnchor = null,
  meanwhileEvents = [],
  selectedMeanwhileId = null,
  onSelectMeanwhileEvent,
  timelineMarkers = [],
  selectedTimelineId = null,
  onSelectTimelineMarker,
  historicalTerritories = [],
  showHistoricalTerritories = true,
  selectedCountry = null,
  onSelectCountry,
}: WorldMapCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [exploredCountry, setExploredCountry] = useState<string | null>(null);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(
    null
  );
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });

  const { countries, projection, pathGenerator, graticulePath } = useMemo(() => {
    const topology = worldAtlasRaw as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const geoCountries = feature(topology, topology.objects.countries);

    const proj = geoNaturalEarth1()
      .scale(178)
      .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 14]);

    const generator = geoPath(proj);
    const graticule = generator(geoGraticule10()) ?? "";

    return {
      countries: geoCountries.features,
      projection: proj,
      pathGenerator: generator,
      graticulePath: graticule,
    };
  }, []);

  const clampPan = useCallback((x: number, y: number, z: number) => {
    const maxX = ((z - 1) * MAP_WIDTH) / 2;
    const maxY = ((z - 1) * MAP_HEIGHT) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const handleZoom = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.max(1, Math.min(5, Number((prev + delta).toFixed(2))));
        setPan((p) => clampPan(p.x, p.y, next));
        return next;
      });
    },
    [clampPan]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const storyRegionViewport = useMemo(() => {
    if (!storyFocus) return null;
    // Use South Pacific framing for western-hemisphere Oceania (e.g., French Polynesia)
    if (storyFocus.region === "Oceania" && storyFocus.longitude < -100) {
      return {
        region: "Oceania",
        centerLng: -150,
        centerLat: -14,
        focusZoom: 2.0,
        haloRadius: 96,
      };
    }
    return REGION_VIEWPORTS[storyFocus.region] ?? REGION_VIEWPORTS.Global;
  }, [storyFocus]);

  const focusStoryArea = useCallback(() => {
    if (!storyFocus || !storyRegionViewport) return;
    const targetLngLat: [number, number] = storyFocus.revealExactPin
      ? [storyFocus.longitude, storyFocus.latitude]
      : [storyRegionViewport.centerLng, storyRegionViewport.centerLat];
    const pt = projection(targetLngLat);
    if (!pt) return;

    const targetZoom = storyFocus.revealExactPin
      ? 3.1
      : storyRegionViewport.focusZoom;
    const cx = MAP_WIDTH / 2;
    const cy = MAP_HEIGHT / 2;
    const desiredPanX = (cx - pt[0]) * targetZoom;
    const desiredPanY = (cy - pt[1]) * targetZoom;

    setZoom(targetZoom);
    setPan(clampPan(desiredPanX, desiredPanY, targetZoom));
  }, [storyFocus, storyRegionViewport, projection, clampPan]);

  // Reset camera & explored country smoothly when switching to a different story
  useEffect(() => {
    if (mode !== "story") return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setExploredCountry(null);
  }, [mode, storyFocus?.region, storyFocus?.revealExactPin, storyFocus?.label]);

  const clientToMapCoords = (
    clientX: number,
    clientY: number
  ): MapCoordinate | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const viewX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
    const viewY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;

    const cx = MAP_WIDTH / 2;
    const cy = MAP_HEIGHT / 2;
    const baseX = (viewX - cx - pan.x) / zoom + cx;
    const baseY = (viewY - cy - pan.y) / zoom + cy;

    const inverted = projection.invert?.([baseX, baseY]);
    if (
      !inverted ||
      !Number.isFinite(inverted[0]) ||
      !Number.isFinite(inverted[1])
    ) {
      return null;
    }

    const [longitude, latitude] = inverted;
    if (latitude < -85 || latitude > 85 || longitude < -180 || longitude > 180) {
      return null;
    }

    return {
      latitude: Number(latitude.toFixed(4)),
      longitude: Number(longitude.toFixed(4)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist: Math.max(10, dist), startZoom: zoom };
      dragStateRef.current.active = false;
      return;
    }

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch zoom for touchscreens (phones & tablets)
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleRatio = dist / pinchStartRef.current.dist;
      const nextZoom = Math.max(
        1,
        Math.min(5, Number((pinchStartRef.current.startZoom * scaleRatio).toFixed(2)))
      );
      setZoom(nextZoom);
      setPan((p) => clampPan(p.x, p.y, nextZoom));
      return;
    }

    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const dxPx = e.clientX - d.startClientX;
    const dyPx = e.clientY - d.startClientY;
    if (Math.hypot(dxPx, dyPx) > 6) {
      d.moved = true;
    }

    if (d.moved && zoom > 1 && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const dxSvg = (dxPx / rect.width) * MAP_WIDTH;
      const dySvg = (dyPx / rect.height) * MAP_HEIGHT;
      setPan(clampPan(d.startPanX + dxSvg, d.startPanY + dySvg, zoom));
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    dragStateRef.current.active = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (
      !d.moved &&
      mode === "guess" &&
      interactive &&
      !revealed &&
      onSelectCoordinate
    ) {
      const coords = clientToMapCoords(e.clientX, e.clientY);
      if (coords) {
        onSelectCoordinate(coords);
      }
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      handleZoom(0.65);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      handleZoom(-0.65);
    } else if (e.key === "0") {
      e.preventDefault();
      resetView();
    } else if (zoom > 1 && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const step = 48;
      const dx = e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0;
      const dy = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
      setPan((p) => clampPan(p.x + dx, p.y + dy, zoom));
    }
  };

  // Compute projected positions
  const guessPoint = useMemo(() => {
    if (!guessPin) return null;
    return projection([guessPin.longitude, guessPin.latitude]);
  }, [guessPin, projection]);

  const targetPoint = useMemo(() => {
    if (!targetPin) return null;
    return projection([targetPin.longitude, targetPin.latitude]);
  }, [targetPin, projection]);

  const storyRegionPoint = useMemo(() => {
    if (mode !== "story" || !storyFocus || !storyRegionViewport) return null;
    return projection([
      storyRegionViewport.centerLng,
      storyRegionViewport.centerLat,
    ]);
  }, [mode, storyFocus, storyRegionViewport, projection]);

  const storyExactPoint = useMemo(() => {
    if (mode !== "story" || !storyFocus || !storyFocus.revealExactPin) {
      return null;
    }
    return projection([storyFocus.longitude, storyFocus.latitude]);
  }, [mode, storyFocus, projection]);

  // Great-circle geodesic path segments between guessPin and targetPin
  const geodesicPaths = useMemo(() => {
    if (!revealed || !guessPin || !targetPin) return [];
    const interp = geoInterpolate(
      [guessPin.longitude, guessPin.latitude],
      [targetPin.longitude, targetPin.latitude]
    );
    const steps = 64;
    const segments: string[] = [];
    let currentPts: Array<[number, number]> = [];

    for (let i = 0; i <= steps; i++) {
      const lngLat = interp(i / steps);
      const projected = projection(lngLat);
      if (!projected) continue;

      if (currentPts.length > 0) {
        const prev = currentPts[currentPts.length - 1];
        if (Math.abs(projected[0] - prev[0]) > 350) {
          if (currentPts.length > 1) {
            segments.push(
              currentPts
                .map(
                  ([x, y], idx) =>
                    `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
                )
                .join(" ")
            );
          }
          currentPts = [projected];
          continue;
        }
      }
      currentPts.push(projected);
    }

    if (currentPts.length > 1) {
      segments.push(
        currentPts
          .map(
            ([x, y], idx) =>
              `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`
          )
          .join(" ")
      );
    }
    return segments;
  }, [revealed, guessPin, targetPin, projection]);

  // Geodesic arcs for Meanwhile connected events (only drawn when relationship_type === "connected")
  const meanwhileConnectionArcs = useMemo(() => {
    if (mode !== "meanwhile" || !meanwhileAnchor) return [];
    const results: Array<{ id: string; paths: string[]; isSelected: boolean }> =
      [];
    for (const ev of meanwhileEvents) {
      if (ev.relationship_type !== "connected") continue;
      const interp = geoInterpolate(
        [meanwhileAnchor.longitude, meanwhileAnchor.latitude],
        [ev.longitude, ev.latitude]
      );
      const segments: string[] = [];
      let pts: Array<[number, number]> = [];
      for (let i = 0; i <= 48; i++) {
        const projected = projection(interp(i / 48));
        if (!projected) continue;
        if (pts.length > 0 && Math.abs(projected[0] - pts[pts.length - 1][0]) > 350) {
          if (pts.length > 1) {
            segments.push(
              pts
                .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
                .join(" ")
            );
          }
          pts = [projected];
          continue;
        }
        pts.push(projected);
      }
      if (pts.length > 1) {
        segments.push(
          pts
            .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
            .join(" ")
        );
      }
      results.push({
        id: ev.id,
        paths: segments,
        isSelected: ev.id === selectedMeanwhileId,
      });
    }
    return results;
  }, [mode, meanwhileAnchor, meanwhileEvents, selectedMeanwhileId, projection]);

  const cx = MAP_WIDTH / 2;
  const cy = MAP_HEIGHT / 2;
  const transformAttr = `translate(${cx + pan.x}, ${cy + pan.y}) scale(${zoom}) translate(${-cx}, ${-cy})`;
  const invScale = 1 / zoom;

  const ariaLabel =
    mode === "passport"
      ? "Facts&Maps Passport Interactive World Map"
      : mode === "meanwhile"
        ? "Meanwhile, Around the World interactive map with clickable historical event markers"
        : mode === "timeline"
          ? "Facts&Maps Interactive History Timeline World Map"
          : mode === "story"
            ? storyFocus?.revealExactPin
              ? `Interactive story map centered on ${storyFocus.label}. Use plus and minus keys to zoom and arrow keys to pan.`
              : `Interactive story map highlighting the ${storyFocus?.region ?? "world"} region. Use plus and minus keys to zoom and arrow keys to pan.`
            : "Pin Drop Interactive World Map — tap to drop your pin";

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-parchment-300 bg-[#D7EAEF] shadow-inner select-none">
      <svg
        ref={svgRef}
        tabIndex={0}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className={`block h-auto w-full touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-atlas-600 ${
          mode === "guess" && interactive && !revealed
            ? "cursor-crosshair"
            : zoom > 1
              ? "cursor-grab active:cursor-grabbing"
              : "cursor-default"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => {
          if (mode === "story" || mode === "passport") {
            handleZoom(zoom >= 3.5 ? -(zoom - 1) : 1.1);
          }
        }}
        onKeyDown={onKeyDown}
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <radialGradient id="oceanGlow" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#E4F2F5" />
            <stop offset="100%" stopColor="#C8E1E8" />
          </radialGradient>
        </defs>

        <rect
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          fill="url(#oceanGlow)"
          onClick={() => {
            if (mode === "story") setExploredCountry(null);
            if (mode === "timeline") onSelectCountry?.(null);
          }}
        />

        <g transform={transformAttr}>
          {/* Subtle graticule lines */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#9FC4CE"
            strokeWidth={0.55 * invScale}
            strokeOpacity={0.55}
          />

          {/* Land masses */}
          {countries.map((country, idx) => {
            const d = pathGenerator(country);
            if (!d) return null;
            const countryName =
              typeof country.properties?.name === "string"
                ? country.properties.name
                : null;
            const isExplored =
              (mode === "story" &&
                countryName !== null &&
                exploredCountry === countryName) ||
              (mode === "timeline" &&
                countryName !== null &&
                (selectedCountry === countryName || exploredCountry === countryName));

            return (
              <path
                key={String(country.id ?? idx)}
                d={d}
                fill={
                  mode === "timeline" && selectedCountry === countryName
                    ? "#DFC69B"
                    : isExplored
                      ? "#E6D4B3"
                      : "#F4ECDC"
                }
                stroke={
                  mode === "timeline" && selectedCountry === countryName
                    ? "#8C652D"
                    : isExplored
                      ? "#9E845A"
                      : "#C9BA9C"
                }
                strokeWidth={(isExplored ? 1.15 : 0.75) * invScale}
                className={`transition-colors duration-150 hover:fill-[#EFE3CA] ${
                  mode === "timeline" ? "cursor-pointer" : ""
                }`}
                onMouseEnter={() => {
                  if ((mode === "story" || mode === "timeline") && countryName) {
                    setExploredCountry(countryName);
                  }
                }}
                onMouseLeave={() => {
                  if (
                    (mode === "story" || mode === "timeline") &&
                    countryName === exploredCountry
                  ) {
                    setExploredCountry(null);
                  }
                }}
                onClick={(e) => {
                  if (mode === "story" && countryName) {
                    e.stopPropagation();
                    setExploredCountry((prev) =>
                      prev === countryName ? null : countryName
                    );
                    onExploreCountry?.(countryName);
                  } else if (mode === "timeline" && countryName) {
                    e.stopPropagation();
                    onSelectCountry?.(
                      selectedCountry === countryName ? null : countryName
                    );
                    onExploreCountry?.(countryName);
                  }
                }}
              />
            );
          })}

          {/* Friendly continent labels (Tier 1 Little Explorer & Passport) */}
          {showContinentLabels &&
            CONTINENT_LABELS.map((c) => {
              const pt = projection([c.lng, c.lat]);
              if (!pt) return null;
              return (
                <text
                  key={c.name}
                  x={pt[0]}
                  y={pt[1]}
                  textAnchor="middle"
                  fill="#6E6150"
                  fillOpacity={0.8}
                  fontSize={10.5 * invScale}
                  fontWeight={700}
                  letterSpacing={1.4 * invScale}
                  className="pointer-events-none select-none font-sans"
                >
                  {c.name}
                </text>
              );
            })}

          {/* STORY MODE — Broad Regional Zone (before Pin Drop attempt: ZERO exact coordinates leaked!) */}
          {mode === "story" &&
            storyFocus &&
            !storyFocus.revealExactPin &&
            storyRegionPoint &&
            storyRegionViewport && (
              <g
                transform={`translate(${storyRegionPoint[0]}, ${storyRegionPoint[1]})`}
                className="pointer-events-none"
              >
                <motion.circle
                  cx={0}
                  cy={0}
                  r={storyRegionViewport.haloRadius}
                  fill="#1B5B5A"
                  fillOpacity={0.14}
                  stroke="#1B5B5A"
                  strokeWidth={2 * invScale}
                  strokeDasharray={`${6 * invScale} ${5 * invScale}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
                <g transform={`scale(${invScale})`}>
                  <rect
                    x={-Math.max(58, (storyFocus.region.length + 7) * 3.7 + 12)}
                    y={-12}
                    width={Math.max(
                      116,
                      (storyFocus.region.length + 7) * 7.4 + 24
                    )}
                    height={24}
                    rx={12}
                    fill="#1B5B5A"
                    fillOpacity={0.92}
                  />
                  <text
                    x={0}
                    y={3.5}
                    textAnchor="middle"
                    fill="#FAF5EB"
                    fontSize={10.5}
                    fontWeight={700}
                    className="font-sans"
                  >
                    {storyFocus.region} Region
                  </text>
                </g>
              </g>
            )}

          {/* STORY MODE — Exact Historical Pin (after Pin Drop attempt or when no Pin Drop applies) */}
          {mode === "story" &&
            storyFocus &&
            storyFocus.revealExactPin &&
            storyExactPoint && (
              <g
                transform={`translate(${storyExactPoint[0]}, ${storyExactPoint[1]}) scale(${invScale})`}
                className="pointer-events-none"
              >
                <motion.circle
                  cx={0}
                  cy={0}
                  r={18}
                  fill="#D95D39"
                  fillOpacity={0.22}
                  initial={{ scale: 0.4, opacity: 0.8 }}
                  animate={{ scale: [0.8, 1.3, 1], opacity: [0.5, 0.2, 0.25] }}
                  transition={{ duration: 0.85 }}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={7.5}
                  fill="#D95D39"
                  stroke="#FFFFFF"
                  strokeWidth={2.4}
                />
                <circle cx={0} cy={0} r={2.6} fill="#FAF5EB" />
                <g transform="translate(0, -18)">
                  <rect
                    x={-Math.max(58, storyFocus.label.length * 3.8 + 14)}
                    y={-18}
                    width={Math.max(116, storyFocus.label.length * 7.6 + 28)}
                    height={22}
                    rx={11}
                    fill="#1B1917"
                    fillOpacity={0.92}
                  />
                  <text
                    x={0}
                    y={-3.5}
                    textAnchor="middle"
                    fill="#FAF5EB"
                    fontSize={10.5}
                    fontWeight={600}
                    className="font-sans"
                  >
                    {storyFocus.label}
                  </text>
                </g>
              </g>
            )}

          {/* Animated great-circle geodesic arc on reveal */}
          {revealed &&
            geodesicPaths.map((d, i) => (
              <motion.path
                key={`arc-${i}`}
                d={d}
                fill="none"
                stroke="#D95D39"
                strokeWidth={2.75 * invScale}
                strokeLinecap="round"
                strokeDasharray={`${6 * invScale} ${4 * invScale}`}
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, ease: "easeOut" }}
              />
            ))}

          {/* Player Guess Pin */}
          {mode === "guess" && guessPoint && (
            <g
              transform={`translate(${guessPoint[0]}, ${guessPoint[1]}) scale(${invScale})`}
            >
              <motion.g
                initial={{ y: -20, scale: 0.5, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 20 }}
              >
                <ellipse
                  cx={0}
                  cy={2}
                  rx={6}
                  ry={2.6}
                  fill="#1B1917"
                  fillOpacity={0.25}
                />
                <path
                  d="M0,0 C-7,-10 -10,-15 -10,-20 A10,10 0 1,1 10,-20 C10,-15 7,-10 0,0 Z"
                  fill="#D95D39"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <circle cx={0} cy={-20} r={3.6} fill="#FFFFFF" />
              </motion.g>
            </g>
          )}

          {/* True Historical Location Pin (after lock-in) */}
          {mode === "guess" && revealed && targetPoint && targetPin && (
            <g
              transform={`translate(${targetPoint[0]}, ${targetPoint[1]}) scale(${invScale})`}
            >
              <motion.circle
                cx={0}
                cy={0}
                r={18}
                fill="#1B5B5A"
                fillOpacity={0.2}
                initial={{ scale: 0.2, opacity: 0.8 }}
                animate={{ scale: [0.6, 1.35, 1], opacity: [0.6, 0.2, 0.25] }}
                transition={{ duration: 0.9 }}
              />
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: 0.25,
                  type: "spring",
                  stiffness: 360,
                  damping: 18,
                }}
              >
                <circle
                  cx={0}
                  cy={0}
                  r={7.5}
                  fill="#1B5B5A"
                  stroke="#FFFFFF"
                  strokeWidth={2.4}
                />
                <circle cx={0} cy={0} r={2.8} fill="#F4D35E" />
                <g transform="translate(0, -18)">
                  <rect
                    x={-Math.max(58, targetPin.label.length * 3.8 + 14)}
                    y={-18}
                    width={Math.max(116, targetPin.label.length * 7.6 + 28)}
                    height={22}
                    rx={11}
                    fill="#1B1917"
                    fillOpacity={0.9}
                  />
                  <text
                    x={0}
                    y={-3.5}
                    textAnchor="middle"
                    fill="#FAF5EB"
                    fontSize={10.5}
                    fontWeight={600}
                    className="font-sans"
                  >
                    {targetPin.label}
                  </text>
                </g>
              </motion.g>
            </g>
          )}

          {/* TIMELINE MODE — Historical Territory Overlays (distinct from today's country borders) */}
          {mode === "timeline" &&
            showHistoricalTerritories &&
            historicalTerritories.map((territory) => {
              const pt = projection([territory.centerLng, territory.centerLat]);
              if (!pt) return null;
              return (
                <g
                  key={territory.id}
                  transform={`translate(${pt[0]}, ${pt[1]})`}
                  className="pointer-events-none"
                >
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={territory.rx}
                    ry={territory.ry}
                    fill={territory.color}
                    fillOpacity={0.14}
                    stroke={territory.color}
                    strokeWidth={1.6 * invScale}
                    strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                  />
                  <text
                    x={0}
                    y={3 * invScale}
                    textAnchor="middle"
                    fill={territory.color}
                    fontSize={9.5 * invScale}
                    fontWeight={700}
                    fontStyle="italic"
                    className="select-none font-serif"
                  >
                    {territory.name}
                  </text>
                </g>
              );
            })}

          {/* MEANWHILE MODE — Geodesic Connection Arcs (only for historically connected events) */}
          {mode === "meanwhile" &&
            meanwhileConnectionArcs.map((arc) =>
              arc.paths.map((d, idx) => (
                <motion.path
                  key={`${arc.id}-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#1B5B5A"
                  strokeWidth={(arc.isSelected ? 2.8 : 1.7) * invScale}
                  strokeOpacity={arc.isSelected ? 0.95 : 0.55}
                  strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.65 }}
                />
              ))
            )}

          {/* MEANWHILE MODE — Starting Story Anchor Pin */}
          {mode === "meanwhile" &&
            meanwhileAnchor &&
            (() => {
              const pt = projection([
                meanwhileAnchor.longitude,
                meanwhileAnchor.latitude,
              ]);
              if (!pt) return null;
              return (
                <g
                  transform={`translate(${pt[0]}, ${pt[1]}) scale(${invScale})`}
                  className="pointer-events-none"
                >
                  <circle cx={0} cy={0} r={14} fill="#D95D39" fillOpacity={0.22} />
                  <circle
                    cx={0}
                    cy={0}
                    r={7.5}
                    fill="#D95D39"
                    stroke="#FFFFFF"
                    strokeWidth={2.4}
                  />
                  <circle cx={0} cy={0} r={2.6} fill="#FAF5EB" />
                </g>
              );
            })()}

          {/* MEANWHILE MODE — Clickable Contemporaneous World Markers */}
          {mode === "meanwhile" &&
            meanwhileEvents.map((ev) => {
              const pt = projection([ev.longitude, ev.latitude]);
              if (!pt) return null;
              const isSelected = ev.id === selectedMeanwhileId;
              const fill =
                ev.relationship_type === "connected" ? "#1B5B5A" : "#C8962E";
              return (
                <g
                  key={ev.id}
                  transform={`translate(${pt[0]}, ${pt[1]}) scale(${invScale})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMeanwhileEvent?.(ev);
                  }}
                >
                  {isSelected && (
                    <circle cx={0} cy={0} r={15} fill={fill} fillOpacity={0.28} />
                  )}
                  <circle
                    cx={0}
                    cy={0}
                    r={isSelected ? 8.5 : 6.8}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={2.2}
                  />
                  <circle cx={0} cy={0} r={2.3} fill="#FAF5EB" />
                </g>
              );
            })}

          {/* TIMELINE MODE — Clickable Period Event Markers (Discovered vs Undiscovered) */}
          {mode === "timeline" &&
            timelineMarkers.map((m) => {
              const pt = projection([m.longitude, m.latitude]);
              if (!pt) return null;
              const isSelected = m.id === selectedTimelineId;
              const fill = m.discovered ? "#059669" : "#D95D39";
              return (
                <g
                  key={m.id}
                  transform={`translate(${pt[0]}, ${pt[1]}) scale(${invScale})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTimelineMarker?.(m.id);
                  }}
                >
                  {isSelected && (
                    <circle cx={0} cy={0} r={15} fill={fill} fillOpacity={0.28} />
                  )}
                  <circle
                    cx={0}
                    cy={0}
                    r={isSelected ? 8.5 : 6.5}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={2.2}
                  />
                  <circle cx={0} cy={0} r={2.2} fill="#FAF5EB" />
                </g>
              );
            })}

          {/* Passport Mode Pins */}
          {mode === "passport" &&
            passportStamps.map((stamp) => {
              const pt = projection([stamp.longitude, stamp.latitude]);
              if (!pt) return null;
              const isSelected = stamp.id === selectedStampId;
              const tierColor = TIERS[stamp.tier]?.accentHex ?? "#1B5B5A";
              return (
                <g
                  key={stamp.id}
                  transform={`translate(${pt[0]}, ${pt[1]}) scale(${invScale})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectStamp?.(stamp);
                  }}
                >
                  {isSelected && (
                    <circle
                      cx={0}
                      cy={0}
                      r={14}
                      fill={tierColor}
                      fillOpacity={0.28}
                    />
                  )}
                  <circle
                    cx={0}
                    cy={0}
                    r={isSelected ? 8 : 6.2}
                    fill={tierColor}
                    stroke="#FFFFFF"
                    strokeWidth={2.2}
                  />
                  <circle cx={0} cy={0} r={2.2} fill="#FAF5EB" />
                </g>
              );
            })}
        </g>
      </svg>

      {/* Top-left floating status / country explorer pill */}
      {mode === "guess" && !revealed && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-parchment-300/80 bg-parchment-50/90 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm backdrop-blur">
          {guessPin
            ? "Pin placed! Tap anywhere to adjust, or Lock In Pin"
            : "Tap anywhere on the map to drop your pin"}
        </div>
      )}

      {mode === "story" && (
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {exploredCountry ? (
            <span className="rounded-full border border-ink-900/15 bg-ink-900/90 px-3 py-1 text-xs font-semibold text-parchment-50 shadow-sm backdrop-blur">
              Exploring: {exploredCountry}
            </span>
          ) : (
            <span className="rounded-full border border-parchment-300/80 bg-parchment-50/90 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm backdrop-blur">
              Tap or hover countries to explore • Pinch or zoom to inspect
            </span>
          )}
        </div>
      )}

      {mode === "timeline" && (
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {selectedCountry ? (
            <span className="rounded-full border border-ink-900/15 bg-ink-900/90 px-3 py-1 text-xs font-semibold text-parchment-50 shadow-sm backdrop-blur">
              Country Filter: {selectedCountry}
            </span>
          ) : exploredCountry ? (
            <span className="rounded-full border border-ink-900/15 bg-ink-900/85 px-3 py-1 text-xs font-semibold text-parchment-50 shadow-sm backdrop-blur">
              Tap to explore: {exploredCountry}
            </span>
          ) : (
            <span className="rounded-full border border-parchment-300/80 bg-parchment-50/90 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm backdrop-blur">
              Click any pin for an event • Click any country to filter its history
            </span>
          )}
        </div>
      )}

      {/* Bottom-right map controls (Focus + World View + Zoom) */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-parchment-300/90 bg-parchment-50/95 p-1 shadow-sm backdrop-blur">
        {mode === "story" && storyFocus && (
          <>
            <button
              type="button"
              onClick={focusStoryArea}
              aria-label={
                storyFocus.revealExactPin
                  ? `Zoom to ${storyFocus.label}`
                  : `Zoom to ${storyFocus.region} region`
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-atlas-800 transition hover:bg-atlas-100"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {storyFocus.revealExactPin ? "Focus Pin" : "Focus Region"}
              </span>
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={resetView}
                aria-label="Reset to World View"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-ink-700 transition hover:bg-parchment-200"
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">World</span>
              </button>
            )}
            <div className="mx-0.5 h-5 w-px bg-parchment-300" />
          </>
        )}

        <button
          type="button"
          onClick={() => handleZoom(0.65)}
          aria-label="Zoom in map"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-700 transition hover:bg-parchment-200"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-0.65)}
          aria-label="Zoom out map"
          disabled={zoom <= 1}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-700 transition hover:bg-parchment-200 disabled:opacity-35"
        >
          <Minus className="h-4 w-4" />
        </button>
        {zoom > 1 && mode !== "story" && (
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset map view"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-700 transition hover:bg-parchment-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
