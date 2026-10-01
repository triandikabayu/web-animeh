import type { Metadata } from "next";
import { getAiringSchedule } from "@/lib/anilist";
import { BROADCAST_DAY_MAP } from "@/lib/constants";
import { AnimeCard } from "@/components/anime/AnimeCard";
import { AiringCountdown } from "@/components/anime/AiringCountdown";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Airing Schedule" };
export const revalidate = 900;

interface AniListMedia {
  id: number;
  title: { romaji: string; english: string | null };
  coverImage: { large: string | null };
  nextAiringEpisode: { airingAt: number; episode: number } | null;
}

export default async function SchedulePage() {
  const anime = await getAiringSchedule();

  // Group by local calendar day
  const byDay = new Map<string, AniListMedia[]>();
  for (const a of anime) {
    if (!a.nextAiringEpisode) continue;
    const date = new Date(a.nextAiringEpisode.airingAt * 1000);
    const dayKey = date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
    if (!byDay.has(dayKey)) byDay.set(dayKey, []);
    byDay.get(dayKey)!.push(a as unknown as AniListMedia);
  }

  const todayName = new Date().toLocaleDateString(undefined, { weekday: "long" });
  const days = Array.from(byDay.keys());

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">Airing Schedule</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Next 7 days · times shown in your local timezone
        </p>
      </div>

      {days.length === 0 && (
        <p className="text-fg-muted">No upcoming episodes found. Check back soon.</p>
      )}

      <div className="space-y-10">
        {days.map((day) => {
          const isToday = day.startsWith(todayName);
          return (
            <section key={day} className="space-y-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                {day}
                {isToday && (
                  <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    Today
                  </span>
                )}
              </h2>
              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                {byDay.get(day)!.map((a) => (
                  <div key={a.id} className="w-36 shrink-0 space-y-1 sm:w-40">
                    <AnimeCard anime={a as never} className="w-full" />
                    {a.nextAiringEpisode && (
                      <>
                        <AiringCountdown
                          airingAt={a.nextAiringEpisode.airingAt}
                          episode={a.nextAiringEpisode.episode}
                        />
                        <p className="text-xs text-fg-muted/70">
                          {new Date(a.nextAiringEpisode.airingAt * 1000).toLocaleTimeString(
                            undefined,
                            { hour: "2-digit", minute: "2-digit" }
                          )}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* BROADCAST_DAY_MAP exported for JST day reference */}
      <p className="text-xs text-fg-muted/50">
        Reference days: {BROADCAST_DAY_MAP.join(" · ")}
      </p>
      <span className={cn("hidden")} />
    </div>
  );
}
