# AniStream

Anime streaming aggregator built with Next.js 14 (App Router), AniList GraphQL + Jikan REST, PostgreSQL + Prisma, Redis (with in-memory LRU fallback), NextAuth v5, and a hybrid HLS/embed video player.

Full implementation plan: see `IMPLEMENTATION.md`.

## Quick Start (Local Dev)

```bash
pnpm install
cp .env.example .env.local        # adjust values as needed
pnpm prisma generate
pnpm dev                          # http://localhost:3000
```

Redis/Postgres are optional for browsing — the cache falls back to in-memory LRU automatically. Auth + watchlist/history persistence require Postgres.

## Database

```bash
# Requires a running PostgreSQL (see docker compose below)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/anistream" pnpm prisma db push
```

## Deploy (Docker Compose)

```bash
# 1. Start infra
docker compose up -d db redis

# 2. Sync schema
docker compose run --rm app npx prisma db push   # or locally: pnpm prisma db push

# 3. Full stack (app + postgres + redis + nginx on port 80)
docker compose up -d --build

# Logs
docker compose logs -f app
```

## Features

- Dark-first OLED UI, guest mode with localStorage watchlist + auto-sync on login
- Custom HLS player (hls.js): quality selector, speed, PiP, subtitles, keyboard shortcuts
- Embed fallback servers with instant switching
- Continue Watching with 15s auto-save progress and 90% completion tracking
- Browse / trending / top / upcoming / seasonal / genre / studio / schedule / random / mood
- Search with instant suggestions + advanced filters
- PWA-ready responsive layout with mobile bottom nav

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm prisma:push` | Sync Prisma schema |
