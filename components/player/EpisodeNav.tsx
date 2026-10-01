"use client";

import { ChevronLeft, ChevronRight, List, Columns2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function EpisodeNav({
  episode,
  hasNext,
  hasPrev,
  onPrev,
  onNext,
  onToggleList,
  listOpen,
  onToggleTheater,
  theater,
}: {
  episode: number;
  hasNext: boolean;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleList: () => void;
  listOpen: boolean;
  onToggleTheater: () => void;
  theater: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onPrev}
        disabled={!hasPrev}
        className="flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-card px-3 py-1.5 text-sm font-medium hover:bg-card-hover disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Prev</span>
      </button>
      <span className="rounded-lg bg-card px-3 py-1.5 text-sm font-semibold">EP {episode}</span>
      <button
        onClick={onNext}
        disabled={!hasNext}
        className="flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-card px-3 py-1.5 text-sm font-medium hover:bg-card-hover disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </button>
      <button
        onClick={onToggleList}
        aria-label="Toggle episode list"
        className={cn(
          "rounded-lg border border-[var(--color-border)] bg-card p-2 hover:bg-card-hover",
          listOpen && "text-accent"
        )}
      >
        <List className="h-4 w-4" />
      </button>
      <button
        onClick={onToggleTheater}
        aria-label="Theater mode"
        className={cn(
          "hidden rounded-lg border border-[var(--color-border)] bg-card p-2 hover:bg-card-hover lg:block",
          theater && "text-accent"
        )}
      >
        <Columns2 className="h-4 w-4" />
      </button>
    </div>
  );
}
