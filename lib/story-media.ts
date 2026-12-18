import type { StoryImage } from "@/types/game";

const USER_AGENT =
  "FactsAndMaps/1.0 (https://factsandmaps.vercel.app; educational history discovery game)";
const LOOKUP_TIMEOUT_MS = 2600;
const TOTAL_RESOLVE_BUDGET_MS = 4000;
const MAX_CACHE_ENTRIES = 300;

const imageCache = new Map<string, StoryImage | null>();

function setCache(key: string, value: StoryImage | null) {
  if (imageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey) imageCache.delete(oldestKey);
  }
  imageCache.set(key, value);
}

function stripHtml(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isUsableVisualFile(titleOrUrl: string, mime?: string): boolean {
  const lower = titleOrUrl.toLowerCase();
  if (mime && !mime.startsWith("image/")) return false;
  if (mime && (mime.includes("svg") || mime.includes("tiff") || mime.includes("djvu"))) {
    return false;
  }
  if (
    lower.endsWith(".svg") ||
    lower.endsWith(".ogg") ||
    lower.endsWith(".ogv") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".pdf") ||
    lower.endsWith(".tif") ||
    lower.endsWith(".tiff") ||
    lower.endsWith(".djvu")
  ) {
    return false;
  }
  const blockedPatterns = [
    "commons-logo",
    "wiki_letter",
    "question_book",
    "disambig",
    "flag_of_",
    "coat_of_arms",
    "emblem_of_",
    "seal_of_",
    "red_pog",
    "locator_map_blank",
    "ambox_",
    "padlock",
    "nuvola_",
    "crystal_clear",
    "edit-clear",
    "icon",
  ];
  return !blockedPatterns.some((pat) => lower.includes(pat));
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface WikimediaImageInfo {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  width?: number;
  height?: number;
  extmetadata?: {
    Artist?: { value?: string };
    Credit?: { value?: string };
    LicenseShortName?: { value?: string };
    ObjectName?: { value?: string };
    ImageDescription?: { value?: string };
  };
}

function buildWikimediaStoryImage(
  fileTitle: string,
  info: WikimediaImageInfo,
  fallbackCaption: string
): StoryImage | null {
  const imgUrl = info.thumburl || info.url;
  if (!imgUrl) return null;
  if (!isUsableVisualFile(fileTitle, info.mime)) return null;
  if (typeof info.width === "number" && info.width < 260) return null;

  const meta = info.extmetadata ?? {};
  const artist = stripHtml(meta.Artist?.value);
  const credit = stripHtml(meta.Credit?.value);
  const license = stripHtml(meta.LicenseShortName?.value) || "Wikimedia Commons";
  const objectName = stripHtml(meta.ObjectName?.value);
  const rawDesc = stripHtml(meta.ImageDescription?.value);

  const attributionBase = artist || credit || "Wikimedia Commons contributor";
  const shortAttribution =
    attributionBase.length > 90
      ? `${attributionBase.slice(0, 87).trim()}...`
      : attributionBase;

  const captionCandidate = objectName || rawDesc || fallbackCaption;
  const cleanCaption =
    captionCandidate.length > 140
      ? `${captionCandidate.slice(0, 137).trim()}...`
      : captionCandidate;

  const sourceUrl =
    info.descriptionurl ||
    `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle.replace(/ /g, "_"))}`;

  return {
    url: imgUrl,
    alt: cleanCaption || fallbackCaption,
    caption: cleanCaption || fallbackCaption,
    attribution: shortAttribution,
    license,
    sourceName: "Wikimedia Commons",
    sourceUrl,
  };
}

async function fetchWikimediaFileInfo(
  fileTitle: string,
  fallbackCaption: string
): Promise<StoryImage | null> {
  const normalizedTitle = fileTitle.startsWith("File:")
    ? fileTitle
    : `File:${fileTitle}`;

  const url =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      titles: normalizedTitle,
      prop: "imageinfo",
      iiprop: "url|extmetadata|mime|size",
      iiurlwidth: "960",
      format: "json",
      origin: "*",
    }).toString();

  const data = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<
        string,
        { title?: string; imageinfo?: WikimediaImageInfo[] }
      >;
    };
  }>(url);

  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (info) {
      const built = buildWikimediaStoryImage(
        page.title || normalizedTitle,
        info,
        fallbackCaption
      );
      if (built) return built;
    }
  }
  return null;
}

/**
 * Strategy 1: Find the matching English Wikipedia article and inspect its lead image
 * (or inline historical images when no lead pageimage is set) via Wikimedia Commons
 * metadata so we get an authoritative, curated archival visual + full license attribution.
 */
async function searchViaWikipedia(
  query: string,
  fallbackCaption: string
): Promise<StoryImage | null> {
  const url =
    "https://en.wikipedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: "3",
      prop: "pageimages|images",
      piprop: "name",
      imlimit: "5",
      format: "json",
      origin: "*",
    }).toString();

  const data = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          title?: string;
          pageimage?: string;
          images?: Array<{ title?: string }>;
        }
      >;
    };
  }>(url);

  const pages = data?.query?.pages
    ? Object.values(data.query.pages).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      )
    : [];

  for (const page of pages) {
    const candidateFiles: string[] = [];
    if (page.pageimage && isUsableVisualFile(page.pageimage)) {
      candidateFiles.push(page.pageimage);
    }
    if (Array.isArray(page.images)) {
      for (const img of page.images) {
        if (img.title && isUsableVisualFile(img.title)) {
          candidateFiles.push(img.title);
        }
      }
    }

    for (const fileTitle of candidateFiles.slice(0, 3)) {
      const fromCommons = await fetchWikimediaFileInfo(
        fileTitle,
        page.title || fallbackCaption
      );
      if (fromCommons) return fromCommons;

      // Fallback check on en.wikipedia directly in case the file is hosted locally there
      const normalized = fileTitle.startsWith("File:")
        ? fileTitle
        : `File:${fileTitle}`;
      const localUrl =
        "https://en.wikipedia.org/w/api.php?" +
        new URLSearchParams({
          action: "query",
          titles: normalized,
          prop: "imageinfo",
          iiprop: "url|extmetadata|mime|size",
          iiurlwidth: "960",
          format: "json",
          origin: "*",
        }).toString();

      const localData = await fetchJsonWithTimeout<{
        query?: {
          pages?: Record<
            string,
            { title?: string; imageinfo?: WikimediaImageInfo[] }
          >;
        };
      }>(localUrl);

      const localPages = localData?.query?.pages
        ? Object.values(localData.query.pages)
        : [];
      for (const lp of localPages) {
        const info = lp.imageinfo?.[0];
        if (info) {
          const built = buildWikimediaStoryImage(
            lp.title || normalized,
            info,
            page.title || fallbackCaption
          );
          if (built) return built;
        }
      }
    }
  }

  return null;
}

/**
 * Strategy 2: Search Wikimedia Commons directly for authentic photographs, paintings,
 * illustrations, historical artifacts, or vintage maps.
 */
async function searchViaWikimediaCommons(
  query: string,
  fallbackCaption: string
): Promise<StoryImage | null> {
  const url =
    "https://commons.wikimedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      generator: "search",
      gsrnamespace: "6",
      gsrsearch: query,
      gsrlimit: "5",
      prop: "imageinfo",
      iiprop: "url|extmetadata|mime|size",
      iiurlwidth: "960",
      format: "json",
      origin: "*",
    }).toString();

  const data = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<
        string,
        { index?: number; title?: string; imageinfo?: WikimediaImageInfo[] }
      >;
    };
  }>(url);

  const pages = data?.query?.pages
    ? Object.values(data.query.pages).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      )
    : [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const built = buildWikimediaStoryImage(
      page.title || query,
      info,
      fallbackCaption
    );
    if (built) return built;
  }

  return null;
}

/**
 * Strategy 3: Fallback to The Metropolitan Museum of Art Open Access Collection
 * for authentic historical artifacts, paintings, and illustrations.
 */
async function searchViaMetMuseum(
  query: string,
  fallbackCaption: string
): Promise<StoryImage | null> {
  const searchUrl =
    "https://collectionapi.metmuseum.org/public/collection/v1/search?" +
    new URLSearchParams({ hasImages: "true", q: query }).toString();

  const searchRes = await fetchJsonWithTimeout<{
    objectIDs?: number[] | null;
  }>(searchUrl);

  const ids = searchRes?.objectIDs?.slice(0, 3) ?? [];
  for (const id of ids) {
    const obj = await fetchJsonWithTimeout<{
      title?: string;
      artistDisplayName?: string;
      culture?: string;
      objectDate?: string;
      primaryImageSmall?: string;
      primaryImage?: string;
      isPublicDomain?: boolean;
      objectURL?: string;
    }>(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);

    const imgUrl = obj?.primaryImageSmall || obj?.primaryImage;
    if (!imgUrl || !obj?.isPublicDomain) continue;

    const attribution =
      obj.artistDisplayName || obj.culture || "The Metropolitan Museum of Art";
    const caption = obj.title
      ? obj.objectDate
        ? `${obj.title} (${obj.objectDate})`
        : obj.title
      : fallbackCaption;

    return {
      url: imgUrl,
      alt: caption,
      caption,
      attribution,
      license: "Public Domain (CC0)",
      sourceName: "The Metropolitan Museum of Art",
      sourceUrl:
        obj.objectURL ||
        `https://www.metmuseum.org/art/collection/search/${id}`,
    };
  }

  return null;
}

/**
 * Resolves an authentic, attributed historical photograph, painting, illustration,
 * artifact, or map for a story. Returns null cleanly if no suitable real image is found.
 * Never fabricates images.
 */
export async function resolveStoryImage(
  searchQuery: string | undefined,
  storyTitle: string
): Promise<StoryImage | null> {
  const cleanQuery = (searchQuery || storyTitle)
    .replace(/[!?:"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleanQuery) return null;

  const cacheKey = cleanQuery.toLowerCase();
  if (imageCache.has(cacheKey)) {
    return imageCache.get(cacheKey) ?? null;
  }

  const startedAt = Date.now();
  const hasBudget = () => Date.now() - startedAt < TOTAL_RESOLVE_BUDGET_MS;

  // Try Wikipedia article images -> Wikimedia Commons -> Met Museum Open Access
  let found = await searchViaWikipedia(cleanQuery, storyTitle);
  if (!found && hasBudget()) {
    found = await searchViaWikimediaCommons(cleanQuery, storyTitle);
  }
  if (!found && hasBudget()) {
    found = await searchViaMetMuseum(cleanQuery, storyTitle);
  }

  setCache(cacheKey, found);
  return found;
}
