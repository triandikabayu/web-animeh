"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { getGuestWatchlist, getGuestHistory } from "@/lib/guest-store";
import { useToast } from "@/components/providers/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Sync guest data after successful login
  const syncGuestData = async () => {
    const watchlist = getGuestWatchlist();
    const history = getGuestHistory();

    if (watchlist.length > 0) {
      try {
        await fetch("/api/v1/user/watchlist/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: watchlist.map((i) => ({
              animeId: i.id,
              metadata: {
                titleRomaji: i.title,
                coverImage: i.coverImage,
                status: i.status,
                seasonYear: i.seasonYear,
              },
            })),
          }),
        });
        localStorage.removeItem("anistream_watchlist_v1");
      } catch {}
    }

    if (history.length > 0) {
      try {
        await Promise.all(
          history.slice(0, 20).map((h) =>
            fetch("/api/v1/user/history", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                animeId: h.id,
                episodeNumber: h.episodeNumber,
                progress: h.progress,
                duration: h.duration,
                completed: h.progress / (h.duration || 1) >= 0.9,
                metadata: { titleRomaji: h.title, coverImage: h.coverImage },
              }),
            })
          )
        );
      } catch {}
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);

    if (res?.error) {
      setError("Invalid email or password");
      return;
    }

    await syncGuestData();
    toast("Welcome back! Guest data synced.", "success");
    router.push("/profile");
    router.refresh();
  };

  return (
    <div className="w-full max-w-sm space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-fg-muted">Sign in to sync your watchlist</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-surface px-3 py-2 text-sm outline-none focus:border-[var(--color-border-hover)]"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-surface px-3 py-2 text-sm outline-none focus:border-[var(--color-border-hover)]"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <Button type="submit" disabled={loading} className="w-full" size="lg">
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-fg-muted">
        No account?{" "}
        <Link href="/register" className="font-semibold text-accent hover:underline">
          Create one free
        </Link>
      </p>
    </div>
  );
}
