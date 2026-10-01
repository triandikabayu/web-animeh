import { Badge } from "@/components/ui/Badge";
import { STATUS_MAP } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function AiringBadge({
  status,
  episodes,
  nextEpisode,
  className,
}: {
  status?: string | null;
  episodes?: number | null;
  nextEpisode?: number | null;
  className?: string;
}) {
  if (status === "RELEASING") {
    return (
      <Badge color={STATUS_MAP.RELEASING.color} className={cn("gap-1", className)}>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-yellow-400" />
        </span>
        {nextEpisode ? `Ep ${nextEpisode} Soon` : "Airing Now"}
      </Badge>
    );
  }
  const info = status ? STATUS_MAP[status] : null;
  if (!info) return null;
  return (
    <Badge color={info.color} className={className}>
      {episodes != null ? `${episodes} ep` : info.label}
    </Badge>
  );
}
