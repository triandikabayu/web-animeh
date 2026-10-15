import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { Logo } from "./Logo";

/** Footer minimal center — pola cinejoy: logo, disclaimer, kontak */
export function Footer() {
  return (
    <footer className="relative z-20 w-full border-t border-[var(--color-border)] bg-surface px-6 pb-28 pt-10 lg:px-16 lg:pb-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-center gap-6">
          <Link href="/" aria-label={APP_NAME} className="group text-accent">
            <Logo className="h-10 w-auto transition-transform duration-300 group-hover:scale-110" />
          </Link>

          <p className="max-w-lg text-center text-xs leading-relaxed text-fg-muted">
            {APP_NAME} does not host, store, or distribute any media files. All
            content is sourced from third-party providers. Metadata by AniList
            &amp; MyAnimeList.
          </p>

          <a
            href="mailto:contact@anistream.app"
            className="text-xs text-fg-muted/70 underline underline-offset-2 transition-colors hover:text-fg"
          >
            contact@anistream.app
          </a>
        </div>

        <p className="mt-8 text-center text-[11px] text-fg-muted/50">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
