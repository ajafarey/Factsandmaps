const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "had", "has",
  "have", "he", "her", "his", "how", "in", "into", "is", "it", "its", "made",
  "make", "more", "most", "new", "of", "on", "one", "or", "our", "out", "over",
  "people", "secret", "she", "story", "that", "the", "their", "them", "they",
  "this", "time", "to", "two", "up", "was", "we", "were", "what", "when",
  "where", "which", "who", "why", "with", "world", "great", "first", "ancient",
  "history", "historical", "century", "era", "year", "years", "built", "saved",
  "changed", "discovered", "invented", "became", "little", "big", "giant",
  "amazing", "surprising", "strange", "weird", "hidden", "lost", "secret",
  "true", "real", "war", "king", "queen", "emperor", "empire", "city", "island",
]);

export function normalizeDedupText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractDistinctiveKeywords(text: string): string[] {
  const norm = normalizeDedupText(text);
  if (!norm) return [];
  const words = norm.split(" ").filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

/**
 * Checks whether a candidate story repeats an already-seen story across ANY tier,
 * catching both exact title repeats and rephrased titles covering the same event/subject.
 */
export function isDuplicateStory(
  candidateTitle: string,
  candidateImageQuery: string | undefined,
  seenEntries: string[]
): boolean {
  if (!seenEntries || seenEntries.length === 0) return false;

  const normTitle = normalizeDedupText(candidateTitle);
  const normQuery = candidateImageQuery
    ? normalizeDedupText(candidateImageQuery)
    : "";
  const candidateTokens = new Set([
    ...extractDistinctiveKeywords(candidateTitle),
    ...extractDistinctiveKeywords(candidateImageQuery ?? ""),
  ]);

  for (const rawSeen of seenEntries) {
    const normSeen = normalizeDedupText(rawSeen);
    if (!normSeen) continue;

    // 1. Exact or strong substring match
    if (normTitle === normSeen) return true;
    if (normQuery && normQuery === normSeen) return true;
    if (
      normSeen.length >= 10 &&
      (normTitle.includes(normSeen) || normSeen.includes(normTitle))
    ) {
      return true;
    }

    // 2. Distinctive keyword overlap (catches e.g. "Great Molasses Flood" vs "Boston's 1919 Sticky Molasses Flood")
    const seenTokens = extractDistinctiveKeywords(rawSeen);
    if (seenTokens.length === 0 || candidateTokens.size === 0) continue;

    let overlap = 0;
    for (const tok of seenTokens) {
      if (candidateTokens.has(tok)) overlap++;
    }

    const minSize = Math.min(seenTokens.length, candidateTokens.size);
    if (overlap >= 2 && overlap / minSize >= 0.5) {
      return true;
    }
    // Single rare distinctive proper noun / subject match (>= 8 chars, e.g. "antikythera", "molasses", "lascaux", "tutankhamun")
    if (overlap === 1 && minSize <= 2) {
      const matchedLong = seenTokens.some(
        (tok) => tok.length >= 8 && candidateTokens.has(tok)
      );
      if (matchedLong) return true;
    }
  }

  return false;
}

export function buildExclusionTokensForStory(story: {
  title: string;
  image_search_query?: string;
}): string[] {
  const entries = [story.title.trim()];
  const imgQ = story.image_search_query?.trim();
  if (imgQ && normalizeDedupText(imgQ) !== normalizeDedupText(story.title)) {
    entries.push(imgQ);
  }
  return entries.filter(Boolean);
}
