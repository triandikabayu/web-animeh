import Link from "next/link";
import {
  Swords,
  Compass,
  Smile,
  Theater,
  Flame,
  Wand2,
  Ghost,
  Star,
  Cog,
  Music,
  Eye,
  Brain,
  Heart,
  Rocket,
  Coffee,
  Trophy,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { GENRE_MAP } from "@/lib/constants";

const ICONS: Record<string, LucideIcon> = {
  Swords,
  Compass,
  Smile,
  Theater,
  Flame,
  Wand2,
  Ghost,
  Star,
  Cog,
  Music,
  Eye,
  Brain,
  Heart,
  Rocket,
  Coffee,
  Trophy,
  Sparkles,
  Zap,
};

export function GenreGrid() {
  const genres = Object.entries(GENRE_MAP);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {genres.map(([name, meta]) => {
        const Icon = ICONS[meta.icon] || Sparkles;
        return (
          <Link
            key={name}
            href={`/genre/${name.toLowerCase().replace(/\s+/g, "-")}`}
            className="group flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-card p-4 transition-colors hover:bg-card-hover"
            style={{ borderLeft: `3px solid ${meta.color}` }}
          >
            <Icon
              className="h-6 w-6 shrink-0 transition-transform group-hover:scale-110"
              style={{ color: meta.color }}
            />
            <span className="truncate text-sm font-medium">{name}</span>
          </Link>
        );
      })}
    </div>
  );
}
