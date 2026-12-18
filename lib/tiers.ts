import type { PlayerProgress, TierConfig, TierId } from "@/types/game";

export const TIER_ORDER: TierId[] = [
  "kindergarten",
  "explorer",
  "curious",
  "deep_diver",
];

export const TIERS: Record<TierId, TierConfig> = {
  kindergarten: {
    id: "kindergarten",
    number: 1,
    name: "Little Explorer",
    shortName: "Little Explorer",
    ageRange: "Ages 5–7",
    tagline: "Big wonders, friendly comparisons & giant maps",
    tone: "Playful, wonder-filled, concrete storytelling using relatable everyday comparisons (like school buses and giraffes).",
    focus: "Iconic landmarks, animals in history, everyday life in the past, and simple inventions.",
    mapCalibration: "Continent & major country zones",
    showContinentLabels: true,
    showRegionHints: true,
    perfectRadiusKm: 850,
    maxScoringRadiusKm: 5500,
    badgeBg: "bg-amber-100 border-amber-300",
    badgeText: "text-amber-900",
    accentHex: "#D97706",
  },
  explorer: {
    id: "explorer",
    number: 2,
    name: "Young Adventurer",
    shortName: "Adventurer",
    ageRange: "Ages 8–12",
    tagline: "Clever engineering, daring voyages & ancient mysteries",
    tone: "Energetic, vivid, action-oriented, highlighting cool discoveries and surprising twists.",
    focus: "Famous explorers, clever engineering tricks, ancient mysteries, and turning-point inventions.",
    mapCalibration: "Country & major region precision",
    showContinentLabels: false,
    showRegionHints: true,
    perfectRadiusKm: 450,
    maxScoringRadiusKm: 3800,
    badgeBg: "bg-emerald-100 border-emerald-300",
    badgeText: "text-emerald-900",
    accentHex: "#059669",
  },
  curious: {
    id: "curious",
    number: 3,
    name: "Everyday Curious",
    shortName: "Curious",
    ageRange: "Teens & Adults",
    tagline: "Witty human drama, weird mishaps & overlooked heroes",
    tone: "Engaging, conversational, witty, and accessible—like a favorite history podcast or documentary.",
    focus: "Fascinating human drama, bizarre historical mishaps, overlooked heroes, and cultural turning points.",
    mapCalibration: "City & regional precision",
    showContinentLabels: false,
    showRegionHints: false,
    perfectRadiusKm: 180,
    maxScoringRadiusKm: 2600,
    badgeBg: "bg-orange-100 border-orange-300",
    badgeText: "text-orange-900",
    accentHex: "#D95D39",
  },
  deep_diver: {
    id: "deep_diver",
    number: 4,
    name: "Deep Diver",
    shortName: "Deep Diver",
    ageRange: "History Buffs",
    tagline: "Systemic ripples, primary sources & hidden ingenuity",
    tone: "Rich, nuanced, and analytical without ever feeling dry or academic.",
    focus: "Systemic cause-and-effect, geopolitical ripples, scientific/engineering breakthroughs, and primary-source anecdotes.",
    mapCalibration: "Exact city & landmark precision",
    showContinentLabels: false,
    showRegionHints: false,
    perfectRadiusKm: 75,
    maxScoringRadiusKm: 1800,
    badgeBg: "bg-teal-100 border-teal-300",
    badgeText: "text-teal-900",
    accentHex: "#1B5B5A",
  },
};

export interface ExplorerLevel {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
}

const LEVEL_THRESHOLDS = [
  { xp: 0, title: "Curious Traveler" },
  { xp: 300, title: "Map Apprentice" },
  { xp: 800, title: "Chronicle Seeker" },
  { xp: 1500, title: "Atlas Navigator" },
  { xp: 2500, title: "Time Cartographer" },
  { xp: 4000, title: "Grand Historian" },
  { xp: 6000, title: "Keeper of Eras" },
];

export function getExplorerLevel(xp: number): ExplorerLevel {
  let idx = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].xp) idx = i;
  }
  const current = LEVEL_THRESHOLDS[idx];
  const next = LEVEL_THRESHOLDS[idx + 1];

  if (!next) {
    return {
      level: idx + 1,
      title: current.title,
      currentXp: xp,
      nextLevelXp: current.xp,
      progressPct: 100,
    };
  }

  const span = next.xp - current.xp;
  const gained = xp - current.xp;
  return {
    level: idx + 1,
    title: current.title,
    currentXp: xp,
    nextLevelXp: next.xp,
    progressPct: Math.min(100, Math.round((gained / span) * 100)),
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  check: (p: PlayerProgress) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_story",
    title: "First Footstep",
    description: "Discover your very first historical story.",
    check: (p) => p.totalStoriesRead >= 1,
  },
  {
    id: "first_pin",
    title: "Pin Dropper",
    description: "Complete your first Pin Drop geolocation bonus round.",
    check: (p) => p.pinDropAttempts >= 1,
  },
  {
    id: "bullseye",
    title: "Bullseye Cartographer",
    description: "Land a Pin Drop within 250 km of the true historical spot.",
    check: (p) => p.bestPinDropKm !== null && p.bestPinDropKm <= 250,
  },
  {
    id: "globe_trotter",
    title: "Globe Trotter",
    description: "Collect 4 or more stamps in your Facts&Maps Passport.",
    check: (p) => p.passportStamps.length >= 4,
  },
  {
    id: "quiz_ace",
    title: "Sharp Mind",
    description: "Answer 5 quiz questions correctly across your journeys.",
    check: (p) => p.totalCorrectAnswers >= 5,
  },
  {
    id: "multi_region",
    title: "Continental Hopper",
    description: "Unlock historical stamps across at least 3 world regions.",
    check: (p) => new Set(p.passportStamps.map((s) => s.region)).size >= 3,
  },
];

export function inferWorldRegion(latitude: number, longitude: number): string {
  if (latitude < -10 && longitude > 110) return "Oceania";
  // Pacific Islands (Polynesia, Hawaii, etc.) in Western Hemisphere
  if (longitude < -115 && latitude < 26 && latitude > -55) return "Oceania";
  if (longitude < -30) {
    return latitude >= 12 ? "North America" : "South America";
  }
  if (latitude >= 35 && longitude >= -15 && longitude <= 45) return "Europe";
  if (latitude < 35 && longitude >= -20 && longitude <= 52) {
    if (latitude >= 12 && longitude >= 32) return "Middle East";
    return "Africa";
  }
  if (longitude > 45 && longitude <= 180) {
    if (latitude < -5 && longitude > 110) return "Oceania";
    return "Asia";
  }
  return "Global";
}
