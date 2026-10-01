"use client";

import Image from "next/image";
import { Play, Info, Star } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { stripHtml } from "@/lib/utils";
import { SEASON_MAP } from "@/lib/constants";

export function SeasonBanner({ anime }: { anime: AniListMedia }) {
  const title = anime.title.english || anime.title.romaji;
  const seasonInfo =
    anime.season && anime.seasonYear
      ? SEASON_MAP[anime.season]
      : null;

  return (
    <section className="relative h-[420px] overflow-hidden md:h-[520px]">
      {anime.bannerImage && (
        <Image
          src={anime.bannerImage}
          alt={title || ""}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg/80 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-10">
        <div className="flex items-center gap-2">
          {anime.averageScore != null && (
            <span
              className="flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-sm font-bold"
              style={{ color: anime.averageScore >= 80 ? "#22c55e" : "#eab308" }}
            >
              <Star className="h-4 w-4 fill-current" />
              {(anime.averageScore / 10).toFixed(1)}
            </span>
          )}
          {seasonInfo && (
            <Badge color={seasonInfo.color}>
              {seasonInfo.label} {anime.seasonYear}
            </Badge>
          )}
          {anime.status === "RELEASING" && <Badge color="#eab308">Airing Now</Badge>}
          {anime.episodes != null && (
            <span className="flex items-center gap-1 text-sm text-fg-muted">
              {anime.episodes} episodes
            </span>
          )}
        </div>

        <h1 className="max-w-3xl font-display text-3xl font-extrabold leading-tight md:text-5xl">
          {title}
        </h1>

        <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
          {stripHtml(anime.description)}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          {anime.genres?.slice(0, 4).map((g) => (
            <span key={g} className="rounded-full border border-[var(--color-border)] px-2.5 py-1">
              {g}
            </span>
          ))}
        </div>

        <div className="flex gap-3">
          <Button href={`/anime/${anime.id}/watch/1`} size="lg">
            <Play className="h-5 w-5 fill-current" /> Play
          </Button>
          <Button href={`/anime/${anime.id}`} variant="secondary" size="lg">
            <Info className="h-5 w-5" /> More Info
          </Button>
        </div>
      </div>
    </section>
  );
}
