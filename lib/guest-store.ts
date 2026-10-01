import { LS_KEYS } from "./constants";

export interface GuestAnimeItem {
  id: number;
  title: string;
  coverImage: string;
  status?: string;
  seasonYear?: number;
  addedAt: number;
}

export interface GuestHistoryItem {
  id: number;
  title: string;
  coverImage: string;
  status?: string;
  seasonYear?: number;
  addedAt?: number;
  episodeNumber: number;
  progress: number; // seconds
  duration: number; // seconds
  updatedAt: number;
}

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) || "[]") as T[];
  } catch {
    return [];
  }
}

function write<T>(key: string, items: T[]) {
  localStorage.setItem(key, JSON.stringify(items));
  // Cross-tab sync
  if (typeof BroadcastChannel !== "undefined") {
    try {
      new BroadcastChannel("anistream_sync").postMessage({ key });
    } catch {}
  }
}

// ---- Watchlist ----

export function getGuestWatchlist(): GuestAnimeItem[] {
  return read<GuestAnimeItem>(LS_KEYS.watchlist);
}

export function isInGuestWatchlist(animeId: number): boolean {
  return getGuestWatchlist().some((i) => i.id === animeId);
}

export function addToGuestWatchlist(item: Omit<GuestAnimeItem, "addedAt">) {
  const items = getGuestWatchlist().filter((i) => i.id !== item.id);
  items.unshift({ ...item, addedAt: Date.now() });
  write(LS_KEYS.watchlist, items);
}

export function removeFromGuestWatchlist(animeId: number) {
  write(LS_KEYS.watchlist, getGuestWatchlist().filter((i) => i.id !== animeId));
}

// ---- Favorites ----

export function getGuestFavorites(): GuestAnimeItem[] {
  return read<GuestAnimeItem>(LS_KEYS.favorites);
}

export function isInGuestFavorites(animeId: number): boolean {
  return getGuestFavorites().some((i) => i.id === animeId);
}

export function addToGuestFavorites(item: Omit<GuestAnimeItem, "addedAt">) {
  const items = getGuestFavorites().filter((i) => i.id !== item.id);
  items.unshift({ ...item, addedAt: Date.now() });
  write(LS_KEYS.favorites, items);
}

export function removeFromGuestFavorites(animeId: number) {
  write(LS_KEYS.favorites, getGuestFavorites().filter((i) => i.id !== animeId));
}

// ---- Watch history (guests) ----

export function getGuestHistory(): GuestHistoryItem[] {
  return read<GuestHistoryItem>(LS_KEYS.history).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveGuestHistory(item: Omit<GuestHistoryItem, "updatedAt">) {
  const items = getGuestHistory().filter(
    (i) => !(i.id === item.id && i.episodeNumber === item.episodeNumber)
  );
  items.unshift({ ...item, addedAt: item.addedAt ?? Date.now(), updatedAt: Date.now() });
  // keep latest 50 entries
  write(LS_KEYS.history, items.slice(0, 50));
}

export function removeGuestHistory(animeId: number, episodeNumber: number) {
  write(
    LS_KEYS.history,
    getGuestHistory().filter((i) => !(i.id === animeId && i.episodeNumber === episodeNumber))
  );
}

export function getGuestProgress(animeId: number, episodeNumber: number): GuestHistoryItem | null {
  return (
    getGuestHistory().find((i) => i.id === animeId && i.episodeNumber === episodeNumber) ?? null
  );
}
