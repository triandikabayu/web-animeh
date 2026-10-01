import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnimeById } from "@/lib/anilist";
import { WatchClient } from "@/components/player/WatchClient";
import { stripHtml } from "@/lib/utils";

interface Props {
  params: { id: string; episode: string };
}

export const revalidate = 7200;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const anime = await getAnimeById(Number(params.id));
  if (!anime) return { title: "Watch" };
  const title = anime.title.english || anime.title.romaji || "Anime";
  return {
    title: `Watch ${title} Episode ${params.episode}`,
    description: `Stream ${title} episode ${params.episode} free on AniStream. ${stripHtml(anime.description).slice(0, 120)}`,
  };
}

export default async function WatchPage({ params }: Props) {
  const animeId = Number(params.id);
  const episode = Number(params.episode);
  if (!Number.isFinite(animeId) || !Number.isFinite(episode) || episode < 1) notFound();

  const anime = await getAnimeById(animeId);
  if (!anime) notFound();

  // Anime ongoing: episodes null → hitung dari nextAiringEpisode
  const episodeCount =
    anime.episodes ??
    ((anime.nextAiringEpisode ? Math.max(0, anime.nextAiringEpisode.episode - 1) : 0) ||
      anime.streamingEpisodes?.length ||
      12);
  if (episode > episodeCount) notFound();

  const title = anime.title.english || anime.title.romaji || "Anime";

  return (
    <WatchClient
      animeId={animeId}
      animeTitle={title}
      episodeCount={episodeCount}
      streamingEpisodes={anime.streamingEpisodes ?? undefined}
      episodeDurationHint={anime.duration}
      episode={episode}
      meta={{
        coverImage: anime.coverImage.large || "",
        bannerImage: anime.bannerImage,
        genres: anime.genres ?? [],
        synopsis: anime.description ?? null,
        averageScore: anime.averageScore ?? null,
        status: anime.status ?? null,
        seasonYear: anime.seasonYear ?? null,
        type: anime.format ?? null,
        recommendations: (anime.recommendations?.nodes ?? [])
          .map((n) => n.mediaRecommendation)
          .filter(Boolean)
          .slice(0, 12)
          .map((r) => ({
            id: r!.id,
            title: r!.title.english || r!.title.romaji || "Unknown",
            coverImage: r!.coverImage.large || "",
          })),
      }}
    />
  );
}
