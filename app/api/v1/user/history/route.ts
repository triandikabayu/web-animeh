import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.watchHistory.findMany({
    where: { userId: session.user.id },
    include: { anime: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { animeId, episodeNumber, progress = 0, duration, completed = false, metadata } = body;
  if (!animeId || !episodeNumber || !metadata?.titleRomaji || !metadata?.coverImage) {
    return NextResponse.json(
      { error: "animeId, episodeNumber and metadata required" },
      { status: 400 }
    );
  }

  try {
    await prisma.$transaction([
      prisma.anime.upsert({
        where: { id: animeId },
        create: {
          id: animeId,
          titleRomaji: metadata.titleRomaji,
          titleEnglish: metadata.titleEnglish || null,
          coverImage: metadata.coverImage,
          status: metadata.status || "RELEASING",
          episodeCount: metadata.episodeCount || null,
        },
        update: { coverImage: metadata.coverImage },
      }),
      prisma.watchHistory.upsert({
        where: {
          userId_animeId_episodeNumber: {
            userId: session.user.id,
            animeId,
            episodeNumber,
          },
        },
        create: { userId: session.user.id, animeId, episodeNumber, progress, duration, completed },
        update: { progress, duration, completed },
      }),
    ]);
    return NextResponse.json({ success: true, progress, completed });
  } catch (e) {
    console.error("history POST error", e);
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }
}
