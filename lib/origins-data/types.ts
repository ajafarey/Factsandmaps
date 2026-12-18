import type { SubjectTag } from "@/types/game";

export interface OriginsEpoch {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  spanLabel: string;
  description: string;
  accentBg: string;
  accentText: string;
}

export interface OriginsFutureRipple {
  id: string;
  title: string;
  yearLabel: string;
  locationName: string;
  latitude: number;
  longitude: number;
  connectionSummary: string;
  topicPrompt: string;
  /** Optional link to a later core story in the 100-story chronological saga */
  linkedChapterId?: string;
}

export interface OriginsChapter {
  id: string;
  chapterNumber: number; // 1..100 across the full saga
  epochId: string;
  epochOrder: number; // 1..20 within the epoch
  title: string;
  subtitle: string;
  year: number;
  yearLabel: string;
  keyFigure: string;
  category: "invention" | "person" | "event" | "breakthrough";
  locationName: string;
  historicalTerritory: string;
  modernCountry: string;
  region: string;
  latitude: number;
  longitude: number;
  subjectTag: SubjectTag;
  summary: string;
  sparkedByIds: string[];
  topicPrompt: string;
  whyItMattersFallback: string;
  imageSearchQuery: string;
  futureRipples: OriginsFutureRipple[];
}

export interface RawOriginStorySeed {
  id: string;
  title: string;
  subtitle: string;
  year: number;
  yearLabel: string;
  keyFigure: string;
  category: "invention" | "person" | "event" | "breakthrough";
  locationName: string;
  historicalTerritory: string;
  modernCountry: string;
  region: string;
  latitude: number;
  longitude: number;
  subjectTag: SubjectTag;
  summary: string;
  whyItMatters: string;
  sparkedByIds: string[];
  ripples: Array<{
    title: string;
    yearLabel: string;
    locationName: string;
    latitude: number;
    longitude: number;
    connection: string;
    linkedChapterId?: string;
  }>;
}
