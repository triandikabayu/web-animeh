"use client";

import { Plus, Check } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { useWatchlist } from "@/hooks/useWatchlist";
import { cn } from "@/lib/utils";

export function WatchlistButton({
  anime,
  className,
}: {
  anime: Pick<AniListMedia, "id" | "title" | "coverImage" | "status" | "seasonYear">;
  className?: string;
}) {
  const { toggle, isInList } = useWatchlist();
  const inList = isInList(anime.id);
  const title = anime.title.english || anime.title.romaji;

  return (
    <button
      onClick={() =>
        toggle({
          id: anime.id,
          title: title || "Unknown",
          coverImage: anime.coverImage.large || "",
          status: anime.status || undefined,
          seasonYear: anime.seasonYear || undefined,
        })
      }
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
        inList ? "bg-accent text-white hover:bg-accent-hover" : "border border-[var(--color-border)] bg-card hover:bg-card-hover",
        className
      )}
    >
      {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      {inList ? "In My List" : "Add to Watchlist"}
    </button>
  );
}
