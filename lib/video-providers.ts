import { getCache, setCache } from "./redis";
import { anivexaSources } from "./anivexa";
import { hianimeSources } from "./hianime";
import { animexSources } from "./animex";

export interface VideoQuality {
  label: "360p" | "480p" | "720p" | "1080p" | "default";
  url: string;
}

export interface VideoSource {
  id: string;
  provider: string;
  type: "hls" | "embed";
  url: string;
  qualities?: VideoQuality[];
  subtitles?: { lang: string; url: string; label?: string }[];
  headers?: Record<string, string>;
}

/**
 * Hybrid source resolver with fallback chain:
 * Tier 1: Hianime (port ani-cli) + Anivexa — direct HLS .m3u8 via proxy
 * Tier 2: tidak ada — hanya HLS langsung
 */
export async function resolveSources(
  anilistId: number,
  episode: number,
  title?: string,
  refresh = false
): Promise<VideoSource[]> {
  const cacheKey = `sources:${anilistId}:${episode}`;
  if (!refresh) {
    const cached = await getCache<VideoSource[]>(cacheKey);
    if (cached && cached.length > 0) return cached;
  }

  const sources: VideoSource[] = [];

  // Hanya HLS langsung — satu provider gagal tidak menjatuhkan yang lain
  const safe = async <T,>(p: Promise<T>): Promise<T | null> => {
    try {
      return await p;
    } catch (e) {
      console.warn("[sources] provider failed:", e instanceof Error ? e.message : e);
      return null;
    }
  };

  // Paralel + deadline 25s: provider lambat ditinggalkan (bisa muncul di refresh
  // berikutnya dari cache-nya sendiri), yang cepat langsung tayang
  const [hianime, hls, animex] = await Promise.all([
    safe(Promise.race([
      hianimeSources(title || "", episode, refresh),
      new Promise<null>((res) => setTimeout(() => res(null), 25000)),
    ])),
    safe(Promise.race([
      anivexaSources(anilistId, episode, refresh),
      new Promise<null>((res) => setTimeout(() => res(null), 25000)),
    ])),
    safe(Promise.race([
      animexSources(anilistId, title || "", episode),
      new Promise<null>((res) => setTimeout(() => res(null), 25000)),
    ])),
  ]);
  if (hianime) sources.push(hianime);
  if (hls) sources.push(hls);
  if (animex) sources.push(animex);

  // Nama samaran: sembunyikan origin provider dari user
  const ALIASES = ["Sakura", "Momiji", "Kaede", "Tsukasa", "Hinata"];
  sources.forEach((s, i) => {
    s.provider = ALIASES[i] || `Server ${i + 1}`;
  });

  if (sources.length > 0) {
    await setCache(cacheKey, sources, 7200); // 2 hr
  }
  return sources;
}
