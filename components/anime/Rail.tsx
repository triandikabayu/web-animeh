"use client";

import { useRef, ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Rail({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 600, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-lg font-bold md:text-xl">{title}</h2>
        <div className="flex items-center gap-2">
          {href && (
            <Link href={href} className="text-sm text-fg-muted hover:text-accent">
              View all
            </Link>
          )}
          <div className="hidden gap-1 md:flex">
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="rounded-lg border border-[var(--color-border)] p-1.5 text-fg-muted hover:border-[var(--color-border-hover)] hover:text-fg"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="rounded-lg border border-[var(--color-border)] p-1.5 text-fg-muted hover:border-[var(--color-border-hover)] hover:text-fg"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth pb-1"
      >
        {children}
      </div>
    </section>
  );
}
