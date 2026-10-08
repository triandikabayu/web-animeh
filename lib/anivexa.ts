import { getCache, setCache } from "./redis";
import { signedStreamUrl } from "./stream-sign";
import type { VideoSource } from "./video-providers";

const ANIVEXA_API_URL = process.env.ANIVEXA_API_URL || "http://localhost:4000";

interface AnivexaEpisodesResponse {
  mappings?: { id: number; malId?: number; title?: string };
  [provider: string]: unknown;
}

interface AnivexaWatchResponse {
  sources?: { name?: string; url: string; quality?: string }[];
  streams?: { url: string; quality?: string; name?: string }[];
}

// Token nexabloom/anizone = base64 "epoch|hash" — kadang anivexa meng-cache
// URL yang tokennya sudah mati. Deteksi sebelum dipakai/di-cache.
export function anivexaTokenExpired(url: string): boolean {
  const m = url.match(/[?&]token=([^&]+)/);
  if (!m) return false;
  try {
    const head = Buffer.from(decodeURIComponent(m[1]), "base64").toString("utf8");
    const epoch = parseInt(head.split("|")[0], 10);
    return Number.isFinite(epoch) && epoch * 1000 <= Date.now();
  } catch {
    return false;
  }
}

// Provider yang terbukti return direct HLS .m3u8 (urutan = preferensi)
const PREFERRED_PROVIDERS = ["anizone", "aniwaves", "animegg", "mkissa"];

// ponytail: aggregator cold call ~75s (14 provider + captcha retry) —
// cache episodes di Redis 1 jam supaya episode 2+ instan.
async function fetchEpisodes(anilistId: number, refresh = false): Promise<AnivexaEpisodesResponse | null> {
  const cacheKey = `anivexa:eps:${anilistId}`;
  if (!refresh) {
    const cached = await getCache<AnivexaEpisodesResponse>(cacheKey);
    if (cached) return cached;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  try {
    const res = await fetch(`${ANIVEXA_API_URL}/episodes/${anilistId}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as AnivexaEpisodesResponse;
    // Hanya cache agregate yang benar-benar berisi episode —
    // agregate kosong (provider lambat) tidak boleh mengotori cache 1 jam
    const hasContent =
      data &&
      typeof data === "object" &&
      Object.keys(data).some((k) => {
        if (["page", "type", "mappings"].includes(k)) return false;
        const pr = data[k] as { episodes?: { sub?: unknown[] } };
        const subs = pr?.episodes?.sub;
        return Array.isArray(subs) && subs.length > 0;
      });
    if (hasContent) {
      await setCache(cacheKey, data, 3600);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export interface AnivexaEpisodeMeta {
  number: number;
  title?: string | null;
  description?: string | null;
  image?: string | null;
}

/** Meta episode (thumbnail TVDB + deskripsi) untuk episode list di watch page */
export async function anivexaEpisodeMeta(anilistId: number, refresh = false): Promise<AnivexaEpisodeMeta[]> {
  const cacheKey = `anivexa:meta:${anilistId}`;
  if (!refresh) {
    const cached = await getCache<AnivexaEpisodeMeta[]>(cacheKey);
    if (cached && cached.length > 0) return cached;
  }

  try {
    const data = await fetchEpisodes(anilistId, refresh);
    if (!data) return [];

    // Iterasi SEMUA provider yang punya episode, urut preferensi dulu
    const providersWithEps = Object.keys(data)
      .filter((k) => !["page", "type", "mappings"].includes(k))
      .sort((a, b) => {
        const ia = PREFERRED_PROVIDERS.indexOf(a);
        const ib = PREFERRED_PROVIDERS.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

    for (const provider of providersWithEps) {
      const pr = data[provider] as
        | { episodes?: { sub?: { number?: number; title?: string; description?: string; image?: string }[] } }
        | undefined;
      const subEps = pr?.episodes?.sub;
      if (!Array.isArray(subEps) || subEps.length === 0) continue;
      const meta = subEps
        .filter((e) => e.number != null)
        .map((e) => ({
          number: e.number as number,
          title: e.title ?? null,
          description: e.description ?? null,
          image: e.image ?? null,
        }));
      if (meta.length > 0) {
        await setCache(cacheKey, meta, 3600);
        return meta;
      }
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Anivexa aggregator: AniList ID → direct HLS stream.
 * Flow: /episodes/:anilistId (cari episode id per provider)
 *       → /watch/:provider/:anilistId/sub/:provider-:ep (stream .m3u8)
 */
export async function anivexaSources(anilistId: number, episode: number, refresh = false): Promise<VideoSource | null> {
  const cacheKey = `anivexa:src:${anilistId}:${episode}`;
  if (!refresh) {
    const cached = await getCache<VideoSource>(cacheKey);
    if (cached) return cached;
  }

  try {
    const data = await fetchEpisodes(anilistId, refresh);
    if (!data) return null;

    // Cari episode id dari provider yang hidup, urut preferensi
    let watchPath: string | null = null;
    let providerName = "";
    for (const provider of PREFERRED_PROVIDERS) {
      const pr = data[provider] as
        | { episodes?: { sub?: { id: string; number?: number }[] } }
        | { error?: unknown }
        | undefined;
      const subEps = pr && "episodes" in pr ? pr.episodes?.sub : undefined;
      if (!Array.isArray(subEps)) continue;
      const ep = subEps.find((e) => e.number === episode) || subEps[episode - 1];
      if (ep?.id) {
        watchPath = ep.id;
        providerName = provider;
        break;
      }
    }
    if (!watchPath) return null;

    // Resolve stream
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const watchRes = await fetch(`${ANIVEXA_API_URL}/${watchPath}`, {
      signal: controller.signal,
      cache: "no-store",
    }).finally(() => clearTimeout(timeout));
    if (!watchRes.ok) return null;
    const watch = (await watchRes.json()) as AnivexaWatchResponse;
    const allStreams = [...(watch.streams ?? []), ...(watch.sources ?? [])];

    // Prioritaskan direct .m3u8 yang token-nya masih hidup
    const hls = allStreams.find(
      (s) => s.url?.includes(".m3u8") && !anivexaTokenExpired(s.url)
    );
    if (!hls?.url) return null;

    const source: VideoSource = {
      id: `anivexa-${providerName}`,
      provider: `hls-${providerName}`,
      type: "hls",
      // Lewat proxy internal bertanda tangan: CDN punya CORS terbatas
      url: signedStreamUrl(hls.url),
    };
    await setCache(cacheKey, source, 600);
    return source;
  } catch (e) {
    console.warn("[anivexa] failed:", e instanceof Error ? e.message : e);
    return null;
  }
}
