import type { Metadata } from "next";
import { getTrendingAnime } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { Flame } from "lucide-react";

export const metadata: Metadata = { title: "Trending Anime" };
export const revalidate = 900;

export default async function TrendingPage() {
  const results = await getTrendingAnime(1, 24);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <Flame className="h-8 w-8 text-accent" />
        <div>
          <h1 className="font-display text-2xl font-extrabold md:text-3xl">Trending Now</h1>
          <p className="text-sm text-fg-muted">What everyone is watching right now</p>
        </div>
      </div>

      <LoadMoreGrid
        initialResults={results}
        hasNextPage
        basePath="/api/v1/anime?sort=TRENDING_DESC&perPage=24"
      />
    </div>
  );
}
