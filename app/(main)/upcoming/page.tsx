import type { Metadata } from "next";
import { getUpcomingAnime } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "Upcoming Anime" };
export const revalidate = 900;

export default async function UpcomingPage() {
  const results = await getUpcomingAnime(1, 24);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <Sparkles className="h-8 w-8 text-blue-400" />
        <div>
          <h1 className="font-display text-2xl font-extrabold md:text-3xl">Upcoming</h1>
          <p className="text-sm text-fg-muted">Not yet released — add to your watchlist</p>
        </div>
      </div>

      <LoadMoreGrid
        initialResults={results}
        hasNextPage
        basePath="/api/v1/anime?status=NOT_YET_RELEASED&sort=POPULARITY_DESC&perPage=24"
      />
    </div>
  );
}
