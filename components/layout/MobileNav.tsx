"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Flame, CalendarDays, Trophy, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWatchlist } from "@/hooks/useWatchlist";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/trending", label: "Trending", icon: Flame },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/top", label: "Top", icon: Trophy },
];

export function MobileNav() {
  const pathname = usePathname();
  const { items } = useWatchlist();

  return (
    <nav className="fixed inset-x-4 bottom-3 z-50 flex justify-around rounded-full border border-white/10 bg-surface/80 py-2 backdrop-blur-xl md:hidden">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-full px-4 py-0.5 text-[10px]",
              active ? "text-accent" : "text-fg-muted"
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        );
      })}
      <Link
        href="/profile?tab=watchlist"
        className="flex flex-col items-center gap-0.5 rounded-full px-4 py-0.5 text-[10px] text-fg-muted"
      >
        <span className="relative">
          <Heart className="h-5 w-5" />
          {items.length > 0 && (
            <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
              {items.length > 99 ? "+" : items.length}
            </span>
          )}
        </span>
        My List
      </Link>
    </nav>
  );
}
