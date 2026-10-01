import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

interface SyncItem {
  animeId: number;
  metadata: {
    titleRomaji: string;
    titleEnglish?: string | null;
    coverImage: string;
    status?: string | null;
    seasonYear?: number | null;
  };
}

/**
 * Bulk-merge guest localStorage watchlist into the DB on login.
 * Items already in the DB watchlist are skipped (DB wins).
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const items: SyncItem[] = body.items;
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ synced: 0 });
  }

  const existing = await prisma.watchlist.findMany({
    where: { userId: session.user.id, animeId: { in: items.map((i) => i.animeId) } },
    select: { animeId: true },
  });
  const existingIds = new Set(existing.map((e) => e.animeId));

  const toAdd = items.filter((i) => !existingIds.has(i.animeId));

  await prisma.$transaction(
    toAdd.map((item) => [
      prisma.anime.upsert({
        where: { id: item.animeId },
        create: {
          id: item.animeId,
          titleRomaji: item.metadata.titleRomaji,
          titleEnglish: item.metadata.titleEnglish || null,
          coverImage: item.metadata.coverImage,
          status: item.metadata.status || "RELEASING",
          seasonYear: item.metadata.seasonYear || null,
        },
        update: { coverImage: item.metadata.coverImage },
      }),
      prisma.watchlist.create({
        data: { userId: session.user.id, animeId: item.animeId },
      }),
    ]).flat()
  );

  return NextResponse.json({ synced: toAdd.length });
}
