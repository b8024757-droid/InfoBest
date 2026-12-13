import {
  ArticleSection,
  FetchErrorKind,
  ImageAttribution,
  SearchMatch,
  WikipediaArticle,
} from '../types/article';

export class WikipediaFetchError extends Error {
  kind: FetchErrorKind;

  constructor(kind: FetchErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

const EXCLUDED_SECTION_TITLES = new Set([
  'see also',
  'references',
  'external links',
  'further reading',
  'notes',
  'bibliography',
  'sources',
  'footnotes',
]);

const QUESTION_PREFIX_PATTERN =
  /^(?:what\s+(?:is|are|was|were)\s+(?:a|an|the)?\s*|who\s+(?:is|are|was|were|invented|discovered|created|founded)\s+(?:a|an|the)?\s*|where\s+(?:is|are|was|were)\s+(?:a|an|the)?\s*|when\s+(?:did|was|were)\s+(?:a|an|the)?\s*|how\s+(?:do|does|did|is|are|can)\s+(?:a|an|the)?\s*|why\s+(?:is|are|do|does|did)\s+(?:a|an|the)?\s*|explain\s+(?:about\s+)?(?:a|an|the)?\s*|define\s+(?:a|an|the)?\s*|tell\s+me\s+about\s+(?:a|an|the)?\s*)/i;

const articleCache = new Map<string, WikipediaArticle>();

export function cleanSearchQuery(rawQuery: string): string {
  const trimmed = rawQuery.trim().replace(/[?!.]+$/, '').trim();
  const stripped = trimmed.replace(QUESTION_PREFIX_PATTERN, '').trim();
  return stripped.length >= 2 ? stripped : trimmed;
}

function stripHtmlTags(input: string): string {
  if (!input) return '';
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseWikipediaExtract(rawExtract: string): ArticleSection[] {
  const text = (rawExtract || '').trim();
  if (!text) return [];

  const lines = text.split('\n');
  const sections: ArticleSection[] = [];
  let currentTitle = 'Overview';
  let currentParagraphs: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const headingMatch = line.match(/^==\s*(.+?)\s*==$/);
    if (headingMatch) {
      const headingName = headingMatch[1].replace(/^=+\s*|\s*=+$/g, '').trim();
      if (currentParagraphs.length > 0) {
        sections.push({
          title: currentTitle,
          paragraphs: currentParagraphs,
        });
      }
      if (EXCLUDED_SECTION_TITLES.has(headingName.toLowerCase())) {
        currentTitle = '__SKIP__';
        currentParagraphs = [];
      } else {
        currentTitle = headingName;
        currentParagraphs = [];
      }
      continue;
    }

    if (line.startsWith('===') && line.endsWith('===')) {
      continue;
    }

    if (currentTitle !== '__SKIP__') {
      currentParagraphs.push(line);
    }
  }

  if (currentTitle !== '__SKIP__' && currentParagraphs.length > 0) {
    sections.push({
      title: currentTitle,
      paragraphs: currentParagraphs,
    });
  }

  return sections.slice(0, 5).map((section) => ({
    ...section,
    paragraphs: section.paragraphs.slice(0, 3),
  }));
}

export async function fetchOpenSearchSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const cleaned = cleanSearchQuery(query);
  if (cleaned.length < 2) return [];

  const url = `https://en.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&limit=6&search=${encodeURIComponent(
    cleaned,
  )}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as unknown;
  if (Array.isArray(data) && Array.isArray(data[1])) {
    return data[1].filter((item): item is string => typeof item === 'string');
  }
  return [];
}

interface ActionSearchResponse {
  query?: {
    search?: Array<{
      title?: string;
      snippet?: string;
    }>;
  };
}

interface ActionPageResponse {
  query?: {
    pages?: Array<{
      missing?: boolean;
      title?: string;
      description?: string;
      fullurl?: string;
      extract?: string;
      pageimage?: string;
      original?: { source?: string };
      thumbnail?: { source?: string };
      pageprops?: { disambiguation?: string };
      categories?: Array<{ title?: string }>;
      links?: Array<{ title?: string }>;
      extlinks?: Array<{ url?: string }>;
    }>;
  };
}

interface ImageInfoResponse {
  query?: {
    pages?: Array<{
      imageinfo?: Array<{
        descriptionurl?: string;
        extmetadata?: {
          Artist?: { value?: string };
          LicenseShortName?: { value?: string };
          LicenseUrl?: { value?: string };
        };
      }>;
    }>;
  };
}

async function searchWikipediaMatches(
  query: string,
  signal?: AbortSignal,
): Promise<SearchMatch[]> {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&formatversion=2&origin=*&srlimit=6&srsearch=${encodeURIComponent(
    query,
  )}`;
  const res = await fetch(searchUrl, { signal });
  if (res.status === 429) {
    throw new WikipediaFetchError(
      'network_error',
      'Wikipedia is temporarily rate-limiting requests. Please wait a moment and try again.',
    );
  }
  if (!res.ok) {
    throw new WikipediaFetchError(
      'network_error',
      'Unable to reach Wikipedia search service.',
    );
  }
  const data = (await res.json()) as ActionSearchResponse;
  const hits = data.query?.search || [];
  return hits
    .filter((hit): hit is { title: string; snippet?: string } =>
      Boolean(hit.title),
    )
    .map((hit) => ({
      title: hit.title,
      snippet: stripHtmlTags(hit.snippet || ''),
    }));
}

async function fetchImageAttribution(
  fileName: string,
  signal?: AbortSignal,
): Promise<ImageAttribution | null> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
      `File:${fileName}`,
    )}&prop=imageinfo&iiprop=extmetadata|url&format=json&formatversion=2&origin=*`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as ImageInfoResponse;
    const info = data.query?.pages?.[0]?.imageinfo?.[0];
    if (!info) return null;

    const meta = info.extmetadata;
    const artist = meta?.Artist?.value
      ? stripHtmlTags(meta.Artist.value)
      : null;
    const license = meta?.LicenseShortName?.value
      ? stripHtmlTags(meta.LicenseShortName.value)
      : null;
    const licenseUrl = meta?.LicenseUrl?.value || null;
    const descriptionUrl = info.descriptionurl || null;

    if (!artist && !license && !descriptionUrl) return null;
    return {
      artist:
        artist && artist.length > 80 ? `${artist.slice(0, 77)}...` : artist,
      license,
      licenseUrl,
      descriptionUrl,
    };
  } catch {
    return null;
  }
}

export async function fetchWikipediaArticle(
  rawQuery: string,
  signal?: AbortSignal,
): Promise<WikipediaArticle> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    throw new WikipediaFetchError('not_found', 'Search query is empty.');
  }

  const cacheKey = trimmed.toLowerCase();
  const cached = articleCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const cleaned = cleanSearchQuery(trimmed);

  try {
    let matches = await searchWikipediaMatches(cleaned, signal);
    if (matches.length === 0 && cleaned !== trimmed) {
      matches = await searchWikipediaMatches(trimmed, signal);
    }

    if (matches.length === 0) {
      throw new WikipediaFetchError(
        'not_found',
        'No matching Wikipedia article found.',
      );
    }

    const exactMatch = matches.find(
      (m) => m.title.toLowerCase() === cleaned.toLowerCase(),
    );
    const chosenTitle = exactMatch ? exactMatch.title : matches[0].title;

    const pageUrl = `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&titles=${encodeURIComponent(
      chosenTitle,
    )}&prop=extracts|pageimages|info|description|pageprops|links|extlinks|categories&inprop=url&piprop=original|thumbnail|name&pithumbsize=1000&explaintext=1&exsectionformat=wiki&plnamespace=0&pllimit=24&ellimit=40&cllimit=20&clshow=!hidden`;

    const pageRes = await fetch(pageUrl, { signal });
    if (pageRes.status === 429) {
      throw new WikipediaFetchError(
        'network_error',
        'Wikipedia is temporarily rate-limiting requests. Please wait a moment and try again.',
      );
    }
    if (!pageRes.ok) {
      throw new WikipediaFetchError(
        'network_error',
        'Unable to retrieve article content from Wikipedia.',
      );
    }

    const pageData = (await pageRes.json()) as ActionPageResponse;
    const page = pageData.query?.pages?.[0];

    if (!page || page.missing || !page.title) {
      throw new WikipediaFetchError(
        'not_found',
        'No matching Wikipedia article found.',
      );
    }

    const title = page.title;
    const isDisambiguation = Boolean(
      page.pageprops && 'disambiguation' in page.pageprops,
    );
    const articleUrl =
      page.fullurl ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent(
        title.replace(/\s+/g, '_'),
      )}`;

    const sections = parseWikipediaExtract(page.extract || '');
    const categories = Array.isArray(page.categories)
      ? page.categories
          .map((cat) => cat.title?.replace(/^Category:/i, '').trim())
          .filter((name): name is string => Boolean(name))
      : [];

    const relatedTopics: string[] = [];
    const seenRelated = new Set<string>([title.toLowerCase()]);

    if (Array.isArray(page.links)) {
      for (const link of page.links) {
        const candidate = link.title?.trim();
        if (!candidate) continue;
        const lower = candidate.toLowerCase();
        if (
          seenRelated.has(lower) ||
          candidate.includes('(identifier)') ||
          candidate.startsWith('List of')
        ) {
          continue;
        }
        seenRelated.add(lower);
        relatedTopics.push(candidate);
        if (relatedTopics.length >= 6) break;
      }
    }

    const alternativeMatches = matches.filter(
      (match) => match.title.toLowerCase() !== title.toLowerCase(),
    );

    if (relatedTopics.length === 0 && alternativeMatches.length > 0) {
      for (const alt of alternativeMatches) {
        if (!seenRelated.has(alt.title.toLowerCase())) {
          seenRelated.add(alt.title.toLowerCase());
          relatedTopics.push(alt.title);
        }
      }
    }

    const externalPdfUrls = Array.isArray(page.extlinks)
      ? page.extlinks
          .map((item) => item.url)
          .filter(
            (u): u is string =>
              typeof u === 'string' &&
              u.startsWith('https://') &&
              /\.pdf($|\?)/i.test(u),
          )
          .slice(0, 3)
      : [];

    const imageUrl = page.original?.source || page.thumbnail?.source || null;
    const imageAttribution =
      imageUrl && page.pageimage
        ? await fetchImageAttribution(page.pageimage, signal)
        : null;

    const article: WikipediaArticle = {
      title,
      subtitle: page.description || 'Retrieved directly from Wikipedia',
      url: articleUrl,
      isDisambiguation,
      imageUrl,
      imageAlt: title,
      imageAttribution,
      sections,
      categories,
      relatedTopics,
      alternativeMatches: alternativeMatches.slice(0, 4),
      externalPdfUrls,
    };

    articleCache.set(cacheKey, article);
    articleCache.set(title.toLowerCase(), article);
    return article;
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw err;
    }
    if (err instanceof WikipediaFetchError) {
      throw err;
    }
    throw new WikipediaFetchError(
      'network_error',
      'Unable to connect to Wikipedia. Please check your connection and try again.',
    );
  }
}
