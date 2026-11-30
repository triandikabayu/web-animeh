"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Rail horizontal ala animex/cineby: panah muncul saat hover + fade tepi */
export function RailSection({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const scroll = (dir: number) =>
    railRef.current?.scrollBy({ left: dir * 640, behavior: "smooth" });

  return (
    <section className="group/rail relative scroll-mt-28">
      <motion.div
        initial={reduce ? false : { opacity: 0, x: -24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center justify-between gap-4 px-5 pb-3 sm:px-8 lg:px-[clamp(48px,3.2vw,88px)]"
      >
        <div className="flex items-center gap-3">
          <span className="h-6 w-1.5 shrink-0 rounded-full bg-white" />
          <h2 className="truncate text-base font-bold tracking-tight text-fg sm:text-lg">
            {title}
          </h2>
        </div>
        {href && (
          <Link href={href} className="shrink-0 text-xs text-fg-muted hover:text-accent">
            View all →
          </Link>
        )}
      </motion.div>

      <div className="relative">
        {/* Fade tepi */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 bg-gradient-to-r from-bg to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-bg to-transparent" />

        {/* Panah navigasi (desktop, muncul saat hover rail) */}
        <button
          onClick={() => scroll(-1)}
          aria-label="Sebelumnya"
          className="absolute left-2 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition-opacity group-hover/rail:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => scroll(1)}
          aria-label="Berikutnya"
          className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition-opacity group-hover/rail:opacity-100 hover:bg-black/80 md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <motion.div
          ref={railRef}
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.6 }}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 sm:px-8 lg:scroll-px-[clamp(48px,3.2vw,88px)] lg:px-[clamp(48px,3.2vw,88px)]"
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
