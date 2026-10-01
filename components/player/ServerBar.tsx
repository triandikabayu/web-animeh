"use client";

import type { VideoSource } from "@/lib/video-providers";
import { cn } from "@/lib/utils";

export function ServerBar({
  sources,
  sourceIndex,
  onSelect,
}: {
  sources: VideoSource[];
  sourceIndex: number;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-full text-xs font-semibold uppercase tracking-wide text-fg-muted">
        Server
      </span>
      {sources.map((s, i) => (
        <button
          key={s.id}
          onClick={() => onSelect(i)}
          className={cn(
            "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
            i === sourceIndex
              ? "border-accent bg-accent/15 text-accent"
              : "border-[var(--color-border)] bg-card hover:bg-card-hover"
          )}
        >
          <span className="capitalize">{s.provider}</span>
          <span className="ml-1 text-[9px] uppercase text-fg-muted">
            {s.type === "hls" ? "hls" : "embed"}
          </span>
        </button>
      ))}
    </div>
  );
}
