import dns from "dns";
import { getCache, setCache } from "./redis";

// IPv6 NAT64 di container/VPN sering unreachable — paksa IPv4
if (typeof dns.setDefaultResultOrder === "function") dns.setDefaultResultOrder("ipv4first");
import { signedStreamUrl } from "./stream-sign";
import { anivexaTokenExpired } from "./anivexa";
import type { VideoSource } from "./video-providers";

// Port dari pola animex.one: AniList ID → internal slug (dari __data.json
// halaman anime mereka) → direct HLS dari backend publik pp.animex.one.

const ANIMEX_PAGE = "https://animex.one/anime";
const ANIMEX_API = "https://pp.animex.one/rest/api";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

async function fetchText(url: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return "";
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cari internal slug animex dari halaman __data.json (berisi AniList ID di URL) */
async function findInternalSlug(anilistId: number, title: string): Promise<string | null> {
  const raw = await fetchText(`${ANIMEX_PAGE}/watch-${anilistId}/__data.json`, 20000);
  if (!raw) return null;

  const prefix = slugifyTitle(title);
  const tokens = [...new Set(raw.match(/[a-z0-9]+(?:-[a-z0-9]+)+/g) || [])]
    .filter((t) => !t.includes(String(anilistId)) && t.length < 80);

  // 1) kandidat dengan prefix judul persis + kode pendek: {prefix}-{kode}
  const exact = tokens.find((t) => {
    if (prefix && t.startsWith(prefix + "-")) {
      const code = t.slice(prefix.length + 1);
      return /^[a-z0-9]+$/.test(code);
    }
    return false;
  });
  if (exact) return exact;

  // 2) fallback: token pendek berawalan kata pertama judul
  const firstWord = prefix.split("-")[0];
  if (firstWord) {
    const loose = tokens
      .filter((t) => t.startsWith(firstWord + "-"))
      .sort((a, b) => a.length - b.length);
    if (loose[0]) return loose[0];
  }
  return null;
}

async function resolveAnimexStream(
  internalSlug: string,
  episode: number,
  mode: "sub" | "dub"
): Promise<string | null> {
  const raw = await fetchText(
    `${ANIMEX_API}/sources?id=${internalSlug}&epNum=${episode}&type=${mode}&providerId=yuki`,
    20000
  );
  if (!raw) return null;
  try {
    const json = JSON.parse(raw) as { sources?: { url: string }[] };
    const src = json.sources?.find((s) => s.url?.includes(".m3u8"));
    return src?.url ?? null;
  } catch {
    return null;
  }
}

/** HLS source dari backend animex — fallback ketiga */
export async function animexSources(
  anilistId: number,
  title: string,
  episode: number
): Promise<VideoSource | null> {
  if (!anilistId || !title) return null;
  const cacheKey = `animex:${anilistId}:${episode}`;
  const cached = await getCache<VideoSource>(cacheKey);
  if (cached) return cached;

  try {
    const slug = await findInternalSlug(anilistId, title);
    if (!slug) return null;

    const m3u8 =
      (await resolveAnimexStream(slug, episode, "sub")) ??
      (await resolveAnimexStream(slug, episode, "dub"));
    // Token kadaluarsa = URL mati saat diputar → anggap gagal
    if (!m3u8 || anivexaTokenExpired(m3u8)) return null;

    const source: VideoSource = {
      id: "animex-hls",
      provider: "animex",
      type: "hls",
      url: signedStreamUrl(m3u8),
    };
    await setCache(cacheKey, source, 300);
    return source;
  } catch {
    return null;
  }
}
