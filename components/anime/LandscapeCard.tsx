import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { cn, scoreColor } from "@/lib/utils";

/**
 * Kartu landscape 16:9 ala nekowatch — banner jika ada, fallback cover
 * extraLarge (crop cinematic). Untuk rail homepage.
 */
export function LandscapeCard({
  anime,
  className,
  badge,
  priority = false,
}: {
  anime: AniListMedia;
  className?: string;
  badge?: React.ReactNode;
  priority?: boolean;
}) {
  const art = anime.bannerImage || anime.coverImage.extraLarge || anime.coverImage.large;
  const title = anime.title.english || anime.title.romaji;

  return (
    <Link href={`/anime/${anime.id}`} className={cn("group block", className)}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-[var(--color-border)] bg-card shadow-[0_16px_44px_rgba(0,0,0,.16)] group-hover:shadow-[0_16px_44px_rgba(225,29,72,.18)] transition-[border-color,background-color,box-shadow] duration-300 group-hover:border-[var(--color-border-hover)]">
        {art ? (
          <Image
            src={art}
            alt=""
            fill
            sizes="(min-width: 1280px) 340px, 80vw"
            priority={priority}
            className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        {badge && <div className="absolute left-2 top-2">{badge}</div>}
      </div>
      <div className="pt-2">
        <p className="line-clamp-1 text-sm font-semibold text-fg group-hover:text-accent">
          {title}
        </p>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-fg-muted">
          {anime.averageScore != null && (
            <span className="flex items-center gap-0.5 font-semibold" style={{ color: scoreColor(anime.averageScore) }}>
              <Star className="h-3 w-3 fill-current" /> {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
          {anime.format && <span>{anime.format}</span>}
          {anime.seasonYear && <span>{anime.seasonYear}</span>}
          {anime.genres?.[0] && <span className="line-clamp-1">{anime.genres[0]}</span>}
        </div>
      </div>
    </Link>
  );
}
