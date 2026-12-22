import { getCountryById, type CountryProfile } from "@/lib/countries-game";
import {
  getCuratedFollowUpAnswer,
  pickCuratedStory,
} from "@/lib/curated-stories";
import { resolveApiBaseUrl } from "@/lib/ios-native";
import { getCuratedMeanwhileEvents } from "@/lib/meanwhile-curated";
import {
  buildFallbackRippleStory,
  buildFallbackSeriesStory,
  getOriginsChapterById,
} from "@/lib/origins-series";
import type {
  FollowUpEntry,
  MeanwhileEvent,
  StoryCard,
  TierId,
} from "@/types/game";

function apiUrl(path: string): string {
  return `${resolveApiBaseUrl()}${path}`;
}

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

  try {
    const res = await fetch(apiUrl("/api/generate-story"), {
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
  } catch (err) {
    // Propagate intentional user/navigation cancellations
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }

    // Seamless offline fallback (critical for airplane mode & iOS App Store compliance)
    if (payload.seriesChapterId) {
      const chapter = getOriginsChapterById(payload.seriesChapterId);
      if (chapter) {
        const ripple = payload.seriesRippleId
          ? chapter.futureRipples.find((r) => r.id === payload.seriesRippleId)
          : undefined;
        const offlineSeries = ripple
          ? buildFallbackRippleStory(chapter, ripple, payload.tier)
          : buildFallbackSeriesStory(chapter, payload.tier);
        return {
          story: offlineSeries,
          mode: "curated",
          notice: "Playing in Offline Atlas mode — connect anytime for expanded stories.",
        };
      }
    }

    const offlineStory = pickCuratedStory(
      payload.tier,
      payload.excludeTitles,
      payload.preferredSubject
    );
    return {
      story: offlineStory,
      mode: "curated",
      notice: "Playing in Offline Atlas mode — connect anytime for fresh stories.",
    };
  }
}

export async function fetchFollowUpAnswer(params: {
  story: StoryCard;
  question: string;
}): Promise<FollowUpEntry> {
  try {
    const res = await fetch(apiUrl("/api/follow-up"), {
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
  } catch {
    return {
      question: params.question,
      answer: getCuratedFollowUpAnswer(params.story, params.question),
      mode: "curated",
    };
  }
}

export async function fetchStoryAudioBlob(params: {
  text: string;
  tier: TierId;
  signal?: AbortSignal;
}): Promise<Blob> {
  const res = await fetch(apiUrl("/api/speak"), {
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
  try {
    const res = await fetch(apiUrl("/api/meanwhile"), {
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
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return getCuratedMeanwhileEvents(params.story, params.region);
  }
}

export async function fetchEnrichedCountryProfile(params: {
  countryId: string;
  tier: TierId;
  signal?: AbortSignal;
}): Promise<CountryProfile> {
  try {
    const res = await fetch(apiUrl("/api/country-profile"), {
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
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    const localCountry = getCountryById(params.countryId);
    if (localCountry) return localCountry;
    throw err;
  }
}
