"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useToast } from "@/components/providers/ToastProvider";
import { useSyncChannel } from "./useSyncChannel";
import {
  addToGuestWatchlist,
  getGuestWatchlist,
  isInGuestWatchlist,
  removeFromGuestWatchlist,
  type GuestAnimeItem,
} from "@/lib/guest-store";

export function useWatchlist() {
  const { status } = useSession();
  const { toast } = useToast();
  const [items, setItems] = useState<GuestAnimeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (status === "authenticated") {
      try {
        const res = await fetch("/api/v1/user/watchlist");
        if (res.ok) {
          const data = await res.json();
          setItems(
            (data.items ?? []).map((i: { anime: { id: number; titleRomaji: string; coverImage: string; status: string; seasonYear: number | null } }) => ({
              id: i.anime.id,
              title: i.anime.titleRomaji,
              coverImage: i.anime.coverImage,
              status: i.anime.status,
              seasonYear: i.anime.seasonYear ?? undefined,
              addedAt: Date.now(),
            }))
          );
        }
      } catch {
        setItems([]);
      }
    } else {
      setItems(getGuestWatchlist());
    }
    setLoading(false);
  }, [status]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Cross-tab sync: another tab changed the watchlist
  useSyncChannel(refresh);

  const toggle = useCallback(
    async (item: Omit<GuestAnimeItem, "addedAt">) => {
      const isAdded = isInGuestWatchlist(item.id) || items.some((i) => i.id === item.id);

      // Optimistic update
      if (isAdded) {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        if (status !== "authenticated") removeFromGuestWatchlist(item.id);
      } else {
        setItems((prev) => [{ ...item, addedAt: Date.now() }, ...prev]);
        if (status !== "authenticated") addToGuestWatchlist(item);
      }

      if (status === "authenticated") {
        try {
          const res = await fetch("/api/v1/user/watchlist", {
            method: isAdded ? "DELETE" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              animeId: item.id,
              metadata: {
                titleRomaji: item.title,
                coverImage: item.coverImage,
                status: item.status,
                seasonYear: item.seasonYear,
              },
            }),
          });
          if (!res.ok) throw new Error();
        } catch {
          // Rollback on failure
          await refresh();
          toast("Network error — changes reverted", "error");
        }
      } else if (isAdded) {
        toast("Removed from My List");
      } else {
        toast("Added to My List", "success");
      }
    },
    [status, items, refresh, toast]
  );

  const isInList = useCallback(
    (animeId: number) => items.some((i) => i.id === animeId),
    [items]
  );

  return { items, loading, toggle, isInList, refresh };
}
