import Link from "next/link";
import {
  getTrendingAnime,
  getTopAnime,
  getCurrentlyAiring,
  getUpcomingAnime,
  getSeasonalAnime,
  getCurrentSeason,
} from "@/lib/anilist";
import { AnimeCard } from "@/components/anime/AnimeCard";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { ContinueWatchingRail } from "@/components/anime/ContinueWatchingRail";
import { AiringCountdown } from "@/components/anime/AiringCountdown";

export const revalidate = 900;

/* Section ala animex: judul polos + rail poster portrait */
function PosterRail({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 pb-1 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
        <h2 className="text-base font-bold tracking-tight text-fg sm:text-lg">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 text-xs text-fg-muted hover:text-accent">
            View all →
          </Link>
        )}
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
        {children}
      </div>
    </section>
  );
}

const CARD_W = "w-[140px] shrink-0 sm:w-[150px]";

export default async function HomePage() {
  const [trending, airing, seasonal, top, upcoming] = await Promise.all([
    getTrendingAnime(1, 20),
    getCurrentlyAiring(20),
    getSeasonalAnime(getCurrentSeason().season, getCurrentSeason().year, 1, 20),
    getTopAnime(1, 20),
    getUpcomingAnime(1, 20),
  ]);

  const { season, year } = getCurrentSeason();

  return (
    <div className="bg-black pb-28">
      {/* Hero carousel 100svh ala animex */}
      <HeroCarousel slides={trending.slice(0, 5)} />

      {/* Konten overlap ke hero */}
      <div className="relative z-20 -mt-20 space-y-10 pb-28 sm:-mt-[4.5rem] lg:-mt-24">
        <div className="px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
          <ContinueWatchingRail />
        </div>

        {trending.length > 1 && (
          <PosterRail title="Trending Now" href="/trending">
            {trending.slice(1).map((a) => (
              <AnimeCard key={a.id} anime={a} className={CARD_W} />
            ))}
          </PosterRail>
        )}

        {airing.length > 0 && (
          <PosterRail title="Currently Airing" href="/schedule">
            {airing.map((a) => (
              <div key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
                {a.nextAiringEpisode && (
                  <div className="pt-1.5">
                    <AiringCountdown
                      airingAt={a.nextAiringEpisode.airingAt}
                      episode={a.nextAiringEpisode.episode}
                    />
                  </div>
                )}
              </div>
            ))}
          </PosterRail>
        )}

        {(seasonal?.media?.length ?? 0) > 0 && (
          <PosterRail
            title={`Popular This ${season.charAt(0)}${season.slice(1).toLowerCase()}`}
            href={`/season/${year}/${season.toLowerCase()}`}
          >
            {seasonal!.media.map((a) => (
              <AnimeCard key={a.id} anime={a} className={CARD_W} />
            ))}
          </PosterRail>
        )}

        {top.length > 0 && (
          <PosterRail title="Top Anime" href="/top">
            {top.map((a, i) => (
              <div key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
                <p className="pt-1 text-center text-[11px] font-bold text-fg-muted">#{i + 1}</p>
              </div>
            ))}
          </PosterRail>
        )}

        {upcoming.length > 0 && (
          <PosterRail title="Coming Soon" href="/upcoming">
            {upcoming.map((a) => (
              <AnimeCard key={a.id} anime={a} className={CARD_W} />
            ))}
          </PosterRail>
        )}
      </div>
    </div>
  );
}
