"use client";

import { useState, useRef, useEffect } from "react";
import { Server } from "lucide-react";
import type { VideoSource } from "@/lib/video-providers";
import { cn } from "@/lib/utils";

export function SourceSelector({
  sources,
  current,
  onSelect,
  className,
}: {
  sources: VideoSource[];
  current: string;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const active = sources.find((s) => s.id === current);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-card px-3 py-1.5 text-sm font-medium hover:bg-card-hover"
      >
        <Server className="h-4 w-4" />
        {active?.provider || "Server"}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-44 overflow-hidden rounded-lg border border-[var(--color-border)] bg-card shadow-xl">
          {sources.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                onSelect(s.id);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-card-hover",
                s.id === current && "text-accent"
              )}
            >
              <span className="capitalize">{s.provider}</span>
              <span className="text-xs text-fg-muted">{s.type === "hls" ? "HLS" : "Embed"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
