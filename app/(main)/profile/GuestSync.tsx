"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { getGuestWatchlist } from "@/lib/guest-store";

/**
 * Auto-syncs guest localStorage watchlist to the DB when session
 * becomes authenticated (Cineby-style guest sync on login).
 */
export function GuestSync({ onSynced }: { onSynced?: () => void }) {
  const { status } = useSession();
  const synced = useRef(false);

  useEffect(() => {
    if (status !== "authenticated" || synced.current) return;

    const watchlist = getGuestWatchlist();
    if (watchlist.length === 0) return;

    synced.current = true;
    fetch("/api/v1/user/watchlist/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: watchlist.map((i) => ({
          animeId: i.id,
          metadata: {
            titleRomaji: i.title,
            coverImage: i.coverImage,
            status: i.status,
            seasonYear: i.seasonYear,
          },
        })),
      }),
    })
      .then((res) => {
        if (res.ok) {
          localStorage.removeItem("anistream_watchlist_v1");
          onSynced?.();
        }
      })
      .catch(() => {});
  }, [status, onSynced]);

  return null;
}
