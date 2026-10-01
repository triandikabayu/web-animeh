"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Plus, Check, Star, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { stripHtml } from "@/lib/utils";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useToast } from "@/components/providers/ToastProvider";
import { EpisodeList } from "./EpisodeList";
import { SEASON_MAP, STATUS_MAP } from "@/lib/constants";

export function AnimeDetail({ anime }: { anime: AniListMedia }) {
  const [tab, setTab] = useState<"episodes" | "relations" | "characters">("episodes");
  const [synopsisFull, setSynopsisFull] = useState(false);
  const { toggle, isInList } = useWatchlist();
  const { toast } = useToast();
  const recRef = useRef<HTMLDivElement>(null);

  const title = anime.title.english || anime.title.romaji;
  const inList = isInList(anime.id);
  // Anime ongoing: episodes null → pakai nextAiringEpisode (rilis = next - 1)
  const releasedCount =
    anime.episodes ??
    (anime.nextAiringEpisode ? Math.max(0, anime.nextAiringEpisode.episode - 1) : null) ??
    anime.streamingEpisodes?.length ??
    12;
  const description = stripHtml(anime.description);
  const accent = anime.coverImage.color || "#bbf1a1";
  const seasonInfo = anime.season ? SEASON_MAP[anime.season] : null;
  const statusInfo = anime.status ? STATUS_MAP[anime.status] : null;

  const relations =
    anime.relations?.edges?.filter((e) => e.node.format === "TV" || e.node.format === "MOVIE") ?? [];
  const recommendations =
    anime.recommendations?.nodes?.map((n) => n.mediaRecommendation).filter(Boolean) ?? [];

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copied", "success");
    } catch {}
  };

  const scrollRec = (dir: number) => recRef.current?.scrollBy({ left: dir * 600, behavior: "smooth" });

  return (
    <div className="relative -mt-[70px] pb-12">
      {/* Banner */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[240px] overflow-hidden md:h-[300px] lg:h-[360px]">
        {anime.bannerImage ? (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${anime.bannerImage})` }}
          />
        ) : (
          <div className="absolute inset-0 bg-surface" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg from-5% via-bg/80 via-35% to-transparent" />
      </div>

      {/* Hero */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-center gap-6 px-3 pt-[86px] md:pt-[110px] xl:px-14">
        <div className="flex w-full flex-col items-start gap-3 pt-4 md:flex-row md:items-end md:gap-5 md:pt-8">
          {/* Cover */}
          <div className="relative h-[175px] w-[125px] shrink-0 self-center overflow-hidden rounded md:h-[256px] md:w-[180px] md:self-start">
            {anime.coverImage.extraLarge && (
              <Image
                src={anime.coverImage.extraLarge}
                alt={title || ""}
                fill
                priority
                sizes="180px"
                className="object-cover"
              />
            )}
          </div>

          {/* Text column */}
          <div className="flex w-full min-w-0 flex-col items-start justify-end gap-2 md:gap-4">
            {/* Badge row */}
            <div
              className="flex w-full flex-wrap justify-center gap-1.5 pt-0.5 md:justify-start md:gap-3 md:pt-1"
              style={{ "--custom": accent } as React.CSSProperties}
            >
              {anime.episodes != null && (
                <span className="flex h-5 items-center rounded px-2 text-xs font-bold md:h-6 md:px-3.5 md:text-base" style={{ backgroundColor: "var(--custom)", color: "#000000e6" }}>
                  {anime.episodes} EP
                </span>
              )}
              {anime.episodes == null && (
                <span className="flex h-5 items-center rounded px-2 text-xs font-bold md:h-6 md:px-3.5 md:text-base" style={{ backgroundColor: "var(--custom)", color: "#000000e6" }}>
                  {"Ongoing"}
                </span>
              )}
              {anime.format && (
                <span className="flex h-5 items-center rounded px-2 text-xs font-bold md:h-6 md:px-3.5 md:text-base" style={{ backgroundColor: "var(--custom)", color: "#000000e6" }}>
                  {anime.format}
                </span>
              )}
              {statusInfo && (
                <span className="flex h-5 items-center rounded px-2 text-xs font-bold md:h-6 md:px-3.5 md:text-base" style={{ backgroundColor: "var(--custom)", color: "#000000e6" }}>
                  {statusInfo.label}
                </span>
              )}
              {seasonInfo && (
                <span className="hidden h-5 items-center rounded px-2 text-xs font-bold capitalize lg:flex md:h-6 md:px-3.5 md:text-base" style={{ backgroundColor: "var(--custom)", color: "#000000e6" }}>
                  {seasonInfo.label}
                </span>
              )}
              {anime.averageScore != null && (
                <span className="flex h-5 items-center gap-1 rounded bg-card px-2 text-xs font-bold text-fg md:h-6 md:px-3.5 md:text-base">
                  <Star className="h-3 w-3 fill-current text-yellow-400" />
                  {anime.averageScore}%
                </span>
              )}
            </div>

            {anime.title.romaji && anime.title.romaji !== title && (
              <h2 className="hidden select-text text-base font-light text-fg-muted line-clamp-1 md:block md:text-lg">
                {anime.title.romaji}
              </h2>
            )}
            <h1 className="select-text text-xl font-black line-clamp-2 md:text-4xl">{title}</h1>

            {/* Genre chips */}
            <div className="hidden flex-wrap items-center gap-2 md:flex">
              {anime.genres?.map((g) => (
                <Link
                  key={g}
                  href={`/genre/${g.toLowerCase().replace(/\s+/g, "-")}`}
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#171719] px-3 text-sm font-medium text-fg-muted hover:text-fg"
                >
                  {g}
                </Link>
              ))}
            </div>

            {/* Synopsis with read-more overlay */}
            {description && (
              <div className="relative w-full">
                <p
                  className={`select-text pt-1 text-start text-sm text-fg-muted md:pt-3 md:text-base ${
                    synopsisFull ? "" : "line-clamp-3"
                  }`}
                >
                  {description}
                </p>
                {description.length > 180 && (
                  <button
                    onClick={() => setSynopsisFull((f) => !f)}
                    className="w-full rounded-b bg-gradient-to-t from-black/70 to-transparent py-1 text-center text-xs font-bold text-fg"
                  >
                    {synopsisFull ? "Show Less" : "Read More"}
                  </button>
                )}
              </div>
            )}

            {/* Action row */}
            <div className="flex w-full flex-wrap items-center justify-start gap-2 pt-2">
              <div className="inline-flex items-center overflow-hidden rounded">
                <Link
                  href={`/anime/${anime.id}/watch/1`}
                  className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap bg-accent px-4 text-sm font-bold text-white hover:bg-accent-hover md:h-10 md:px-6 md:text-base"
                >
                  <Play className="h-4 w-4 fill-current" /> Watch Now
                </Link>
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
                  aria-label="Edit watchlist"
                  className="h-9 border-l border-black/20 bg-white/75 px-2 text-black/80 hover:bg-white/70 md:h-10 md:px-3"
                >
                  {inList ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </button>
              </div>

              <button
                onClick={share}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-white/90 px-2.5 text-sm text-black/90 hover:bg-white md:h-10 md:px-3.5"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>

              <a
                href={`https://anilist.co/anime/${anime.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-9 items-center rounded bg-[#171719] px-3.5 text-sm text-fg-muted hover:text-fg sm:flex md:h-10"
              >
                AniList
              </a>
              {anime.idMal && (
                <a
                  href={`https://myanimelist.net/anime/${anime.idMal}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden h-9 items-center rounded bg-[#171719] px-3.5 text-sm text-fg-muted hover:text-fg sm:flex md:h-10"
                >
                  MAL
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mx-auto mt-4 flex w-full max-w-none flex-col gap-1 px-2 sm:w-[95%] sm:px-0 md:mt-8 xl:max-w-[89%]">
          <div className="inline-flex w-fit gap-1 rounded bg-[#171719] p-1 text-[14px] font-semibold shadow-inner sm:text-xs">
            {(["episodes", "relations", "characters"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cnTabs(tab === t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-md sm:mt-6">
            {tab === "episodes" && (
              <div className="rounded-xl bg-surface p-2.5">
                <EpisodeList
                  animeId={anime.id}
                  episodeCount={releasedCount}
                  streamingEpisodes={anime.streamingEpisodes ?? undefined}
                  metaEndpoint={`/api/v1/anime/${anime.id}/episodes-meta`}
                />
              </div>
            )}

            {tab === "relations" && (
              <div className="flex w-full flex-wrap gap-y-2">
                {relations.length === 0 && (
                  <p className="py-8 text-center text-sm text-fg-muted">No related entries.</p>
                )}
                {relations.map((edge) => (
                  <div key={`${edge.node.id}-${edge.relationType}`} className="w-1/3 shrink-0 p-1 sm:w-1/4 sm:p-2 md:w-1/5 lg:w-1/6">
                    <Link
                      href={`/anime/${edge.node.id}`}
                      className="group/season-item relative flex aspect-16/8 size-full overflow-hidden rounded-lg bg-white/5"
                    >
                      {edge.node.coverImage?.large && (
                        <Image
                          src={edge.node.coverImage.large}
                          alt=""
                          fill
                          sizes="300px"
                          className="object-cover transition-transform group-hover/season-item:scale-110"
                        />
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 px-2 group-hover/season-item:bg-black/60">
                        <span className="line-clamp-2 text-center text-xs font-bold leading-tight text-white sm:text-sm">
                          {edge.node.title.romaji || edge.node.title.english}
                        </span>
                        <span className="mt-1 text-[10px] uppercase text-white/60">
                          {edge.relationType.replace(/_/g, " ")}
                        </span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}

            {tab === "characters" && (
              <div className="no-scrollbar mt-2 flex flex-row gap-3 overflow-x-auto pb-2">
                {anime.characters?.edges?.map((edge) => (
                  <div
                    key={edge.node.id}
                    className="group relative w-28 shrink-0 cursor-pointer px-1 py-2 sm:w-36"
                  >
                    <div className="relative h-40 sm:h-52">
                      {edge.node.image.medium && (
                        <Image
                          src={edge.node.image.medium}
                          alt={edge.node.name.full}
                          fill
                          sizes="150px"
                          className="rounded object-cover"
                        />
                      )}
                      <div className="absolute right-0 top-0">
                        <div className="rounded bg-black/20 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm">
                          {edge.role === "MAIN" ? "Main" : "Supporting"}
                        </div>
                      </div>
                    </div>
                    <div className="line-clamp-2 pt-2 text-[0.7rem] font-black sm:pt-3 sm:text-[0.8rem]">
                      {edge.node.name.full}
                    </div>
                    {edge.voiceActors?.[0] && (
                      <div className="line-clamp-1 text-[0.65rem] text-fg-muted">
                        VA: {edge.voiceActors[0].name.full}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="mx-auto mt-12 w-full max-w-none px-2 pb-12 sm:w-[95%] sm:px-0 xl:max-w-[89%]">
            <section className="flex flex-col gap-4 overflow-hidden">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="h-6 w-1.5 shrink-0 rounded-full bg-white" />
                  <h2 className="truncate text-lg font-medium tracking-tight sm:text-xl md:text-2xl">
                    Recommendations
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => scrollRec(-1)}
                    className="flex h-8 w-8 items-center justify-center rounded bg-card text-fg-muted hover:bg-card-hover hover:text-fg"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => scrollRec(1)}
                    className="flex h-8 w-8 items-center justify-center rounded bg-card text-fg-muted hover:bg-card-hover hover:text-fg"
                    aria-label="Scroll right"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div ref={recRef} className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
                {recommendations.map((rec) =>
                  rec ? (
                    <Link key={rec.id} href={`/anime/${rec.id}`} className="group w-[135px] shrink-0 sm:w-[155px]">
                      <div className="relative h-[190px] w-full overflow-hidden rounded-md shadow-lg sm:h-[230px] sm:w-[155px]">
                        {rec.coverImage.large && (
                          <Image
                            src={rec.coverImage.large}
                            alt=""
                            fill
                            sizes="155px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <p className="line-clamp-2 pt-2 text-xs font-medium">{rec.title.english || rec.title.romaji}</p>
                    </Link>
                  ) : null
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function cnTabs(active: boolean) {
  return `h-7 rounded px-2 py-1 transition-colors sm:h-8 sm:px-3 ${
    active
      ? "bg-white/90 font-bold text-black shadow"
      : "text-white/80 hover:text-white"
  }`;
}
