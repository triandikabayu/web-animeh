import { NextResponse } from "next/server";
import { searchAnime } from "@/lib/anilist";

export const revalidate = 300;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const page = Number(searchParams.get("page")) || 1;
  const perPage = Math.min(Number(searchParams.get("perPage")) || 20, 50);
  const genre = searchParams.get("genre") || undefined;
  const status = searchParams.get("status") || undefined;
  const season = searchParams.get("season") || undefined;
  const year = searchParams.get("year") ? Number(searchParams.get("year")) : undefined;
  const format = searchParams.get("format") || undefined;
  const sort = searchParams.get("sort") || undefined;

  const result = await searchAnime(q, page, perPage, {
    genre,
    status: status?.toUpperCase(),
    season: season?.toUpperCase(),
    year,
    format: format?.toUpperCase(),
    sort: sort?.toUpperCase(),
  });

  return NextResponse.json({
    results: result?.media ?? [],
    pageInfo: result?.pageInfo ?? { hasNextPage: false, total: 0 },
  });
}
