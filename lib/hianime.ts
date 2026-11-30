import dns from "dns";
import { getCache, setCache } from "./redis";
import type { VideoSource } from "./video-providers";
import { signedStreamUrl } from "./stream-sign";

// IPv6 NAT64 di container/VPN sering unreachable — paksa IPv4
if (typeof dns.setDefaultResultOrder === "function") dns.setDefaultResultOrder("ipv4first");

const BASE = "https://hianime.at";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const XOR_KEY = "otaku-embed-v1";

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

function deobfuscateBlob(b64: string): string {
  const bytes = Buffer.from(b64, "base64");
  const key = Buffer.from(XOR_KEY, "utf8");
  const out = Buffer.alloc(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length];
  return out.toString("utf8");
}

interface HianimeResult {
  m3u8: string;
  referer: string;
  subtitles: { lang: string; url: string; label?: string }[];
}

/** Daftar slug kandidat dari halaman pencarian (max 3 teratas) */
async function hianimeSearchSlugs(title: string): Promise<string[]> {
  const searchHtml = await fetchText(`${BASE}/search?keyword=${encodeURIComponent(title)}`);
  const cut = searchHtml.indexOf('id="main-sidebar"');
  const seg = cut > 0 ? searchHtml.slice(0, cut) : searchHtml;
  const out: string[] = [];
  const re = /film-name">\s*<a href="[^"]*\/([^"/]+)"\s+title="([^"]*)"/g;
  for (const m of seg.matchAll(re)) out.push(m[1]);
  return out;
}

/** Episode list → numeric animeId + epId untuk episode target */
async function hianimeEpisodeId(
  slug: string,
  episode: number
): Promise<{ animeNumId: string; epId: string } | null> {
  const animeNumId = slug.split("-").pop() || "";
  const epRes = await fetchText(`${BASE}/api/theme/episode/list/${animeNumId}`);
  let epHtml = epRes;
  try {
    epHtml = JSON.parse(epRes).html as string;
  } catch {}
  for (const m of epHtml.matchAll(/data-number="([^"]*)"[^>]*data-id="([0-9]+)"/g)) {
    if (Number(m[1]) === episode) return { animeNumId, epId: m[2] };
  }
  return null;
}

/** Servers → embed URL ZokoAnime untuk mode sub/dub */
async function hianimeEmbedUrl(
  epId: string,
  mode: "sub" | "dub"
): Promise<string | null> {
  const serversRes = await fetchText(`${BASE}/api/theme/episode/servers?episodeId=${epId}`);
  let serversHtml = serversRes;
  try {
    serversHtml = JSON.parse(serversRes).html as string;
  } catch {}
  for (const m of serversHtml.matchAll(
    /data-type="([^"]*)"[^>]*data-server-name="([^"]*)"[^>]*data-hash="([^"]*)"/g
  )) {
    if (m[2] === "ZokoAnime" && m[1] === mode) {
      return Buffer.from(m[3], "base64").toString("utf8");
    }
  }
  return null;
}

/** Embed page → deobfuscate blob → m3u8 + subtitles */
async function hianimeM3u8(embedUrl: string): Promise<HianimeResult | null> {
  const embedHtml = await fetchText(embedUrl);
  const blobMatch = embedHtml.match(/window\.__P="([^"]*)"/);
  if (!blobMatch) return null;
  let json: { src?: string; subtitles?: { src?: string; lang?: string; label?: string }[] };
  try {
    json = JSON.parse(deobfuscateBlob(blobMatch[1]));
  } catch {
    return null;
  }
  if (!json.src?.includes(".m3u8")) return null;
  const referer = new URL(embedUrl).origin + "/";
  const subtitles = (json.subtitles || [])
    .filter((s) => s.src)
    .map((s) => ({ lang: s.lang || s.label || "en", url: s.src!, label: s.label }));
  return { m3u8: json.src, referer, subtitles };
}

/** Resolve lengkap satu slug: episode list → servers → embed → m3u8 */
async function resolveSlug(slug: string, episode: number): Promise<HianimeResult | null> {
  const ep = await hianimeEpisodeId(slug, episode);
  if (!ep) return null;
  const embedUrl = await hianimeEmbedUrl(ep.epId, "sub");
  if (!embedUrl) return null;
  return hianimeM3u8(embedUrl);
}

/** Pilih kandidat slug terbaik (max 3): yang punya episode target menang */
async function resolveBestCandidate(
  title: string,
  episode: number
): Promise<HianimeResult | null> {
  const slugs = await hianimeSearchSlugs(title);
  for (const slug of slugs.slice(0, 3)) {
    const result = await resolveSlug(slug, episode);
    if (result) return result;
  }
  return null;
}

/**
 * HLS source dari hianime.at (port ani-cli).
 * URL m3u8 + subtitle dibungkus proxy internal `/api/v1/stream`
 * (CDN minta Referer dari embed origin + butuh CORS terbuka).
 */
export async function hianimeSources(
  title: string,
  episode: number,
  refresh = false
): Promise<VideoSource | null> {
  if (!title) return null;
  const cacheKey = `hianime:${title}:${episode}`;
  if (!refresh) {
    const cached = await getCache<VideoSource>(cacheKey);
    if (cached) return cached;
  }

  const result = await resolveBestCandidate(title, episode);
  if (!result) return null;

  const source: VideoSource = {
    id: "hianime-hls",
    provider: "hls-hianime",
    type: "hls",
    url: signedStreamUrl(result.m3u8, result.referer),
    subtitles: result.subtitles.map((s) => ({
      lang: s.lang,
      label: s.label || s.lang,
      url: signedStreamUrl(s.url, result.referer),
    })),
  };
  await setCache(cacheKey, source, 3600);
  return source;
}
