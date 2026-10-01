import { NextResponse } from "next/server";
import { getAnimeById } from "@/lib/anilist";

export const revalidate = 3600;

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const animeId = Number(params.id);
  if (!Number.isFinite(animeId)) {
    return NextResponse.json({ error: "Invalid anime ID" }, { status: 400 });
  }

  const anime = await getAnimeById(animeId);
  if (!anime) {
    return NextResponse.json({ error: "Anime not found" }, { status: 404 });
  }

  const episodes =
    anime.streamingEpisodes?.map((ep, i) => ({
      number: i + 1,
      title: ep.title,
      thumbnail: ep.thumbnail,
      url: ep.url,
      site: ep.site,
    })) ??
    Array.from({ length: anime.episodes || 12 }, (_, i) => ({
      number: i + 1,
      title: `Episode ${i + 1}`,
      thumbnail: null,
      url: null,
      site: null,
    }));

  return NextResponse.json({
    animeId,
    total: anime.episodes || episodes.length,
    episodes,
  });
}
