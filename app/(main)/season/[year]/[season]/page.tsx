import type { Metadata } from "next";
import { getSeasonalAnime } from "@/lib/anilist";
import { LoadMoreGrid } from "@/components/anime/LoadMoreGrid";
import { SEASON_MAP } from "@/lib/constants";

export const revalidate = 86400;

interface Props {
  params: { year: string; season: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const season = params.season.toUpperCase();
  const label = SEASON_MAP[season]?.label || params.season;
  return { title: `${label} ${params.year} Anime` };
}

export default async function SeasonPage({ params }: Props) {
  const year = Number(params.year);
  const season = params.season.toUpperCase();
  if (!Number.isFinite(year) || !SEASON_MAP[season]) {
    return <p className="p-8 text-center text-fg-muted">Invalid season.</p>;
  }

  const result = await getSeasonalAnime(season, year, 1, 24);
  const info = SEASON_MAP[season];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl" style={{ color: info.color }}>
          {info.label} {year}
        </h1>
        <p className="mt-1 text-sm text-fg-muted">
          {info.months} · {(result?.pageInfo.total ?? 0).toLocaleString()} anime
        </p>
      </div>

      <LoadMoreGrid
        initialResults={result?.media ?? []}
        hasNextPage={result?.pageInfo.hasNextPage ?? false}
        basePath={`/api/v1/anime?season=${season}&year=${year}&perPage=24`}
      />
    </div>
  );
}
