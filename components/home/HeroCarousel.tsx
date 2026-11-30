"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Info, Star, ChevronLeft, ChevronRight } from "lucide-react";
import type { AniListMedia } from "@/types/anilist";
import { stripHtml } from "@/lib/utils";

/** Hero carousel 100svh ala animex: auto-rotate + panah + konten kiri-bawah */
export function HeroCarousel({ slides }: { slides: AniListMedia[] }) {
  const [index, setIndex] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = (dir: number) =>
    setIndex((i) => (i + dir + slides.length) % slides.length);

  // Auto-rotate 8 detik (hormati prefers-reduced-motion)
  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % slides.length), 8000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [slides.length]);

  if (slides.length === 0) return null;

  return (
    <section className="relative h-[100svh] min-h-[660px] overflow-hidden bg-black lg:min-h-[760px]">
      {/* Slides (crossfade) */}
      {slides.map((s, i) => {
        const art = s.bannerImage || s.coverImage.extraLarge || s.coverImage.large;
        return (
          <div
            key={s.id}
            className={`absolute inset-0 transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}
            aria-hidden={i !== index}
          >
            {art && (
              <Image
                src={art}
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover object-[50%_25%] scale-105"
              />
            )}
          </div>
        );
      })}

      {/* Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/25 to-transparent" />

      {/* Konten kiri-bawah */}
      <div className="absolute inset-x-0 bottom-0 pb-28 pt-24 sm:pb-32">
        <div className="mx-auto w-full max-w-none px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> #1 Trending Now
            </span>
            <h1 className="mt-4 text-4xl font-black leading-[1.02] tracking-tight text-white md:text-6xl">
              {slides[index].title.english || slides[index].title.romaji}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/60">
              {slides[index].averageScore != null && (
                <span className="flex items-center gap-1 font-bold text-green-400">
                  <Star className="h-4 w-4 fill-current" />{" "}
                  {(slides[index].averageScore / 10).toFixed(1)}
                </span>
              )}
              {slides[index].format && <span>{slides[index].format}</span>}
              {slides[index].seasonYear && <span>{slides[index].seasonYear}</span>}
              {slides[index].episodes != null && <span>{slides[index].episodes} eps</span>}
              {slides[index].genres?.[0] && <span>{slides[index].genres[0]}</span>}
            </div>
            <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/60">
              {stripHtml(slides[index].description)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/anime/${slides[index].id}/watch/1`}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-bold text-black transition-transform hover:bg-white/90 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" /> Watch
              </Link>
              <Link
                href={`/anime/${slides[index].id}`}
                className="group/btn relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-lg border border-accent/60 bg-accent/15 px-6 text-sm font-semibold text-white backdrop-blur transition-all duration-300 hover:bg-accent/30 hover:shadow-[0_8px_30px_rgba(230,57,70,0.35)] active:scale-[0.97]"
              >
                <Info className="h-4 w-4" /> Detail
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Panah kanan-bawah (ala animex) */}
      <div className="absolute bottom-24 right-4 z-20 hidden gap-2 sm:bottom-28 md:right-8 md:flex">
        <button
          onClick={() => go(-1)}
          aria-label="Sebelumnya"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 p-2 text-white backdrop-blur-lg transition-colors hover:bg-white/25"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => go(1)}
          aria-label="Berikutnya"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 p-2 text-white backdrop-blur-lg transition-colors hover:bg-white/25"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Dots */}
      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-label={`Slide ${i + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
