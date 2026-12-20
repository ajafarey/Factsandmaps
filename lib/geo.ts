import turfDistance from "@turf/distance";
import { point } from "@turf/helpers";
import { TIERS, inferWorldRegion } from "@/lib/tiers";
import type { StoryCard, TierId } from "@/types/game";

export interface RegionViewport {
  region: string;
  centerLng: number;
  centerLat: number;
  focusZoom: number;
  /** Broad visual halo radius in base 960x500 map units (never centered on exact pin!) */
  haloRadius: number;
}

export const REGION_VIEWPORTS: Record<string, RegionViewport> = {
  "North America": {
    region: "North America",
    centerLng: -100,
    centerLat: 42,
    focusZoom: 2.0,
    haloRadius: 92,
  },
  "South America": {
    region: "South America",
    centerLng: -60,
    centerLat: -16,
    focusZoom: 2.2,
    haloRadius: 82,
  },
  Europe: {
    region: "Europe",
    centerLng: 14,
    centerLat: 50,
    focusZoom: 2.6,
    haloRadius: 68,
  },
  Africa: {
    region: "Africa",
    centerLng: 20,
    centerLat: 3,
    focusZoom: 2.1,
    haloRadius: 90,
  },
  "Middle East": {
    region: "Middle East",
    centerLng: 42,
    centerLat: 28,
    focusZoom: 2.6,
    haloRadius: 66,
  },
  Asia: {
    region: "Asia",
    centerLng: 92,
    centerLat: 34,
    focusZoom: 2.0,
    haloRadius: 96,
  },
  Oceania: {
    region: "Oceania",
    centerLng: 140,
    centerLat: -22,
    focusZoom: 2.1,
    haloRadius: 96,
  },
  Global: {
    region: "Global",
    centerLng: 10,
    centerLat: 20,
    focusZoom: 1.4,
    haloRadius: 110,
  },
};

export interface StoryLocationMeta {
  location_name: string;
  latitude: number;
  longitude: number;
  region: string;
  hasPinDropChallenge: boolean;
  hint: string;
}

/**
 * Extracts a story's geographic location from its quiz metadata without requiring
 * any schema migration for previously saved stories in localStorage.
 */
export function getStoryLocation(story: StoryCard): StoryLocationMeta | null {
  const questions = Array.isArray(story.quiz_questions)
    ? story.quiz_questions
    : [];

  const pinEligible = questions.find((q) => {
    const p = q.location_pin;
    return (
      p?.eligible &&
      Number.isFinite(p.latitude) &&
      Number.isFinite(p.longitude) &&
      !(p.latitude === 0 && p.longitude === 0 && p.location_name === "Unknown Location")
    );
  });

  const anyGeo =
    pinEligible ??
    questions.find((q) => {
      const p = q.location_pin;
      return (
        p &&
        Number.isFinite(p.latitude) &&
        Number.isFinite(p.longitude) &&
        p.location_name &&
        p.location_name !== "Unknown Location"
      );
    });

  if (!anyGeo?.location_pin) return null;

  const { location_name, latitude, longitude, eligible, hint } =
    anyGeo.location_pin;

  return {
    location_name,
    latitude,
    longitude,
    region: inferWorldRegion(latitude, longitude),
    hasPinDropChallenge: Boolean(eligible),
    hint: hint || "",
  };
}

export interface PinDropResult {
  distanceKm: number;
  distanceMiles: number;
  bonusPoints: number;
  rating: string;
  tierCalibrationNote: string;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  return turfDistance(point([lng1, lat1]), point([lng2, lat2]), {
    units: "kilometers",
  });
}

/**
 * Computes exact Haversine distance via @turf/distance and scores 10–50 Recall XP
 * based on accuracy calibrated to the player's difficulty tier.
 */
export function evaluatePinDrop(
  guessLat: number,
  guessLng: number,
  trueLat: number,
  trueLng: number,
  tier: TierId
): PinDropResult {
  const from = point([guessLng, guessLat]);
  const to = point([trueLng, trueLat]);
  const rawKm = turfDistance(from, to, { units: "kilometers" });
  const distanceKm = Math.round(rawKm);
  const distanceMiles = Math.round(rawKm * 0.621371);

  const cfg = TIERS[tier];
  let bonusPoints = 10;

  if (rawKm <= cfg.perfectRadiusKm) {
    bonusPoints = 50;
  } else if (rawKm < cfg.maxScoringRadiusKm) {
    const ratio =
      (rawKm - cfg.perfectRadiusKm) /
      (cfg.maxScoringRadiusKm - cfg.perfectRadiusKm);
    bonusPoints = Math.max(10, Math.round(10 + 40 * Math.pow(1 - ratio, 1.45)));
  } else {
    bonusPoints = 10;
  }

  let rating = "Keep Exploring!";
  if (bonusPoints >= 48) rating = "Bullseye!";
  else if (bonusPoints >= 40) rating = "Dead On!";
  else if (bonusPoints >= 28) rating = "Close Call!";
  else if (bonusPoints >= 18) rating = "Good Instinct!";

  return {
    distanceKm,
    distanceMiles,
    bonusPoints,
    rating,
    tierCalibrationNote: cfg.mapCalibration,
  };
}

export function formatDistance(km: number, miles: number): string {
  if (km < 5) {
    return "Spot on! (< 3 mi / 5 km)";
  }
  return `${miles.toLocaleString()} mi (${km.toLocaleString()} km)`;
}
