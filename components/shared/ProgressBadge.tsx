import { cn } from "@/lib/utils";

export function ProgressBadge({
  current,
  total,
  className,
}: {
  current: number;
  total?: number | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-fg",
        className
      )}
    >
      Ep {current}
      {total != null ? `/${total}` : ""}
    </span>
  );
}
