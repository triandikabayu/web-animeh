"use client";

import { useEffect, useRef, useState } from "react";
import type Hls from "hls.js";

export function useHlsEngine(onFatalError?: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [levels, setLevels] = useState<{ index: number; label: string }[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1); // -1 = auto
  const [error, setError] = useState<string | null>(null);

  const loadSource = async (url: string) => {
    const video = videoRef.current;
    if (!video) return;

    hlsRef.current?.destroy();
    hlsRef.current = null;
    setLevels([]);
    setCurrentLevel(-1);
    setError(null);

    // Prioritaskan hls.js (MSE) — jangan andalkan canPlayType (bisa salah deteksi)
    const { default: HlsCtor } = await import("hls.js");
    if (!HlsCtor.isSupported()) {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        // Fallback terakhir: native HLS (mis. Safari lama)
        video.src = url;
        return;
      }
      setError("HLS is not supported in this browser");
      return;
    }

    const hls = new HlsCtor({ maxBufferLength: 30 });
    hlsRef.current = hls;
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(HlsCtor.Events.MANIFEST_PARSED, (_e, data) => {
      setLevels(
        data.levels.map((l, i) => ({
          index: i,
          label: l.height ? `${l.height}p` : "default",
        }))
      );
    });
    hls.on(HlsCtor.Events.LEVEL_SWITCHED, (_e, data) => {
      setCurrentLevel(hls.autoLevelEnabled ? -1 : data.level);
    });
    hls.on(HlsCtor.Events.ERROR, (_e, data) => {
      if (data.fatal) {
        setError("Stream unavailable — try another server");
        onFatalError?.();
      }
    });
  };

  const setLevel = (index: number) => {
    if (hlsRef.current) hlsRef.current.currentLevel = index;
    setCurrentLevel(index);
  };

  useEffect(() => {
    return () => {
      hlsRef.current?.destroy();
    };
  }, []);

  return { videoRef, loadSource, levels, currentLevel, setLevel, error, setError };
}
