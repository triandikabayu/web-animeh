"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search } from "lucide-react";
import { scoreColor } from "@/lib/utils";
import { LS_KEYS } from "@/lib/constants";
import { useSession } from "next-auth/react";

interface Suggestion {
  id: number;
  title: { romaji: string | null; english: string | null };
  coverImage: { large: string | null };
  averageScore: number | null;
  seasonYear: number | null;
}

export function SearchBar({ className = "", autoFocus = false }: { className?: string; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const router = useRouter();
  const { status } = useSession();
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController>();

  useEffect(() => {
    setHistory(JSON.parse(localStorage.getItem(LS_KEYS.searchHistory) || "[]"));
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Debounced instant suggestions (300ms)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      abortRef.current = new AbortController();
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(q)}&perPage=5`, {
          signal: abortRef.current.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.results ?? []);
          setOpen(true);
        }
      } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const h = [trimmed, ...history.filter((i) => i !== trimmed)].slice(0, 8);
    localStorage.setItem(LS_KEYS.searchHistory, JSON.stringify(h));
    setHistory(h);
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const clearHistory = () => {
    localStorage.removeItem(LS_KEYS.searchHistory);
    setHistory([]);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch(query);
        }}
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
        <input
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="Search anime..."
          className="w-full rounded-lg border border-[var(--color-border)] bg-surface py-2 pl-9 pr-3 text-sm text-fg placeholder:text-fg-muted/50 outline-none focus:border-[var(--color-border-hover)]"
        />
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-[var(--color-border)] bg-card shadow-xl">
          {suggestions.length > 0 && (
            <ul>
              {suggestions.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => router.push(`/anime/${s.id}`)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-card-hover"
                  >
                    {s.coverImage.large && (
                      <Image
                        src={s.coverImage.large}
                        alt=""
                        width={36}
                        height={50}
                        className="h-[50px] w-9 rounded object-cover"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">
                        {s.title.english || s.title.romaji}
                      </span>
                      <span className="text-xs text-fg-muted">{s.seasonYear || ""}</span>
                    </span>
                    {s.averageScore != null && (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: scoreColor(s.averageScore) }}
                      >
                        {(s.averageScore / 10).toFixed(1)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {suggestions.length === 0 && query.trim().length >= 2 && (
            <p className="px-3 py-3 text-sm text-fg-muted">No results for “{query}”</p>
          )}
          {history.length > 0 && query.trim().length < 2 && (
            <div className="p-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  {status === "authenticated" ? "Recent" : "Recent (this device)"}
                </span>
                <button onClick={clearHistory} className="text-xs text-accent hover:underline">
                  Clear
                </button>
              </div>
              {history.map((h) => (
                <button
                  key={h}
                  onClick={() => submitSearch(h)}
                  className="block w-full truncate rounded px-2 py-1.5 text-left text-sm text-fg-muted hover:bg-card-hover hover:text-fg"
                >
                  {h}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
