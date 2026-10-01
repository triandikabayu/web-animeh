import type { Metadata } from "next";
import { getAnimeByGenre } from "@/lib/anilist";
import { MoodGrid } from "@/components/anime/MoodGrid";
import { AnimeGrid } from "@/components/anime/AnimeGrid";
import { MOODS } from "@/lib/constants";

export const metadata: Metadata = { title: "Mood Picker" };
export const revalidate = 900;

interface Props {
  searchParams: { mood?: string };
}

export default async function MoodPage({ searchParams }: Props) {
  const moodName = searchParams.mood?.toLowerCase();
  const mood = MOODS.find((m) => m.name.toLowerCase() === moodName);

  let anime: Awaited<ReturnType<typeof getAnimeByGenre>> = null;
  if (mood) {
    anime = await getAnimeByGenre(mood.genres[0], 1, 24);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold md:text-3xl">What&apos;s your mood?</h1>
        <p className="mt-1 text-sm text-fg-muted">Pick a vibe — we&apos;ll handle the rest.</p>
      </div>

      <MoodGrid />

      {mood && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold" style={{ color: mood.color }}>
            {mood.name} — {mood.description}
          </h2>
          <p className="text-xs uppercase tracking-wide text-fg-muted">
            Showing {mood.genres.join(" + ")}
          </p>
          <AnimeGrid anime={anime?.media ?? []} />
        </section>
      )}
    </div>
  );
}
