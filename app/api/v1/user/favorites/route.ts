import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    include: { anime: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { animeId, metadata } = body;
  if (!animeId || !metadata?.titleRomaji || !metadata?.coverImage) {
    return NextResponse.json(
      { error: "animeId and metadata required" },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.anime.upsert({
      where: { id: animeId },
      create: {
        id: animeId,
        titleRomaji: metadata.titleRomaji,
        titleEnglish: metadata.titleEnglish || null,
        coverImage: metadata.coverImage,
        status: metadata.status || "RELEASING",
      },
      update: { coverImage: metadata.coverImage },
    }),
    prisma.favorite.upsert({
      where: { userId_animeId: { userId: session.user.id, animeId } },
      create: { userId: session.user.id, animeId },
      update: {},
    }),
  ]);

  return NextResponse.json({ success: true });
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

  await prisma.favorite.deleteMany({
    where: { userId: session.user.id, animeId: body.animeId },
  });
  return NextResponse.json({ success: true });
}
