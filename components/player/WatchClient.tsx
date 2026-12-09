"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Share2, Keyboard, Flag } from "lucide-react";
import { useWatchlist } from "@/hooks/useWatchlist";
import { ShortcutsModal } from "@/components/player/ShortcutsModal";
import type { VideoSource } from "@/lib/video-providers";
import { VideoPlayer } from "@/components/player/VideoPlayer";
import { EpisodeNav } from "@/components/player/EpisodeNav";
import { ServerBar } from "@/components/player/ServerBar";
import { AutoplayToggle } from "@/components/player/AutoplayToggle";
import { EpisodeList } from "@/components/anime/EpisodeList";
import { cn, stripHtml } from "@/lib/utils";

export interface WatchMeta {
  coverImage: string;
  bannerImage?: string | null;
  genres?: string[];
  synopsis?: string | null;
  averageScore?: number | null;
  status?: string | null;
  seasonYear?: number | null;
  type?: string | null;
  recommendations?: { id: number; title: string; coverImage: string }[];
}

export function WatchClient({
  animeId,
  animeTitle,
  episodeCount,
  streamingEpisodes,
  episodeDurationHint,
  episode,
  meta,
}: {
  animeId: number;
  animeTitle: string;
  episodeCount: number;
  streamingEpisodes?: { title: string; thumbnail: string | null; site: string; url: string }[];
  episodeDurationHint?: number | null;
  episode: number;
  meta: WatchMeta;
}) {
  const router = useRouter();
  const [theater, setTheater] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const [autoplay, setAutoplay] = useState(true);
  const [sources, setSources] = useState<VideoSource[] | null>(null);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const timeRef = useRef(0);
  const { toggle: toggleWatchlist, isInList } = useWatchlist();
  const inList = isInList(animeId);
  const [episodeMeta, setEpisodeMeta] = useState<
    { number: number; title?: string | null; description?: string | null; image?: string | null }[]
  >([]);

  // Sources di-fetch client-side: aggregator bisa lambat (30-60s cold),
  // halaman tetap langsung render, player menyusul.
  useEffect(() => {
    let cancelled = false;
    setSources(null);
    setSourceIndex(0);
    setEpisodeMeta([]);
    const tryFetch = (attempt: number) => {
      fetch(`/api/v1/anime/${animeId}/sources?episode=${episode}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (cancelled) return;
          const list: VideoSource[] = d.sources ?? [];
          // Kosong + masih ada jatah retry = server mungkin sedang sibuk → coba lagi
          if (list.length === 0 && attempt < 2) {
            setTimeout(() => !cancelled && tryFetch(attempt + 1), 4000);
            return;
          }
          setSources(list);
          setEpisodeMeta(d.episodeMeta ?? []);
        })
        .catch(() => {
          if (cancelled) return;
          if (attempt < 2) {
            setTimeout(() => !cancelled && tryFetch(attempt + 1), 4000);
          } else {
            setSources([]);
          }
        });
    };
    // Meta episode (thumbnail/deskripsi) paralel — tidak menahan player
    fetch(`/api/v1/anime/${animeId}/episodes-meta`)
      .then((r) => (r.ok ? r.json() : { episodeMeta: [] }))
      .then((d) => {
        if (!cancelled) setEpisodeMeta(d.episodeMeta ?? []);
      })
      .catch(() => {});

    tryFetch(0);
    return () => {
      cancelled = true;
    };
  }, [animeId, episode, retryCount]);

  useEffect(() => {
    const saved = localStorage.getItem("anistream_autoplay");
    if (saved !== null) setAutoplay(saved === "1");
  }, []);

  // Toggle shortcuts via tombol "?"
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName || "")) {
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleAutoplay = (v: boolean) => {
    setAutoplay(v);
    localStorage.setItem("anistream_autoplay", v ? "1" : "0");
  };

  const switchEpisode = (ep: number) => {
    if (ep >= 1 && ep <= episodeCount) {
      router.push(`/anime/${animeId}/watch/${ep}`);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {}
  };

  return (
    <div
      className={cn(
        "relative -mt-[70px] mx-auto pt-[86px] sm:pt-[90px] transition-all",
        theater ? "max-w-none px-0 sm:px-2" : "max-w-[1800px] px-2 sm:px-4"
      )}
    >
      {/* ===== Section A: Player + Episode sidebar ===== */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          {sources === null ? (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl bg-black">
              {/* GIF loading — file: public/loading.gif (ganti sesuai keinginan) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/loading.gif" alt="" className="w-40" />
              <p className="text-sm text-fg-muted">Finding the best source…</p>
              <p className="text-xs text-fg-muted/50">First load may take 30–60 seconds</p>
            </div>
          ) : (
            <VideoPlayer
              sources={sources}
              sourceIndex={sourceIndex}
              onSourceIndexChange={(i) => setSourceIndex(i)}
              animeId={animeId}
              animeTitle={animeTitle}
              coverImage={meta.coverImage}
              episode={episode}
              hasNext={episode < episodeCount}
              autoplayNext={autoplay}
              onSwitchEpisode={switchEpisode}
              timeRef={timeRef}
              onToggleShortcuts={() => setShortcutsOpen((o) => !o)}
            />
          )}

          {/* Title row */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <h1 className="truncate text-sm font-bold sm:text-base">
              <span className="rounded bg-surface px-2 py-0.5 sm:hidden">EP {episode}</span>
              <span className="hidden sm:inline">
                {animeTitle} — Episode {episode}
              </span>
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <AutoplayToggle enabled={autoplay} onToggle={toggleAutoplay} />
              {/* Banner backdrop di belakang header */}
      {meta.bannerImage && (
        <div className="absolute inset-x-0 top-0 -z-10 h-[280px] overflow-hidden md:h-[340px]">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-40"
            style={{ backgroundImage: `url(${meta.bannerImage})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-bg/40 via-bg/85 to-bg" />
        </div>
      )}

      {/* Banner backdrop di belakang header */}
      {meta.bannerImage && (
        <div className="absolute inset-x-0 top-0 -z-10 h-[280px] overflow-hidden md:h-[340px]">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-40"
            style={{ backgroundImage: `url(${meta.bannerImage})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-bg/40 via-bg/85 to-bg" />
        </div>
      )}

      <EpisodeNav
                episode={episode}
                hasNext={episode < episodeCount}
                hasPrev={episode > 1}
                onPrev={() => switchEpisode(episode - 1)}
                onNext={() => switchEpisode(episode + 1)}
                onToggleList={() => setListOpen((o) => !o)}
                listOpen={listOpen}
                onToggleTheater={() => setTheater((t) => !t)}
                theater={theater}
              />
            </div>
          </div>

          {/* "You are watching" bar + server selector */}
          <div className="mt-2 flex items-stretch gap-2">
            <div className="hidden min-w-0 flex-1 rounded-lg bg-surface p-3 md:block">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                You are watching
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold">
                Episode {episode} — {animeTitle}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-fg-muted">
                <button onClick={share} className="flex items-center gap-1 hover:text-fg">
                  <Share2 className="h-3 w-3" /> Copy at {Math.floor(timeRef.current / 60)}:{String(timeRef.current % 60).padStart(2, "0")}
                </button>
                <button
                  onClick={() => {
                    toggleWatchlist({
                      id: animeId,
                      title: animeTitle,
                      coverImage: meta.coverImage,
                      status: meta.status || undefined,
                      seasonYear: meta.seasonYear || undefined,
                    });
                  }}
                  className={cn("flex items-center gap-1 hover:text-fg", inList && "text-accent")}
                >
                  {inList ? "✓ In My List" : "+ My List"}
                </button>
                <button
                  onClick={() => setShortcutsOpen(true)}
                  className="flex items-center gap-1 hover:text-fg"
                >
                  <Keyboard className="h-3 w-3" /> Shortcuts
                </button>
                <a
                  href={`mailto:contact@anistream.app?subject=Issue: ${encodeURIComponent(animeTitle)} ep ${episode}`}
                  className="flex items-center gap-1 hover:text-fg"
                >
                  <Flag className="h-3 w-3" /> Report
                </a>
                <a
                  href={`https://anilist.co/anime/${animeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-fg"
                >
                  AniList ↗
                </a>
                <span>{episodeDurationHint ? `${episodeDurationHint} min/ep` : "TV"}</span>
              </div>
            </div>
            <div className="w-full shrink-0 rounded-lg bg-surface p-2.5 md:w-[360px]">
              {sources === null ? (
                <div className="h-[52px] animate-pulse rounded-md bg-card" />
              ) : sources.length > 0 ? (
                <ServerBar
                  sources={sources}
                  sourceIndex={sourceIndex}
                  onSelect={(i) => setSourceIndex(i)}
                />
              ) : (
                <button
                  onClick={() => setRetryCount((n) => n + 1)}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  No servers — Try again
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Episode sidebar */}
        {listOpen && !theater && (
          <aside className="shrink-0 lg:w-[580px] xl:w-[650px] lg:h-[calc(100vh-7rem)] lg:min-h-[460px] lg:overflow-hidden">
            <div className="flex h-full min-h-0 flex-col rounded-xl bg-surface p-2.5">
              <EpisodeList
                animeId={animeId}
                episodeCount={episodeCount}
                currentEpisode={episode}
                streamingEpisodes={streamingEpisodes}
                extraMeta={episodeMeta}
              />
            </div>
          </aside>
        )}
      </div>

      {/* ===== Section B: Info card + Recommendations ===== */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1 rounded-xl bg-surface p-4">
          <div className="flex gap-3 md:gap-5">
            {meta.coverImage && (
              <Image
                src={meta.coverImage}
                alt={animeTitle}
                width={140}
                height={210}
                className="h-[187px] w-[120px] shrink-0 rounded-lg object-cover sm:h-[240px] sm:w-[155px]"
              />
            )}
            <div className="min-w-0 flex-1">
              <Link
                href={`/anime/${animeId}`}
                className="line-clamp-2 text-base font-semibold hover:text-accent sm:text-lg"
              >
                {animeTitle}
              </Link>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-fg-muted">
                {meta.type && <span>{meta.type}</span>}
                {meta.status && <span>• {meta.status.replace(/_/g, " ")}</span>}
                {meta.seasonYear && <span>• {meta.seasonYear}</span>}
                {meta.averageScore != null && <span>• ★ {(meta.averageScore / 10).toFixed(1)}</span>}
                <span>• {episodeCount} eps</span>
              </div>
              {meta.genres && meta.genres.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {meta.genres.slice(0, 6).map((g) => (
                    <span
                      key={g}
                      className="rounded-md px-2 py-0.5 text-[11px] text-fg-muted ring-1 ring-black/10 dark:ring-white/15"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}
              {meta.synopsis && (
                <p className="mt-2 text-sm leading-relaxed text-fg-muted line-clamp-4">
                  {stripHtml(meta.synopsis)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Recommendations rail */}
        {meta.recommendations && meta.recommendations.length > 0 && (
          <aside className="hidden shrink-0 lg:block lg:w-[580px] xl:w-[650px]">
            <div className="rounded-xl bg-surface p-3">
              <h3 className="mb-2 text-sm font-bold">Recommended</h3>
              <div className="no-scrollbar max-h-[420px] space-y-1.5 overflow-y-auto">
                {meta.recommendations.map((r) => (
                  <Link
                    key={r.id}
                    href={`/anime/${r.id}`}
                    className="flex items-center gap-3 rounded-md bg-card p-1.5 transition-colors hover:bg-card-hover"
                  >
                    {r.coverImage && (
                      <Image
                        src={r.coverImage}
                        alt=""
                        width={56}
                        height={76}
                        className="h-[76px] w-[56px] shrink-0 rounded object-cover"
                      />
                    )}
                    <span className="line-clamp-2 min-w-0 flex-1 text-xs font-medium">
                      {r.title}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
