import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAnimeById } from "@/lib/anilist";
import { AnimeDetail } from "@/components/anime/AnimeDetail";
import { stripHtml } from "@/lib/utils";

interface Props {
  params: { id: string };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const anime = await getAnimeById(Number(params.id));
  if (!anime) return { title: "Not Found" };
  const title = anime.title.english || anime.title.romaji || "Anime";
  return {
    title,
    description: stripHtml(anime.description).slice(0, 160),
    openGraph: {
      title: `${title} — AniStream`,
      description: stripHtml(anime.description).slice(0, 160),
      images: anime.bannerImage || anime.coverImage.large || undefined,
    },
  };
}

export default async function AnimeDetailPage({ params }: Props) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) notFound();

  const anime = await getAnimeById(id);
  if (!anime) notFound();

  return <AnimeDetail anime={anime} />;
}
