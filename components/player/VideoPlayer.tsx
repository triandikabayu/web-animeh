"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import Plyr from "plyr";
import "plyr/dist/plyr.css";
import { saveGuestHistory, getGuestProgress } from "@/lib/guest-store";
import { useSession } from "next-auth/react";
import type { VideoSource } from "@/lib/video-providers";

const SAVE_INTERVAL = 15; // detik
const COMPLETE_THRESHOLD = 90; // persen

export function VideoPlayer({
  sources,
  sourceIndex,
  onSourceIndexChange,
  animeId,
  animeTitle,
  coverImage,
  episode,
  hasNext,
  autoplayNext,
  onSwitchEpisode,
  timeRef,
  onToggleShortcuts,
  onStreamError,
  volumeBoost = 1,
}: {
  sources: VideoSource[];
  sourceIndex: number;
  onSourceIndexChange?: (i: number) => void;
  animeId: number;
  animeTitle: string;
  coverImage: string;
  episode: number;
  hasNext: boolean;
  autoplayNext: boolean;
  onSwitchEpisode?: (ep: number) => void;
  timeRef?: React.MutableRefObject<number>;
  onToggleShortcuts?: () => void;
  onStreamError?: () => void;
  volumeBoost?: number;
}) {
  const { status } = useSession();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const plyrRef = useRef<Plyr | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const lastSaved = useRef(0);
  const resumed = useRef(false);

  const [brightness, setBrightness] = useState(1);

  const source = sources[sourceIndex];
  const isEmbed = source?.type === "embed";

  // Simpan progress (auto-save 15s + saat unmount)
  const saveProgress = useCallback(
    (force = false) => {
      const video = videoRef.current;
      if (!video || !video.duration || isEmbed) return;
      const now = Date.now();
      if (!force && now - lastSaved.current < SAVE_INTERVAL * 1000 - 500) return;
      lastSaved.current = now;

      const seconds = Math.floor(video.currentTime);
      const totalSeconds = Math.floor(video.duration);
      const completed = (seconds / totalSeconds) * 100 >= COMPLETE_THRESHOLD;

      if (status === "authenticated") {
        fetch("/api/v1/user/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: force,
          body: JSON.stringify({
            animeId,
            episodeNumber: episode,
            progress: seconds,
            duration: totalSeconds,
            completed,
            metadata: { titleRomaji: animeTitle, coverImage },
          }),
        }).catch(() => {});
      }
      saveGuestHistory({
        id: animeId,
        title: animeTitle,
        coverImage,
        episodeNumber: episode,
        progress: seconds,
        duration: totalSeconds,
      });
    },
    [animeId, animeTitle, coverImage, episode, isEmbed, status]
  );

  // Auto-save berkala
  useEffect(() => {
    const t = setInterval(() => saveProgress(), SAVE_INTERVAL * 1000);
    return () => {
      clearInterval(t);
      saveProgress(true);
    };
  }, [saveProgress]);

  // Muat sumber HLS (non-embed)
  useEffect(() => {
    if (!source || isEmbed) return;
    const video = videoRef.current;
    if (!video) return;

    hlsRef.current?.destroy();
    hlsRef.current = null;
    plyrRef.current?.destroy();
    plyrRef.current = null;

    const hls = new Hls({ maxBufferLength: 30 });
    hlsRef.current = hls;
    hls.loadSource(source.url);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      const opts = [0, ...(hls.levels || []).map((l) => l.height).filter(Boolean)]; // 0 = Auto
      // Plyr mengambil alih UI — kontrol, caption, shortcut, mobile handling bawaan
      plyrRef.current = new Plyr(video, {
        controls: [
          "play-large",
          "restart",
          "rewind",
          "play",
          "fast-forward",
          "progress",
          "current-time",
          "duration",
          "mute",
          "volume",
          "captions",
          "settings",
          "pip",
          "fullscreen",
        ],
        settings: ["captions", "quality", "speed"],
        quality: {
          default: 0,
          options: opts,
          forced: true,
          onChange: (q: number) => {
            hls.currentLevel = q === 0 ? -1 : (hls.levels.findIndex((l) => l.height === q) ?? -1);
          },
        },
        i18n: { qualityLabel: { 0: "Auto" } },
        captions: { active: true, update: true },
        keyboard: { focused: true, global: false },
        tooltips: { controls: true, seek: true },
        speed: { selected: 1, options: [0.5, 1, 1.25, 1.5, 2] },
        autoplay: false,
      });
    });

    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (data.fatal) {
            onStreamError?.();
      }
    });

    return () => {
      hls.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source?.url, sourceIndex, isEmbed]);

  // Auto-next saat ended
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onEnded = () => {
      if (autoplayNext && hasNext) onSwitchEpisode?.(episode + 1);
    };
    video.addEventListener("ended", onEnded);
    return () => video.removeEventListener("ended", onEnded);
  }, [autoplayNext, hasNext, episode, onSwitchEpisode]);

  // Resume dari posisi terakhir
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onLoaded = () => {
      if (resumed.current || !video.duration) return;
      resumed.current = true;
      const saved = getGuestProgress(animeId, episode);
      if (saved && saved.progress > 5 && saved.progress < video.duration * 0.95) {
        video.currentTime = saved.progress;
      }
    };
    video.addEventListener("loadedmetadata", onLoaded, { once: true });
    return () => video.removeEventListener("loadedmetadata", onLoaded);
  }, [animeId, episode]);

  // timeRef untuk fitur copy-at-timestamp
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTime = () => {
      if (timeRef) timeRef.current = Math.floor(video.currentTime);
    };
    video.addEventListener("timeupdate", onTime);
    return () => video.removeEventListener("timeupdate", onTime);
  }, [timeRef, sourceIndex, isEmbed]);

  // Toggle shortcuts via "?" (Plyr mengambil keyboard di dalam player)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName || "")) {
        onToggleShortcuts?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggleShortcuts]);

  // Brightness persist
  useEffect(() => {
    const saved = Number(localStorage.getItem("anistream_brightness"));
    if (saved >= 0.25 && saved <= 2) setBrightness(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem("anistream_brightness", String(brightness));
  }, [brightness]);

  // Volume boost: Web Audio graph (dibuat saat play pertama — gesture jelas)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || isEmbed) return;
    const ensure = () => {
      if (audioCtxRef.current) return;
      try {
        const ctx = new AudioContext();
        const src = ctx.createMediaElementSource(video);
        const gain = ctx.createGain();
        gain.gain.value = 1;
        src.connect(gain);
        gain.connect(ctx.destination);
        audioCtxRef.current = ctx;
        gainRef.current = gain;
      } catch {}
    };
    video.addEventListener("playing", ensure, { once: true });
    return () => video.removeEventListener("playing", ensure);
  }, [isEmbed]);

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volumeBoost > 1 ? volumeBoost : 1;
  }, [volumeBoost]);

  const switchSource = (i: number) => {
    onSourceIndexChange?.(i);
    resumed.current = false;
  };

  const getUpstreamUrl = (proxyUrl: string): string => {
    try {
      const u = new URL(proxyUrl, "http://x");
      return decodeURIComponent(u.searchParams.get("u") || "");
    } catch {
      return "";
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black"
        style={{ filter: `brightness(${brightness})` }}
      >
        {isEmbed ? (
          <iframe
            src={source?.url}
            title={`Episode ${episode}`}
            className="h-full w-full"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox"
            allow="fullscreen; encrypted-media; autoplay"
            referrerPolicy="no-referrer"
          />
        ) : (
          <video ref={videoRef} className="h-full w-full" playsInline crossOrigin="anonymous">
            {source?.subtitles?.map((t) => (
              <track key={t.url} kind="subtitles" src={t.url} srcLang={t.lang} label={t.label || t.lang} />
            ))}
          </video>
        )}
      </div>

      {/* Info sumber aktif + link unduh master (HLS) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Servers:</span>
        {sources.map((s, i) => (
          <button
            key={s.id}
            onClick={() => switchSource(i)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              i === sourceIndex
                ? "border-accent bg-accent/15 text-accent"
                : "border-[var(--color-border)] bg-card hover:bg-card-hover"
            }`}
          >
            <span className="capitalize">{s.provider}</span>
            <span className="ml-1.5 text-[10px] text-fg-muted">{s.type.toUpperCase()}</span>
          </button>
        ))}
        {source?.type === "hls" && (
          <a
            href={getUpstreamUrl(source.url)}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg"
          >
            Open stream ↗
          </a>
        )}
      </div>

      {!source && (
        <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-black text-sm text-fg-muted">
          No sources available for this episode.
        </div>
      )}
    </div>
  );
}
