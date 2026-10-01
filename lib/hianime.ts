import dns from "dns";
import { getCache, setCache } from "./redis";

// IPv6 NAT64 di container/VPN sering unreachable — paksa IPv4
if (typeof dns.setDefaultResultOrder === "function") dns.setDefaultResultOrder("ipv4first");
import { signedStreamUrl } from "./stream-sign";
import type { VideoSource } from "./video-providers";

// Port dari ani-cli v5.0 (https://github.com/pystardust/ani-cli) — scraping hianime.at
// Flow: search → episodes → servers (ZokoAnime hash b64) → embed page →
//       window.__P blob → XOR "otaku-embed-v1" → JSON { src: .m3u8, subtitles }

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

async function resolveHianimeStream(
  title: string,
  episode: number,
  mode: "sub" | "dub"
): Promise<HianimeResult | null> {
  // 1. Search → slug anime
  const searchHtml = await fetchText(`${BASE}/search?keyword=${encodeURIComponent(title)}`);
  const slugMatch = searchHtml
    .slice(0, searchHtml.indexOf('id="main-sidebar"'))
    .match(/film-name">\s*<a href="[^"]*\/([^"/]+)"\s+title="[^"]*"/);
  if (!slugMatch) return null;
  const slug = slugMatch[1];

  // 2. Episode list → numeric animeId + epId per episode (API kembalikan JSON {html})
  const animeNumId = slug.split("-").pop() || "";
  const epRes = await fetchText(`${BASE}/api/theme/episode/list/${animeNumId}`);
  let epHtml = epRes;
  try {
    epHtml = JSON.parse(epRes).html as string;
  } catch {}
  const epRegex = /data-number="([^"]*)"[^>]*data-id="([0-9]+)"/g;
  let epId: string | null = null;
  for (const m of epHtml.matchAll(epRegex)) {
    if (Number(m[1]) === episode) {
      epId = m[2];
      break;
    }
  }
  if (!epId) return null;

  // 3. Servers → ZokoAnime hash (base64 embed URL)
  const serversRes = await fetchText(`${BASE}/api/theme/episode/servers?episodeId=${epId}`);
  let serversHtml = serversRes;
  try {
    serversHtml = JSON.parse(serversRes).html as string;
  } catch {}
  const serverRegex =
    /data-type="([^"]*)"[^>]*data-server-name="([^"]*)"[^>]*data-hash="([^"]*)"/g;
  let embedUrl: string | null = null;
  for (const m of serversHtml.matchAll(serverRegex)) {
    if (m[2] === "ZokoAnime" && m[1] === mode) {
      embedUrl = Buffer.from(m[3], "base64").toString("utf8");
      break;
    }
  }
  if (!embedUrl) return null;

  // 4. Embed page → window.__P blob
  const embedHtml = await fetchText(embedUrl);
  const blobMatch = embedHtml.match(/window\.__P="([^"]*)"/);
  if (!blobMatch) return null;

  // 5. XOR-decode → JSON { src: m3u8, subtitles }
  let json: { src?: string; subtitles?: { src?: string; lang?: string; label?: string; default?: boolean }[] };
  try {
    json = JSON.parse(deobfuscateBlob(blobMatch[1]));
  } catch {
    return null;
  }
  if (!json.src?.includes(".m3u8")) return null;

  const referer = new URL(embedUrl).origin + "/";
  const subtitles = (json.subtitles || [])
    .filter((s) => s.src)
    .map((s) => ({ lang: s.lang || s.label || "en", url: s.src!, label: s.label }))
    // Track English selalu didahulukan — provider sering salah menandai lang
    .sort((a, b) => {
      const aEn = /english/i.test(a.label || a.lang) ? 0 : 1;
      const bEn = /english/i.test(b.label || b.lang) ? 0 : 1;
      return aEn - bEn;
    });
  if (subtitles[0] && !/english/i.test(subtitles[0].label || "")) {
    subtitles[0].lang = subtitles[0].lang; // biarkan apa adanya — dipilih manual
  }

  return { m3u8: json.src, referer, subtitles };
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

  const result =
    (await resolveHianimeStream(title, episode, "sub")) ??
    (await resolveHianimeStream(title, episode, "dub"));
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
