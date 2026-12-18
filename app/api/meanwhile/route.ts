import { NextRequest, NextResponse } from "next/server";
import {
  generateMeanwhileEventsWithGemini,
  isGeminiConfigured,
} from "@/lib/gemini";
import { parseStoryYear } from "@/lib/interests";
import { getCuratedMeanwhileEvents } from "@/lib/meanwhile-curated";
import type { MeanwhileEvent, StoryCard } from "@/types/game";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// In-memory cache keyed by (year bucket + region + tier) so repeat requests cost $0 and 0ms
const meanwhileCache = new Map<string, MeanwhileEvent[]>();

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      story?: StoryCard;
      region?: string;
    };

    if (!body.story?.title) {
      return NextResponse.json(
        { error: "Story context is required." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const story = body.story;
    const region = body.region || "Global";
    const year = parseStoryYear(story.era_label, story.year);
    const cacheKey = `${story.tier}::${year}::${region.toLowerCase()}`;

    const cached = meanwhileCache.get(cacheKey);
    if (cached && cached.length > 0) {
      return NextResponse.json(
        { events: cached },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    if (isGeminiConfigured()) {
      try {
        const events = await generateMeanwhileEventsWithGemini(story, region);
        if (events && events.length > 0) {
          if (meanwhileCache.size > 150) {
            const oldest = meanwhileCache.keys().next().value;
            if (oldest) meanwhileCache.delete(oldest);
          }
          meanwhileCache.set(cacheKey, events);
          return NextResponse.json(
            { events },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      } catch (err) {
        console.error(
          "[Facts&Maps] /api/meanwhile live error, serving curated contemporaneous events:",
          err
        );
      }
    }

    const curated = getCuratedMeanwhileEvents(story, region);
    return NextResponse.json(
      { events: curated },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[Facts&Maps] /api/meanwhile unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to load contemporaneous world events." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
