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
      recommendationHint?: string;
      preferredSubject?: string;
    };

    const tier: TierId = TIER_ORDER.includes(body.tier as TierId)
      ? (body.tier as TierId)
      : "curious";

    const excludeTitles = Array.isArray(body.excludeTitles)
      ? body.excludeTitles.filter((t): t is string => typeof t === "string")
      : [];

    const topic = typeof body.topic === "string" ? body.topic : undefined;
    const recommendationHint =
      typeof body.recommendationHint === "string"
        ? body.recommendationHint
        : undefined;
    const preferredSubject =
      typeof body.preferredSubject === "string"
        ? body.preferredSubject
        : undefined;

    if (isGeminiConfigured()) {
      try {
        const story = await generateStoryWithGemini(
          tier,
          excludeTitles,
          topic,
          recommendationHint
        );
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
          pickCuratedStory(tier, excludeTitles, preferredSubject)
        );
        return NextResponse.json(fallback, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "X-FactsMaps-Mode": "curated",
          },
        });
      }
    }

    const curated = await attachAuthenticImage(
      pickCuratedStory(tier, excludeTitles, preferredSubject)
    );
    return NextResponse.json(curated, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "X-FactsMaps-Mode": "curated",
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
