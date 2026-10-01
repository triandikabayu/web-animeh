import { NextResponse } from "next/server";
import { searchAnime } from "@/lib/anilist";
import { searchAnimeFallback } from "@/lib/jikan";

export const revalidate = 300;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const perPage = Math.min(Number(searchParams.get("perPage")) || 5, 20);

  if (!q || q.trim().length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchAnime(q.trim(), 1, perPage);
  let items = results?.media ?? [];

  // Jikan fallback when AniList returns nothing
  if (items.length === 0) {
    items = await searchAnimeFallback(q.trim());
  }

  return NextResponse.json({ results: items });
}
