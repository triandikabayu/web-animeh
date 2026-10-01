import type { Metadata } from "next";
import { searchAnime } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { AdvancedFilters } from "@/components/search/AdvancedFilters";

export const metadata: Metadata = { title: "Browse Anime" };
export const revalidate = 300;

interface Props {
  searchParams: {
    genre?: string;
    status?: string;
    season?: string;
    year?: string;
    format?: string;
    sort?: string;
  };
}

export default async function BrowsePage({ searchParams }: Props) {
  const result = await searchAnime(null, 1, 24, {
    genre: searchParams.genre,
    status: searchParams.status?.toUpperCase(),
    season: searchParams.season?.toUpperCase(),
    year: searchParams.year ? Number(searchParams.year) : undefined,
    format: searchParams.format?.toUpperCase(),
    sort: searchParams.sort?.toUpperCase() || "POPULARITY_DESC",
  });

  const qs = new URLSearchParams(
    Object.entries(searchParams).filter(([, v]) => v) as [string, string][]
  ).toString();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">Browse Anime</h1>
        <p className="mt-1 text-sm text-fg-muted">
          {(result?.pageInfo.total ?? 0).toLocaleString()} results
        </p>
      </div>

      <AdvancedFilters basePath="/anime" />

      <LoadMoreGrid
        initialResults={result?.media ?? []}
        hasNextPage={result?.pageInfo.hasNextPage ?? false}
        basePath={`/api/v1/anime?${qs ? qs + "&" : ""}perPage=24`}
      />
    </div>
  );
}
