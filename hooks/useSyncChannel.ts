"use client";

import { useEffect } from "react";

/**
 * Listens for BroadcastChannel sync events (fired by guest-store writes)
 * and invokes the callback so open tabs refresh instantly.
 */
export function useSyncChannel(onSync: () => void) {
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("anistream_sync");
    channel.onmessage = () => onSync();
    return () => channel.close();
  }, [onSync]);
}
