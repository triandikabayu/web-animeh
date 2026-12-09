"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const SHORTCUTS: [string, string][] = [
  ["Space / K", "Play / Pause"],
  ["← / →", "Mundur / maju 5 detik"],
  ["↑ / ↓", "Volume naik / turun"],
  ["F", "Fullscreen"],
  ["M", "Mute"],
  ["T", "Theatre mode"],
  ["?", "Tampilkan shortcut ini"],
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-white/10 bg-[#0a0a0f] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Player Shortcuts</h3>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="space-y-2.5">
          {SHORTCUTS.map(([key, desc]) => (
            <li key={key} className="flex items-center justify-between gap-4 text-sm">
              <kbd className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-xs text-white">
                {key}
              </kbd>
              <span className="text-fg-muted">{desc}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
