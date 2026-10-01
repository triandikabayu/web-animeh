import { prisma } from "./db";

export interface MinimalAnimeData {
  id: number;
  titleRomaji: string;
  titleEnglish?: string | null;
  titleNative?: string | null;
  coverImage: string;
  bannerImage?: string | null;
  status?: string | null;
  episodeCount?: number | null;
  genres?: string[] | null;
  averageScore?: number | null;
}

/**
 * Ensures the parent Anime row exists before creating user relations
 * (watchlist / history / favorites / reviews). Prevents Prisma P2003
 * foreign key errors since anime metadata is fetched live from AniList.
 */
export async function ensureAnimeExists(animeData: MinimalAnimeData) {
  return prisma.anime.upsert({
    where: { id: animeData.id },
    create: {
      id: animeData.id,
      titleRomaji: animeData.titleRomaji,
      titleEnglish: animeData.titleEnglish || null,
      titleNative: animeData.titleNative || null,
      coverImage: animeData.coverImage,
      bannerImage: animeData.bannerImage || null,
      status: animeData.status || "RELEASING",
      episodeCount: animeData.episodeCount || null,
      genres: animeData.genres || [],
      averageScore: animeData.averageScore || null,
    },
    update: {
      coverImage: animeData.coverImage,
      bannerImage: animeData.bannerImage || undefined,
      episodeCount: animeData.episodeCount || undefined,
      status: animeData.status || undefined,
      averageScore: animeData.averageScore || undefined,
    },
  });
}
