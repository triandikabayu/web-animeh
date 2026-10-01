export const APP_NAME = "AniStream";

export const GENRE_MAP: Record<string, { icon: string; color: string }> = {
  Action: { icon: "Swords", color: "#ef4444" },
  Adventure: { icon: "Compass", color: "#f97316" },
  Comedy: { icon: "Smile", color: "#eab308" },
  Drama: { icon: "Theater", color: "#a855f7" },
  Ecchi: { icon: "Flame", color: "#ec4899" },
  Fantasy: { icon: "Wand2", color: "#8b5cf6" },
  Horror: { icon: "Ghost", color: "#22c55e" },
  "Mahou Shoujo": { icon: "Star", color: "#f472b6" },
  Mecha: { icon: "Cog", color: "#6b7280" },
  Music: { icon: "Music", color: "#06b6d4" },
  Mystery: { icon: "Eye", color: "#64748b" },
  Psychological: { icon: "Brain", color: "#7c3aed" },
  Romance: { icon: "Heart", color: "#e11d48" },
  "Sci-Fi": { icon: "Rocket", color: "#3b82f6" },
  "Slice of Life": { icon: "Coffee", color: "#84cc16" },
  Sports: { icon: "Trophy", color: "#f59e0b" },
  Supernatural: { icon: "Sparkles", color: "#7c3aed" },
  Thriller: { icon: "Zap", color: "#dc2626" },
};

export const SEASON_MAP: Record<string, { label: string; months: string; color: string }> = {
  WINTER: { label: "Winter", months: "Jan–Mar", color: "#60a5fa" },
  SPRING: { label: "Spring", months: "Apr–Jun", color: "#4ade80" },
  SUMMER: { label: "Summer", months: "Jul–Sep", color: "#fb923c" },
  FALL: { label: "Fall", months: "Oct–Dec", color: "#f97316" },
};

export const STATUS_MAP: Record<string, { label: string; color: string }> = {
  FINISHED: { label: "Finished", color: "#22c55e" },
  RELEASING: { label: "Airing Now", color: "#eab308" },
  NOT_YET_RELEASED: { label: "Upcoming", color: "#60a5fa" },
  CANCELLED: { label: "Cancelled", color: "#ef4444" },
  HIATUS: { label: "Hiatus", color: "#f97316" },
};

export const MOODS: {
  name: string;
  icon: string;
  color: string;
  genres: string[];
  description: string;
}[] = [
  { name: "Relaxing", icon: "Coffee", color: "#84cc16", description: "Chill slice-of-life vibes", genres: ["Slice of Life", "Comedy"] },
  { name: "Intense", icon: "Zap", color: "#ef4444", description: "High-octane action", genres: ["Action", "Thriller"] },
  { name: "Romantic", icon: "Heart", color: "#e11d48", description: "Love in every episode", genres: ["Romance", "Drama"] },
  { name: "Funny", icon: "Smile", color: "#eab308", description: "Laugh out loud", genres: ["Comedy", "Slice of Life"] },
  { name: "Dark", icon: "Ghost", color: "#7c3aed", description: "Gritty and haunting", genres: ["Horror", "Psychological"] },
  { name: "Epic", icon: "Rocket", color: "#3b82f6", description: "Grand adventures", genres: ["Adventure", "Fantasy"] },
];

export const BROADCAST_DAY_MAP = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const LS_KEYS = {
  watchlist: "anistream_watchlist_v1",
  history: "anistream_history_v1",
  favorites: "anistream_favorites_v1",
  searchHistory: "anistream_search_history_v1",
} as const;
