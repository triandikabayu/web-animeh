"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { VideoSource } from "@/lib/video-providers";
import { useHlsEngine } from "./useHlsEngine";
import { PlayerControls } from "./PlayerControls";
import { SubtitleSelector } from "./SubtitleSelector";
import { saveGuestHistory, getGuestProgress } from "@/lib/guest-store";
import { useSession } from "next-auth/react";

const SAVE_INTERVAL = 15; // seconds
const COMPLETE_THRESHOLD = 90; // percent

export function VideoPlayer({
  sources,
  animeId,
  animeTitle,
  coverImage,
  episode,
  hasNext,
  autoplayNext,
  onSwitchEpisode,
  onStreamError,
  sourceIndex,
}: {
  sources: VideoSource[];
  animeId: number;
  animeTitle: string;
  coverImage: string;
  episode: number;
  hasNext: boolean;
  autoplayNext: boolean;
  onSwitchEpisode?: (ep: number) => void;
  onStreamError?: () => void;
  sourceIndex: number;
  onSourceIndexChange?: (i: number) => void;
}) {
  const { status } = useSession();
  const containerRef = useRef<HTMLDivElement>(null);
  const lastSaved = useRef(0);
  const resumed = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [subIndex, setSubIndex] = useState(-1);
  const [brightness, setBrightness] = useState(1);
  const [volumeBoost, setVolumeBoost] = useState(1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamErrorNotified = useRef(false);
  const gainRef = useRef<GainNode | null>(null);
  const volumeRef = useRef(1);

  const source = sources[sourceIndex];
  const isEmbed = source?.type === "embed";
  const { videoRef, loadSource, levels, currentLevel, setLevel, error } = useHlsEngine(() => {
    // Stream fatal → beri tahu parent agar auto-refresh sumber
    streamErrorNotified.current = true;
    onStreamError?.();
  });

  // Save progress (15s auto-save + on unmount)
  const saveProgress = useCallback(
    (force = false) => {
      const video = videoRef.current;
      if (!video || !video.duration || isEmbed) return;
      const now = Date.now();
      if (!force && now - lastSaved.current < SAVE_INTERVAL * 1000 - 500) return;
      lastSaved.current = now;

      const seconds = Math.floor(video.currentTime);
      const totalSeconds = Math.floor(video.duration);
      const percent = (seconds / totalSeconds) * 100;
      const completed = percent >= COMPLETE_THRESHOLD;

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
        }).catch(() => { });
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
    [animeId, animeTitle, coverImage, episode, isEmbed, status, videoRef]
  );

  // Periodic save
  useEffect(() => {
    const t = setInterval(() => saveProgress(), SAVE_INTERVAL * 1000);
    return () => {
      clearInterval(t);
      saveProgress(true);
    };
  }, [saveProgress]);

  // Load HLS source when HLS source selected
  useEffect(() => {
    if (!source || isEmbed) return;
    loadSource(source.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source?.url, sourceIndex, isEmbed]);

  // Resume from last position (once duration is known)
  const onLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video || resumed.current) return;
    resumed.current = true;
    const saved = getGuestProgress(animeId, episode);
    if (saved && saved.progress > 5 && saved.progress < video.duration * 0.95) {
      video.currentTime = saved.progress;
    }
  };

  // Update waktu — auto-next TIDAK di sini; lanjut episode hanya saat event `ended`
  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    setDuration(video.duration || 0);
    if (video.buffered.length > 0) {
      setBuffered(video.buffered.end(video.buffered.length - 1));
    }
  };

  // Brightness tersimpan antar sesi
  useEffect(() => {
    const saved = Number(localStorage.getItem("anistream_brightness"));
    if (saved >= 0.25 && saved <= 2) setBrightness(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem("anistream_brightness", String(brightness));
  }, [brightness]);

  // Audio graph untuk volume booster (>100%)
  const ensureAudioGraph = useCallback(() => {
    const video = videoRef.current;
    if (!video || audioCtxRef.current) return;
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
  }, [videoRef]);

  const applyVolume = useCallback(
    (video: HTMLVideoElement, slider: number, boost: number) => {
      video.volume = Math.min(1, slider);
      video.muted = slider === 0;
      if (gainRef.current) {
        gainRef.current.gain.value = boost > 1 && slider > 0 ? boost : 1;
      }
    },
    []
  );

  // Keyboard shortcuts: Space, ←/→, ↑/↓, F, M
  useEffect(() => {
    if (isEmbed) return;
    const onKey = (e: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          if (video.paused) {
            video.play();
          } else {
            video.pause();
          }
          break;
        case "ArrowRight":
          video.currentTime = Math.min(video.currentTime + 5, video.duration);
          break;
        case "ArrowLeft":
          video.currentTime = Math.max(video.currentTime - 5, 0);
          break;
        case "ArrowUp":
          e.preventDefault();
          video.volume = Math.min(1, video.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          video.volume = Math.max(0, video.volume - 0.1);
          break;
        case "f":
          if (document.pictureInPictureElement) {
            document.exitPictureInPicture().catch(() => {});
          }
          if (document.fullscreenElement) document.exitFullscreen();
          else containerRef.current?.requestFullscreen();
          break;
        case "m":
          video.muted = !video.muted;
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isEmbed, videoRef]);

  // Sync video element state → React state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const sync = () => {
      setPlaying(!video.paused);
      setMuted(video.muted);
    };
    const onVol = () => {
      setMuted(video.muted);
      setVolume(volumeRef.current);
    };
    // Grafik audio dibuat saat play pertama — gesture pengguna yang jelas
    video.addEventListener("playing", ensureAudioGraph, { once: true });
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    video.addEventListener("volumechange", onVol);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      video.removeEventListener("play", sync);
      video.removeEventListener("pause", sync);
      video.removeEventListener("volumechange", onVol);
      video.removeEventListener("playing", ensureAudioGraph);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [videoRef, isEmbed]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  // Subtitle handling: use source.subtitles tracks via <track>
  // Gabungkan subtitle dari semua server HLS — mainkan di server mana pun
  const subtitleTracks = sources.flatMap((s) => s.subtitles ?? []).sort((a, b) => {
    const aEn = /english/i.test(a.label || "") ? 0 : 1;
    const bEn = /english/i.test(b.label || "") ? 0 : 1;
    return aEn - bEn;
  });
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTrackChange = () => {
      const active = Array.from(video.textTracks).findIndex((t) => t.mode === "showing");
      setSubIndex(active);
    };
    document.addEventListener("cuechange", onTrackChange);
    return () => document.removeEventListener("cuechange", onTrackChange);
  }, [videoRef]);

  const selectSubtitle = (i: number) => {
    const video = videoRef.current;
    if (!video) return;
    Array.from(video.textTracks).forEach((t, idx) => {
      t.mode = idx === i ? "showing" : "disabled";
    });
    setSubIndex(i);
  };

  const changeSpeed = (v: number) => {
    const video = videoRef.current;
    if (video) video.playbackRate = v;
    setSpeed(v);
  };

  // ---- Embed fallback mode ----
  if (isEmbed) {
    return (
      <div className="space-y-3">
        <div
          className="relative aspect-video w-full overflow-hidden rounded-xl bg-black"
          style={{ filter: `brightness(${brightness})` }}
        >
          <iframe
            src={source.url}
            title={`Episode ${episode}`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
        {error && (
          <p className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
            <AlertTriangle className="h-4 w-4" /> {error}
          </p>
        )}
      </div>
    );
  }

  if (!source) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-black text-sm text-fg-muted">
        No sources available for this episode.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black"
      >
        <video
          ref={videoRef}
          className="h-full w-full"
          style={{ filter: `brightness(${brightness})` }}
          playsInline
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onProgress={() => {
            const v = videoRef.current;
            if (v?.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
          }}
          onEnded={() => {
            saveProgress(true);
            if (autoplayNext && hasNext) onSwitchEpisode?.(episode + 1);
          }}
          crossOrigin="anonymous"
        >
          {subtitleTracks.map((t, i) => {
            const isEnglish = /english|^en$/i.test(`${t.label || ""} ${t.lang}`);
            return (
              <track
                key={t.url}
                kind="subtitles"
                src={t.url}
                srcLang={isEnglish ? "en" : t.lang}
                label={t.label || t.lang}
                default={i === 0 && isEnglish}
              />
            );
          })}
        </video>

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
            <AlertTriangle className="h-10 w-10 text-yellow-400" />
            <p className="text-sm text-fg">{error}</p>
          </div>
        )}

        <PlayerControls
          state={{ playing, muted, volume, currentTime, duration, buffered, fullscreen, speed }}
          videoRef={videoRef}
          containerRef={containerRef}
          levels={levels}
          currentLevel={currentLevel}
          setLevel={setLevel}
          onTogglePlay={togglePlay}
          onSeek={(t) => {
            const video = videoRef.current;
            if (video) video.currentTime = t;
            setCurrentTime(t);
          }}
          onVolumeChange={(v) => {
            const video = videoRef.current;
            if (!video) return;
            volumeRef.current = v;
            applyVolume(video, v, volumeBoost);
          }}
          onToggleMute={() => {
            const video = videoRef.current;
            if (video) video.muted = !video.muted;
          }}
          onSpeedChange={changeSpeed}
          brightness={brightness}
          onBrightnessChange={setBrightness}
          volumeBoost={volumeBoost}
          onVolumeBoostChange={setVolumeBoost}
          subtitlesMenu={
            <SubtitleSelector tracks={subtitleTracks} activeIndex={subIndex} onSelect={selectSubtitle} />
          }
        />
      </div>

      {error && (
        <p className="text-sm text-yellow-400">
          HLS failed? Switch to another server above — playback position is kept.
        </p>
      )}
    </div>
  );
}
