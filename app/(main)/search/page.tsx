import type { Metadata } from "next";
import { searchAnime } from "@/lib/anilist";
import { searchAnimeFallback } from "@/lib/jikan";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { AdvancedFilters } from "@/components/search/AdvancedFilters";

export const metadata: Metadata = { title: "Search" };
export const revalidate = 300;

interface Props {
  searchParams: {
    q?: string;
    genre?: string;
    status?: string;
    year?: string;
    format?: string;
    sort?: string;
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const q = searchParams.q?.trim() || "";
  const filters = {
    genre: searchParams.genre,
    status: searchParams.status?.toUpperCase(),
    year: searchParams.year ? Number(searchParams.year) : undefined,
    format: searchParams.format?.toUpperCase(),
    sort: searchParams.sort?.toUpperCase(),
  };

  const results = q ? await searchAnime(q, 1, 24, filters) : null;
  let media = results?.media ?? [];

  // Jikan fallback
  if (q && media.length === 0) {
    media = await searchAnimeFallback(q);
  }

  const qs = new URLSearchParams(
    Object.entries(searchParams).filter(([, v]) => v) as [string, string][]
  ).toString();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">
          {q ? <>Results for “{q}”</> : "Search"}
        </h1>
        <p className="mt-1 text-sm text-fg-muted">
          {q ? `${media.length}+ results` : "Type in the search bar above to find anime."}
        </p>
      </div>

      <AdvancedFilters basePath={`/search?q=${encodeURIComponent(q)}`} />

      {media.length > 0 ? (
        <LoadMoreGrid
          initialResults={media}
          hasNextPage={results?.pageInfo.hasNextPage ?? false}
          basePath={`/api/v1/anime?${qs ? qs + "&" : ""}perPage=24`}
        />
      ) : (
        <p className="py-16 text-center text-fg-muted">
          {q ? "No results found. Try a different query." : ""}
        </p>
      )}
    </div>
  );
}
