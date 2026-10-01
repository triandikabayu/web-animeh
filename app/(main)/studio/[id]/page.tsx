import type { Metadata } from "next";
import { getStudioAnime } from "@/lib/anilist";
import { AnimeGrid } from "@/components/anime/AnimeGrid";

export const revalidate = 86400;

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const studio = await getStudioAnime(Number(params.id));
  return { title: studio ? `${studio.name} Anime` : "Studio" };
}

export default async function StudioPage({ params }: Props) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) return <p className="p-8 text-center text-fg-muted">Invalid studio.</p>;

  const studio = await getStudioAnime(id);
  if (!studio) {
    return <p className="p-8 text-center text-fg-muted">Studio not found.</p>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">{studio.name}</h1>
        <p className="mt-1 text-sm text-fg-muted">{studio.total.toLocaleString()} anime produced</p>
      </div>

      <AnimeGrid anime={studio.media} />
    </div>
  );
}
