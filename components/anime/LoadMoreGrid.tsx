"use client";

import { useCallback, useRef, useState } from "react";
import type { AniListMedia } from "@/types/anilist";
import { AnimeCard } from "./AnimeCard";
import { Button } from "@/components/ui/Button";

/**
 * Grid with "Load more" pagination. Infinite scroll would need an observer;
 * a button keeps it simple and works everywhere (plan allows load more).
 */
export function LoadMoreGrid({
  initialResults,
  hasNextPage: initialHasNext,
  basePath,
}: {
  initialResults: AniListMedia[];
  hasNextPage: boolean;
  basePath: string;
}) {
  const [items, setItems] = useState(initialResults);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasNext) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const next = page + 1;
      const sep = basePath.includes("?") ? "&" : "?";
      const res = await fetch(`${basePath}${sep}page=${next}`);
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => {
          const seen = new Set(prev.map((i) => i.id));
          return [...prev, ...(data.results as AniListMedia[]).filter((i) => !seen.has(i.id))];
        });
        setHasNext(data.pageInfo?.hasNextPage ?? false);
        setPage(next);
      }
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [page, hasNext, basePath]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {items.map((a, i) => (
          <AnimeCard key={a.id} anime={a} priority={i < 6} />
        ))}
      </div>
      {hasNext && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={loadMore} disabled={loading} size="lg">
            {loading ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
      {!hasNext && items.length > 0 && (
        <p className="text-center text-sm text-fg-muted">You&apos;ve reached the end.</p>
      )}
    </div>
  );
}
