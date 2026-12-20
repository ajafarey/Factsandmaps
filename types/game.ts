export type TierId = "kindergarten" | "explorer" | "curious" | "deep_diver";

export interface LocationPinInfo {
  eligible: boolean;
  location_name: string;
  latitude: number;
  longitude: number;
  hint: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  rationale: string;
  location_pin: LocationPinInfo;
}

export interface StoryImage {
  url: string;
  alt: string;
  caption: string;
  attribution: string;
  license?: string;
  sourceName: string;
  sourceUrl: string;
}

export interface TimelineMoment {
  year: string;
  label: string;
}

export interface HistorianPerspective {
  viewpoint: string;
  argument: string;
}

export interface DeepDiveContext {
  timeline: TimelineMoment[];
  historical_context: string;
  competing_interpretations: HistorianPerspective[];
  further_references: string[];
}

export type SubjectTag =
  | "Inventions & Engineering"
  | "Science & Medicine"
  | "Exploration & Voyages"
  | "Empires & Politics"
  | "Art & Architecture"
  | "Daily Life & Culture"
  | "Nature & Animals"
  | "Trade & Commerce"
  | "Conflict & Strategy"
  | "Turning Points & Mysteries";

export interface MeanwhileEvent {
  id: string;
  title: string;
  year_label: string;
  location_name: string;
  region: string;
  latitude: number;
  longitude: number;
  summary: string;
  relationship_type: "connected" | "coincidental";
  relationship_note: string;
  topic_query: string;
}

export interface InterestProfile {
  subjects: Record<string, number>;
  regions: Record<string, number>;
  eras: Record<string, number>;
  topics: Record<string, number>;
  countries: Record<string, number>;
  totalSignals: number;
  lastUpdatedAt: string | null;
}

export interface StoryCard {
  id: string;
  tier: TierId;
  title: string;
  era_label: string;
  year?: number;
  subject_tags?: string[];
  hook: string;
  story_bullets: string[];
  why_it_matters_today?: string;
  source_credit: string;
  follow_up_prompts: string[];
  quiz_questions: QuizQuestion[];
  image_search_query?: string;
  image?: StoryImage | null;
  deep_dive?: DeepDiveContext | null;
}

export interface GenerateStoryResponse {
  story: StoryCard;
  mode: "gemini" | "curated";
  notice?: string;
}

export interface FollowUpEntry {
  question: string;
  answer: string;
  mode: "gemini" | "curated";
}

export interface PassportStamp {
  id: string;
  storyId: string;
  title: string;
  era_label: string;
  tier: TierId;
  location_name: string;
  latitude: number;
  longitude: number;
  region: string;
  bestDistanceKm: number | null;
  bestBonusPoints: number;
  discoveredAt: string;
}

export interface XpLedger {
  completedStoryKeys: string[];
  followUpKeys: string[];
  quizCorrectKeys: string[];
  longTermRecallKeys: string[];
  pinDropAwardedKeys: string[];
  perfectQuizBatchKeys: string[];
}

export interface QuestionMemoryRecord {
  wrongCount: number;
  correctCount: number;
  lastAnsweredAt: string | null;
  lastOutcome: "correct" | "incorrect" | null;
}

export interface OriginsSeriesProgress {
  completedChapterIds: string[];
  exploredRippleIds: string[];
  lastChapterId: string | null;
}

export interface PlayerProgress {
  xp: number;
  discoveryXp: number;
  recallXp: number;
  streak: number;
  lastPlayedDate: string | null;
  activeTier: TierId;
  totalStoriesRead: number;
  totalQuizzesCompleted: number;
  totalCorrectAnswers: number;
  totalQuestionsAnswered: number;
  pinDropAttempts: number;
  bestPinDropKm: number | null;
  seenTitles: string[];
  storyDiscoveredAt: Record<string, string>;
  storyLastReviewedAt: Record<string, string>;
  questionMemory: Record<string, QuestionMemoryRecord>;
  interestProfile: InterestProfile;
  originsSeries: OriginsSeriesProgress;
  countriesMastered: string[];
  xpLedger: XpLedger;
  passportStamps: PassportStamp[];
  savedStories: StoryCard[];
  unlockedAchievements: string[];
}

export interface TierConfig {
  id: TierId;
  number: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  ageRange: string;
  tagline: string;
  tone: string;
  focus: string;
  mapCalibration: string;
  showContinentLabels: boolean;
  showRegionHints: boolean;
  /** Distance (km) within which player scores full +500 Pin Drop bonus */
  perfectRadiusKm: number;
  /** Distance (km) beyond which bonus tapers to floor */
  maxScoringRadiusKm: number;
  badgeBg: string;
  badgeText: string;
  accentHex: string;
}

export interface QuizItemWithStory {
  storyId: string;
  storyTitle: string;
  eraLabel: string;
  tier: TierId;
  isThrowback?: boolean;
  memoryReason?: "missed_before" | "revisit_due" | "past_story";
  daysSinceLastSeen?: number;
  question: QuizQuestion;
}
