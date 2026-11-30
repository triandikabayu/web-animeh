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
import { Reveal, RevealStagger, RevealItem } from "@/components/ui/Reveal";

export const revalidate = 900;

const CARD_W = "w-[140px] shrink-0 sm:w-[150px]";

/* Section ala animex: judul + rail poster portrait, reveal on-scroll */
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
      <div className="flex items-center justify-between gap-4 px-5 pb-1 sm:px-8 lg:px-[clamp(48px,3.2vw,88px)]">
        <h2 className="text-base font-bold tracking-tight text-fg sm:text-lg">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 text-xs text-fg-muted hover:text-accent">
            View all →
          </Link>
        )}
      </div>
      <RevealStagger className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:px-8 lg:px-[clamp(48px,3.2vw,88px)]">
        {children}
      </RevealStagger>
    </section>
  );
}

/* Item kartu dengan stagger reveal */
function RailItem({ children }: { children: React.ReactNode }) {
  return (
    <RevealItem className={CARD_W}>
      {children}
    </RevealItem>
  );
}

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
    <div className="bg-bg pb-28">
      {/* Hero carousel 100svh ala animex */}
      <HeroCarousel slides={trending.slice(0, 5)} />

      {/* Konten overlap ke hero */}
      <div className="relative z-20 -mt-20 space-y-14 pb-28 sm:-mt-[4.5rem] lg:-mt-24">
        <Reveal className="px-5 sm:px-8 lg:px-[clamp(48px,3.2vw,88px)]">
          <ContinueWatchingRail />
        </Reveal>

        {trending.length > 1 && (
          <PosterRail title="Trending Now" href="/trending">
            {trending.slice(1).map((a) => (
              <RevealItem key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
              </RevealItem>
            ))}
          </PosterRail>
        )}

        {airing.length > 0 && (
          <PosterRail title="Currently Airing" href="/schedule">
            {airing.map((a) => (
              <RailItem key={a.id}>
                <AnimeCard anime={a} className="w-full" />
                {a.nextAiringEpisode && (
                  <div className="pt-1.5">
                    <AiringCountdown
                      airingAt={a.nextAiringEpisode.airingAt}
                      episode={a.nextAiringEpisode.episode}
                    />
                  </div>
                )}
              </RailItem>
            ))}
          </PosterRail>
        )}

        {(seasonal?.media?.length ?? 0) > 0 && (
          <PosterRail
            title={`Popular This ${season.charAt(0)}${season.slice(1).toLowerCase()}`}
            href={`/season/${year}/${season.toLowerCase()}`}
          >
            {seasonal!.media.map((a) => (
              <RevealItem key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
              </RevealItem>
            ))}
          </PosterRail>
        )}

        {top.length > 0 && (
          <PosterRail title="Top Anime" href="/top">
            {top.map((a) => (
              <RevealItem key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
              </RevealItem>
            ))}
          </PosterRail>
        )}

        {upcoming.length > 0 && (
          <PosterRail title="Coming Soon" href="/upcoming">
            {upcoming.map((a) => (
              <RevealItem key={a.id} className={CARD_W}>
                <AnimeCard anime={a} className="w-full" />
              </RevealItem>
            ))}
          </PosterRail>
        )}
      </div>
    </div>
  );
}
