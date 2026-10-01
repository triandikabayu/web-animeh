import Link from "next/link";

export function StudioChip({ id, name }: { id: number; name: string }) {
  return (
    <Link
      href={`/studio/${id}`}
      className="rounded-full border border-[var(--color-border)] bg-card px-3 py-1 text-xs font-medium transition-colors hover:border-[var(--color-border-hover)] hover:text-accent"
    >
      {name}
    </Link>
  );
}
