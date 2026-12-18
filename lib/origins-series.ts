import { EPOCH_1_SEEDS } from "@/lib/origins-data/epoch1";
import { EPOCH_2_SEEDS } from "@/lib/origins-data/epoch2";
import { EPOCH_3_SEEDS } from "@/lib/origins-data/epoch3";
import { EPOCH_4_SEEDS } from "@/lib/origins-data/epoch4";
import { EPOCH_5_SEEDS } from "@/lib/origins-data/epoch5";
import type {
  OriginsChapter,
  OriginsEpoch,
  OriginsFutureRipple,
  RawOriginStorySeed,
} from "@/lib/origins-data/types";
import type { StoryCard, TierId } from "@/types/game";

export type { OriginsChapter, OriginsEpoch, OriginsFutureRipple };

/** In "How the World Came to Be", players unlock a Series Quiz after every 5 stories. */
export const SERIES_QUIZ_GATE_TARGET = 5;

export const ORIGINS_EPOCHS: OriginsEpoch[] = [
  {
    id: "dawn",
    number: 1,
    title: "The Dawn of Humanity",
    shortTitle: "Dawn of Humanity",
    spanLabel: "~2,500,000 BCE – 3,500 BCE",
    description:
      "Stone tools, fire, cooking, art, music, farming, and the wheel — 20 foundational stories that turned early humans into builders.",
    accentBg: "bg-amber-50 border-amber-300/70",
    accentText: "text-amber-900",
  },
  {
    id: "foundations",
    number: 2,
    title: "Cities, Writing & Ancient Foundations",
    shortTitle: "Ancient Foundations",
    spanLabel: "3,200 BCE – 105 CE",
    description:
      "Writing, pyramids, indoor plumbing, metallurgy, alphabets, democracy, coins, the Silk Road, and paper — 20 stories forging ancient civilizations.",
    accentBg: "bg-orange-50 border-orange-300/70",
    accentText: "text-terracotta-700",
  },
  {
    id: "crossroads",
    number: 3,
    title: "Global Crossroads & Knowledge Networks",
    shortTitle: "Global Crossroads",
    spanLabel: "499 CE – 1600 CE",
    description:
      "Zero, algebra, universities, optics, paper money, compasses, mechanical clocks, printing, and ocean voyages — 20 stories linking the world.",
    accentBg: "bg-emerald-50 border-emerald-300/70",
    accentText: "text-emerald-900",
  },
  {
    id: "science_industry",
    number: 4,
    title: "Science, Industry & Medicine",
    shortTitle: "Science & Industry",
    spanLabel: "1609 CE – 1885 CE",
    description:
      "Telescopes, gravity, steam power, vaccines, batteries, railways, telegraphs, steel, and germ theory — 20 stories remaking daily life.",
    accentBg: "bg-sky-50 border-sky-300/70",
    accentText: "text-atlas-800",
  },
  {
    id: "connected_world",
    number: 5,
    title: "Electricity, Computing & the Connected World",
    shortTitle: "Connected World",
    spanLabel: "1876 CE – Today",
    description:
      "Telephones, electric grids, flight, antibiotics, DNA, transistors, Moon landings, GPS, and the World Wide Web — 20 stories shaping today.",
    accentBg: "bg-indigo-50 border-indigo-300/70",
    accentText: "text-indigo-900",
  },
];

function hydrateEpoch(
  epochId: string,
  seeds: RawOriginStorySeed[],
  startingChapterNumber: number
): OriginsChapter[] {
  return seeds.map((seed, idx) => {
    const chapterNumber = startingChapterNumber + idx;
    const epochOrder = idx + 1;
    const futureRipples: OriginsFutureRipple[] = seed.ripples.map((r, rIdx) => ({
      id: `${seed.id}-ripple-${rIdx + 1}`,
      title: r.title,
      yearLabel: r.yearLabel,
      locationName: r.locationName,
      latitude: r.latitude,
      longitude: r.longitude,
      connectionSummary: r.connection,
      topicPrompt: `${r.title} (${r.yearLabel}, ${r.locationName}): ${r.connection} — sparked directly by ${seed.title} (${seed.yearLabel})`,
      linkedChapterId: r.linkedChapterId,
    }));

    return {
      id: seed.id,
      chapterNumber,
      epochId,
      epochOrder,
      title: seed.title,
      subtitle: seed.subtitle,
      year: seed.year,
      yearLabel: seed.yearLabel,
      keyFigure: seed.keyFigure,
      category: seed.category,
      locationName: seed.locationName,
      historicalTerritory: seed.historicalTerritory,
      modernCountry: seed.modernCountry,
      region: seed.region,
      latitude: seed.latitude,
      longitude: seed.longitude,
      subjectTag: seed.subjectTag,
      summary: seed.summary,
      sparkedByIds: seed.sparkedByIds,
      topicPrompt: `${seed.title} (${seed.yearLabel}, ${seed.locationName}, featuring ${seed.keyFigure}): ${seed.summary}`,
      whyItMattersFallback: seed.whyItMatters,
      imageSearchQuery: `${seed.title} ${seed.keyFigure} ${seed.modernCountry}`,
      futureRipples,
    };
  });
}

export const ORIGINS_CHAPTERS: OriginsChapter[] = [
  ...hydrateEpoch("dawn", EPOCH_1_SEEDS, 1),
  ...hydrateEpoch("foundations", EPOCH_2_SEEDS, 21),
  ...hydrateEpoch("crossroads", EPOCH_3_SEEDS, 41),
  ...hydrateEpoch("science_industry", EPOCH_4_SEEDS, 61),
  ...hydrateEpoch("connected_world", EPOCH_5_SEEDS, 81),
];

const CHAPTER_BY_ID = new Map<string, OriginsChapter>(
  ORIGINS_CHAPTERS.map((c) => [c.id, c])
);

export function getOriginsChapterById(id: string): OriginsChapter | undefined {
  return CHAPTER_BY_ID.get(id);
}

export function getChaptersForEpoch(epochId: string): OriginsChapter[] {
  return ORIGINS_CHAPTERS.filter((c) => c.epochId === epochId);
}

export interface OriginsMilestoneBlock {
  blockIndex: number; // 1..4 within epoch
  label: string;
  rangeLabel: string;
  chapters: OriginsChapter[];
}

/**
 * Groups an epoch's 20 stories into 4 five-story milestone quiz blocks
 * (Stories 1-5, 6-10, 11-15, 16-20).
 */
export function getMilestoneBlocksForEpoch(
  epochId: string
): OriginsMilestoneBlock[] {
  const chapters = getChaptersForEpoch(epochId);
  const blocks: OriginsMilestoneBlock[] = [];
  for (let i = 0; i < chapters.length; i += SERIES_QUIZ_GATE_TARGET) {
    const slice = chapters.slice(i, i + SERIES_QUIZ_GATE_TARGET);
    const startOrder = i + 1;
    const endOrder = i + slice.length;
    blocks.push({
      blockIndex: Math.floor(i / SERIES_QUIZ_GATE_TARGET) + 1,
      label: `Part ${Math.floor(i / SERIES_QUIZ_GATE_TARGET) + 1} • 5-Story Milestone`,
      rangeLabel: `Stories ${startOrder}–${endOrder}`,
      chapters: slice,
    });
  }
  return blocks;
}

export function getNextOriginsChapter(
  currentChapterId: string
): OriginsChapter | undefined {
  const idx = ORIGINS_CHAPTERS.findIndex((c) => c.id === currentChapterId);
  if (idx === -1 || idx + 1 >= ORIGINS_CHAPTERS.length) return undefined;
  return ORIGINS_CHAPTERS[idx + 1];
}

export function getPreviousOriginsChapter(
  currentChapterId: string
): OriginsChapter | undefined {
  const idx = ORIGINS_CHAPTERS.findIndex((c) => c.id === currentChapterId);
  if (idx <= 0) return undefined;
  return ORIGINS_CHAPTERS[idx - 1];
}

/**
 * Guaranteed offline / fallback StoryCard generator so all 100 stories and
 * future ripples work cleanly across all 4 tiers even without live API access.
 */
export function buildFallbackSeriesStory(
  chapter: OriginsChapter,
  tier: TierId
): StoryCard {
  const isKid = tier === "kindergarten";
  const isAdventurer = tier === "explorer";
  const isDeep = tier === "deep_diver";

  const bullets = isKid
    ? [
        `A long time ago (${chapter.yearLabel}), ${chapter.keyFigure} made an amazing discovery in ${chapter.locationName}.`,
        chapter.summary,
        `Because of this big idea, people in the future created ${chapter.futureRipples[0]?.title.toLowerCase() ?? "even more wonderful things"}!`,
      ]
    : isAdventurer
      ? [
          `Time Stamp: ${chapter.yearLabel} in ${chapter.locationName} (${chapter.historicalTerritory}).`,
          chapter.summary,
          `Trailblazer Spotlight: ${chapter.keyFigure} changed what humans thought was possible.`,
          `Future Chain Reaction: This breakthrough helped spark ${chapter.futureRipples.map((r) => r.title).slice(0, 2).join(" and ")}.`,
        ]
      : [
          `In ${chapter.yearLabel} (${chapter.historicalTerritory}), ${chapter.keyFigure} unlocked a turning point in human history: ${chapter.title}.`,
          chapter.summary,
          `This breakthrough echoed across future centuries, directly shaping ${chapter.futureRipples.map((r) => r.title).join(", ")}.`,
          chapter.whyItMattersFallback,
        ];

  return {
    id: `origins-${chapter.id}-${tier}`,
    tier,
    title: chapter.title,
    era_label: `${chapter.yearLabel} • Story #${chapter.chapterNumber}`,
    year: chapter.year,
    subject_tags: [chapter.subjectTag],
    hook: chapter.subtitle,
    story_bullets: bullets,
    why_it_matters_today: chapter.whyItMattersFallback,
    source_credit: "Facts&Maps Chronological Origins Archive",
    follow_up_prompts: [
      `How did ${chapter.keyFigure} pull this off?`,
      "What changed in everyday life right afterward?",
    ],
    image_search_query: chapter.imageSearchQuery,
    deep_dive: isDeep
      ? {
          timeline: [
            {
              year: chapter.yearLabel,
              label: `${chapter.title} (${chapter.locationName})`,
            },
            ...chapter.futureRipples.slice(0, 2).map((r) => ({
              year: r.yearLabel,
              label: r.title,
            })),
          ],
          historical_context: `Situated in ${chapter.historicalTerritory}, this milestone built upon earlier human capabilities and lowered the barrier for subsequent innovations across distant regions.`,
          competing_interpretations: [
            {
              viewpoint: "Single-Breakthrough Catalyst",
              argument: `Emphasizes how ${chapter.keyFigure} created a decisive leap that rapidly outpaced older practices.`,
            },
            {
              viewpoint: "Gradual Collective Evolution",
              argument:
                "Highlights how generations of unnamed craftspeople, traders, and independent regions refined the ingredients before a famous turning point emerged.",
            },
          ],
          further_references: [
            `${chapter.title} — World History Encyclopedia`,
            `Smithsonian & British Museum Collections: ${chapter.historicalTerritory}`,
          ],
        }
      : null,
    quiz_questions: [
      {
        question: `What major shift did "${chapter.title}" (${chapter.yearLabel}) unlock for humanity?`,
        options: [
          chapter.summary,
          "It ended all long-distance trade between neighboring regions.",
          "It was kept secret and never influenced later inventions.",
          "It only affected polar expeditions in the 21st century.",
        ],
        correct_index: 0,
        rationale: chapter.whyItMattersFallback,
        location_pin: {
          eligible: true,
          location_name: chapter.locationName,
          latitude: chapter.latitude,
          longitude: chapter.longitude,
          hint: `Look in ${chapter.region} (${chapter.historicalTerritory}).`,
        },
      },
    ],
  };
}

export function buildFallbackRippleStory(
  chapter: OriginsChapter,
  ripple: OriginsFutureRipple,
  tier: TierId
): StoryCard {
  const isDeep = tier === "deep_diver";
  return {
    id: `origins-ripple-${ripple.id}-${tier}`,
    tier,
    title: ripple.title,
    era_label: `${ripple.yearLabel} • Future Ripple`,
    year: chapter.year + 100,
    subject_tags: [chapter.subjectTag],
    hook: `Sparked by Story #${chapter.chapterNumber}: ${chapter.title}`,
    story_bullets: [
      `This milestone unfolded around ${ripple.yearLabel} in ${ripple.locationName}.`,
      ripple.connectionSummary,
      `It shows how ${chapter.title} (${chapter.yearLabel}) kept echoing forward into new eras and continents.`,
    ],
    why_it_matters_today: chapter.whyItMattersFallback,
    source_credit: "Facts&Maps Chronological Origins Archive",
    follow_up_prompts: [
      `How exactly did ${chapter.title} make this possible?`,
      "What happened next in this chain of history?",
    ],
    image_search_query: `${ripple.title} ${ripple.locationName}`,
    deep_dive: isDeep
      ? {
          timeline: [
            { year: chapter.yearLabel, label: `Origin: ${chapter.title}` },
            {
              year: ripple.yearLabel,
              label: `Future Ripple: ${ripple.title}`,
            },
          ],
          historical_context: ripple.connectionSummary,
          competing_interpretations: [
            {
              viewpoint: "Direct Technological Lineage",
              argument: `Traces a clear causal thread from ${chapter.title} directly to ${ripple.title}.`,
            },
            {
              viewpoint: "Convergent Social Demand",
              argument:
                "Argues that economic and demographic pressures in the later era were equally essential to turn earlier breakthroughs into new institutions.",
            },
          ],
          further_references: [
            `${ripple.title} — Historical Archives`,
            `Chain of Innovation from ${chapter.title}`,
          ],
        }
      : null,
    quiz_questions: [
      {
        question: `How was "${ripple.title}" connected to "${chapter.title}"?`,
        options: [
          ripple.connectionSummary,
          "They had no historical relationship at all.",
          "It reversed the original breakthrough completely.",
          "It took place before humans learned to use tools.",
        ],
        correct_index: 0,
        rationale: ripple.connectionSummary,
        location_pin: {
          eligible: true,
          location_name: ripple.locationName,
          latitude: ripple.latitude,
          longitude: ripple.longitude,
          hint: `Explore near ${ripple.locationName}.`,
        },
      },
    ],
  };
}
