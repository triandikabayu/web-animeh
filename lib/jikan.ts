import { getCache, setCache } from "./redis";
import type { AniListMedia } from "@/types/anilist";

const JIKAN_API_URL = process.env.JIKAN_API_URL || "https://api.jikan.moe/v4";

// ponytail: 343ms spacing = ~3 req/sec, Jikan's documented rate limit
let lastRequestAt = 0;
const MIN_INTERVAL = 350;

async function throttle() {
  const now = Date.now();
  const wait = lastRequestAt + MIN_INTERVAL - now;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestAt = Date.now();
}

interface JikanAnime {
  mal_id: number;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  images: { jpg: { large_image_url: string }; webp: { large_image_url: string } };
  score: number | null;
  episodes: number | null;
  status: string;
  season: string | null;
  year: number | null;
  genres: { name: string }[];
  synopsis: string | null;
}

function mapJikanToMedia(a: JikanAnime): AniListMedia {
  const statusMap: Record<string, string> = {
    "Currently Airing": "RELEASING",
    "Finished Airing": "FINISHED",
    "Not yet aired": "NOT_YET_RELEASED",
  };
  return {
    id: a.mal_id,
    idMal: a.mal_id,
    title: { romaji: a.title, english: a.title_english, native: a.title_japanese },
    coverImage: { large: a.images.webp.large_image_url || a.images.jpg.large_image_url },
    description: a.synopsis,
    episodes: a.episodes,
    status: statusMap[a.status] || a.status,
    season: a.season?.toUpperCase() || null,
    seasonYear: a.year,
    averageScore: a.score ? Math.round(a.score * 10) : null,
    genres: a.genres?.map((g) => g.name) ?? [],
  };
}

async function jikanFetch<T>(path: string, cacheKey: string, ttl = 900): Promise<T | null> {
  const cached = await getCache<T>(cacheKey);
  if (cached) return cached;

  for (let attempt = 0; attempt < 2; attempt++) {
    await throttle();
    try {
      const res = await fetch(`${JIKAN_API_URL}${path}`, { next: { revalidate: ttl } });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) return null;
      const json = (await res.json()) as { data: T };
      await setCache(cacheKey, json.data, ttl);
      return json.data;
    } catch {
      return null;
    }
  }
  return null;
}

export async function searchAnimeFallback(query: string): Promise<AniListMedia[]> {
  const data = await jikanFetch<JikanAnime[]>(`/anime?q=${encodeURIComponent(query)}&limit=20&sfw`, `jikan:search:${query}`);
  return data ? data.map(mapJikanToMedia) : [];
}

export async function getTopAnimeFallback(): Promise<AniListMedia[]> {
  const data = await jikanFetch<JikanAnime[]>("/top/anime?limit=20", "jikan:top", 900);
  return data ? data.map(mapJikanToMedia) : [];
}
