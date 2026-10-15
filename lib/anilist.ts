import { getCache, setCache } from "./redis";
import type { AniListMedia, AniListMediaResponse, AniListPageResponse } from "@/types/anilist";

const ANILIST_API_URL = process.env.ANILIST_API_URL || "https://graphql.anilist.co";

// TTLs per query type (seconds)
const TTL = {
  search: 300, // 5 min
  detail: 3600, // 1 hr
  trending: 900, // 15 min
  seasonal: 86400, // 24 hr
  schedule: 900, // 15 min
} as const;

const MEDIA_CARD_FIELDS = `
  id
  title { romaji english native }
  coverImage { extraLarge large medium color }
  bannerImage
  averageScore
  status
  episodes
  season
  seasonYear
  genres
  format
`;

const SEARCH_QUERY = `
query ($search: String, $page: Int, $perPage: Int, $genre_in: [String], $status: MediaStatus, $season: MediaSeason, $seasonYear: Int, $format: MediaFormat, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { currentPage hasNextPage perPage total }
    media(search: $search, type: ANIME, genre_in: $genre_in, status: $status, season: $season, seasonYear: $seasonYear, format: $format, sort: $sort) {
      ${MEDIA_CARD_FIELDS}
    }
  }
}`;

const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id
    idMal
    title { romaji english native }
    coverImage { extraLarge large medium color }
    bannerImage
    description(asHtml: false)
    episodes
    duration
    status
    season
    seasonYear
    averageScore
    meanScore
    popularity
    trending
    genres
    format
    source
    tags { name rank }
    studios(isMain: true) { nodes { id name } }
    characters(sort: [ROLE, RELEVANCE], perPage: 12) {
      edges {
        node { id name { full } image { medium } }
        role
        voiceActors(language: JAPANESE) { id name { full } image { medium } }
      }
    }
    streamingEpisodes { title thumbnail site url }
    nextAiringEpisode { airingAt episode }
    relations {
      edges { node { id title { romaji } format coverImage { large } } relationType }
    }
    recommendations(sort: RATING_DESC, perPage: 12) {
      nodes { mediaRecommendation { id title { romaji english } coverImage { large } } }
    }
  }
}`;

const SCHEDULE_QUERY = `
query ($start: Int, $end: Int) {
  Page(perPage: 50) {
    airingSchedules(airingAt_greater: $start, airingAt_lesser: $end) {
      airingAt
      episode
      media {
        id
        title { romaji english }
        coverImage { large }
      }
    }
  }
}`;

async function anilistRequest<T>(
  query: string,
  variables: Record<string, unknown>,
  cacheKey: string,
  ttl: number
): Promise<T | null> {
  const cached = await getCache<T>(cacheKey);
  if (cached) return cached;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(ANILIST_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables }),
        next: { revalidate: ttl },
      });

      if (res.status === 429) {
        // Rate limited: exponential backoff with jitter
        const retryAfter = Number(res.headers.get("retry-after")) || 2;
        const delay = retryAfter * 1000 * Math.pow(2, attempt) + Math.random() * 500;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }

      if (!res.ok) return null;

      const json = (await res.json()) as { data: T; errors?: unknown };
      if (json.errors) return null;

      await setCache(cacheKey, json.data, ttl);
      return json.data;
    } catch {
      // network error — brief backoff then give up
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return null;
}

function hashParams(params: Record<string, unknown>): string {
  return Object.keys(params)
    .sort()
    .map((k) => `${k}=${JSON.stringify(params[k])}`)
    .join("&");
}

export async function searchAnime(
  query: string | null,
  page = 1,
  perPage = 20,
  filters: {
    genre?: string;
    status?: string;
    season?: string;
    year?: number;
    format?: string;
    sort?: string;
  } = {}
): Promise<AniListPageResponse["Page"] | null> {
  const variables: Record<string, unknown> = {
    search: query || undefined,
    page,
    perPage,
    genre_in: filters.genre ? [filters.genre] : undefined,
    status: filters.status || undefined,
    season: filters.season || undefined,
    seasonYear: filters.year || undefined,
    format: filters.format || undefined,
    sort: query ? "SEARCH_MATCH" : filters.sort || "POPULARITY_DESC",
  };
  const key = `anilist:search:${hashParams(variables)}`;
  const data = await anilistRequest<AniListPageResponse>(SEARCH_QUERY, variables, key, TTL.search);
  return data?.Page ?? null;
}

export async function getTrendingAnime(page = 1, perPage = 20): Promise<AniListMedia[]> {
  const variables = { page, perPage, sort: "TRENDING_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:trending:${hashParams(variables)}`,
    TTL.trending
  );
  return data?.Page.media ?? [];
}

export async function getTopAnime(page = 1, perPage = 20): Promise<AniListMedia[]> {
  const variables = { page, perPage, sort: "SCORE_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:top:${hashParams(variables)}`,
    TTL.trending
  );
  return data?.Page.media ?? [];
}

export async function getPopularAnime(page = 1, perPage = 20): Promise<AniListMedia[]> {
  const variables = { page, perPage, sort: "POPULARITY_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:popular:${hashParams(variables)}`,
    TTL.seasonal
  );
  return data?.Page.media ?? [];
}

export async function getCurrentlyAiring(perPage = 20): Promise<AniListMedia[]> {
  const variables = { page: 1, perPage, status: "RELEASING", sort: "POPULARITY_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:airing:${hashParams(variables)}`,
    TTL.trending
  );
  return data?.Page.media ?? [];
}

export async function getAnimeById(id: number): Promise<AniListMedia | null> {
  const data = await anilistRequest<AniListMediaResponse>(
    DETAIL_QUERY,
    { id },
    `anilist:detail:${id}`,
    TTL.detail
  );
  return data?.Media ?? null;
}

export async function getSeasonalAnime(
  season: string,
  year: number,
  page = 1,
  perPage = 20
): Promise<AniListPageResponse["Page"] | null> {
  const variables = { season: season.toUpperCase(), seasonYear: year, page, perPage, sort: "POPULARITY_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:seasonal:${hashParams(variables)}`,
    TTL.seasonal
  );
  return data?.Page ?? null;
}

export async function getAnimeByGenre(genre: string, page = 1, perPage = 20): Promise<AniListPageResponse["Page"] | null> {
  return searchAnime(null, page, perPage, { genre, sort: "POPULARITY_DESC" });
}

export async function getUpcomingAnime(page = 1, perPage = 20): Promise<AniListMedia[]> {
  const variables = { page, perPage, status: "NOT_YET_RELEASED", sort: "POPULARITY_DESC" };
  const data = await anilistRequest<AniListPageResponse>(
    SEARCH_QUERY,
    variables,
    `anilist:upcoming:${hashParams(variables)}`,
    TTL.trending
  );
  return data?.Page.media ?? [];
}

export async function getAiringSchedule(): Promise<AniListMedia[]> {
  const now = Math.floor(Date.now() / 1000);
  const weekEnd = now + 7 * 86400;
  const data = await anilistRequest<{
    Page: {
      airingSchedules: {
        airingAt: number;
        episode: number;
        media: { id: number; title: AniListMedia["title"]; coverImage: { large: string | null } };
      }[];
    };
  }>(SCHEDULE_QUERY, { start: now, end: weekEnd }, `schedule:${Math.floor(now / 3600)}`, TTL.schedule);

  const schedules = data?.Page.airingSchedules ?? [];
  // Dedupe per anime (ambil penayangan terdekat)
  const seen = new Set<number>();
  const out: AniListMedia[] = [];
  for (const s of schedules) {
    if (!s.media || seen.has(s.media.id)) continue;
    seen.add(s.media.id);
    out.push({
      id: s.media.id,
      title: s.media.title,
      coverImage: { large: s.media.coverImage?.large ?? null },
      nextAiringEpisode: { airingAt: s.airingAt, episode: s.episode },
      status: "RELEASING",
    } as AniListMedia);
  }
  return out;
}

export function getCurrentSeason(date = new Date()): { season: string; year: number } {
  const month = date.getMonth();
  const year = date.getFullYear();
  if (month < 3) return { season: "WINTER", year };
  if (month < 6) return { season: "SPRING", year };
  if (month < 9) return { season: "SUMMER", year };
  return { season: "FALL", year };
}

export function getNextSeason(date = new Date()): { season: string; year: number } {
  const { season, year } = getCurrentSeason(date);
  const order = ["WINTER", "SPRING", "SUMMER", "FALL"];
  const idx = order.indexOf(season);
  return idx === 3 ? { season: "WINTER", year: year + 1 } : { season: order[idx + 1], year };
}

const STUDIO_QUERY = `
query ($id: Int, $page: Int) {
  Studio(id: $id) {
    name
    media(page: $page, perPage: 24, sort: POPULARITY_DESC) {
      pageInfo { hasNextPage total }
      nodes { ${MEDIA_CARD_FIELDS} }
    }
  }
}`;

export async function getStudioAnime(
  id: number,
  page = 1
): Promise<{ name: string; media: AniListMedia[]; hasNextPage: boolean; total: number } | null> {
  const data = await anilistRequest<{
    Studio: {
      name: string;
      media: { pageInfo: { hasNextPage: boolean; total: number }; nodes: AniListMedia[] };
    };
  }>(STUDIO_QUERY, { id, page }, `anilist:studio:${id}:${page}`, TTL.seasonal);
  if (!data?.Studio) return null;
  return {
    name: data.Studio.name,
    media: data.Studio.media.nodes,
    hasNextPage: data.Studio.media.pageInfo.hasNextPage,
    total: data.Studio.media.pageInfo.total,
  };
}
