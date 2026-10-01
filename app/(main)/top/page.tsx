import type { Metadata } from "next";
import { getTopAnime } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { Trophy } from "lucide-react";

export const metadata: Metadata = { title: "Top Anime" };
export const revalidate = 900;

export default async function TopPage() {
  const results = await getTopAnime(1, 24);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <Trophy className="h-8 w-8 text-yellow-400" />
        <div>
          <h1 className="font-display text-2xl font-extrabold md:text-3xl">Top Anime</h1>
          <p className="text-sm text-fg-muted">Highest rated of all time</p>
        </div>
      </div>

      <LoadMoreGrid
        initialResults={results}
        hasNextPage
        basePath="/api/v1/anime?sort=SCORE_DESC&perPage=24"
      />
    </div>
  );
}
