"use client";

import { useEffect, useRef, useState } from "react";
import { Subtitles } from "lucide-react";
import { cn } from "@/lib/utils";

export function SubtitleSelector({
  tracks,
  activeIndex,
  onSelect,
}: {
  tracks: { lang: string; url: string; label?: string }[];
  activeIndex: number; // -1 = off
  onSelect: (index: number) => void;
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

  if (tracks.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Subtitles"
        className={cn(
          "flex items-center gap-1 rounded p-1 text-white hover:bg-white/15",
          activeIndex >= 0 && "text-accent"
        )}
      >
        <Subtitles className="h-5 w-5" />
        <span className="text-[10px] font-bold">{activeIndex >= 0 ? "CC ON" : "CC"}</span>
      </button>
      {open && (
        <div className="absolute bottom-full right-0 z-30 mb-2 max-h-[220px] w-40 overflow-y-auto rounded-lg border border-white/10 bg-black/95 shadow-xl">
          <button
            onClick={() => {
              onSelect(-1);
              setOpen(false);
            }}
            className={cn(
              "block w-full px-3 py-2 text-left text-sm hover:bg-white/10",
              activeIndex === -1 && "text-accent"
            )}
          >
            Off
          </button>
          {tracks.map((t, i) => (
            <button
              key={t.url}
              onClick={() => {
                onSelect(i);
                setOpen(false);
              }}
              className={cn(
                "block w-full px-3 py-2 text-left text-sm hover:bg-white/10",
                activeIndex === i && "text-accent"
              )}
            >
              {t.label || t.lang}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
