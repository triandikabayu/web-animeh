import { NextResponse } from "next/server";
import { anivexaEpisodeMeta } from "@/lib/anivexa";

export const dynamic = "force-dynamic";

/** Meta episode (thumbnail TVDB + deskripsi) — endpoint murah untuk episode list */
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const animeId = Number(params.id);
  if (!Number.isFinite(animeId)) {
    return NextResponse.json({ error: "Invalid anime ID" }, { status: 400 });
  }

  const refresh = new URL(request.url).searchParams.get("refresh") === "1";
  const episodeMeta = await anivexaEpisodeMeta(animeId, refresh).catch(() => []);
  return NextResponse.json({ animeId, episodeMeta });
}
