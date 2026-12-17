import turfDistance from "@turf/distance";
import { point } from "@turf/helpers";
import { TIERS } from "@/lib/tiers";
import type { TierId } from "@/types/game";

export interface PinDropResult {
  distanceKm: number;
  distanceMiles: number;
  bonusPoints: number;
  rating: string;
  tierCalibrationNote: string;
}

/**
 * Computes exact Haversine distance via @turf/distance and scores up to +500 bonus points
 * calibrated to the player's difficulty tier.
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
  let bonusPoints = 0;

  if (rawKm <= cfg.perfectRadiusKm) {
    bonusPoints = 500;
  } else if (rawKm < cfg.maxScoringRadiusKm) {
    const ratio =
      (rawKm - cfg.perfectRadiusKm) /
      (cfg.maxScoringRadiusKm - cfg.perfectRadiusKm);
    bonusPoints = Math.max(25, Math.round(500 * Math.pow(1 - ratio, 1.55)));
  } else {
    bonusPoints = 25;
  }

  let rating = "Keep Exploring!";
  if (bonusPoints >= 485) rating = "Bullseye!";
  else if (bonusPoints >= 400) rating = "Dead On!";
  else if (bonusPoints >= 280) rating = "Close Call!";
  else if (bonusPoints >= 140) rating = "Good Instinct!";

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
