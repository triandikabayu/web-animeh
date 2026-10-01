import { NextResponse } from "next/server";
import { resolveSources } from "@/lib/video-providers";
import { getAnimeById } from "@/lib/anilist";
import { anivexaEpisodeMeta } from "@/lib/anivexa";

export const revalidate = 7200;

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const animeId = Number(params.id);
  if (!Number.isFinite(animeId)) {
    return NextResponse.json({ error: "Invalid anime ID" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const episode = Number(searchParams.get("episode")) || 1;
  const refresh = searchParams.get("refresh") === "1";

  // MAL id + title needed for extractor tiers
  let malId: number | null = null;
  let title = "";
  let coverImage = "";
  const anime = await getAnimeById(animeId).catch(() => null);
  if (anime) {
    malId = anime.idMal ?? null;
    title = anime.title.english || anime.title.romaji || "";
    coverImage = anime.coverImage.large || "";
  }

  const sources = await resolveSources(animeId, episode, title, refresh);
  if (sources.length === 0) {
    return NextResponse.json({ error: "No sources available" }, { status: 404 });
  }

  // Meta episode (thumbnail + deskripsi) untuk episode list — non-blocking tetap penting
  const episodeMeta = await anivexaEpisodeMeta(animeId).catch(() => []);

  const res = NextResponse.json({
    animeId,
    episode,
    malId,
    title,
    coverImage,
    episodeMeta,
    sources,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
