import { NextRequest, NextResponse } from "next/server";
import { pickCuratedStory } from "@/lib/curated-stories";
import { generateStoryWithGemini, isGeminiConfigured } from "@/lib/gemini";
import { resolveStoryImage } from "@/lib/story-media";
import { TIER_ORDER } from "@/lib/tiers";
import type { StoryCard, TierId } from "@/types/game";

async function attachAuthenticImage(story: StoryCard): Promise<StoryCard> {
  if (story.image) return story;
  const image = await resolveStoryImage(story.image_search_query, story.title);
  return {
    ...story,
    image,
  };
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Expose-Headers": "X-FactsMaps-Mode, X-FactsMaps-Notice",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      tier?: string;
      excludeTitles?: string[];
      topic?: string;
    };

    const tier: TierId = TIER_ORDER.includes(body.tier as TierId)
      ? (body.tier as TierId)
      : "curious";

    const excludeTitles = Array.isArray(body.excludeTitles)
      ? body.excludeTitles.filter((t): t is string => typeof t === "string")
      : [];

    const topic = typeof body.topic === "string" ? body.topic : undefined;

    if (isGeminiConfigured()) {
      try {
        const story = await generateStoryWithGemini(tier, excludeTitles, topic);
        if (story) {
          const enriched = await attachAuthenticImage(story);
          return NextResponse.json(enriched, {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              "X-FactsMaps-Mode": "gemini",
            },
          });
        }
      } catch (err) {
        console.error(
          "[Facts&Maps] Gemini story generation error, falling back to curated story:",
          err
        );
        const fallback = await attachAuthenticImage(
          pickCuratedStory(tier, excludeTitles)
        );
        return NextResponse.json(fallback, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "X-FactsMaps-Mode": "curated",
            "X-FactsMaps-Notice":
              "Gemini request failed; served a curated story instead.",
          },
        });
      }
    }

    const curated = await attachAuthenticImage(
      pickCuratedStory(tier, excludeTitles)
    );
    return NextResponse.json(curated, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "X-FactsMaps-Mode": "curated",
        "X-FactsMaps-Notice":
          "Curated Atlas active. Add GEMINI_API_KEY in .env.local for infinite Gemini 3.8 Flash stories.",
      },
    });
  } catch (error) {
    console.error("[Facts&Maps] /api/generate-story unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to generate story at this moment." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
