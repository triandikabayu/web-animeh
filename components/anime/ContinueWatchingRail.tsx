"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { PlayCircle, X } from "lucide-react";
import { getGuestHistory, removeGuestHistory } from "@/lib/guest-store";
import { useToast } from "@/components/providers/ToastProvider";
import { useSyncChannel } from "@/hooks/useSyncChannel";

interface DbHistoryEntry {
  anime: {
    id: number;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImage: string;
    episodeCount: number | null;
  };
  episodeNumber: number;
  progress: number;
  duration: number | null;
  completed: boolean;
}

export function ContinueWatchingRail() {
  const { status } = useSession();
  const { toast } = useToast();
  const [entries, setEntries] = useState<
    {
      animeId: number;
      title: string;
      coverImage: string;
      episodeNumber: number;
      percent: number;
    }[]
  >([]);

  const load = useCallback(async () => {
      if (status === "authenticated") {
        try {
          const res = await fetch("/api/v1/user/history");
          if (res.ok) {
            const data = await res.json();
            setEntries(
              (data.items as DbHistoryEntry[])
                .filter((i) => i.duration && !i.completed)
                .map((i) => ({
                  animeId: i.anime.id,
                  title: i.anime.titleEnglish || i.anime.titleRomaji,
                  coverImage: i.anime.coverImage,
                  episodeNumber: i.episodeNumber,
                  percent: Math.min(100, Math.round((i.progress / (i.duration || 1)) * 100)),
                }))
                .slice(0, 12)
            );
          }
        } catch {}
      } else if (status === "unauthenticated") {
        const items = getGuestHistory()
          .filter((i) => i.duration > 0 && i.progress < i.duration * 0.9)
          .slice(0, 12)
          .map((i) => ({
            animeId: i.id,
            title: i.title,
            coverImage: i.coverImage,
            episodeNumber: i.episodeNumber,
            percent: Math.min(100, Math.round((i.progress / i.duration) * 100)),
          }));
        setEntries(items);
      }
  }, [status]);

  useEffect(() => {
    load();
  }, [status, load]);

  // Cross-tab sync: watching in another tab updates this rail
  useSyncChannel(load);

  if (entries.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="px-1 font-display text-lg font-bold md:text-xl">Continue Watching</h2>
      <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1">
        {entries.map((e) => (
          <div key={`${e.animeId}-${e.episodeNumber}`} className="group relative w-44 shrink-0 sm:w-48">
            <Link href={`/anime/${e.animeId}/watch/${e.episodeNumber}`} className="block">
              <div className="relative aspect-video overflow-hidden rounded-lg bg-card">
                {e.coverImage && (
                  <Image
                    src={e.coverImage}
                    alt={e.title}
                    fill
                    sizes="200px"
                    className="object-cover"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <PlayCircle className="h-10 w-10 text-white" />
                </div>
                <span className="absolute bottom-4 left-0 right-0 h-1 bg-white/20">
                  <span
                    className="block h-full bg-accent"
                    style={{ width: `${e.percent}%` }}
                  />
                </span>
                <span className="absolute bottom-1.5 left-2 text-[11px] font-semibold text-white drop-shadow">
                  EP {e.episodeNumber} · {e.percent}%
                </span>
              </div>
            </Link>
            <div className="mt-1.5 flex items-start justify-between gap-1">
              <p className="line-clamp-2 text-xs text-fg-muted">{e.title}</p>
              <button
                onClick={() => {
                  if (status === "unauthenticated") removeGuestHistory(e.animeId, e.episodeNumber);
                  setEntries((prev) =>
                    prev.filter((p) => !(p.animeId === e.animeId && p.episodeNumber === e.episodeNumber))
                  );
                  toast("Removed from Continue Watching");
                }}
                aria-label="Remove"
                className="shrink-0 rounded p-0.5 text-fg-muted/50 hover:text-fg"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
