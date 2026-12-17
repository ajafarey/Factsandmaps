import { NextRequest, NextResponse } from "next/server";
import {
  isGeminiConfigured,
  synthesizeStoryAudioWithGemini,
} from "@/lib/gemini";
import { TIER_ORDER } from "@/lib/tiers";
import type { TierId } from "@/types/game";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { error: "Neural TTS requires GEMINI_API_KEY." },
        { status: 503, headers: CORS_HEADERS }
      );
    }

    const body = (await request.json()) as {
      text?: string;
      tier?: string;
    };

    const cleanText = body.text?.trim().slice(0, 2200);
    if (!cleanText) {
      return NextResponse.json(
        { error: "Text is required for speech synthesis." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const tier: TierId = TIER_ORDER.includes(body.tier as TierId)
      ? (body.tier as TierId)
      : "curious";

    const result = await synthesizeStoryAudioWithGemini(cleanText, tier);
    if (!result) {
      return NextResponse.json(
        { error: "Speech synthesis unavailable." },
        { status: 503, headers: CORS_HEADERS }
      );
    }

    return new NextResponse(new Uint8Array(result.audio), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": result.mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("[Facts&Maps] /api/speak error:", error);
    return NextResponse.json(
      { error: "Failed to synthesize story audio." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
