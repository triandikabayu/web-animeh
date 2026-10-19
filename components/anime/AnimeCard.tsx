"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, Plus, Check } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { cn, scoreColor } from "@/lib/utils";
import { STATUS_MAP } from "@/lib/constants";
import { useWatchlist } from "@/hooks/useWatchlist";

export function AnimeCard({
  anime,
  className,
  priority = false,
}: {
  anime: AniListMedia;
  className?: string;
  priority?: boolean;
}) {
  const { toggle, isInList } = useWatchlist();
  const inList = isInList(anime.id);
  const title = anime.title.english || anime.title.romaji;
  const statusInfo = anime.status ? STATUS_MAP[anime.status] : null;
  const airing = anime.status === "RELEASING";

  return (
    <div className={cn("group relative", className)}>
      <Link href={`/anime/${anime.id}`} className="block">
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-card">
          {anime.coverImage.large && (
            <Image
              src={anime.coverImage.extraLarge || anime.coverImage.large}
              alt={title || "Anime cover"}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 200px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              priority={priority}
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

          {airing && (
            <span className="absolute left-2 top-2 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Airing
            </span>
          )}
          {statusInfo && !airing && anime.status !== "FINISHED" && (
            <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {statusInfo.label}
            </span>
          )}
          {anime.episodes != null && (
            <span className="absolute right-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-fg">
              {anime.episodes} ep
            </span>
          )}
        </div>
      </Link>

      {/* Watchlist toggle — Cineby-style My List */}
      <button
        onClick={(e) => {
          e.preventDefault();
          toggle({
            id: anime.id,
            title: title || "Unknown",
            coverImage: anime.coverImage.extraLarge || anime.coverImage.large || "",
            status: anime.status || undefined,
            seasonYear: anime.seasonYear || undefined,
          });
        }}
        aria-label={inList ? "Remove from My List" : "Add to My List"}
        className={cn(
          "absolute right-2 top-11 rounded-full p-1.5 shadow-md transition-all",
          inList
            ? "bg-accent text-white"
            : "bg-black/60 text-white opacity-0 backdrop-blur group-hover:opacity-100"
        )}
      >
        {inList ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
      </button>

      <Link href={`/anime/${anime.id}`} className="mt-2 block">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug hover:text-accent">
          {title || "Unknown Title"}
        </h3>
        <div className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
          {anime.averageScore != null && (
            <span className="flex items-center gap-1" style={{ color: scoreColor(anime.averageScore) }}>
              <Star className="h-3 w-3 fill-current" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
          {anime.seasonYear && <span>{anime.seasonYear}</span>}
        </div>
      </Link>
    </div>
  );
}
