"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Play,
  Search,
  LayoutGrid,
  List,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ImageOff,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getGuestHistory } from "@/lib/guest-store";

export interface EpisodeExtraMeta {
  number: number;
  title?: string | null;
  description?: string | null;
  image?: string | null;
}

export function EpisodeList({
  animeId,
  episodeCount,
  currentEpisode,
  streamingEpisodes,
  extraMeta,
  metaEndpoint,
  compact = false,
}: {
  animeId: number;
  episodeCount: number;
  currentEpisode?: number;
  streamingEpisodes?: { title: string; thumbnail: string | null; site: string; url: string }[];
  extraMeta?: EpisodeExtraMeta[];
  /** Endpoint JSON {episodeMeta} — di-fetch client-side kalau extraMeta tidak diberikan */
  metaEndpoint?: string;
  compact?: boolean;
}) {
  const [fetchedMeta, setFetchedMeta] = useState<EpisodeExtraMeta[]>([]);
  const [query, setQuery] = useState("");
  const [sortDesc, setSortDesc] = useState(false);
  const [view, setView] = useState<"list" | "grid">(compact ? "grid" : "list");
  const [showImages, setShowImages] = useState(true);
  const [currentProgress, setCurrentProgress] = useState<{ [episode: number]: number }>({});

  const activeMeta = extraMeta && extraMeta.length > 0 ? extraMeta : fetchedMeta;

  // Meta episode (thumbnail + deskripsi) di-fetch lazy kalau tidak dioper dari parent
  useEffect(() => {
    if (!metaEndpoint || (extraMeta && extraMeta.length > 0)) return;
    let cancelled = false;
    fetch(metaEndpoint)
      .then((r) => (r.ok ? r.json() : { episodeMeta: [] }))
      .then((d) => {
        if (!cancelled && Array.isArray(d.episodeMeta)) setFetchedMeta(d.episodeMeta);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [metaEndpoint, extraMeta]);

  // Load guest progress (client-side); authenticated progress comes from DB via watch page
  useEffect(() => {
    const progress: { [episode: number]: number } = {};
    for (const h of getGuestHistory()) {
      if (h.id === animeId && h.duration > 0) {
        progress[h.episodeNumber] = Math.min(100, Math.round((h.progress / h.duration) * 100));
      }
    }
    setCurrentProgress(progress);
  }, [animeId]);

  const episodes = useMemo(() => {
    const all = Array.from({ length: episodeCount }, (_, i) => i + 1).filter((n) =>
      String(n).includes(query)
    );
    return sortDesc ? [...all].reverse() : all;
  }, [episodeCount, query, sortDesc]);

  const metaFor = (n: number) => {
    // Prioritas meta dari anivexa (thumbnail TVDB + deskripsi), fallback AniList
    const ex = activeMeta?.find((m) => m.number === n);
    if (ex) {
      return { title: ex.title || null, thumbnail: ex.image || null, description: ex.description || null };
    }
    const s = streamingEpisodes?.[n - 1];
    if (s && s.title?.includes(String(n))) {
      return {
        title: s.title.replace(/^Episode\s*\d+\s*[-–]\s*/i, ""),
        thumbnail: s.thumbnail,
        description: null as string | null,
      };
    }
    return { title: null as string | null, thumbnail: null as string | null, description: null as string | null };
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header: range badge + filter + toggles */}
      <div className="flex items-stretch gap-1.5 pb-1.5">
        <span className="flex min-w-[64px] shrink-0 items-center justify-center rounded-lg bg-surface px-2 text-xs text-fg-muted">
          {episodes.length ? (sortDesc ? `${episodes[episodes.length - 1]}–${episodes[0]}` : `${episodes[0]}–${episodes[episodes.length - 1]}`) : "0"}
        </span>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter episodes…"
            className="w-full rounded-lg border border-[var(--color-border)] bg-surface py-1.5 pl-8 pr-2 text-xs outline-none focus:border-[var(--color-border-hover)]"
          />
        </div>
        {view === "list" && (
          <button
            onClick={() => setShowImages((s) => !s)}
            title={showImages ? "Hide thumbnails" : "Show thumbnails"}
            className="rounded-lg border border-[var(--color-border)] bg-surface p-2 text-fg-muted hover:text-fg"
          >
            {showImages ? <ImageIcon className="h-3.5 w-3.5" /> : <ImageOff className="h-3.5 w-3.5" />}
          </button>
        )}
        <button
          onClick={() => setView((v) => (v === "list" ? "grid" : "list"))}
          title={view === "list" ? "Grid view" : "List view"}
          className="rounded-lg border border-[var(--color-border)] bg-surface p-2 text-fg-muted hover:text-fg"
        >
          {view === "list" ? <LayoutGrid className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
        </button>
        <button
          onClick={() => setSortDesc((s) => !s)}
          title={sortDesc ? "Sort: newest" : "Sort: oldest"}
          className="rounded-lg border border-[var(--color-border)] bg-surface p-2 text-fg-muted hover:text-fg"
        >
          {sortDesc ? <ArrowDownWideNarrow className="h-3.5 w-3.5" /> : <ArrowUpNarrowWide className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* List / Grid */}
      <div
        className={cn(
          "no-scrollbar min-h-[200px] flex-1 overflow-y-auto",
          view === "list" ? "flex min-h-[200px] flex-1 flex-col gap-2 overflow-y-auto" : "grid grid-cols-5 content-start gap-1.5 overflow-y-auto sm:grid-cols-6 lg:grid-cols-9 xl:grid-cols-10"
        )}
      >
        {episodes.length === 0 && (
          <p className="py-8 text-center text-sm text-fg-muted">No matching episodes.</p>
        )}

        {view === "grid"
          ? episodes.map((n) => (
              <Link
                key={n}
                href={`/anime/${animeId}/watch/${n}`}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-lg border bg-card text-sm font-semibold transition-colors hover:bg-card-hover",
                  n === currentEpisode ? "border-accent bg-accent/15 text-accent" : "border-[var(--color-border)]"
                )}
              >
                {n}
              </Link>
            ))
          : episodes.map((n) => {
              const meta = metaFor(n);
              const progress = currentProgress?.[n];
              const active = n === currentEpisode;
              return (
                <Link
                  key={n}
                  href={`/anime/${animeId}/watch/${n}`}
                  className={cn(
                    "group relative flex shrink-0 items-center gap-3 overflow-hidden rounded-lg border bg-card p-2 transition-colors hover:bg-card-hover",
                    active ? "border-accent" : "border-[var(--color-border)]"
                  )}
                >
                  {showImages && meta.thumbnail ? (
                    <Image
                      src={meta.thumbnail}
                      alt=""
                      width={64}
                      height={40}
                      referrerPolicy="no-referrer"
                      unoptimized
                      className="h-[72px] w-32 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span
                      className={cn(
                        "flex h-[72px] w-32 shrink-0 items-center justify-center rounded-md bg-surface text-fg-muted",
                        active && "text-accent"
                      )}
                    >
                      <Play className="h-4 w-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm font-semibold", active && "text-accent")}>
                      Episode {n}
                      {progress != null && progress >= 90 && " ✓"}
                    </span>
                    {meta.title && (
                      <span className="line-clamp-1 block text-xs text-fg-muted">{meta.title}</span>
                    )}
                    {showImages && meta.description && (
                      <span className="line-clamp-2 block pt-0.5 text-xs leading-snug text-fg-muted/70">
                        {meta.description}
                      </span>
                    )}
                    {progress != null && progress > 0 && progress < 90 && (
                      <span className="mt-1 block h-0.5 w-full rounded bg-white/15">
                        <span className="block h-full rounded bg-accent" style={{ width: `${progress}%` }} />
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
      </div>
    </div>
  );
}
