"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Trash2, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getGuestWatchlist,
  getGuestHistory,
  getGuestFavorites,
  removeFromGuestWatchlist,
  removeFromGuestFavorites,
  removeGuestHistory,
} from "@/lib/guest-store";
import { useToast } from "@/components/providers/ToastProvider";
import { GuestSync } from "./GuestSync";

type Tab = "watchlist" | "history" | "favorites";

interface Item {
  id: number;
  title: string;
  coverImage: string;
  subtitle?: string;
  progressPercent?: number;
  episodeNumber?: number;
}

export function ProfileClient() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "watchlist");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    if (status === "authenticated") {
      try {
        const endpoint =
          tab === "watchlist"
            ? "/api/v1/user/watchlist"
            : tab === "history"
              ? "/api/v1/user/history"
              : "/api/v1/user/favorites";
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = await res.json();
          setItems(
            (data.items as never[]).map((item: never) => {
              const i = item as {
                anime: { id: number; titleRomaji: string; titleEnglish: string | null; coverImage: string; episodeCount: number | null };
                status?: string;
                episodeNumber?: number;
                progress?: number;
                duration?: number | null;
              };
              return {
                id: i.anime.id,
                title: i.anime.titleEnglish || i.anime.titleRomaji,
                coverImage: i.anime.coverImage,
                subtitle:
                  i.episodeNumber != null
                    ? `EP ${i.episodeNumber}${i.duration ? ` · ${Math.round((i.progress! / i.duration) * 100)}%` : ""}`
                    : (i.status?.replace(/_/g, " ") ?? undefined),
                progressPercent:
                  i.episodeNumber != null && i.duration
                    ? Math.min(100, Math.round((i.progress! / i.duration) * 100))
                    : undefined,
                episodeNumber: i.episodeNumber,
              };
            })
          );
        }
      } catch {
        setItems([]);
      }
    } else {
      // Guest: read localStorage per tab
      if (tab === "watchlist") {
        setItems(
          getGuestWatchlist().map((i) => ({
            id: i.id,
            title: i.title,
            coverImage: i.coverImage,
            subtitle: i.status,
          }))
        );
      } else if (tab === "history") {
        setItems(
          getGuestHistory().map((h) => ({
            id: h.id,
            title: h.title,
            coverImage: h.coverImage,
            subtitle: `EP ${h.episodeNumber} · ${h.duration ? Math.round((h.progress / h.duration) * 100) : 0}%`,
            progressPercent: h.duration ? Math.min(100, Math.round((h.progress / h.duration) * 100)) : 0,
            episodeNumber: h.episodeNumber,
          }))
        );
      } else {
        setItems(
          getGuestFavorites().map((i) => ({
            id: i.id,
            title: i.title,
            coverImage: i.coverImage,
          }))
        );
      }
    }
    setLoading(false);
  }, [tab, status]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (item: Item) => {
    // Optimistic
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    if (status === "authenticated") {
      const endpoint =
        tab === "watchlist"
          ? "/api/v1/user/watchlist"
          : tab === "history"
            ? "/api/v1/user/history"
            : "/api/v1/user/favorites";
      await fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ animeId: item.id, episodeNumber: item.episodeNumber }),
      }).catch(() => toast("Failed to remove", "error"));
    } else {
      if (tab === "watchlist") removeFromGuestWatchlist(item.id);
      else if (tab === "favorites") removeFromGuestFavorites(item.id);
      else if (item.episodeNumber) removeGuestHistory(item.id, item.episodeNumber);
    }
    toast("Removed");
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "watchlist", label: "My List" },
    { key: "history", label: "History" },
    { key: "favorites", label: "Favorites" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <GuestSync onSynced={load} />

      {/* Profile header */}
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent font-display text-2xl font-bold text-white">
          {(session?.user?.name || session?.user?.email || "G").charAt(0).toUpperCase()}
        </span>
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            {session?.user?.name || "Guest"}
          </h1>
          <p className="text-sm text-fg-muted">
            {session?.user?.email || "Browsing as guest — your list is stored on this device"}
          </p>
        </div>
        {status !== "authenticated" && (
          <Link
            href="/login"
            className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Sign in to sync
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-[var(--color-border)] bg-card p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
              tab === t.key ? "bg-accent text-white" : "text-fg-muted hover:text-fg"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Items */}
      {loading ? (
        <p className="text-sm text-fg-muted">Loading…</p>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-fg-muted">
            {tab === "watchlist"
              ? "Your list is empty. Add anime with the + button."
              : tab === "history"
                ? "No watch history yet. Start watching!"
                : "No favorites yet."}
          </p>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-accent hover:underline">
            Browse anime →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((item) => (
            <div key={item.id} className="group relative">
              <Link href={item.episodeNumber ? `/anime/${item.id}/watch/${item.episodeNumber}` : `/anime/${item.id}`}>
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-card">
                  {item.coverImage && (
                    <Image
                      src={item.coverImage}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 45vw, 200px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  {item.progressPercent != null && (
                    <>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-2 right-2">
                        <div className="h-1 rounded bg-white/25">
                          <div className="h-full rounded bg-accent" style={{ width: `${item.progressPercent}%` }} />
                        </div>
                      </div>
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                        <PlayCircle className="h-10 w-10 text-white" />
                      </span>
                    </>
                  )}
                </div>
              </Link>
              <button
                onClick={() => remove(item)}
                aria-label="Remove"
                className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <Link
                href={item.episodeNumber ? `/anime/${item.id}/watch/${item.episodeNumber}` : `/anime/${item.id}`}
                className="mt-2 block"
              >
                <h3 className="line-clamp-2 text-sm font-medium hover:text-accent">{item.title}</h3>
                {item.subtitle && <p className="text-xs capitalize text-fg-muted">{item.subtitle}</p>}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
