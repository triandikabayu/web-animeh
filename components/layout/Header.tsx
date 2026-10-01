"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Bookmark, LogOut, User, Menu } from "lucide-react";
import { SearchBar } from "./SearchBar";
import { useWatchlist } from "@/hooks/useWatchlist";
import { APP_NAME } from "@/lib/constants";
import { Logo } from "./Logo";

export function Header({ onMenu }: { onMenu: () => void }) {
  const { data: session, status } = useSession();
  const { items } = useWatchlist();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[70px] bg-bg/70 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1920px] items-center gap-3 px-3 sm:px-5">
        {/* Burger — buka drawer */}
        <button
          onClick={onMenu}
          aria-label="Open menu"
          className="rounded-lg p-2 text-fg-muted hover:bg-card-hover hover:text-fg"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" aria-label={APP_NAME} className="hidden text-accent sm:block">
          <Logo className="h-9 w-9" />
        </Link>

        {/* Search pill di tengah */}
        <div className="mx-auto w-full max-w-xl lg:max-w-2xl">
          <SearchBar />
        </div>

        <div className="flex items-center gap-1.5">
          {status === "authenticated" && session?.user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/80 text-sm font-bold text-white"
                aria-label="User menu"
              >
                {(session.user.name || session.user.email || "U").charAt(0).toUpperCase()}
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-lg border border-[var(--color-border)] bg-card shadow-xl">
                  <div className="border-b border-[var(--color-border)] px-3 py-2">
                    <p className="truncate text-sm font-semibold">{session.user.name || "User"}</p>
                    <p className="truncate text-xs text-fg-muted">{session.user.email}</p>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-card-hover"
                  >
                    <User className="h-4 w-4" /> Profile
                  </Link>
                  <Link
                    href="/profile?tab=watchlist"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-card-hover"
                  >
                    <Bookmark className="h-4 w-4" /> My List
                    {items.length > 0 && (
                      <span className="ml-auto text-xs text-fg-muted">{items.length}</span>
                    )}
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-400 hover:bg-card-hover"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
