import type { Metadata } from "next";
import { getAnimeByGenre } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { slugToGenre } from "@/lib/utils";

export const revalidate = 86400;

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${slugToGenre(params.slug)} Anime` };
}

export default async function GenrePage({ params }: Props) {
  const genre = slugToGenre(params.slug);
  const result = await getAnimeByGenre(genre, 1, 24);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">{genre}</h1>
        <p className="mt-1 text-sm text-fg-muted">
          {(result?.pageInfo.total ?? 0).toLocaleString()} anime
        </p>
      </div>

      <LoadMoreGrid
        initialResults={result?.media ?? []}
        hasNextPage={result?.pageInfo.hasNextPage ?? false}
        basePath={`/api/v1/anime?genre=${encodeURIComponent(genre)}&perPage=24`}
      />
    </div>
  );
}
