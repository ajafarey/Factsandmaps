import type { CountryProfile } from "@/lib/countries-game";
import type {
  FollowUpEntry,
  MeanwhileEvent,
  StoryCard,
  TierId,
} from "@/types/game";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");

export async function fetchNewStory(params: {
  tier: TierId;
  excludeTitles: string[];
  topic?: string;
  recommendationHint?: string;
  preferredSubject?: string;
  seriesChapterId?: string;
  seriesRippleId?: string;
  signal?: AbortSignal;
}): Promise<{
  story: StoryCard;
  mode: "gemini" | "curated";
  notice?: string;
}> {
  const { signal, ...payload } = params;
  const res = await fetch(`${API_BASE}/api/generate-story`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    throw new Error(`Story generation failed (${res.status})`);
  }

  const story = (await res.json()) as StoryCard;
  const modeHeader = res.headers.get("X-FactsMaps-Mode");
  const notice = res.headers.get("X-FactsMaps-Notice") ?? undefined;

  return {
    story,
    mode: modeHeader === "gemini" ? "gemini" : "curated",
    notice,
  };
}

export async function fetchFollowUpAnswer(params: {
  story: StoryCard;
  question: string;
}): Promise<FollowUpEntry> {
  const res = await fetch(`${API_BASE}/api/follow-up`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Follow-up request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    answer: string;
    mode: "gemini" | "curated";
  };

  return {
    question: params.question,
    answer: data.answer,
    mode: data.mode,
  };
}

export async function fetchStoryAudioBlob(params: {
  text: string;
  tier: TierId;
  signal?: AbortSignal;
}): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: params.text, tier: params.tier }),
    signal: params.signal,
  });

  if (!res.ok) {
    throw new Error(`Speech synthesis failed (${res.status})`);
  }

  return res.blob();
}

export async function fetchMeanwhileEvents(params: {
  story: StoryCard;
  region: string;
  signal?: AbortSignal;
}): Promise<MeanwhileEvent[]> {
  const res = await fetch(`${API_BASE}/api/meanwhile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ story: params.story, region: params.region }),
    signal: params.signal,
  });

  if (!res.ok) {
    throw new Error(`Meanwhile lookup failed (${res.status})`);
  }

  const data = (await res.json()) as { events: MeanwhileEvent[] };
  return data.events ?? [];
}

export async function fetchEnrichedCountryProfile(params: {
  countryId: string;
  tier: TierId;
  signal?: AbortSignal;
}): Promise<CountryProfile> {
  const res = await fetch(`${API_BASE}/api/country-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      countryId: params.countryId,
      tier: params.tier,
    }),
    signal: params.signal,
  });

  if (!res.ok) {
    throw new Error(`Country profile lookup failed (${res.status})`);
  }

  const data = (await res.json()) as { country: CountryProfile };
  return data.country;
}
