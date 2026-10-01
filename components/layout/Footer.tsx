import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Discover",
    links: [
      { href: "/trending", label: "Trending" },
      { href: "/top", label: "Top Anime" },
      { href: "/upcoming", label: "Upcoming" },
      { href: "/schedule", label: "Schedule" },
      { href: "/mood", label: "Mood Picker" },
    ],
  },
  {
    title: "Content",
    links: [
      { href: "/anime", label: "All Anime" },
      { href: "/random", label: "Random Anime" },
      { href: "/season", label: "Current Season" },
    ],
  },
  {
    title: "Akun",
    links: [
      { href: "/profile", label: "Profile" },
      { href: "/profile?tab=watchlist", label: "My List" },
      { href: "/profile?tab=history", label: "History" },
      { href: "/login", label: "Sign in" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-surface pb-24 pt-16 md:pb-14">
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-7 lg:px-[clamp(36px,2.4vw,64px)]">
        <div className="grid gap-10 md:grid-cols-4 md:gap-8 lg:gap-12">
          {/* Brand + deskripsi */}
          <div className="md:pr-10">
            <Link href="/" aria-label={APP_NAME} className="text-accent">
              <Logo className="h-12 w-12" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-fg-muted">
              Nonton ribuan anime dengan subtitle pilihanmu tanpa paywall dan gratis,
              tanpa registrasi wajib. Bangun daftar tontonanmu dan lanjutkan dari terakhir yang kamu tonton.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-fg">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="text-sm text-fg-muted transition-colors hover:text-accent">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-16 flex flex-col justify-between gap-2 border-t border-[var(--color-border)] pt-7 text-xs text-fg-muted/70 md:flex-row">
          <p>
            © {new Date().getFullYear()} {APP_NAME}. Anime metadata © AniList.co &amp; MyAnimeList.
          </p>
          <p>Made with ❤ for anime fans.</p>
        </div>
      </div>
    </footer>
  );
}
