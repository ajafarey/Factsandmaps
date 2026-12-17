import { NextRequest, NextResponse } from "next/server";
import { getCuratedFollowUpAnswer } from "@/lib/curated-stories";
import { generateFollowUpWithGemini, isGeminiConfigured } from "@/lib/gemini";
import type { StoryCard } from "@/types/game";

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
    const body = (await request.json()) as {
      story?: StoryCard;
      question?: string;
    };

    if (!body.story || !body.question?.trim()) {
      return NextResponse.json(
        { error: "Both story and question are required." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const cleanQuestion = body.question.trim().slice(0, 240);

    if (isGeminiConfigured()) {
      try {
        const answer = await generateFollowUpWithGemini(body.story, cleanQuestion);
        if (answer) {
          return NextResponse.json(
            { answer, mode: "gemini" },
            { status: 200, headers: CORS_HEADERS }
          );
        }
      } catch (err) {
        console.error("[Facts&Maps] Gemini follow-up error, using curated fallback:", err);
      }
    }

    const fallbackAnswer = getCuratedFollowUpAnswer(body.story, cleanQuestion);
    return NextResponse.json(
      { answer: fallbackAnswer, mode: "curated" },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[Facts&Maps] /api/follow-up unexpected error:", error);
    return NextResponse.json(
      { error: "Unable to answer follow-up question right now." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
