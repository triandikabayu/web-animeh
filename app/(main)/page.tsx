import Link from "next/link";
import Image from "next/image";
import { Play, Info } from "lucide-react";
import {
  getTrendingAnime,
  getTopAnime,
  getCurrentlyAiring,
  getUpcomingAnime,
  getSeasonalAnime,
  getCurrentSeason,
} from "@/lib/anilist";
import { LandscapeCard } from "@/components/anime/LandscapeCard";
import { ContinueWatchingRail } from "@/components/anime/ContinueWatchingRail";
import { AiringCountdown } from "@/components/anime/AiringCountdown";
import { MoodGrid } from "@/components/anime/MoodGrid";
import { GenreGrid } from "@/components/anime/GenreGrid";
import { stripHtml } from "@/lib/utils";
import { Star } from "lucide-react";

export const revalidate = 900;

/* Section: header + rail landscape full-bleed (gaya nekowatch) */
function RailSection({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="scroll-mt-28">
      <div className="flex items-center justify-between gap-4 px-4 pb-3 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
        <h2 className="text-base font-bold tracking-tight text-fg sm:text-lg">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 text-xs text-white/50 hover:text-white">
            View all →
          </Link>
        )}
      </div>
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-2 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
        {children}
      </div>
    </section>
  );
}

const CARD_W = "w-[300px] shrink-0 sm:w-[330px]";

export default async function HomePage() {
  const [trending, airing, seasonal, top, upcoming] = await Promise.all([
    getTrendingAnime(1, 20),
    getCurrentlyAiring(20),
    getSeasonalAnime(getCurrentSeason().season, getCurrentSeason().year, 1, 20),
    getTopAnime(1, 20),
    getUpcomingAnime(1, 20),
  ]);

  const { season, year } = getCurrentSeason();
  const hero = trending[0];

  return (
    <div className="bg-bg pb-28">
      {/* ===== HERO: 100svh full-bleed ===== */}
      {hero && (
        <section className="relative h-[100svh] min-h-[660px] overflow-hidden bg-black lg:min-h-[760px]">
          {(() => {
            const art = hero.bannerImage || hero.coverImage.extraLarge || hero.coverImage.large;
            return art ? (
              <Image
                src={art}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover object-[50%_22%] scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-surface" />
            );
          })()}
          {/* Scrim gelap dekat teks + tepi memudar ke warna tema */}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-black/40 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
          {/* Strip solid warna tema di dasar hero — zona overlap kartu selalu blend */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-bg" />

          <div className="absolute inset-x-0 bottom-0 pb-28 pt-24 sm:pb-32">
            <div className="mx-auto w-full max-w-none px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
              <div className="max-w-2xl rounded-xl bg-black/45 p-5 backdrop-blur-[2px] sm:p-6">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> #1 Trending Now
                </span>
                <h1 className="mt-4 text-4xl font-black leading-[1.02] tracking-tight text-white md:text-6xl">
                  {hero.title.english || hero.title.romaji}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/60">
                  {hero.averageScore != null && (
                    <span className="flex items-center gap-1 font-bold text-green-400">
                      <Star className="h-4 w-4 fill-current" /> {(hero.averageScore / 10).toFixed(1)}
                    </span>
                  )}
                  {hero.format && <span>{hero.format}</span>}
                  {hero.seasonYear && <span>{hero.seasonYear}</span>}
                  {hero.episodes != null && <span>{hero.episodes} eps</span>}
                  {hero.genres?.[0] && <span>{hero.genres[0]}</span>}
                </div>
                <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/60">
                  {stripHtml(hero.description)}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href={`/anime/${hero.id}/watch/1`}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-bold text-black transition-transform hover:bg-white/90 active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" /> Watch
                  </Link>
                  <Link
                    href={`/anime/${hero.id}`}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
                  >
                    <Info className="h-4 w-4" /> Detail
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ===== Konten: overlap ke hero, full-bleed ===== */}
      <div className="relative z-20 -mt-20 space-y-10 pb-28 sm:-mt-[4.5rem] lg:-mt-24">
        <div className="px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
          <ContinueWatchingRail />
        </div>

        {trending.length > 1 && (
          <RailSection title="Top Trending This Week" href="/trending">
            {trending.slice(1).map((a, i) => (
              <LandscapeCard key={a.id} anime={a} className={CARD_W} priority={i < 3} />
            ))}
          </RailSection>
        )}

        {airing.length > 0 && (
          <RailSection title="Currently Airing" href="/schedule">
            {airing.map((a) => (
              <div key={a.id} className={CARD_W}>
                <LandscapeCard anime={a} />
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
          </RailSection>
        )}

        {(seasonal?.media?.length ?? 0) > 0 && (
          <RailSection title={`Popular This Season`} href={`/season/${year}/${season.toLowerCase()}`}>
            {seasonal!.media.map((a) => (
              <LandscapeCard key={a.id} anime={a} className={CARD_W} />
            ))}
          </RailSection>
        )}

        {top.length > 0 && (
          <RailSection title="Top of All Time" href="/top">
            {top.map((a, i) => (
              <div key={a.id} className={CARD_W}>
                <LandscapeCard
                  anime={a}
                  badge={
                    <span className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-black text-white backdrop-blur">
                      #{i + 1}
                    </span>
                  }
                />
              </div>
            ))}
          </RailSection>
        )}

        {upcoming.length > 0 && (
          <RailSection title="Coming Soon" href="/upcoming">
            {upcoming.map((a) => (
              <div key={a.id} className={CARD_W}>
                <LandscapeCard anime={a} />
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
          </RailSection>
        )}

        {/* Mood + Genre: pelengkap discovery, di bawah */}
        <section className="space-y-10 px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
          <div className="space-y-5">
            <h2 className="text-base font-bold tracking-tight text-fg sm:text-lg">Pick Your Mood</h2>
            <MoodGrid />
          </div>
          <div className="space-y-5">
            <h2 className="text-base font-bold tracking-tight text-fg sm:text-lg">Browse by Genre</h2>
            <GenreGrid />
          </div>
        </section>
      </div>
    </div>
  );
}
