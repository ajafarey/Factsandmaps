import { NextRequest, NextResponse } from "next/server";
import { getCountryById, type CountryProfile } from "@/lib/countries-game";
import {
  generateCountryProfileWithGemini,
  isGeminiConfigured,
} from "@/lib/gemini";
import { TIER_ORDER } from "@/lib/tiers";
import type { TierId } from "@/types/game";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// In-memory cache keyed by (countryId::tier) so repeat visits cost $0 and ~10ms
const countryProfileCache = new Map<string, CountryProfile>();

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      countryId?: string;
      tier?: string;
    };

    const countryId =
      typeof body.countryId === "string" ? body.countryId.trim() : "";
    const tier: TierId = TIER_ORDER.includes(body.tier as TierId)
      ? (body.tier as TierId)
      : "curious";

    const baseCountry = getCountryById(countryId);
    if (!baseCountry) {
      return NextResponse.json(
        { error: "Country not found." },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    if (baseCountry.hasCuratedDeepProfile) {
      return NextResponse.json(
        { country: baseCountry, enriched: true },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    const cacheKey = `${baseCountry.id}::${tier}`;
    const cached = countryProfileCache.get(cacheKey);
    if (cached) {
      return NextResponse.json(
        { country: cached, enriched: true, cached: true },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    if (isGeminiConfigured()) {
      try {
        const extra = await generateCountryProfileWithGemini({
          countryName: baseCountry.name,
          capitalName: baseCountry.capital.name,
          subregion: baseCountry.subregion ?? baseCountry.region,
          tier,
        });

        if (extra && extra.facts.length >= 2) {
          const merged: CountryProfile = {
            ...baseCountry,
            flagSummary: extra.flagSummary || baseCountry.flagSummary,
            capital: {
              ...baseCountry.capital,
              clue: extra.capitalClue || baseCountry.capital.clue,
            },
            cities:
              extra.cities.length > 0
                ? extra.cities.map((c) => ({
                    name: c.name,
                    isCapital: false,
                    latitude: c.latitude,
                    longitude: c.longitude,
                    clue: c.clue,
                  }))
                : baseCountry.cities,
            almanac: {
              wildlife:
                extra.almanac?.wildlife || baseCountry.almanac?.wildlife || "",
              sports:
                extra.almanac?.sports || baseCountry.almanac?.sports || "",
              famousPeople:
                extra.almanac?.famousPeople ||
                baseCountry.almanac?.famousPeople ||
                "",
              resources:
                extra.almanac?.resources ||
                baseCountry.almanac?.resources ||
                "",
              foodAndCulture:
                extra.almanac?.foodAndCulture ||
                baseCountry.almanac?.foodAndCulture ||
                "",
            },
            factsByTier: {
              ...baseCountry.factsByTier,
              [tier]: extra.facts,
            },
            factQuiz:
              extra.factQuiz.question && extra.factQuiz.options.length === 4
                ? extra.factQuiz
                : baseCountry.factQuiz,
            extraQuizQuestions:
              extra.extraQuestions && extra.extraQuestions.length >= 2
                ? extra.extraQuestions
                : baseCountry.extraQuizQuestions,
          };

          if (countryProfileCache.size > 400) {
            const oldest = countryProfileCache.keys().next().value;
            if (oldest) countryProfileCache.delete(oldest);
          }
          countryProfileCache.set(cacheKey, merged);

          return NextResponse.json(
            { country: merged, enriched: true },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      } catch (err) {
        console.error(
          "[Facts&Maps] /api/country-profile live error, serving baseline profile:",
          err
        );
      }
    }

    return NextResponse.json(
      { country: baseCountry, enriched: false },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[Facts&Maps] /api/country-profile unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to load country profile right now." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
