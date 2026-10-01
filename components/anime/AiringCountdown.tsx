"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { countdown } from "@/lib/utils";

export function AiringCountdown({ airingAt, episode }: { airingAt: number; episode: number }) {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const update = () => setTime(countdown(airingAt));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [airingAt]);

  return (
    <span className="flex items-center gap-1 text-xs text-fg-muted">
      <Clock className="h-3 w-3" />
      Ep {episode} in {time}
    </span>
  );
}
