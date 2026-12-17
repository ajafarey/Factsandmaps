"use client";

import React, { useMemo, useRef, useState } from "react";
import { geoGraticule10, geoInterpolate, geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlasRaw from "world-atlas/countries-110m.json";
import { motion } from "framer-motion";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { TIERS } from "@/lib/tiers";
import type { PassportStamp } from "@/types/game";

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

interface WorldMapCanvasProps {
  mode: "guess" | "passport";
  showContinentLabels?: boolean;
  interactive?: boolean;
  guessPin?: MapCoordinate | null;
  targetPin?: (MapCoordinate & { label: string }) | null;
  revealed?: boolean;
  onSelectCoordinate?: (coord: MapCoordinate) => void;
  passportStamps?: PassportStamp[];
  selectedStampId?: string | null;
  onSelectStamp?: (stamp: PassportStamp) => void;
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
}: WorldMapCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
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
      countries: GeometryCollection;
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

  const clampPan = (x: number, y: number, z: number) => {
    const maxX = ((z - 1) * MAP_WIDTH) / 2;
    const maxY = ((z - 1) * MAP_HEIGHT) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const handleZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(5, Number((prev + delta).toFixed(2))));
      setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const clientToMapCoords = (clientX: number, clientY: number): MapCoordinate | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    // Convert client pixels to viewBox coordinates (0..MAP_WIDTH, 0..MAP_HEIGHT)
    const viewX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
    const viewY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;

    // Reverse the centered pan + zoom transform:
    // screen = (base - center) * zoom + center + pan
    const cx = MAP_WIDTH / 2;
    const cy = MAP_HEIGHT / 2;
    const baseX = (viewX - cx - pan.x) / zoom + cx;
    const baseY = (viewY - cy - pan.y) / zoom + cy;

    const inverted = projection.invert?.([baseX, baseY]);
    if (!inverted || !Number.isFinite(inverted[0]) || !Number.isFinite(inverted[1])) {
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
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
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
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    dragStateRef.current.active = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (!d.moved && mode === "guess" && interactive && !revealed && onSelectCoordinate) {
      const coords = clientToMapCoords(e.clientX, e.clientY);
      if (coords) {
        onSelectCoordinate(coords);
      }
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
        // Break path cleanly if crossing the antimeridian
        if (Math.abs(projected[0] - prev[0]) > 350) {
          if (currentPts.length > 1) {
            segments.push(
              currentPts
                .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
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
          .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
          .join(" ")
      );
    }
    return segments;
  }, [revealed, guessPin, targetPin, projection]);

  const cx = MAP_WIDTH / 2;
  const cy = MAP_HEIGHT / 2;
  const transformAttr = `translate(${cx + pan.x}, ${cy + pan.y}) scale(${zoom}) translate(${-cx}, ${-cy})`;
  const invScale = 1 / zoom;

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-parchment-300 bg-[#D7EAEF] shadow-inner select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className={`block h-auto w-full touch-none ${
          mode === "guess" && interactive && !revealed
            ? "cursor-crosshair"
            : zoom > 1
              ? "cursor-grab active:cursor-grabbing"
              : "cursor-default"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="img"
        aria-label={
          mode === "passport"
            ? "Facts&Maps Passport Interactive World Map"
            : "Pin Drop Interactive World Map — tap to drop your pin"
        }
      >
        <defs>
          <radialGradient id="oceanGlow" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#E4F2F5" />
            <stop offset="100%" stopColor="#C8E1E8" />
          </radialGradient>
        </defs>

        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#oceanGlow)" />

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
            return (
              <path
                key={String(country.id ?? idx)}
                d={d}
                fill="#F4ECDC"
                stroke="#C9BA9C"
                strokeWidth={0.75 * invScale}
                className="transition-colors duration-150 hover:fill-[#EFE3CA]"
              />
            );
          })}

          {/* Friendly continent labels for Tier 1 (Little Explorer) */}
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
            <g transform={`translate(${guessPoint[0]}, ${guessPoint[1]}) scale(${invScale})`}>
              <motion.g
                initial={{ y: -20, scale: 0.5, opacity: 0 }}
                animate={{ y: 0, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 20 }}
              >
                <ellipse cx={0} cy={2} rx={6} ry={2.6} fill="#1B1917" fillOpacity={0.25} />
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
            <g transform={`translate(${targetPoint[0]}, ${targetPoint[1]}) scale(${invScale})`}>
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
                transition={{ delay: 0.25, type: "spring", stiffness: 360, damping: 18 }}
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
                {/* Location tag pill */}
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

      {/* Map zoom controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-parchment-300/90 bg-parchment-50/95 p-1 shadow-sm backdrop-blur">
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
        {zoom > 1 && (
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

      {/* Subtle instructional pill */}
      {mode === "guess" && !revealed && (
        <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-parchment-300/80 bg-parchment-50/90 px-3 py-1 text-xs font-medium text-ink-700 shadow-sm backdrop-blur">
          {guessPin
            ? "Pin placed! Tap anywhere to adjust, or Lock In Pin"
            : "Tap anywhere on the map to drop your pin"}
        </div>
      )}
    </div>
  );
}
