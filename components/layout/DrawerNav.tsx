"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Home,
  Flame,
  CalendarDays,
  Trophy,
  Sparkles,
  Compass,
  Dices,
  Heart,
  X,
  User,
  LogIn,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWatchlist } from "@/hooks/useWatchlist";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/trending", label: "Trending", icon: Flame },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/top", label: "Top Anime", icon: Trophy },
  { href: "/upcoming", label: "Upcoming", icon: Sparkles },
  { href: "/mood", label: "Mood", icon: Compass },
  { href: "/random", label: "Random", icon: Dices },
];

export function DrawerNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { items } = useWatchlist();
  const { status } = useSession();

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-[60] bg-black/60 transition-opacity",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      {/* Drawer */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[70] flex h-screen w-60 flex-col border-r border-white/10 bg-black/95 transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-[70px] shrink-0 items-center justify-between px-4">
          <Link href="/" onClick={onClose} aria-label="AniStream" className="text-accent">
            <Logo className="h-10 w-10" />
          </Link>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-fg-muted hover:bg-card-hover hover:text-fg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-accent/15 font-semibold text-accent"
                    : "text-fg-muted hover:bg-card-hover hover:text-fg"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </Link>
            );
          })}

          <Link
            href="/profile?tab=watchlist"
            onClick={onClose}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg-muted hover:bg-card-hover hover:text-fg"
          >
            <span className="relative">
              <Heart className="h-5 w-5" />
              {items.length > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                  {items.length > 99 ? "+" : items.length}
                </span>
              )}
            </span>
            My List
          </Link>

          {/* Auth — tampil di drawer (untuk mobile) */}
          <div className="mt-4 border-t border-white/10 pt-3">
            {status === "authenticated" ? (
              <>
                <Link
                  href="/profile"
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg-muted hover:bg-card-hover hover:text-fg"
                >
                  <User className="h-5 w-5" /> Profile
                </Link>
                <button
                  onClick={() => {
                    onClose();
                    signOut({ callbackUrl: "/" });
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-400 hover:bg-card-hover"
                >
                  <LogOut className="h-5 w-5" /> Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={onClose}
                className="flex items-center gap-3 rounded-lg bg-accent px-3 py-2.5 text-sm font-bold text-white hover:bg-accent-hover"
              >
                <LogIn className="h-5 w-5" /> Sign in
              </Link>
            )}
          </div>
        </nav>

        <p className="px-4 pb-4 text-[10px] text-fg-muted/50">
          Data from AniList &amp; Jikan
        </p>
      </aside>
    </>
  );
}

import { Logo } from "./Logo";
