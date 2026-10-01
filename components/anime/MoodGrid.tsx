"use client";

import Link from "next/link";
import {
  Coffee,
  Zap,
  Heart,
  Smile,
  Ghost,
  Rocket,
  Compass,
  type LucideIcon,
} from "lucide-react";
import { MOODS } from "@/lib/constants";

const ICONS: Record<string, LucideIcon> = { Coffee, Zap, Heart, Smile, Ghost, Rocket };

export function MoodGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {MOODS.map((mood) => {
        const Icon = ICONS[mood.icon] || Compass;
        return (
          <Link
            key={mood.name}
            href={`/mood?mood=${mood.name.toLowerCase()}`}
            className="group relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-card p-4 transition-colors hover:bg-card-hover"
          >
            <Icon
              className="mb-2 h-7 w-7 transition-transform group-hover:scale-110"
              style={{ color: mood.color }}
            />
            <p className="font-semibold">{mood.name}</p>
            <p className="mt-0.5 text-xs text-fg-muted">{mood.description}</p>
          </Link>
        );
      })}
    </div>
  );
}
