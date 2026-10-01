"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { GENRE_MAP, SEASON_MAP } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUSES = ["RELEASING", "FINISHED", "NOT_YET_RELEASED", "CANCELLED", "HIATUS"];
const FORMATS = ["TV", "MOVIE", "OVA", "ONA", "SPECIAL"];
const SORTS = [
  { value: "POPULARITY_DESC", label: "Popular" },
  { value: "SCORE_DESC", label: "Top Rated" },
  { value: "TRENDING_DESC", label: "Trending" },
  { value: "START_DATE_DESC", label: "Newest" },
  { value: "FAVOURITES_DESC", label: "Favorites" },
];

export function AdvancedFilters({ basePath }: { basePath: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  };

  const select =
    "rounded-lg border border-[var(--color-border)] bg-surface px-3 py-2 text-sm outline-none focus:border-[var(--color-border-hover)]";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={params.get("genre") || ""}
        onChange={(e) => setParam("genre", e.target.value || null)}
        className={select}
      >
        <option value="">All Genres</option>
        {Object.keys(GENRE_MAP).map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>

      <select
        value={params.get("status") || ""}
        onChange={(e) => setParam("status", e.target.value || null)}
        className={select}
      >
        <option value="">Any Status</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replace(/_/g, " ")}
          </option>
        ))}
      </select>

      <select
        value={params.get("season") || ""}
        onChange={(e) => setParam("season", e.target.value || null)}
        className={select}
      >
        <option value="">Any Season</option>
        {Object.entries(SEASON_MAP).map(([key, info]) => (
          <option key={key} value={key}>
            {info.label}
          </option>
        ))}
      </select>

      <input
        type="number"
        placeholder="Year"
        min={1960}
        max={2030}
        value={params.get("year") || ""}
        onChange={(e) => setParam("year", e.target.value || null)}
        className={cn(select, "w-24")}
      />

      <select
        value={params.get("format") || ""}
        onChange={(e) => setParam("format", e.target.value || null)}
        className={select}
      >
        <option value="">Any Format</option>
        {FORMATS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      <select
        value={params.get("sort") || "POPULARITY_DESC"}
        onChange={(e) => setParam("sort", e.target.value)}
        className={cn(select, "ml-auto")}
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            Sort: {s.label}
          </option>
        ))}
      </select>

      {(params.get("genre") || params.get("status") || params.get("season") || params.get("year") || params.get("format")) && (
        <button
          onClick={() => router.push(basePath)}
          className="text-sm text-accent hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}
