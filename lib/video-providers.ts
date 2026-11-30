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
// In-flight guard: hindari revalidasi ganda untuk kunci yang sama
const revalidating = new Set<string>();

async function resolveAll(
  anilistId: number,
  episode: number,
  title: string | undefined,
  refresh: boolean,
  cacheKey: string
): Promise<VideoSource[]> {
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

  // Hianime + Animex paralel (deadline 15s) — cepat, langsung tayang
  const [hianime, animex] = await Promise.all([
    safe(Promise.race([
      hianimeSources(title || "", episode, refresh),
      new Promise<null>((res) => setTimeout(() => res(null), 15000)),
    ])),
    safe(Promise.race([
      animexSources(anilistId, title || "", episode),
      new Promise<null>((res) => setTimeout(() => res(null), 15000)),
    ])),
  ]);
  if (hianime) sources.push(hianime);
  if (animex) sources.push(animex);

  // Anivexa: agregasi berat (40–90s utk anime panjang) → background,
  // hasil di-merge ke cache sehingga fetch berikutnya mendapat server Momiji
  void safe(anivexaSources(anilistId, episode, refresh)).then(async (r) => {
    if (!r) return;
    const key = `sources:${anilistId}:${episode}`;
    const cur = (await getCache<VideoSource[]>(key)) ?? [];
    if (cur.some((s) => s.id === r.id)) return;
    const merged = [r, ...cur];
    await setCache(key, merged, 7200);
    await setCache(`${key}:stale`, merged, 6 * 3600);
  });

  // Nama samaran: sembunyikan origin provider dari user
  const ALIASES = ["Sakura", "Momiji", "Kaede", "Tsukasa", "Hinata"];
  sources.forEach((s, i) => {
    s.provider = ALIASES[i] || `Server ${i + 1}`;
  });

  if (sources.length > 0) {
    await setCache(cacheKey, sources, 7200); // fresh: 2 hr
    await setCache(`${cacheKey}:stale`, sources, 6 * 3600); // stale: 6 hr (SWR)
  }
  return sources;
}

/**
 * Stale-While-Revalidate:
 * - cache fresh → langsung
 * - fresh expired tapi ada salinan stale → sajikan stale INSTAN + refresh di background
 * - refresh=1 → fetch penuh, skip semua cache
 */
export async function resolveSources(
  anilistId: number,
  episode: number,
  title?: string,
  refresh = false
): Promise<VideoSource[]> {
  const cacheKey = `sources:${anilistId}:${episode}`;

  if (!refresh) {
    const fresh = await getCache<VideoSource[]>(cacheKey);
    if (fresh && fresh.length > 0) return fresh;

    const stale = await getCache<VideoSource[]>(`${cacheKey}:stale`);
    if (stale && stale.length > 0) {
      if (!revalidating.has(cacheKey)) {
        revalidating.add(cacheKey);
        void resolveAll(anilistId, episode, title, false, cacheKey).finally(() =>
          revalidating.delete(cacheKey)
        );
      }
      return stale;
    }
  }

  return resolveAll(anilistId, episode, title, refresh, cacheKey);
}
