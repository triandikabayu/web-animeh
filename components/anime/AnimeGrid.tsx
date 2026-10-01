import { AnimeCard } from "./AnimeCard";
import type { AniListMedia } from "@/types/anilist";
import { cn } from "@/lib/utils";

export function AnimeGrid({
  anime,
  className,
}: {
  anime: AniListMedia[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
        className
      )}
    >
      {anime.map((a, i) => (
        <AnimeCard key={a.id} anime={a} priority={i < 6} />
      ))}
    </div>
  );
}
