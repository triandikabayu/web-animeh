"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  Gauge,
} from "lucide-react";
import { formatTime, cn } from "@/lib/utils";

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];

export interface PlayerState {
  playing: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  buffered: number;
  fullscreen: boolean;
  speed: number;
}

export function PlayerControls({
  state,
  videoRef,
  containerRef,
  levels,
  currentLevel,
  setLevel,
  onTogglePlay,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onSpeedChange,
  brightness = 1,
  onBrightnessChange,
  volumeBoost = 1,
  onVolumeBoostChange,
  extraMenu,
  subtitlesMenu,
}: {
  state: PlayerState;
  videoRef: React.RefObject<HTMLVideoElement>;
  containerRef: React.RefObject<HTMLDivElement>;
  levels: { index: number; label: string }[];
  currentLevel: number;
  setLevel: (i: number) => void;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onSpeedChange: (v: number) => void;
  brightness?: number;
  onBrightnessChange?: (v: number) => void;
  volumeBoost?: number;
  onVolumeBoostChange?: (v: number) => void;
  extraMenu?: React.ReactNode;
  subtitlesMenu?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState<"none" | "settings">("none");
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
  const isTouchRef = useRef(false);

  // Perangkat sentuh (mobile/tablet): pola interaksi berbeda dari desktop
  useEffect(() => {
    isTouchRef.current =
      window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  }, []);

  // Auto-hide 3s saat video berjalan; tampil penuh saat pause/menu terbuka
  useEffect(() => {
    if (!state.playing) {
      setVisible(true);
      return;
    }
    const t = setTimeout(() => {
      if (menuOpen === "none") setVisible(false);
    }, 3000);
    return () => clearTimeout(t);
  }, [state.playing, menuOpen]);

  const showControls = () => {
    setVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (state.playing && menuOpen === "none") setVisible(false);
    }, 3000);
  };

  // Tap di area video: mobile = toggle UI saja (klik 2x: tampil → sembunyi),
  // play/pause via tombol di bar. Desktop: klik = play/pause
  const handleSurfaceTap = () => {
    if (isTouchRef.current) {
      clearTimeout(hideTimer.current);
      setVisible((v) => !v);
      return;
    }
    onTogglePlay();
  };

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const toggleFullscreen = async () => {
    // Sedang PiP? Keluar PiP lalu langsung fullscreen — tanpa klik X
    if (document.pictureInPictureElement) {
      try {
        await document.exitPictureInPicture();
      } catch {}
    }
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    try {
      await containerRef.current?.requestFullscreen();
    } catch {
      // iOS Safari: fullscreen elemen tidak didukung → player native video
      const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
      video?.webkitEnterFullscreen?.();
    }
  };

  const togglePip = async () => {
    try {
      const video = videoRef.current;
      if (!video) return;
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP unsupported
    }
  };

  const progressPercent = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;

  return (
    <div
      className={cn(
        "absolute inset-0 z-20 flex flex-col justify-end transition-opacity duration-200",
        visible || !state.playing ? "opacity-100" : "opacity-0"
      )}
      onMouseMove={showControls}
      onClick={(e) => {
        if (e.target === e.currentTarget) onTogglePlay();
      }}
    >
      {/* Tap layer: mobile = toggle UI, desktop = play/pause */}
      <div className="absolute inset-0" onClick={handleSurfaceTap} />

      {/* Bottom bar */}
      <div
        className="relative z-10 space-y-1 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-2 pt-8"
        onMouseEnter={showControls}
      >
        {/* Timeline */}
        <div
          className="group relative h-4 cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onSeek(((e.clientX - rect.left) / rect.width) * state.duration);
          }}
        >
          <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded bg-white/25">
            <div
              className="absolute h-full rounded bg-white/40"
              style={{ width: `${(state.buffered / (state.duration || 1)) * 100}%` }}
            />
            <div
              className="absolute h-full rounded bg-accent"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div
            className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-accent opacity-0 transition-opacity group-hover:opacity-100"
            style={{ left: `calc(${progressPercent}% - 6px)` }}
          />
        </div>

        <div className="flex items-center gap-2 text-white">
          <button onClick={onTogglePlay} aria-label={state.playing ? "Pause" : "Play"}>
            {state.playing ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 fill-current" />}
          </button>

          <div className="group flex items-center">
            <button onClick={onToggleMute} aria-label="Mute">
              {state.muted || state.volume === 0 ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.muted ? 0 : state.volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="player-range w-28"
              aria-label="Volume"
            />
            <span className="w-9 shrink-0 text-[10px] font-bold tabular-nums text-white/60">
              {Math.round((state.muted ? 0 : state.volume) * 100)}%
            </span>
          </div>

          <span className="hidden text-xs tabular-nums text-white/80 sm:block">
            {formatTime(state.currentTime)} / {formatTime(state.duration)}
          </span>

          <div className="ml-auto flex items-center gap-1.5">
            {subtitlesMenu}
            {extraMenu}
            <button
              onClick={() => setMenuOpen((m) => (m === "settings" ? "none" : "settings"))}
              aria-label="Settings"
              className={cn("rounded p-1 hover:bg-white/15", menuOpen === "settings" && "bg-white/15")}
            >
              <Settings className="h-5 w-5" />
            </button>
            <button
              onClick={togglePip}
              aria-label="Picture in picture"
              className="hidden rounded p-1 hover:bg-white/15 sm:block"
            >
              <PictureInPicture2 className="h-5 w-5" />
            </button>
            <button onClick={toggleFullscreen} aria-label="Fullscreen" className="rounded p-1 hover:bg-white/15">
              {state.fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menu Settings — mobile: overlay penuh dalam player (scrollable);
          desktop: dropdown anchored di atas bar */}
      {menuOpen === "settings" && (
        <div className="absolute inset-0 z-30 flex flex-col overflow-y-auto rounded-xl bg-black/95 text-sm shadow-xl sm:inset-auto sm:bottom-full sm:right-0 sm:mb-2 sm:max-h-[420px] sm:w-52 sm:rounded-lg">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 sm:hidden">
            <span className="text-xs font-bold uppercase tracking-wide text-white/60">Settings</span>
            <button
              onClick={() => setMenuOpen("none")}
              className="rounded px-2 text-white/70 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="flex-1">
            {/* Brightness */}
            {onBrightnessChange && (
              <div className="border-b border-white/10 p-2">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/50">Brightness</p>
                  <span className="text-xs text-white/70">{Math.round(brightness * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={brightness}
                  onChange={(e) => onBrightnessChange(Number(e.target.value))}
                  className="player-range w-full"
                  aria-label="Brightness"
                />
              </div>
            )}
            {/* Quality */}
            <div className="border-b border-white/10 p-2">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/50">Quality</p>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setLevel(-1)}
                  className={cn(
                    "rounded px-2 py-1 text-xs",
                    currentLevel === -1 ? "bg-accent text-white" : "bg-white/10 hover:bg-white/20"
                  )}
                >
                  Auto
                </button>
                {levels.map((l) => (
                  <button
                    key={l.index}
                    onClick={() => setLevel(l.index)}
                    className={cn(
                      "rounded px-2 py-1 text-xs",
                      currentLevel === l.index ? "bg-accent text-white" : "bg-white/10 hover:bg-white/20"
                    )}
                  >
                    {l.label}
                  </button>
                ))}
                {levels.length === 0 && (
                  <span className="text-xs text-white/40">Single quality</span>
                )}
              </div>
            </div>
            {/* Volume Boost */}
            {onVolumeBoostChange && (
              <div className="border-b border-white/10 p-2">
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/50">Volume Boost</p>
                  {volumeBoost > 1 && (
                    <span className="text-[10px] font-bold text-yellow-400">⚡{volumeBoost}x</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {[1, 2, 3].map((b) => (
                    <button
                      key={b}
                      onClick={() => onVolumeBoostChange(b)}
                      className={cn(
                        "rounded px-2 py-1 text-xs",
                        volumeBoost === b ? "bg-white text-black font-bold" : "bg-white/10 hover:bg-white/20"
                      )}
                    >
                      {b}x
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Speed */}
            <div className="p-2">
              <p className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-white/50">
                <Gauge className="h-3 w-3" /> Speed
              </p>
              <div className="flex flex-wrap gap-1">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    onClick={() => onSpeedChange(s)}
                    className={cn(
                      "rounded px-2 py-1 text-xs",
                      state.speed === s ? "bg-accent text-white" : "bg-white/10 hover:bg-white/20"
                    )}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>
            {/* Tutup — khusus mobile */}
            <div className="p-2 sm:hidden">
              <button
                onClick={() => setMenuOpen("none")}
                className="w-full rounded bg-white/10 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
