import type { InterestProfile, StoryCard, SubjectTag } from "@/types/game";

export const ALL_SUBJECT_TAGS: SubjectTag[] = [
  "Inventions & Engineering",
  "Science & Medicine",
  "Exploration & Voyages",
  "Empires & Politics",
  "Art & Architecture",
  "Daily Life & Culture",
  "Nature & Animals",
  "Trade & Commerce",
  "Conflict & Strategy",
  "Turning Points & Mysteries",
];

export const ALL_REGIONS = [
  "North America",
  "South America",
  "Europe",
  "Africa",
  "Middle East",
  "Asia",
  "Oceania",
] as const;

export const ALL_ERA_BUCKETS = [
  "Ancient World (Before 500 BCE)",
  "Classical Era (500 BCE – 500 CE)",
  "Medieval & Voyaging (500 – 1500)",
  "Early Modern (1500 – 1800)",
  "Industrial & Victorian (1800 – 1914)",
  "Modern Era (1914 – Present)",
] as const;

/** Related subject graph used for the 25% "related interests" recommendation bucket. */
const RELATED_SUBJECTS: Record<SubjectTag, SubjectTag[]> = {
  "Inventions & Engineering": [
    "Science & Medicine",
    "Art & Architecture",
    "Trade & Commerce",
  ],
  "Science & Medicine": [
    "Inventions & Engineering",
    "Nature & Animals",
    "Daily Life & Culture",
  ],
  "Exploration & Voyages": [
    "Trade & Commerce",
    "Empires & Politics",
    "Nature & Animals",
  ],
  "Empires & Politics": [
    "Conflict & Strategy",
    "Trade & Commerce",
    "Turning Points & Mysteries",
  ],
  "Art & Architecture": [
    "Inventions & Engineering",
    "Daily Life & Culture",
    "Empires & Politics",
  ],
  "Daily Life & Culture": [
    "Art & Architecture",
    "Trade & Commerce",
    "Turning Points & Mysteries",
  ],
  "Nature & Animals": [
    "Science & Medicine",
    "Exploration & Voyages",
    "Daily Life & Culture",
  ],
  "Trade & Commerce": [
    "Exploration & Voyages",
    "Empires & Politics",
    "Inventions & Engineering",
  ],
  "Conflict & Strategy": [
    "Empires & Politics",
    "Inventions & Engineering",
    "Turning Points & Mysteries",
  ],
  "Turning Points & Mysteries": [
    "Daily Life & Culture",
    "Empires & Politics",
    "Science & Medicine",
  ],
};

export function createEmptyInterestProfile(): InterestProfile {
  return {
    subjects: {},
    regions: {},
    eras: {},
    topics: {},
    countries: {},
    totalSignals: 0,
    lastUpdatedAt: null,
  };
}

export function parseStoryYear(eraLabel: string, explicitYear?: number): number {
  if (typeof explicitYear === "number" && Number.isFinite(explicitYear)) {
    return Math.round(explicitYear);
  }
  const lower = eraLabel.toLowerCase();
  const isBce = /\bbce\b|\bb\.c\./i.test(lower);
  const yearMatch = eraLabel.match(/(\d{1,4})/);
  if (yearMatch) {
    const num = Number(yearMatch[1]);
    if (/\bcentury\b/i.test(lower) && num <= 21) {
      const approx = (num - 1) * 100 + 50;
      return isBce ? -approx : approx;
    }
    return isBce ? -num : num;
  }
  return 1800;
}

export function classifyEraBucket(eraLabel: string, explicitYear?: number): string {
  const year = parseStoryYear(eraLabel, explicitYear);
  if (year < -500) return ALL_ERA_BUCKETS[0];
  if (year <= 500) return ALL_ERA_BUCKETS[1];
  if (year <= 1500) return ALL_ERA_BUCKETS[2];
  if (year <= 1800) return ALL_ERA_BUCKETS[3];
  if (year <= 1914) return ALL_ERA_BUCKETS[4];
  return ALL_ERA_BUCKETS[5];
}

export function inferSubjectsFromStory(story: StoryCard): SubjectTag[] {
  if (Array.isArray(story.subject_tags) && story.subject_tags.length > 0) {
    const valid = story.subject_tags.filter((t): t is SubjectTag =>
      (ALL_SUBJECT_TAGS as string[]).includes(t)
    );
    if (valid.length > 0) return valid;
  }
  const text = `${story.title} ${story.hook} ${story.era_label}`.toLowerCase();
  const inferred: SubjectTag[] = [];
  if (/pyramid|dome|concrete|sewer|gear|computer|bridge|build|stone|engineer/.test(text)) {
    inferred.push("Inventions & Engineering");
  }
  if (/cholera|disease|medicine|science|astron|fossil|t\. rex|dinosaur|epidemic/.test(text)) {
    inferred.push("Science & Medicine");
  }
  if (/sail|ocean|fleet|voyage|navigator|expedition|explorer|pacific/.test(text)) {
    inferred.push("Exploration & Voyages");
  }
  if (/empire|king|pharaoh|parliament|dynasty|war|army|collapse/.test(text)) {
    inferred.push("Empires & Politics");
  }
  if (/paint|cave|art|palace|temple|architecture/.test(text)) {
    inferred.push("Art & Architecture");
  }
  if (/dog|emu|giraffe|animal|bird|pigeon|dinosaur/.test(text)) {
    inferred.push("Nature & Animals");
  }
  if (/toy|potato|marathon|danc|music|food|kids/.test(text)) {
    inferred.push("Daily Life & Culture");
  }
  if (/war|army|tank|battle|ghost army|military/.test(text)) {
    inferred.push("Conflict & Strategy");
  }
  if (inferred.length === 0) inferred.push("Turning Points & Mysteries");
  return inferred.slice(0, 2);
}

function addWeight(
  map: Record<string, number>,
  key: string,
  delta: number
): Record<string, number> {
  const clean = key.trim();
  if (!clean) return map;
  const current = map[clean] ?? 0;
  const nextVal = Math.max(-10, Math.min(100, Number((current + delta).toFixed(2))));
  return { ...map, [clean]: nextVal };
}

export type InterestSignal =
  | { type: "topic_selected"; topic: string }
  | { type: "story_completed"; story: StoryCard; region?: string }
  | { type: "story_skipped"; story: StoryCard; region?: string }
  | { type: "follow_up_asked"; story: StoryCard; region?: string }
  | { type: "country_explored"; country: string; region?: string }
  | { type: "quiz_participated"; story: StoryCard; region?: string };

const SIGNAL_WEIGHTS: Record<InterestSignal["type"], number> = {
  topic_selected: 5,
  follow_up_asked: 3,
  story_completed: 2,
  quiz_participated: 2,
  country_explored: 1.5,
  story_skipped: -2,
};

export function applyInterestSignal(
  profile: InterestProfile,
  signal: InterestSignal
): InterestProfile {
  let subjects = { ...profile.subjects };
  let regions = { ...profile.regions };
  let eras = { ...profile.eras };
  let topics = { ...profile.topics };
  let countries = { ...profile.countries };

  const weight = SIGNAL_WEIGHTS[signal.type];

  if (signal.type === "topic_selected") {
    const cleanTopic = signal.topic.trim().slice(0, 60);
    if (cleanTopic) {
      topics = addWeight(topics, cleanTopic, weight);
    }
  } else if (signal.type === "country_explored") {
    countries = addWeight(countries, signal.country, weight);
    if (signal.region) {
      regions = addWeight(regions, signal.region, weight * 0.6);
    }
  } else {
    const storySubjects = inferSubjectsFromStory(signal.story);
    for (const subj of storySubjects) {
      subjects = addWeight(subjects, subj, weight);
    }
    const eraBucket = classifyEraBucket(signal.story.era_label, signal.story.year);
    eras = addWeight(eras, eraBucket, weight * 0.75);
    if (signal.region) {
      regions = addWeight(regions, signal.region, weight * 0.8);
    }
  }

  return {
    subjects,
    regions,
    eras,
    topics,
    countries,
    totalSignals: profile.totalSignals + 1,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function getTopWeightedKeys(
  map: Record<string, number>,
  limit = 4
): Array<{ label: string; score: number }> {
  return Object.entries(map)
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, score]) => ({ label, score }));
}

export interface RecommendationDirective {
  bucket: "established" | "related" | "unexplored";
  hint: string;
  targetSubject?: string;
  targetRegion?: string;
}

/**
 * Computes a lightweight story recommendation directive honoring the exact
 * 60% established / 25% related / 15% unexplored balance at $0 extra API cost.
 */
export function chooseRecommendationDirective(
  profile: InterestProfile,
  roll: number = Math.random()
): RecommendationDirective | null {
  if (profile.totalSignals < 2) return null;

  const topSubjects = getTopWeightedKeys(profile.subjects, 4);
  const topRegions = getTopWeightedKeys(profile.regions, 3);
  const topEras = getTopWeightedKeys(profile.eras, 3);
  const topTopics = getTopWeightedKeys(profile.topics, 3);

  const exploredSubjects = new Set(Object.keys(profile.subjects));
  const exploredRegions = new Set(Object.keys(profile.regions));

  // 15% Unexplored bucket
  if (roll >= 0.85) {
    const unseenSubjects = ALL_SUBJECT_TAGS.filter((s) => !exploredSubjects.has(s));
    const unseenRegions = ALL_REGIONS.filter((r) => !exploredRegions.has(r));
    const targetSubject =
      unseenSubjects[Math.floor(Math.random() * unseenSubjects.length)] ??
      ALL_SUBJECT_TAGS[Math.floor(Math.random() * ALL_SUBJECT_TAGS.length)];
    const targetRegion =
      unseenRegions[Math.floor(Math.random() * unseenRegions.length)] ??
      ALL_REGIONS[Math.floor(Math.random() * ALL_REGIONS.length)];

    return {
      bucket: "unexplored",
      targetSubject,
      targetRegion,
      hint: `Fresh discovery (unexplored territory): Pick a captivating story about "${targetSubject}" set in ${targetRegion} that introduces a brand-new angle for the player.`,
    };
  }

  // 25% Related bucket (0.60 <= roll < 0.85)
  if (roll >= 0.6 && topSubjects.length > 0) {
    const anchor = topSubjects[0].label as SubjectTag;
    const relatedPool = RELATED_SUBJECTS[anchor] ?? ALL_SUBJECT_TAGS;
    const targetSubject =
      relatedPool[Math.floor(Math.random() * relatedPool.length)] ?? anchor;
    const altRegions = ALL_REGIONS.filter((r) => r !== topRegions[0]?.label);
    const targetRegion =
      altRegions[Math.floor(Math.random() * altRegions.length)] ?? "Global";

    return {
      bucket: "related",
      targetSubject,
      targetRegion,
      hint: `Related interest bridge: The player enjoys "${anchor}"; bridge them into the related theme "${targetSubject}" in ${targetRegion}.`,
    };
  }

  // 60% Established interests bucket (roll < 0.60)
  const preferredSubject = topSubjects[0]?.label;
  const preferredRegion = topRegions[0]?.label;
  const preferredEra = topEras[0]?.label;
  const preferredTopic = topTopics[0]?.label;

  const parts: string[] = [];
  if (preferredSubject) parts.push(`subject "${preferredSubject}"`);
  if (preferredRegion) parts.push(`region "${preferredRegion}"`);
  if (preferredEra) parts.push(`period "${preferredEra}"`);
  if (preferredTopic) parts.push(`past searched topic "${preferredTopic}"`);

  if (parts.length === 0) return null;

  return {
    bucket: "established",
    targetSubject: preferredSubject,
    targetRegion: preferredRegion,
    hint: `Established player interest: Favor a story connected to ${parts.slice(0, 2).join(" and ")} while picking a brand-new historical event.`,
  };
}
