import { cn } from "@/lib/utils";

export function Badge({
  color,
  className,
  children,
}: {
  color?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold",
        className
      )}
      style={color ? { backgroundColor: `${color}26`, color } : undefined}
    >
      {children}
    </span>
  );
}
