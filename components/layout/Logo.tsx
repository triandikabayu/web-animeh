import Image from "next/image";
import { cn } from "@/lib/utils";

/** Logo AniStream — dari image/A.png (background putih dihapus, recolor aksen) */
export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt="AniStream"
      width={512}
      height={512}
      priority
      className={cn("object-contain", className)}
    />
  );
}
