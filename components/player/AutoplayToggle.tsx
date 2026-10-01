"use client";

import { cn } from "@/lib/utils";

export function AutoplayToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onToggle(!enabled)}
      className="flex items-center gap-2 text-sm text-fg-muted hover:text-fg"
      aria-pressed={enabled}
    >
      <span
        className={cn(
          "relative h-5 w-9 rounded-full transition-colors",
          enabled ? "bg-accent" : "bg-card-hover"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
            enabled ? "left-[18px]" : "left-0.5"
          )}
        />
      </span>
      Autoplay
    </button>
  );
}
