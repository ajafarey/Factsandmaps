import { GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";
import { ALL_SUBJECT_TAGS, parseStoryYear } from "@/lib/interests";
import { TIERS, inferWorldRegion } from "@/lib/tiers";
import type { MeanwhileEvent, StoryCard, TierId } from "@/types/game";

const MODEL_NAME = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const FALLBACK_MODEL_NAME = "gemini-3.1-flash-lite";
const TTS_MODEL_NAME =
  process.env.GEMINI_TTS_MODEL?.trim() || "gemini-3.8-flash-lite-tts";
const TTS_VOICE_NAME = process.env.GEMINI_TTS_VOICE?.trim() || "Vindemiatrix";
const GEMINI_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export const STORY_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: {
      type: Type.STRING,
      description: "A unique UUID string for this story.",
    },
    tier: {
      type: Type.STRING,
      enum: ["kindergarten", "explorer", "curious", "deep_diver"],
      description: "The exact difficulty tier requested.",
    },
    title: {
      type: Type.STRING,
      description: "A punchy, captivating headline for the historical story.",
    },
    era_label: {
      type: Type.STRING,
      description: "Concise year/era label, e.g. '1858 • Victorian Era'.",
    },
    year: {
      type: Type.INTEGER,
      description:
        "Primary integer year of the event (negative for BCE, e.g. -2560 for 2560 BCE, 1919 for 1919 CE).",
    },
    subject_tags: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: ALL_SUBJECT_TAGS,
      },
      description: "1 to 2 canonical subject tags that best fit this story.",
    },
    hook: {
      type: Type.STRING,
      description: "A 1-sentence 'Did You Know?' curiosity hook.",
    },
    story_bullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3 to 4 concise, tier-appropriate story bullets.",
    },
    why_it_matters_today: {
      type: Type.STRING,
      description:
        "1 to 3 tier-appropriate sentences explaining how this event genuinely influenced something recognizable today (laws, inventions, language, food, culture, borders, commerce, transportation, or everyday behavior). Never force an unsupported connection.",
    },
    source_credit: {
      type: Type.STRING,
      description: "An accessible, credible book, museum, or historical record.",
    },
    image_search_query: {
      type: Type.STRING,
      description:
        "A concise 2-6 word Wikipedia or Wikimedia Commons subject name (landmark, artifact, historical painting, or event) to look up an authentic archival image, e.g. 'Great Pyramid of Giza' or 'Antikythera mechanism'.",
    },
    follow_up_prompts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 short, intriguing follow-up questions a curious player would tap.",
    },
    deep_dive: {
      type: Type.OBJECT,
      nullable: true,
      description:
        "Populated ONLY for tier 'deep_diver' (null for other tiers): chronological timeline, broader historical context, competing scholarly interpretations, and references.",
      properties: {
        timeline: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              year: { type: Type.STRING, description: "Short year/date label, e.g. '1854' or 'c. 1200 BCE'." },
              label: { type: Type.STRING, description: "Concise 1-sentence milestone." },
            },
            required: ["year", "label"],
          },
          description: "3 to 4 chronological milestones (before, during, and aftermath).",
        },
        historical_context: {
          type: Type.STRING,
          description: "2-sentence synthesis of the broader geopolitical, economic, or scientific backdrop.",
        },
        competing_interpretations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              viewpoint: { type: Type.STRING, description: "Short name of scholarly school or hypothesis." },
              argument: { type: Type.STRING, description: "1-2 sentence explanation of this interpretation." },
            },
            required: ["viewpoint", "argument"],
          },
          description: "Exactly 2 distinct scholarly interpretations or historiographical debates around this event.",
        },
        further_references: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "2 credible books, primary sources, or archival references.",
        },
      },
      required: [
        "timeline",
        "historical_context",
        "competing_interpretations",
        "further_references",
      ],
    },
    quiz_questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description: "Comprehension question based directly on the story.",
          },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Exactly 4 answer choices.",
          },
          correct_index: {
            type: Type.INTEGER,
            description: "Zero-based index (0-3) of the correct option.",
          },
          rationale: {
            type: Type.STRING,
            description: "Friendly, encouraging 1-sentence explanation.",
          },
          location_pin: {
            type: Type.OBJECT,
            properties: {
              eligible: {
                type: Type.BOOLEAN,
                description: "True if this question ties to a real-world geographic place.",
              },
              location_name: {
                type: Type.STRING,
                description: "Place name, e.g. 'Strasbourg, France'.",
              },
              latitude: {
                type: Type.NUMBER,
                description: "Accurate WGS84 latitude (-90 to 90).",
              },
              longitude: {
                type: Type.NUMBER,
                description: "Accurate WGS84 longitude (-180 to 180).",
              },
              hint: {
                type: Type.STRING,
                description: "Tier-appropriate geographic clue without giving away exact coordinates.",
              },
            },
            required: [
              "eligible",
              "location_name",
              "latitude",
              "longitude",
              "hint",
            ],
          },
        },
        required: [
          "question",
          "options",
          "correct_index",
          "rationale",
          "location_pin",
        ],
      },
      description: "1 to 2 multiple-choice quiz questions grounded strictly in the story.",
    },
  },
  required: [
    "id",
    "tier",
    "title",
    "era_label",
    "year",
    "subject_tags",
    "hook",
    "story_bullets",
    "why_it_matters_today",
    "source_credit",
    "image_search_query",
    "follow_up_prompts",
    "quiz_questions",
  ],
};

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function generateStoryWithGemini(
  tier: TierId,
  excludeTitles: string[] = [],
  topicHint?: string,
  recommendationHint?: string
): Promise<StoryCard | null> {
  const ai = getClient();
  if (!ai) return null;

  const tierCfg = TIERS[tier];
  const recentExcluded = excludeTitles.slice(-100);
  const avoidList =
    recentExcluded.length > 0
      ? `\nSTRICT NO-REPEAT RULE (applies across ALL tiers and levels): Do NOT repeat ANY historical event, invention, person, place, or core fact related to ANY of these previously seen or known topics — not even with a rephrased title or different age level:\n- ${recentExcluded.join("\n- ")}`
      : "";

  const topicInstruction = topicHint?.trim()
    ? `\nFocus the story around this theme or region if historically accurate: "${topicHint.trim()}".`
    : recommendationHint?.trim()
      ? `\nPersonalization guidance: ${recommendationHint.trim()}`
      : "\nPick a globally diverse, surprising, verifiable real-world historical event, invention, place, or figure from any continent or era.";

  const tierSpecificRule =
    tier === "kindergarten"
      ? "8. LITTLE EXPLORER RULE: Use exactly 3 very short, concrete, playful 1-sentence bullets (under 18 words each) with vivid everyday comparisons suitable for ages 5-7. Set deep_dive to null."
      : tier === "explorer"
        ? "8. ADVENTURER RULE: Use 3-4 energetic, quest-like bullets highlighting clever tricks, mysteries, or daring feats for ages 8-12. Set deep_dive to null."
        : tier === "deep_diver"
          ? "8. DEEP DIVER RULE: Populate the full deep_dive object with a 3-4 step chronological timeline, broader historical_context, 2 genuine competing_interpretations debated by historians, and 2 real further_references."
          : "8. CURIOUS RULE: Keep the tone warm, witty, and podcast-like. Set deep_dive to null.";

  const prompt = `You are the lead storyteller and historical fact-checker for Facts&Maps, a joyful global history and map discovery game.

Generate ONE original, historically accurate story card for:
- Tier ID: "${tier}" (${tierCfg.name} — ${tierCfg.ageRange})
- Tone: ${tierCfg.tone}
- Focus: ${tierCfg.focus}
- Pin Drop Calibration: ${tierCfg.mapCalibration}
${topicInstruction}
${avoidList}

Strict Guidelines:
1. ZERO gatekeeping: never quiz on obscure memorized dates or dry jargon. Quiz comprehension and curiosity directly from your bullets!
2. Provide 3 to 4 crisp, memorable story_bullets tailored specifically to ${tierCfg.ageRange}.
3. Provide 2 short follow_up_prompts (under 55 characters each) like "How did that work?" or "What happened next?".
4. Provide 2 quiz_questions. At least ONE question MUST have location_pin.eligible = true with accurate real-world latitude/longitude coordinates and a helpful tier-calibrated geographic hint.
5. Every quiz question MUST have exactly 4 distinct options and a valid correct_index between 0 and 3.
6. Keep facts accurate and cite a real, accessible source in source_credit.
7. Set image_search_query to the canonical Wikipedia / Wikimedia Commons subject name (e.g. 'Antikythera mechanism', 'Lascaux', 'Great Molasses Flood') so a genuine historical photo, painting, illustration, or artifact can be fetched.
8. Fill why_it_matters_today with a genuine, evidence-backed link to modern life (laws, inventions, language, food, culture, borders, commerce, transportation, or everyday behavior) tailored to ${tierCfg.ageRange}—never stretch or fabricate an unsupported modern connection.
${tierSpecificRule}`;

  const buildConfig = (model: string) => {
    const supportsLowThinking = model.includes("3.8");
    return {
      responseMimeType: "application/json" as const,
      responseSchema: STORY_RESPONSE_SCHEMA,
      temperature: 0.9,
      ...(supportsLowThinking
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    };
  };

  let response;
  try {
    response = await withTimeout(
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: buildConfig(MODEL_NAME),
      }),
      GEMINI_TIMEOUT_MS,
      `Story generation (${MODEL_NAME})`
    );
  } catch (err) {
    console.warn(
      `[Facts&Maps] ${MODEL_NAME} slow or unavailable, retrying with ${FALLBACK_MODEL_NAME}:`,
      err
    );
    response = await withTimeout(
      ai.models.generateContent({
        model: FALLBACK_MODEL_NAME,
        contents: prompt,
        config: buildConfig(FALLBACK_MODEL_NAME),
      }),
      GEMINI_TIMEOUT_MS,
      `Story generation (${FALLBACK_MODEL_NAME})`
    );
  }

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText) as StoryCard;

  // Normalize & safeguard critical fields
  return {
    ...parsed,
    id: crypto.randomUUID(),
    tier,
    year: parseStoryYear(parsed.era_label ?? "", parsed.year),
    subject_tags: (parsed.subject_tags ?? []).slice(0, 2),
    why_it_matters_today: parsed.why_it_matters_today?.trim() || undefined,
    story_bullets: (parsed.story_bullets ?? []).slice(
      0,
      tier === "kindergarten" ? 3 : 4
    ),
    follow_up_prompts: (parsed.follow_up_prompts ?? []).slice(0, 2),
    deep_dive:
      tier === "deep_diver" && parsed.deep_dive
        ? {
            timeline: (parsed.deep_dive.timeline ?? []).slice(0, 4),
            historical_context: parsed.deep_dive.historical_context ?? "",
            competing_interpretations: (
              parsed.deep_dive.competing_interpretations ?? []
            ).slice(0, 2),
            further_references: (
              parsed.deep_dive.further_references ?? []
            ).slice(0, 3),
          }
        : null,
    quiz_questions: (parsed.quiz_questions ?? []).map((q) => ({
      ...q,
      options: (q.options ?? []).slice(0, 4),
      correct_index:
        typeof q.correct_index === "number" &&
        q.correct_index >= 0 &&
        q.correct_index < (q.options?.length ?? 4)
          ? q.correct_index
          : 0,
      location_pin: {
        eligible: Boolean(q.location_pin?.eligible),
        location_name: q.location_pin?.location_name || "Unknown Location",
        latitude: Number.isFinite(q.location_pin?.latitude)
          ? Math.max(-85, Math.min(85, q.location_pin.latitude))
          : 0,
        longitude: Number.isFinite(q.location_pin?.longitude)
          ? Math.max(-180, Math.min(180, q.location_pin.longitude))
          : 0,
        hint: q.location_pin?.hint || "Think about where this story took place!",
      },
    })),
  };
}

export async function generateFollowUpWithGemini(
  story: StoryCard,
  question: string
): Promise<string | null> {
  const ai = getClient();
  if (!ai) return null;

  const tierCfg = TIERS[story.tier];

  const prompt = `You are Facts&Maps's friendly historical guide.
The player just read this story card:
Title: ${story.title} (${story.era_label})
Hook: ${story.hook}
Bullets:
${story.story_bullets.map((b) => `- ${b}`).join("\n")}

The player is in tier "${tierCfg.name}" (${tierCfg.ageRange}).
Tone: ${tierCfg.tone}

They tapped/asked: "${question}"

Answer in 2 to 4 warm, vivid, factually accurate sentences tailored to ${tierCfg.ageRange}. Avoid jargon or dry textbook phrasing. Return plain text only (no markdown headings).`;

  const supportsLowThinking = MODEL_NAME.includes("3.8");
  const response = await withTimeout(
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        temperature: 0.7,
        ...(supportsLowThinking
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
      },
    }),
    GEMINI_TIMEOUT_MS,
    `Follow-up (${MODEL_NAME})`
  );

  return response.text?.trim() ?? null;
}

function wrapPcmAsWav(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

export async function synthesizeStoryAudioWithGemini(
  text: string,
  _tier: TierId = "curious"
): Promise<{ audio: Buffer; mimeType: string } | null> {
  const ai = getClient();
  if (!ai) return null;

  // Dedicated *-tts models synthesize `contents` verbatim, so pass ONLY the
  // clean story text here; voice warmth/soothing tone comes from Vindemiatrix.
  const response = await withTimeout(
    ai.models.generateContent({
      model: TTS_MODEL_NAME,
      contents: text,
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: TTS_VOICE_NAME,
            },
          },
        },
      },
    }),
    20_000,
    `TTS (${TTS_MODEL_NAME})`
  );

  const part = response.candidates?.[0]?.content?.parts?.[0];
  const inlineData = part?.inlineData;
  if (!inlineData?.data) {
    throw new Error("Gemini TTS returned no audio data.");
  }

  const rawBuffer = Buffer.from(inlineData.data, "base64");
  const mime = inlineData.mimeType || "audio/wav";

  // Wrap raw PCM in a WAV header if the API returns L16/PCM instead of WAV
  if (mime.toLowerCase().includes("pcm") || mime.toLowerCase().includes("l16")) {
    const rateMatch = mime.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    return {
      audio: wrapPcmAsWav(rawBuffer, sampleRate),
      mimeType: "audio/wav",
    };
  }

  return {
    audio: rawBuffer,
    mimeType: mime,
  };
}

const MEANWHILE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    events: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Punchy title for the contemporaneous historical event.",
          },
          year_label: {
            type: Type.STRING,
            description: "Concise year or period label, e.g. '1919' or 'c. 2550 BCE'.",
          },
          location_name: {
            type: Type.STRING,
            description: "City/region and country, e.g. 'Amritsar, India' or 'Beijing, China'.",
          },
          latitude: { type: Type.NUMBER },
          longitude: { type: Type.NUMBER },
          summary: {
            type: Type.STRING,
            description: "1 to 2 concise, tier-appropriate sentences explaining what happened.",
          },
          relationship_type: {
            type: Type.STRING,
            enum: ["connected", "coincidental"],
            description:
              "'connected' ONLY when genuine historical cause-and-effect, trade, empire, or shared global shock linked the two events; 'coincidental' when they simply occurred around the same time independently.",
          },
          relationship_note: {
            type: Type.STRING,
            description:
              "1 clear sentence explaining either the real historical link (if connected) or clarifying that it unfolded independently in the same era (if coincidental).",
          },
          topic_query: {
            type: Type.STRING,
            description: "Clean 3-6 word historical topic query to generate a full story if selected.",
          },
        },
        required: [
          "title",
          "year_label",
          "location_name",
          "latitude",
          "longitude",
          "summary",
          "relationship_type",
          "relationship_note",
          "topic_query",
        ],
      },
      description: "4 globally diverse contemporaneous historical events from other parts of the world.",
    },
  },
  required: ["events"],
};

export async function generateMeanwhileEventsWithGemini(
  story: StoryCard,
  storyRegion: string
): Promise<MeanwhileEvent[] | null> {
  const ai = getClient();
  if (!ai) return null;

  const tierCfg = TIERS[story.tier];
  const year = parseStoryYear(story.era_label, story.year);
  const yearDesc = year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`;

  const prompt = `You are a global historian for Facts&Maps.
The player just finished reading:
- Title: "${story.title}"
- Era/Year: ${story.era_label} (around ${yearDesc})
- Region: ${storyRegion}
- Player Tier: ${tierCfg.name} (${tierCfg.ageRange}) — Tone: ${tierCfg.tone}

Provide 4 real, verifiable historical events happening AROUND THE SAME TIME (${yearDesc}) in DIFFERENT parts of the world (at least 3 different continents/regions outside ${storyRegion} if possible).
Rules:
1. Tailor the tone and vocabulary of each summary and relationship_note to ${tierCfg.ageRange}.
2. Be strictly honest about connections: use relationship_type="connected" ONLY when there was a genuine historical influence, shared empire, trade network, or global shock; otherwise use relationship_type="coincidental" and clearly state they happened at the same time independently.
3. Provide accurate WGS84 latitude and longitude coordinates for every event.`;

  const runModel = async (model: string) =>
    withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: MEANWHILE_RESPONSE_SCHEMA,
          temperature: 0.75,
        },
      }),
      GEMINI_TIMEOUT_MS,
      `Meanwhile (${model})`
    );

  let response;
  try {
    response = await runModel(MODEL_NAME);
  } catch {
    response = await runModel(FALLBACK_MODEL_NAME);
  }

  const rawText = response.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as {
    events?: Array<Omit<MeanwhileEvent, "id" | "region">>;
  };

  return (parsed.events ?? []).slice(0, 4).map((ev, idx) => {
    const lat = Number.isFinite(ev.latitude)
      ? Math.max(-85, Math.min(85, ev.latitude))
      : 0;
    const lng = Number.isFinite(ev.longitude)
      ? Math.max(-180, Math.min(180, ev.longitude))
      : 0;
    return {
      ...ev,
      id: `mw-${year}-${idx}-${ev.title.slice(0, 16).replace(/\W+/g, "").toLowerCase()}`,
      latitude: lat,
      longitude: lng,
      region: inferWorldRegion(lat, lng),
      relationship_type:
        ev.relationship_type === "connected" ? "connected" : "coincidental",
    };
  });
}

const COUNTRY_ENRICHMENT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    flagSummary: {
      type: Type.STRING,
      description:
        "1-2 vivid sentences accurately describing the colors, shapes, and real symbolism of the country's national flag.",
    },
    capitalClue: {
      type: Type.STRING,
      description:
        "1 concise geographic and cultural sentence describing where the capital sits inside the country (e.g., northern coast, central highlands, riverside).",
    },
    cities: {
      type: Type.ARRAY,
      description:
        "3 real, well-known NON-capital cities or towns inside this country (or 2-3 famous districts if a tiny city-state) with accurate coordinates.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          latitude: { type: Type.NUMBER },
          longitude: { type: Type.NUMBER },
          clue: {
            type: Type.STRING,
            description:
              "1 memorable geographic + cultural clue (where in the country it sits + why it is famous).",
          },
        },
        required: ["name", "latitude", "longitude", "clue"],
      },
    },
    almanac: {
      type: Type.OBJECT,
      description:
        "Rich, concise country almanac highlights covering wildlife, sports, famous people, resources, and food & culture.",
      properties: {
        wildlife: {
          type: Type.STRING,
          description: "1-2 vivid sentences on iconic native animals and ecosystems.",
        },
        sports: {
          type: Type.STRING,
          description: "1 sentence on popular national sports, Olympic strengths, or traditional games.",
        },
        famousPeople: {
          type: Type.STRING,
          description: "1 sentence naming 2-4 notable scientists, artists, writers, athletes, or historical leaders from this country.",
        },
        resources: {
          type: Type.STRING,
          description: "1 sentence on key natural resources, agriculture, energy, or industries.",
        },
        foodAndCulture: {
          type: Type.STRING,
          description: "1 sentence on signature dishes, festivals, music, or cultural traditions.",
        },
      },
      required: ["wildlife", "sports", "famousPeople", "resources", "foodAndCulture"],
    },
    facts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "3-4 engaging, verifiable, tier-appropriate facts about this country's geography, culture, nature, or history.",
    },
    factQuiz: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Exactly 4 answer choices.",
        },
        correctIndex: {
          type: Type.INTEGER,
          description: "Zero-based index (0-3) of the correct option.",
        },
        rationale: {
          type: Type.STRING,
          description: "Friendly 1-sentence explanation.",
        },
      },
      required: ["question", "options", "correctIndex", "rationale"],
    },
    extraQuestions: {
      type: Type.ARRAY,
      description:
        "3 additional multiple-choice questions for Deep Diver quizzes testing Wildlife, Sports, Famous People, or Resources directly from the almanac above.",
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ["Resources", "Famous People", "Wildlife", "Sports", "Population & Geography"],
          },
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Exactly 4 answer choices.",
          },
          correctIndex: { type: Type.INTEGER },
          rationale: { type: Type.STRING },
        },
        required: ["category", "question", "options", "correctIndex", "rationale"],
      },
    },
  },
  required: [
    "flagSummary",
    "capitalClue",
    "cities",
    "almanac",
    "facts",
    "factQuiz",
    "extraQuestions",
  ],
};

export interface CountryEnrichmentPayload {
  flagSummary: string;
  capitalClue: string;
  cities: Array<{
    name: string;
    latitude: number;
    longitude: number;
    clue: string;
  }>;
  almanac: {
    wildlife: string;
    sports: string;
    famousPeople: string;
    resources: string;
    foodAndCulture: string;
  };
  facts: string[];
  factQuiz: {
    question: string;
    options: string[];
    correctIndex: number;
    rationale: string;
  };
  extraQuestions: Array<{
    category: "Resources" | "Famous People" | "Wildlife" | "Sports" | "Population & Geography";
    question: string;
    options: string[];
    correctIndex: number;
    rationale: string;
  }>;
}

export async function generateCountryProfileWithGemini(params: {
  countryName: string;
  capitalName: string;
  subregion: string;
  tier: TierId;
}): Promise<CountryEnrichmentPayload | null> {
  const ai = getClient();
  if (!ai) return null;

  const tierCfg = TIERS[params.tier];
  const prompt = `You are a world geography, wildlife, culture, and flag storyteller for Facts&Maps.
Create a rich, verified country profile for "${params.countryName}" (Capital: ${params.capitalName}, Subregion: ${params.subregion}).

Tailor the tone, depth, and vocabulary to: ${tierCfg.name} (${tierCfg.ageRange}) — ${tierCfg.tone}.

Rules:
1. flagSummary: Accurately describe the real visual design and symbolism of ${params.countryName}'s national flag.
2. capitalClue: Explain where ${params.capitalName} sits geographically inside ${params.countryName} plus a memorable landmark or detail.
3. cities: Provide 3 real, distinct NON-capital cities or towns located INSIDE ${params.countryName} (if a tiny microstate like Vatican City, Monaco, or Singapore, provide 2-3 famous districts/towns inside it) with accurate WGS84 latitude/longitude coordinates and clear directional clues (north/south/east/west/coast/mountains).
4. almanac: Fill wildlife, sports, famousPeople, resources, and foodAndCulture with specific, verifiable, engaging details tailored to ${tierCfg.ageRange}.
5. facts: Provide ${params.tier === "deep_diver" ? "4 deep analytical" : params.tier === "kindergarten" ? "2 short playful" : "3 fascinating"} verifiable facts tailored to ${tierCfg.ageRange}.
6. factQuiz + extraQuestions: Write 1 primary factQuiz question PLUS 3 extraQuestions (covering Wildlife, Sports, Famous People, and Resources/Geography directly from your almanac so players can answer from what they read!). Every question MUST have 4 distinct options and a valid correctIndex (0-3).`;

  const runModel = async (model: string) =>
    withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: COUNTRY_ENRICHMENT_SCHEMA,
          temperature: 0.6,
        },
      }),
      GEMINI_TIMEOUT_MS,
      `Country profile (${model})`
    );

  let response;
  try {
    response = await runModel(MODEL_NAME);
  } catch {
    response = await runModel(FALLBACK_MODEL_NAME);
  }

  const rawText = response.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as CountryEnrichmentPayload;
  const safeIdx = (idx: number | undefined, len: number) =>
    Number.isInteger(idx) && (idx as number) >= 0 && (idx as number) < len
      ? (idx as number)
      : 0;

  return {
    flagSummary: parsed.flagSummary?.trim() || "",
    capitalClue: parsed.capitalClue?.trim() || "",
    cities: (parsed.cities ?? [])
      .filter(
        (c) =>
          c.name &&
          c.name.toLowerCase() !== params.capitalName.toLowerCase() &&
          Number.isFinite(c.latitude) &&
          Number.isFinite(c.longitude)
      )
      .slice(0, 3),
    almanac: {
      wildlife: parsed.almanac?.wildlife?.trim() || "",
      sports: parsed.almanac?.sports?.trim() || "",
      famousPeople: parsed.almanac?.famousPeople?.trim() || "",
      resources: parsed.almanac?.resources?.trim() || "",
      foodAndCulture: parsed.almanac?.foodAndCulture?.trim() || "",
    },
    facts: (parsed.facts ?? []).slice(0, 4),
    factQuiz: {
      question: parsed.factQuiz?.question || "",
      options: (parsed.factQuiz?.options ?? []).slice(0, 4),
      correctIndex: safeIdx(
        parsed.factQuiz?.correctIndex,
        parsed.factQuiz?.options?.length ?? 0
      ),
      rationale: parsed.factQuiz?.rationale || "",
    },
    extraQuestions: (parsed.extraQuestions ?? [])
      .filter((q) => q.question && Array.isArray(q.options) && q.options.length === 4)
      .slice(0, 3)
      .map((q) => ({
        ...q,
        correctIndex: safeIdx(q.correctIndex, q.options.length),
      })),
  };
}
