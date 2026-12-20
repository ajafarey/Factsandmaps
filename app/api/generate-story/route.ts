import { NextRequest, NextResponse } from "next/server";
import { pickCuratedStory } from "@/lib/curated-stories";
import { isDuplicateStory } from "@/lib/dedup";
import { generateStoryWithGemini, isGeminiConfigured } from "@/lib/gemini";
import {
  buildFallbackRippleStory,
  buildFallbackSeriesStory,
  getOriginsChapterById,
} from "@/lib/origins-series";
import { resolveStoryImage } from "@/lib/story-media";
import { TIER_ORDER } from "@/lib/tiers";
import type { StoryCard, TierId } from "@/types/game";

const seriesStoryCache = new Map<string, StoryCard>();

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
      seriesChapterId?: string;
      seriesRippleId?: string;
    };

    const tier: TierId = TIER_ORDER.includes(body.tier as TierId)
      ? (body.tier as TierId)
      : "curious";

    const excludeTitles = Array.isArray(body.excludeTitles)
      ? body.excludeTitles.filter((t): t is string => typeof t === "string")
      : [];

    const seriesChapter =
      typeof body.seriesChapterId === "string"
        ? getOriginsChapterById(body.seriesChapterId)
        : undefined;
    const seriesRipple =
      seriesChapter && typeof body.seriesRippleId === "string"
        ? seriesChapter.futureRipples.find((r) => r.id === body.seriesRippleId)
        : undefined;

    if (seriesChapter) {
      const cacheKey = `${tier}::${seriesChapter.id}::${seriesRipple?.id ?? "core"}`;
      const cached = seriesStoryCache.get(cacheKey);
      if (cached) {
        return NextResponse.json(cached, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "X-FactsMaps-Mode": "gemini",
          },
        });
      }

      const seriesTopic = seriesRipple
        ? `${seriesRipple.title} (${seriesRipple.yearLabel}, ${seriesRipple.locationName}): ${seriesRipple.topicPrompt}`
        : `Story #${seriesChapter.chapterNumber} of 100 in "How the World Came to Be" — ${seriesChapter.title} (${seriesChapter.yearLabel}, ${seriesChapter.locationName}, featuring ${seriesChapter.keyFigure}): ${seriesChapter.topicPrompt}`;

      const seriesGuidance = seriesRipple
        ? `This is a Future Ripple follow-up in the "How the World Came to Be" series, showing how "${seriesChapter.title}" (${seriesChapter.yearLabel}) directly sparked "${seriesRipple.title}" (${seriesRipple.yearLabel}). Explicitly connect the earlier breakthrough to this later development.`
        : `This is Story #${seriesChapter.chapterNumber} of 100 (Epoch story ${seriesChapter.epochOrder} of 20) in the chronological "How the World Came to Be" series. Highlight the key inventor/people (${seriesChapter.keyFigure}), the exact breakthrough, where it happened (${seriesChapter.locationName}), and how it laid the groundwork for future developments like ${seriesChapter.futureRipples.map((r) => r.title).join(", ")}.`;

      if (isGeminiConfigured()) {
        try {
          const generated = await generateStoryWithGemini(
            tier,
            [],
            seriesTopic,
            seriesGuidance
          );
          if (generated) {
            const enriched = await attachAuthenticImage({
              ...generated,
              year: generated.year ?? seriesChapter.year,
            });
            if (seriesStoryCache.size > 400) {
              const oldest = seriesStoryCache.keys().next().value;
              if (oldest) seriesStoryCache.delete(oldest);
            }
            seriesStoryCache.set(cacheKey, enriched);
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
            "[Facts&Maps] Series story generation error, serving structured chapter fallback:",
            err
          );
        }
      }

      const fallbackSeries = await attachAuthenticImage(
        seriesRipple
          ? buildFallbackRippleStory(seriesChapter, seriesRipple, tier)
          : buildFallbackSeriesStory(seriesChapter, tier)
      );
      return NextResponse.json(fallbackSeries, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "X-FactsMaps-Mode": "curated",
        },
      });
    }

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
        let story = await generateStoryWithGemini(
          tier,
          excludeTitles,
          topic,
          recommendationHint
        );
        // Strict anti-repeat guard: if an open discovery story overlaps a seen/known topic at ANY tier, retry once with explicit rejection
        if (
          story &&
          !topic &&
          excludeTitles.length > 0 &&
          isDuplicateStory(story.title, story.image_search_query, excludeTitles)
        ) {
          const retryStory = await generateStoryWithGemini(
            tier,
            [...excludeTitles, story.title, story.image_search_query ?? ""].filter(Boolean),
            undefined,
            `The previous draft "${story.title}" repeated a topic the player already knows. Pick a COMPLETELY DIFFERENT historical event, person, or invention from a different continent and century.`
          );
          if (retryStory) {
            story = retryStory;
          }
        }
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
