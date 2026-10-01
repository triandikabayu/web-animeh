import { NextRequest } from "next/server";
import { signedStreamUrl, verifyStreamSignature } from "@/lib/stream-sign";

export const dynamic = "force-dynamic";

/** Rewrite setiap URI di dalam playlist m3u8 → lewat proxy ini juga.
 *  Setiap child URL di-sign ulang server-side (token master tidak dibagikan). */
function rewritePlaylist(
  text: string,
  upstreamUrl: string,
  refererOverride: string | null
): string {
  return text
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Atribut URI="..." di tag #EXT (EXT-X-KEY / EXT-X-MAP / EXT-X-MEDIA)
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_m, uri: string) => {
          const abs = new URL(uri, upstreamUrl).toString();
          return `URI="${signedStreamUrl(abs, refererOverride ?? undefined)}"`;
        });
      }

      // Baris URI langsung (segment / sub-playlist)
      const abs = new URL(trimmed, upstreamUrl).toString();
      return signedStreamUrl(abs, refererOverride ?? undefined);
    })
    .join("\n");
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const raw = params.get("u");
  if (!raw) return new Response("missing u", { status: 400 });

  // Referer opsional (beberapa CDN minta origin embed, bukan origin stream)
  const refererOverride = params.get("r");
  const exp = params.get("e");
  const sig = params.get("s");

  // HMAC wajib — tanpa tanda tangan valid, tolak (anti open-proxy).
  if (!verifyStreamSignature(raw, refererOverride, exp, sig)) {
    return new Response("invalid or expired signature", { status: 403 });
  }

  let upstream: URL;
  try {
    upstream = new URL(raw);
  } catch {
    return new Response("bad u", { status: 400 });
  }
  if (upstream.protocol !== "https:" && upstream.protocol !== "http:") {
    return new Response("bad protocol", { status: 400 });
  }

  const range = request.headers.get("range");
  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstream.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36",
        ...(range ? { Range: range } : {}),
        Referer: refererOverride || upstream.origin + "/",
      },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch {
    return new Response("upstream unreachable", { status: 502 });
  }

  const contentType = upstreamRes.headers.get("content-type") || "";
  const isPlaylist =
    contentType.includes("mpegurl") ||
    contentType.includes("audio/x-mpegurl") ||
    upstream.pathname.endsWith(".m3u8");

  // Playlist (teks): tulis ulang URI + warisi tanda tangan + expose CORS
  if (isPlaylist && upstreamRes.ok) {
    const text = await upstreamRes.text();
    // Warisi juga referer — sub-playlist/segment diverifikasi dengan payload yang sama
    return new Response(rewritePlaylist(text, upstream.toString(), refererOverride), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    });
  }

  // Segment / media: passthrough biner (dukung Range untuk seek)
  const headers = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = upstreamRes.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Cache-Control", "no-store");

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers,
  });
}
