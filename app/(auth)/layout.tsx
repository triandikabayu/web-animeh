import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent font-display text-xl font-bold">
          A
        </span>
        <span className="font-display text-2xl font-extrabold">{APP_NAME}</span>
      </Link>
      {children}
      <p className="mt-6 text-xs text-fg-muted/60">
        <Link href="/" className="hover:text-fg">
          ← Back to browsing
        </Link>
      </p>
    </div>
  );
}
