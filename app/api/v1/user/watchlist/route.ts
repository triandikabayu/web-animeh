import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.watchlist.findMany({
    where: { userId: session.user.id },
    include: { anime: true },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { animeId, status = "plan_to_watch", metadata } = body;
  if (!animeId || !metadata?.titleRomaji || !metadata?.coverImage) {
    return NextResponse.json(
      { error: "animeId and metadata (titleRomaji, coverImage) required" },
      { status: 400 }
    );
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Ensure parent Anime row exists (prevents P2003 FK errors)
      const ensure = async () =>
        tx.anime.upsert({
          where: { id: animeId },
          create: {
            id: animeId,
            titleRomaji: metadata.titleRomaji,
            titleEnglish: metadata.titleEnglish || null,
            coverImage: metadata.coverImage,
            bannerImage: metadata.bannerImage || null,
            status: metadata.status || "RELEASING",
            episodeCount: metadata.episodeCount || null,
            seasonYear: metadata.seasonYear || null,
            genres: metadata.genres || [],
          },
          update: { coverImage: metadata.coverImage },
        });
      await ensure();
      await tx.watchlist.upsert({
        where: { userId_animeId: { userId: session.user.id, animeId } },
        create: { userId: session.user.id, animeId, status },
        update: { status },
      });
    });
    return NextResponse.json({ success: true, status });
  } catch (e) {
    console.error("watchlist POST error", e);
    return NextResponse.json({ error: "Failed to add" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  if (!body.animeId) {
    return NextResponse.json({ error: "animeId required" }, { status: 400 });
  }

  await prisma.watchlist.deleteMany({
    where: { userId: session.user.id, animeId: body.animeId },
  });
  return NextResponse.json({ success: true });
}
