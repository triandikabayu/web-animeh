# AniStream — Implementation Plan

## Overview

Large-scale anime streaming aggregator using AniList (GraphQL) + Jikan (REST) as primary data sources, built with Next.js 14+ App Router. Deployed via Docker Compose with PostgreSQL, Redis, and Nginx reverse proxy.

### Tweaks from Original PopcornMovies Plan

| Area | Original (TMDB) | Now (AniStream) | Why |
|------|-----------------|-----------------|-----|
| Data Source | TMDB REST | AniList GraphQL + Jikan REST | 500k+ anime entries, airing schedules, seasonal data |
| Database | SQLite + Drizzle | PostgreSQL + Prisma | Horizontal scale, concurrent writes |
| Cache | None | Redis + In-Memory LRU Fallback | API rate-limit protection (90/min AniList) & resilient local dev |
| Video | Embed aggregator | Hybrid: HLS (.m3u8) Scraper + Iframe Embed Fallback | Full custom HTML5 player with quality selector + resilient embeds |
| Routes | /movie, /tv | /anime, /schedule, /season | Anime-specific discovery |
| Progress | Percent-based | Episode-based | Discrete anime episodes |
| Deploy | Manual | Docker Compose (app + postgres + redis + nginx) | Production-ready |
| Auth | NextAuth Credentials | NextAuth v5 (JWT Session) + OAuth | Scalable user management & seamless guest sync |
| Icons | Lucide React | Lucide React | Preserved (existing convention) |
| Fonts | Bricolage Grotesque | Bricolage Grotesk + Schibsted Grotesk | Preserved (existing convention) |

### Pipeline Sync

Pipeline phases remain 12 stages. Phase numbering, gate conditions, and verification steps are preserved. Docker phase is integrated into Phase 12 alongside polish/deployment.

### Cineby-Inspired Features (Extracted)

| Feature | Cineby Reference | AniStream Implementation |
|---------|------------------|--------------------------|
| Zero-friction UX | No registration, instant play | Guest mode (localStorage watchlist) + automatic sync on login/signup |
| Ad-free Interface | No pre-roll, mid-roll, pop-ups | Clean custom player on HLS streams, sandboxed ad-free wrapper on embeds |
| Multi-source Redundancy | Multiple servers, instant switching | Hybrid source list (Direct HLS servers + fallback embed servers) |
| Quality Selector | 360p → 1080p, adaptive | Direct HLS resolution switcher (360/480/720/1080p) via hls.js |
| Smart Search | By title, genre, actor, director | AniList search + local filter |
| Season/Episode Selector | Full season navigation | Collapsible season accordion + episode grid |
| Autoplay Next | Auto-queue next episode | Player auto-advances to next episode on 90%+ completion |
| Watchlist (My List) | Local storage, no account | localStorage (guest) + DB (authenticated) with auto-merge |
| Subtitle Support | Multilingual, AI-driven | AniList subtitle data + custom SRT/VTT for HLS playback |
| Dark Mode | Default, OLED-friendly | Dark-first design (#0a0a0f), toggle available |
| Cross-device | Browser-based, no app | PWA manifest, responsive across all devices |
| Progress Tracking | Auto-save, resume | 15s auto-save, resume from last position |
| Mood-based Discovery | AI recommendations | Genre tags + "More Like This" via AniList |
| Top Rated Section | IMDb Top 10 | AniList top scored (SCORE_DESC) |
| Mobile Navigation | Responsive bottom tabs | MobileNav with 5 core tabs |
| Picture-in-Picture | Mini player | Native browser PiP in VideoPlayer + custom mini player fallback |
| Server Switching | One-click, no reload | Source dropdown, instant switch without reload |
| Continue Watching | Resume list | "Continue Watching" rail on homepage |

---

## 1. Tech Stack

| Layer | Choice | Version |
|-------|--------|---------|
| Framework | Next.js (App Router) | 14.2+ |
| Language | TypeScript | 5.5+ |
| Styling | Tailwind CSS | 3.4+ |
| ORM | Prisma | 5.x |
| Database | PostgreSQL | 16-alpine |
| Cache | Redis (ioredis) + LRU Memory Fallback | 7-alpine / lru-cache 10+ |
| Auth | NextAuth.js (Auth.js) | 5.0-beta.25 (JWT strategy) |
| Video Stream | HLS.js + Embed Fallback | 1.5+ |
| Icons | Lucide React | 0.400+ |
| Fonts | Bricolage Grotesk + Schibsted Grotesk + Geist Mono | — |
| Animations | Motion (framer-motion) | 11+ |
| Data Source | AniList GraphQL + Jikan REST | — |
| Package Manager | pnpm | 9+ |
| Reverse Proxy | Nginx | 1.27-alpine |
| Container | Docker + Docker Compose | 27+ |

---

## 2. Project Structure

```
anime-streaming/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── layout.tsx
│   │
│   ├── (main)/
│   │   ├── page.tsx                         # Homepage
│   │   ├── anime/
│   │   │   ├── page.tsx                     # Browse anime
│   │   │   ├── [id]/page.tsx                # Anime detail
│   │   │   └── [id]/watch/[episode]/page.tsx # Watch episode
│   │   ├── season/[year]/[season]/page.tsx   # Seasonal
│   │   ├── genre/[slug]/page.tsx             # Genre browse
│   │   ├── studio/[id]/page.tsx              # Studio page
│   │   ├── schedule/page.tsx                 # Airing schedule
│   │   ├── top/page.tsx                      # Top anime
│   │   ├── trending/page.tsx                 # Trending
│   │   ├── upcoming/page.tsx                 # Upcoming
│   │   ├── random/page.tsx                   # Random anime
│   │   ├── search/page.tsx                   # Search results
│   │   ├── profile/page.tsx                  # User profile
│   │   └── layout.tsx
│   │
│   ├── api/
│   │   ├── v1/
│   │   │   ├── anime/route.ts
│   │   │   ├── anime/[id]/route.ts
│   │   │   ├── anime/[id]/episodes/route.ts
│   │   │   ├── anime/[id]/sources/route.ts
│   │   │   ├── user/
│   │   │   │   ├── watchlist/route.ts
│   │   │   │   ├── history/route.ts
│   │   │   │   ├── favorites/route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── schedule/route.ts
│   │   │   └── search/route.ts
│   │   └── auth/[...nextauth]/route.ts
│   │
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Skeleton.tsx
│   │   ├── Modal.tsx
│   │   └── Tooltip.tsx
│   │
│   ├── anime/
│   │   ├── AnimeCard.tsx
│   │   ├── AnimeGrid.tsx
│   │   ├── AnimeDetail.tsx
│   │   ├── EpisodeList.tsx
│   │   ├── SeasonBanner.tsx
│   │   ├── AiringBadge.tsx
│   │   ├── StudioChip.tsx
│   │   └── GenreGrid.tsx
│   │
│   ├── player/
│   │   ├── VideoPlayer.tsx
│   │   ├── SourceSelector.tsx
│   │   └── EpisodeNav.tsx
│   │
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── MobileNav.tsx
│   │   ├── SearchBar.tsx
│   │   └── Footer.tsx
│   │
│   └── providers/
│       ├── SessionProvider.tsx
│       ├── ThemeProvider.tsx
│       └── ToastProvider.tsx
│
├── lib/
│   ├── anilist.ts                           # AniList GraphQL client
│   ├── jikan.ts                             # Jikan REST fallback
│   ├── redis.ts                             # Redis client (ioredis)
│   ├── db.ts                                # Prisma client
│   ├── auth.ts                              # NextAuth config
│   ├── video-providers.ts                   # Video source aggregator
│   ├── utils.ts                             # cn(), formatters
│   └── constants.ts                         # Genre maps, season maps
│
├── types/
│   ├── anilist.ts
│   ├── jikan.ts
│   └── db.ts
│
├── prisma/
│   └── schema.prisma
│
├── docker/
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml
├── .env.local
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.js
├── package.json
└── pnpm-lock.yaml
```

---

## 3. Routes & Pages

### 3.1 Homepage (`/`)
- **Hero Banner**: Large banner with trending anime, title, score, genres, synopsis, Play & Info buttons
- **Continue Watching**: Horizontal rail of recently watched episodes with progress bars (Cineby-style)
- **Top 10 This Week**: Numbered ranked rail (1-10) with cover images
- **Currently Airing**: Horizontal scrollable rail (RELEASING status) with next-episode countdown
- **Popular This Season**: Horizontal scrollable rail
- **Top All Time**: Horizontal scrollable rail (SCORE_DESC)
- **Upcoming Season**: Horizontal scrollable rail (NOT_YET_RELEASED)
- **Browse by Genre**: Genre grid (12 genres) with icons + colors
- **Browse by Season**: Season cards (Winter 2024, Spring 2024, etc.) with month ranges

### 3.2 Anime Detail (`/anime/[id]`)
- Banner hero with cover, title, score, episodes, status, genres
- Synopsis (expandable/collapsible)
- Episode list with thumbnails + source links (collapsible season accordion)
- Characters carousel with voice actor info
- Related anime (prequels, sequels, side stories)
- Studios info with links
- Recommendations ("More Like This" grid)
- Reviews section with ratings
- "Add to Watchlist" button (persistent, Cineby-style My List)
- Share button (copy link, social share)
- MAL/AniList links

### 3.3 Watch Episode (`/anime/[id]/watch/[episode]`)
- Full video player page with custom controls
- Source quality selector (360p / 480p / 720p / 1080p) — Cineby-style instant switching
- Multiple source providers (VidSrc, Embed) with fallback chain
- Episode navigation (prev/next) with keyboard shortcuts
- Episode list sidebar (collapsible) with progress indicators
- Autoplay next episode toggle (on/off)
- Picture-in-Picture (PiP) toggle
- Fullscreen toggle
- Playback speed control (0.5x → 2x)
- Subtitle toggle (on/off) + subtitle language selector
- Progress tracking (auto-save every 15s, resume on revisit)
- Mini player mode (drag to corner)

### 3.4 Browse & Discovery
- `/anime` — Browse all with filters (genre, status, year, season, format, score range)
- `/season/[year]/[season]` — Seasonal anime grid with genre pills
- `/genre/[slug]` — Browse by genre with sort options
- `/studio/[id]` — Browse by studio with anime count
- `/schedule` — Weekly airing schedule (JST → local time, day-by-day tabs)
- `/top` — Top rated anime (filtered by score)
- `/trending` — Currently trending (live update)
- `/upcoming` — Upcoming anime with countdown timers
- `/random` — Random anime picker (Dice button)
- `/search?q=` — Search results with instant suggestions + advanced filters
- `/mood` — Mood-based discovery (Relaxing, Intense, Romantic, Funny, Dark, Epic)

### 3.5 Account
- `/profile` — User profile + watchlist + history + favorites
- My List (Cineby-style): Watchlist stored in localStorage (guest) or DB (authenticated)
- Continue Watching section: episodes with progress bars, resume on click
- Filter by status: Watching, Completed, Plan to Watch, Dropped, On Hold
- Bulk actions: Mark all episodes as watched, remove from list

---

## 4. Anime Data API

### 4.1 Primary: AniList GraphQL API

**Base URL**: `https://graphql.anilist.co`
**Rate Limit**: 90 requests/minute (anonymous), 90 requests/minute (authenticated)
**No API key required** for read-only queries.

#### Core Queries

**Search anime:**
```graphql
query ($search: String, $page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { currentPage hasNextPage perPage total }
    media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
      id
      title { romaji english native }
      coverImage { large medium color }
      bannerImage
      averageScore
      status
      episodes
      season
      seasonYear
      genres
    }
  }
}
```

**Trending anime:**
```graphql
query ($page: Int) {
  Page(page: $page, perPage: 10) {
    media(type: ANIME, sort: TRENDING_DESC) {
      id
      title { romaji english }
      coverImage { large }
      bannerImage
      trending
      averageScore
      genres
    }
  }
}
```

**Anime detail (full):**
```graphql
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id
    idMal
    title { romaji english native }
    coverImage { extraLarge large medium color }
    bannerImage
    description(asHtml: false)
    episodes
    duration
    status
    season
    seasonYear
    averageScore
    meanScore
    popularity
    trending
    genres
    tags { name rank }
    studios(isMain: true) { nodes { id name } }
    characters(sort: ROLE) {
      edges {
        node { id name { full } image { medium } }
        role
      }
    }
    streamingEpisodes { title thumbnail site url }
    nextAiringEpisode { airingAt episode }
    relations {
      edges { node { id title { romaji } format } relationType }
    }
    recommendations(sort: RATING_DESC, perPage: 6) {
      nodes { mediaRecommendation { id title { romaji } coverImage { large } } }
    }
  }
}
```

**Airing schedule:**
```graphql
query ($start: Int, $end: Int) {
  Page(perPage: 50) {
    media(sort: POPULARITY_DESC, type: ANIME, status: RELEASING, nextAiringEpisode_not_null: true) {
      id
      title { romaji }
      coverImage { large }
      nextAiringEpisode { airingAt episode }
    }
  }
}
```

**Seasonal browse:**
```graphql
query ($season: MediaSeason, $seasonYear: Int, $page: Int) {
  Page(page: $page, perPage: 20) {
    pageInfo { hasNextPage }
    media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC) {
      id
      title { romaji english }
      coverImage { large }
      averageScore
      status
      episodes
      genres
    }
  }
}
```

**Browse by genre:**
```graphql
query ($genre: String, $page: Int) {
  Page(page: $page, perPage: 20) {
    pageInfo { hasNextPage }
    media(genre_in: [$genre], type: ANIME, sort: POPULARITY_DESC) {
      id
      title { romaji english }
      coverImage { large }
      averageScore
      episodes
      status
    }
  }
}
```

#### AniList Response Shapes

| Field | Type | Notes |
|-------|------|-------|
| `id` | Int | AniList primary key |
| `idMal` | Int | MyAnimeList cross-reference |
| `title.romaji` | String | Japanese romanized title |
| `title.english` | String | English localized title |
| `title.native` | String | Japanese original title |
| `coverImage.large` | String | 256x360 cover URL |
| `bannerImage` | String | 1920x620 banner URL |
| `description` | String | Synopsis (may contain HTML/markdown — strip on client) |
| `episodes` | Int | Total episode count (null if ongoing) |
| `duration` | Int | Minutes per episode |
| `status` | Enum | FINISHED, RELEASING, NOT_YET_RELEASED, CANCELLED, HIATUS |
| `season` | Enum | WINTER, SPRING, SUMMER, FALL |
| `seasonYear` | Int | Broadcast year |
| `averageScore` | Int | Community score (0-100) |
| `meanScore` | Int | Weighted average score |
| `popularity` | Int | User count tracking |
| `trending` | Int | Current trending rank |
| `genres` | [String] | Genre tags |
| `studios` | [Studio] | Production studios |
| `characters` | [Character] | Voice actors & characters |
| `nextAiringEpisode` | Object | Next episode air time (Unix timestamp) |
| `streamingEpisodes` | [Object] | Available streaming sources |

### 4.2 Secondary: Jikan REST API (Fallback)

**Base URL**: `https://api.jikan.moe/v4`
**Rate Limit**: 60/min, 3/sec

| Endpoint | Method | Usage |
|----------|--------|-------|
| `GET /anime?q={query}` | Search | Fallback search |
| `GET /anime/{id}` | Detail | MAL cross-reference |
| `GET /anime/{id}/episodes` | Episodes | Episode list |
| `GET /top/anime` | Top | Top anime (fallback) |
| `GET /seasons/now` | Season | Current season |
| `GET /anime/{id}/recommendations` | Related | Recommendations |

### 4.3 Caching Strategy

```
Request → Redis Cache Check
           │
           ├── HIT (TTL > 0) → Return cached response
           │
           └── MISS → Fetch from AniList/Jikan
                        │
                        ├── Success → Store in Redis + Return
                        │              TTL: 5min (search), 1hr (detail),
                        │                   15min (trending), 24hr (seasonal)
                        │
                        └── Rate Limited (429) → Return stale cache (if available)
                                                or queue retry after cooldown
```

**Redis Key Pattern:**
```
anilist:{query_type}:{hash(query_params)}
jikan:{query_type}:{hash(query_params)}
schedule:{date}
```

**Stale-While-Revalidate:** Serve stale data while fetching fresh data in background.

---

## 5. Database Schema (PostgreSQL + Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  passwordHash  String
  avatar        String?
  createdAt     DateTime  @default(now())

  watchlist     Watchlist[]
  watchHistory  WatchHistory[]
  favorites     Favorite[]
  reviews       Review[]
}

model Anime {
  id            Int       @id  // AniList ID
  idMal         Int?      @unique  // MyAnimeList ID
  titleRomaji   String
  titleEnglish  String?
  titleNative   String?
  coverImage    String
  bannerImage   String?
  description   String?   @db.Text
  episodeCount  Int?
  duration      Int?      // minutes per episode
  status        String    // FINISHED, RELEASING, NOT_YET_RELEASED, CANCELLED, HIATUS
  season        String?   // WINTER, SPRING, SUMMER, FALL
  seasonYear    Int?
  averageScore  Int?
  meanScore     Int?
  popularity    Int?
  genres        String[]
  studios       String[]
  source        String?   // MANGA, ORIGINAL, LIGHT_NOVEL, VISUAL_NOVEL, etc.

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  episodes      Episode[]
  watchlist     Watchlist[]
  watchHistory  WatchHistory[]
  favorites     Favorite[]
  reviews       Review[]

  @@index([titleRomaji])
  @@index([status])
  @@index([seasonYear, season])
  @@index([averageScore(sort: Desc)])
}

model Episode {
  id            Int       @id @default(autoincrement())
  animeId       Int
  number        Int
  title         String?
  titleJapanese String?
  thumbnail     String?
  duration      Int?      // minutes

  sources       EpisodeSource[]

  createdAt     DateTime  @default(now())

  @@unique([animeId, number])
  @@index([animeId])
}

model EpisodeSource {
  id            String    @id @default(cuid())
  episodeId     Int
  provider      String    // "vidsrc", "embed", "m3u8"
  url           String    @db.Text
  quality       String?   // "360p", "480p", "720p", "1080p"
  isM3U8        Boolean   @default(false)
  language      String?   // "japanese", "english"

  episode       Episode   @relation(fields: [episodeId], references: [id])

  @@index([episodeId])
}

model Watchlist {
  id            String    @id @default(cuid())
  userId        String
  animeId       Int
  status        String    @default("plan_to_watch") // watching, completed, dropped, plan_to_watch, on_hold
  progress      Int?      // current episode number
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  user          User      @relation(fields: [userId], references: [id])
  anime         Anime     @relation(fields: [animeId], references: [id])

  @@unique([userId, animeId])
  @@index([userId])
}

model WatchHistory {
  id            String    @id @default(cuid())
  userId        String
  animeId       Int
  episodeNumber Int
  progress      Int       @default(0) // seconds watched
  duration      Int?      // total seconds
  completed     Boolean   @default(false)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  user          User      @relation(fields: [userId], references: [id])
  anime         Anime     @relation(fields: [animeId], references: [id])

  @@unique([userId, animeId, episodeNumber])
  @@index([userId])
}

model Favorite {
  id            String    @id @default(cuid())
  userId        String
  animeId       Int
  createdAt     DateTime  @default(now())

  user          User      @relation(fields: [userId], references: [id])
  anime         Anime     @relation(fields: [animeId], references: [id])

  @@unique([userId, animeId])
}

model Review {
  id              String    @id @default(cuid())
  userId          String
  animeId         Int
  rating          Int?      // 1-10
  content         String?   @db.Text
  containsSpoiler Boolean   @default(false)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  user            User      @relation(fields: [userId], references: [id])
  anime           Anime     @relation(fields: [animeId], references: [id])

  @@unique([userId, animeId])
  @@index([animeId])
}
```

### 5.1 Dynamic Metadata Caching & Foreign Key Integrity Rule

> [!IMPORTANT]
> **Zero-FK-Break Guarantee**: Because anime metadata is fetched on-the-fly from AniList GraphQL and not pre-seeded into PostgreSQL, any user mutation targeting `Watchlist`, `WatchHistory`, `Favorite`, or `Review` must ensure the parent `Anime` row exists to prevent Prisma Foreign Key Constraint Violations (`P2003`).

**API Pattern:**
```typescript
// lib/db-helpers.ts
export async function ensureAnimeExists(animeData: {
  id: number;
  titleRomaji: string;
  titleEnglish?: string | null;
  coverImage: string;
  bannerImage?: string | null;
  status?: string;
  episodeCount?: number | null;
}) {
  return await prisma.anime.upsert({
    where: { id: animeData.id },
    create: {
      id: animeData.id,
      titleRomaji: animeData.titleRomaji,
      titleEnglish: animeData.titleEnglish || null,
      coverImage: animeData.coverImage,
      bannerImage: animeData.bannerImage || null,
      status: animeData.status || "RELEASING",
      episodeCount: animeData.episodeCount || null,
    },
    update: {
      coverImage: animeData.coverImage,
      bannerImage: animeData.bannerImage || undefined,
      episodeCount: animeData.episodeCount || undefined,
    },
  });
}
```
All route handlers for `/api/v1/user/watchlist`, `/api/v1/user/history`, and `/api/v1/user/favorites` receive minimal anime metadata in their payload and call `ensureAnimeExists()` inside a `prisma.$transaction` before creating user relations.

---

## 6. Component Architecture

### Providers (wrapping root layout)
```
SessionProvider (NextAuth)
└── ThemeProvider (dark/light mode, default dark)
    └── ToastProvider (notification)
        └── App Content
```

### Cineby-Style Component Additions
```
components/
├── player/
│   ├── VideoPlayer.tsx          # Custom HTML5 player + iframe embed
│   ├── PlayerControls.tsx       # Play/pause, volume, progress, fullscreen, PiP
│   ├── SourceSelector.tsx       # Quality/provider dropdown (instant switch)
│   ├── EpisodeNav.tsx           # Prev/next + episode list toggle
│   ├── SubtitleSelector.tsx     # Subtitle on/off + language picker
│   ├── AutoplayToggle.tsx       # Auto-next toggle
│   └── MiniPlayer.tsx           # Draggable mini player (PiP fallback)
│
├── anime/
│   ├── ContinueWatchingRail.tsx # Horizontal rail with progress bars
│   ├── MoodGrid.tsx             # Mood-based discovery cards
│   ├── AiringCountdown.tsx      # Next episode countdown timer
│   ├── SeasonAccordion.tsx      # Collapsible season/episode list
│   └── AnimeCard.tsx            # Card with hover preview + watchlist toggle
│
├── search/
│   ├── SearchSuggestions.tsx     # Instant autocomplete dropdown
│   ├── AdvancedFilters.tsx      # Genre, status, year, score range
│   └── SearchResults.tsx        # Infinite scroll results grid
│
└── shared/
    ├── WatchlistButton.tsx      # Cineby-style My List toggle (heart icon)
    ├── ShareButton.tsx          # Copy link + social share
    └── ProgressBadge.tsx        # "Ep 5/12" progress indicator
```

### State Data Flow
```
Server (AniList API / Jikan / Database)
  ↓ Server Components / Route Handlers
  ↓ (Redis cache layer)
  ↓
React Server Components (RSC)
  ↓
Client Components (useEffect for client-only data)
  ↓
Providers (React Contexts)
  ↓
Pages & Components consume via hooks:
  - useSession()
  - useWatchlist()
  - useToast()
```

---

## 7. Implementation Order (Build Phases)

### Phase 1: Foundation
1. `pnpm create next-app` + configure TypeScript, Tailwind, ESLint, `pnpm`
2. Install dependencies: `next-auth@5.0.0-beta.25`, `lucide-react`, `prisma`, `@prisma/client`, `ioredis`, `lru-cache`, `hls.js`, `bcryptjs`, `clsx`, `tailwind-merge`, `motion`
3. Configure `next.config.ts` (output: standalone, images.remotePatterns for AniList CDN & image hosts)
4. Configure `tailwind.config.ts` with custom OLED theme colors and fonts
5. Create `lib/constants.ts` — AniList image CDN, genre map, season map
6. Create `lib/utils.ts` — `cn()` helper, date formatters, score color function
7. Create `types/anilist.ts` — AniList response type definitions
8. Create `app/globals.css` — Tailwind layers + custom CSS variables (dark theme #0a0a0f)
9. Create root `app/layout.tsx` with `Bricolage_Grotesk` + `Schibsted_Grotesk` + `Geist_Mono` fonts
10. Create `components/providers/SessionProvider.tsx`, `ThemeProvider.tsx`, `ToastProvider.tsx`

**Gate check:** `pnpm dev` runs, homepage renders with dark background and custom fonts.

### Phase 2: Database, Prisma & Resilient Cache
11. Initialize Prisma: `npx prisma init --datasource-provider postgresql`
12. Define `prisma/schema.prisma` (including User, Anime, Episode, Watchlist, WatchHistory, Favorite, Review)
13. Create `lib/db.ts` — Prisma client singleton (connection pooling safe)
14. Create `lib/db-helpers.ts` — `ensureAnimeExists()` upsert helper to prevent FK constraint failures
15. Create `lib/redis.ts` — Resilient Redis client:
    - Primary: `ioredis` connection pool
    - Fallback: In-memory `lru-cache` if Redis is unreachable or offline (ensuring local dev never blocks)
16. Run `npx prisma db push` to sync schema
17. Run `npx prisma generate` to generate client

**Gate check:** `npx prisma db push` succeeds, Redis connects (or gracefully falls back to memory cache), `pnpm dev` still runs smoothly.

### Phase 3: AniList API Client & Video Providers
18. Create `lib/anilist.ts` — GraphQL client with typed queries:
    - `searchAnime(query, page, perPage)`
    - `getTrendingAnime(page, perPage)`
    - `getTopAnime(page, perPage)`
    - `getAnimeById(id)` (optimized payload complexity)
    - `getSeasonalAnime(season, year, page)`
    - `getAnimeByGenre(genre, page)`
    - `getAiringSchedule()`
    - `getUpcomingAnime(page)`
19. Implement Redis/LRU caching layer in each function (cache key = query hash, TTL per type)
20. Implement rate-limit retry with jitter (exponential backoff on 429)
21. Create `lib/jikan.ts` — Jikan REST fallback client with 3 req/sec throttle:
    - `searchAnimeFallback(query)`
    - `getTopAnimeFallback()`
22. Create `lib/video-providers.ts` — Hybrid video source aggregator:
    - Provider 1 (Primary): Anime HLS Extractor (Consumet/Gogo/Zoro provider) returning direct `.m3u8` multi-quality streams
    - Provider 2 & 3 (Fallbacks): High-reliability embed providers (VidSrc, 2Embed, AnimeEmbed) returning sanitized embed URLs
    - Automatic fallback resolver if Provider 1 fails

**Gate check:** Server-side fetch from AniList returns typed data, cache works with fallback, video provider returns direct stream or embed source.

### Phase 4: Layout Components
23. Create `components/layout/Header.tsx` — logo, nav links, search bar, user menu, watchlist counter
24. Create `components/layout/Sidebar.tsx` — icon-based nav (Home, Trending, Schedule, Top, Genre)
25. Create `components/layout/MobileNav.tsx` — bottom tab bar for mobile with active indicators
26. Create `components/layout/SearchBar.tsx` — debounced input with AniList search suggestions dropdown
27. Create `components/layout/Footer.tsx` — links, credits, disclaimer, social
28. Create `app/(main)/layout.tsx` — Sidebar + Header + content area

**Gate check:** Layout renders with header, sidebar, mobile nav. Dark theme consistent.

### Phase 5: Homepage
29. Create `components/anime/AnimeCard.tsx` — cover image, title, score, airing badge, hover preview, watchlist toggle
30. Create `components/anime/AnimeGrid.tsx` — responsive grid (2-col mobile, 4-col tablet, 6-col desktop)
31. Create `components/anime/SeasonBanner.tsx` — large banner for seasonal section
32. Create `components/anime/AiringBadge.tsx` — "Airing Now" / "Ep 12" badge
33. Create `components/anime/AiringCountdown.tsx` — next episode countdown timer
34. Create `components/anime/GenreGrid.tsx` — genre cards with icons + colors
35. Create `components/anime/ContinueWatchingRail.tsx` — horizontal rail with progress bars (Cineby-style)
36. Create `components/anime/MoodGrid.tsx` — mood-based discovery cards
37. Create `components/ui/Button.tsx`, `Card.tsx`, `Badge.tsx`, `Skeleton.tsx`
38. Build `app/(main)/page.tsx` — assemble hero + continue watching + trending + airing + popular + genres

**Gate check:** Homepage shows AniList data, all sections render, skeleton loading works, Continue Watching shows progress bars.

### Phase 6: Anime Detail Page
39. Create `components/anime/AnimeDetail.tsx` — banner, cover, title, score, info, synopsis
40. Create `components/anime/EpisodeList.tsx` — episode cards with thumbnails, progress indicators, source links
41. Create `components/anime/StudioChip.tsx` — studio tag/link
42. Build `app/(main)/anime/[id]/page.tsx` with dynamic metadata (SEO title, description, OG image)

**Gate check:** `/anime/[id]` shows full detail, episode list clickable, characters section renders.

### Phase 7: Hybrid Video Player
43. Create `components/player/VideoPlayer.tsx` — Hybrid player controller:
    - **HLS Mode**: Native HTML5 `<video>` powered by `hls.js` when `.m3u8` source is available
    - **Embed Mode**: Sandboxed ad-shielded `<iframe>` when using fallback embed servers
44. Create `components/player/PlayerControls.tsx` (for HLS Mode):
    - Custom play/pause, volume slider, timeline progress bar with scrub preview, fullscreen, native PiP
    - Playback speed (0.5x, 1x, 1.25x, 1.5x, 2x)
    - Keyboard shortcuts: Space (play/pause), ←/→ (±5s seek), ↑/↓ (volume), F (fullscreen), M (mute)
45. Create `components/player/SourceSelector.tsx` — Instant quality switcher (360p/480p/720p/1080p) + server dropdown
46. Create `components/player/EpisodeNav.tsx` — prev/next episode, episode selector drawer, theater mode toggle
47. Create `components/player/SubtitleSelector.tsx` — subtitle on/off + language picker (VTT/SRT)
48. Create `components/player/AutoplayToggle.tsx` — auto-next episode toggle (advances at 90% completion)
49. Create API route `app/api/v1/anime/[id]/sources/route.ts` — server-side source resolver with caching & fallback chain
50. Build `app/(main)/anime/[id]/watch/[episode]/page.tsx`

**Gate check:** Video plays smoothly in HLS mode with custom controls and resolution switching; seamlessly degrades to Embed mode if HLS is unavailable; episode navigation works.

### Phase 8: Browse & Discovery Pages
51. Build `app/(main)/anime/page.tsx` — browse all with genre/status/year/season filters
52. Build `app/(main)/season/[year]/[season]/page.tsx` — seasonal grid
53. Build `app/(main)/genre/[slug]/page.tsx` — genre filter
54. Build `app/(main)/top/page.tsx` — top rated list (SCORE_DESC)
55. Build `app/(main)/trending/page.tsx` — trending list
56. Build `app/(main)/upcoming/page.tsx` — upcoming anime with countdowns
57. Build `app/(main)/schedule/page.tsx` — weekly airing schedule (JST converted to user local time)
58. Build `app/(main)/random/page.tsx` — random anime redirect

**Gate check:** All discovery pages render, filters work, pagination loads.

### Phase 9: Search & Mood Discovery
59. Create `components/search/SearchSuggestions.tsx` — instant autocomplete dropdown (300ms debounce)
60. Create `components/search/AdvancedFilters.tsx` — genre, status, year, score range filters
61. Create `components/search/SearchResults.tsx` — infinite scroll / load more results grid
62. Build `app/(main)/search/page.tsx` — search results with filters
63. Build `app/(main)/mood/page.tsx` — mood-based discovery (Relaxing, Intense, Romantic, Dark, Epic)

**Gate check:** Search returns results with instant suggestions, filters refine, pagination works, mood discovery renders.

### Phase 10: Auth & User Features (Guest Sync)
64. Create `lib/auth.ts` — NextAuth v5 configuration with `session: { strategy: "jwt" }` and Credentials provider
65. Create `app/api/auth/[...nextauth]/route.ts` (NextAuth App Router handler)
66. Build `app/(auth)/login/page.tsx` & `register/page.tsx`
67. Create API routes with `ensureAnimeExists()` helper:
    - `/api/v1/user/watchlist` (GET, POST, DELETE)
    - `/api/v1/user/watchlist/sync` (POST - bulk merge guest localStorage items on login)
    - `/api/v1/user/history` (GET, POST)
    - `/api/v1/user/favorites` (GET, POST, DELETE)
68. Create `components/shared/WatchlistButton.tsx` — My List toggle with optimistic update
69. Create `components/shared/ShareButton.tsx` — copy link + Web Share API
70. Create `components/shared/ProgressBadge.tsx` — "Ep 5/12" indicator
71. Build `app/(main)/profile/page.tsx` — user profile + watchlist tabs + history + favorites

**Gate check:** Signup/login flow works, session persists, guest localStorage watchlist merges cleanly to DB on login, no foreign key errors.

### Phase 11: Player Progress & Sync
72. Auto-save watch progress every 15 seconds (debounced)
73. Resume from last position on revisit
74. Mark episode complete at 90% watched
75. Auto-advance to next episode if Autoplay is active
76. BroadcastChannel cross-tab synchronization for watchlist & history

**Gate check:** Resume works across sessions, progress updates in real-time, cross-tab sync works.

### Phase 12: Docker, Security & Deployment
77. Create `docker/Dockerfile` (multi-stage: deps → builder → runner with OpenSSL & standalone output)
78. Create `docker/nginx.conf` (reverse proxy, static cache zone, rate limiting, gzip, security headers)
79. Create `docker-compose.yml` (app + postgres + redis + nginx)
80. Create `.env.example` with all required variables
81. Run `docker compose up -d --build` and verify full stack
82. Execute database migrations via deploy script: `docker compose run --rm app npx prisma db push`
83. Verify all routes work via Nginx reverse proxy (port 80)

**Gate check:** `docker compose up` starts all services cleanly, site loads on port 80, APIs respond, PostgreSQL and Redis connected with zero crash logs.

---

## 8. Data Flow Diagrams

### 8.1 Page Rendering (Server-Side)
```
Browser Request (GET /anime/12345)
  ↓
Nginx → Next.js Server
  ↓ (Server Component)
lib/anilist.ts → Redis cache check
  │
  ├── Cache HIT → return cached JSON
  │
  └── Cache MISS → fetch from AniList GraphQL
                     ├── Success → cache in Redis (TTL: 1hr) → return
                     └── Rate limited → fallback to Jikan REST or stale cache
  ↓
React Server Component renders HTML
  ↓
HTML sent to browser
  ↓
Client JS hydrates
  ↓
Client fetches /api/v1/user/* (if authenticated)
```

### 8.2 Episode Progress Tracking
```
User watches episode
  ↓
VideoPlayer mounted (seconds=0 or resume)
  ↓
every 15s → POST /api/v1/user/history
  ↓
Server: upsert WatchHistory (animeId, episodeNumber, progress)
  ↓
Response: {progress, duration, completed}
  ↓
Client: update progress indicator
```

### 8.3 Watchlist & Guest Sync Flow
```
User clicks WatchlistButton
  ↓
Optimistic update in UI state (instant toggle)
  │
  ├── [Guest User]
  │     ↓
  │   Save to localStorage ('anistream_watchlist_v1')
  │     ↓
  │   BroadcastChannel sync to open tabs
  │     ↓
  │   [On Login / Register Event]
  │     ↓
  │   POST /api/v1/user/watchlist/sync (send array of localStorage anime IDs)
  │     ↓
  │   Server: ensureAnimeExists() for each + bulk upsert Watchlist
  │     ↓
  │   Clear localStorage or mark synced → Toast: "Watchlist synced to your account!"
  │
  └── [Authenticated User]
        ↓
      POST /api/v1/user/watchlist (with { animeId, status, metadata })
        ↓
      Server: ensureAnimeExists(metadata) inside transaction → upsert Watchlist
        ↓
      Response: { success: true, status }
        ↓
      BroadcastChannel sync to open tabs → Toast: "Added to My List"
```

### 8.4 Hybrid Video Source Resolution (Cineby-Style)
```
User opens /anime/[id]/watch/[episode]
  ↓
GET /api/v1/anime/[id]/sources?episode=[ep]
  ↓
Check Redis / LRU Cache for cached sources
  │
  ├── Cache HIT → return sources
  └── Cache MISS:
        ↓
      [Tier 1: Anime HLS Extractor (Consumet / Gogo / Zoro Provider)]
        ├── Success → returns direct HLS .m3u8 with quality levels [1080p, 720p, 480p, 360p]
        │              + VTT subtitle tracks + referer headers
        │
        └── Fail (Extractor down / DMCA / timeout)
              ↓
            [Tier 2: Primary Embed Provider (AnimeEmbed / VidSrc / 2Embed)]
              ├── Success → returns sanitized embed iframe URL
              │
              └── Fail → [Tier 3: Secondary Embed Provider]
  ↓
Server caches sources in Redis (TTL: 2 hours)
  ↓
Client mounts <VideoPlayer />:
  │
  ├── If source.type === "hls":
  │     → Load HLS stream via hls.js
  │     → Render FULL custom player controls (quality switcher 360-1080p, audio, VTT subs, seek preview, PiP)
  │
  └── If source.type === "embed":
        → Render sandboxed <iframe> inside clean container
        → Render outer controls (Episode Next/Prev, Server Selector, Theater Mode, Light Off)
```

---

## 9. Key Implementation Details

### AniList Image URLs
```typescript
// Cover images (posters)
const COVER_BASE = "https://s4.anilist.co/file/anilistcdn/media/anime/cover";
// coverImage.extraLarge → 256x360
// coverImage.large → 230x326
// coverImage.medium → 90x127

// Banner images
// bannerImage → direct URL from API

// Example
export function coverUrl(path: string, size: "large" | "medium" = "large") {
  return path; // AniList returns full URLs
}

export function bannerUrl(path: string | null) {
  return path; // Direct URL
}
```

### Genre Map (AniList → UI)
```typescript
export const GENRE_MAP: Record<string, { icon: string; color: string }> = {
  Action: { icon: "Swords", color: "#ef4444" },
  Adventure: { icon: "Compass", color: "#f97316" },
  Comedy: { icon: "Smile", color: "#eab308" },
  Drama: { icon: "Theater", color: "#a855f7" },
  Ecchi: { icon: "Flame", color: "#ec4899" },
  Fantasy: { icon: "Wand", color: "#8b5cf6" },
  Horror: { icon: "Ghost", color: "#22c55e" },
  MahouShoujo: { icon: "Star", color: "#f472b6" },
  Mecha: { icon: "Cog", color: "#6b7280" },
  Music: { icon: "Music", color: "#06b6d4" },
  Mystery: { icon: "Eye", color: "#64748b" },
  Psychological: { icon: "Brain", color: "#7c3aed" },
  Romance: { icon: "Heart", color: "#e11d48" },
  SciFi: { icon: "Rocket", color: "#3b82f6" },
  SliceOfLife: { icon: "Coffee", color: "#84cc16" },
  Sports: { icon: "Trophy", color: "#f59e0b" },
  Supernatural: { icon: "Sparkles", color: "#7c3aed" },
  Thriller: { icon: "Zap", color: "#dc2626" },
};
```

### Season Map
```typescript
export const SEASON_MAP = {
  WINTER: { label: "Winter", months: "Jan–Mar", color: "#60a5fa" },
  SPRING: { label: "Spring", months: "Apr–Jun", color: "#4ade80" },
  SUMMER: { label: "Summer", months: "Jul–Sep", color: "#fb923c" },
  FALL:   { label: "Fall",   months: "Oct–Dec", color: "#f97316" },
};
```

### Score Color
```typescript
export function scoreColor(score: number | null): string {
  if (!score) return "#6b7280";
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}
```

### Resilient Redis & LRU In-Memory Cache Pattern
```typescript
// lib/redis.ts
import Redis from "ioredis";
import { LRUCache } from "lru-cache";

const memoryCache = new LRUCache<string, string>({
  max: 1000,
  ttl: 1000 * 60 * 15, // 15 mins default
});

export const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null, // Fail fast on connection loss
    })
  : null;

if (redis) {
  redis.on("error", (err) => {
    // Graceful warning without crashing Next.js dev server
    console.warn("[Redis Warning] Offline or connection error, using in-memory cache:", err.message);
  });
}

export async function getCache<T>(key: string): Promise<T | null> {
  try {
    if (redis && redis.status === "ready") {
      const val = await redis.get(key);
      if (val) return JSON.parse(val);
    }
  } catch {
    // fallback silently to memory
  }
  const mem = memoryCache.get(key);
  return mem ? JSON.parse(mem) : null;
}

export async function setCache(key: string, value: unknown, ttlSeconds = 900): Promise<void> {
  const serialized = JSON.stringify(value);
  memoryCache.set(key, serialized, { ttl: ttlSeconds * 1000 });
  try {
    if (redis && redis.status === "ready") {
      await redis.setex(key, ttlSeconds, serialized);
    }
  } catch {
    // memory cache already updated
  }
}
```

### Watchlist Provider & Guest Sync (Cineby-style)
- **Guest mode**: Watchlist stored in `localStorage` (`anistream_guest_watchlist`)
- **Auto-Sync on Login**: When `useSession()` status changes to `"authenticated"`, the client checks `localStorage` for pending guest entries and calls `POST /api/v1/user/watchlist/sync` to bulk-migrate them into PostgreSQL.
- **Cross-tab sync**: BroadcastChannel (`anistream_sync`) synchronizes additions and removals across all open tabs instantaneously.
- **Optimistic UI**: Instant status toggle on button click, with automatic rollback and toast notice if network fails.

### Hybrid Video Player Architecture (Cineby-style)
The player dynamically switches rendering engine based on the resolved source type:

```typescript
// types/player.ts
export type VideoSource = {
  id: string;
  provider: "consumet" | "gogo" | "zoro" | "vidsrc" | "embed";
  type: "hls" | "embed";
  url: string;
  qualities?: { label: "360p" | "480p" | "720p" | "1080p" | "default"; url: string }[];
  subtitles?: { lang: string; url: string }[];
  headers?: Record<string, string>;
};
```

1. **When `type === "hls"` (Primary)**:
   - Powered by `hls.js` mounted on standard `<video>` tag.
   - **Quality Selector**: Reads available resolution levels from `.m3u8` manifest and renders instant quality switch dropdown (360p / 480p / 720p / 1080p / Auto).
   - **Custom Controls**: Sleek, OLED-themed custom timeline with preview scrubbing, volume slider, playback speed (0.5x–2x), theater mode, and native Picture-in-Picture.
   - **Subtitles**: Loads VTT subtitle tracks into video text tracks.
   - **Keyboard Shortcuts**: Space (play/pause), ←/→ (±5s seek), ↑/↓ (volume), F (fullscreen), M (mute).

2. **When `type === "embed"` (Fallback)**:
   - Renders a clean `<iframe>` with `sandbox="allow-scripts allow-same-origin allow-presentation"` and `allow="fullscreen; encrypted-media"`.
   - Disables intrusive popups via sandbox permissions.
   - Wraps the iframe in our custom frame containing:
     - Top Bar: Current server indicator, Server switch dropdown, Episode title
     - Bottom Bar: Prev/Next Episode buttons, Theater Mode toggle, Light-off overlay, Report dead link button.

### Server Redundancy & Fallback Chain
- Multiple source providers per episode (Consumet HLS → Gogo Extractor → VidSrc Embed → 2Embed).
- Quality fallback: If 1080p stream buffers or fails, auto-downgrades to 720p.
- Server switcher: Users can manually toggle between servers from the dropdown without losing current playback timestamp.

### Search (Cineby-style)
- Instant suggestions: Debounce 300ms, show top 5 results with thumbnail and rating in dropdown.
- Search history: Stored in localStorage, clearable with one click.
- Advanced filters: Multi-genre select, airing status, broadcast year range, score range.
- Infinite scroll: Auto-load 20 results per page when scrolling near the bottom.

### Progress Tracking (Cineby-style)
- Auto-save: Every 15 seconds while watching (debounced to avoid rate limit spam).
- Resume: Auto-seek to last saved position on page load.
- Completion threshold: Marks episode as watched once user reaches 90% duration.
- Cross-device: Synced via PostgreSQL `WatchHistory` for authenticated users; stored in `localStorage` for guests.
- Continue Watching rail: Rendered prominently on homepage with visual progress bar (`width: progress %`).

---

## 10. Docker & Deployment

### 10.1 Dockerfile (Multi-stage)
```dockerfile
# ============================================
# Stage 1: Dependencies
# ============================================
ARG NODE_VERSION=20-alpine

FROM node:${NODE_VERSION} AS deps

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

RUN corepack enable pnpm && pnpm install --frozen-lockfile

# ============================================
# Stage 2: Build
# ============================================
FROM node:${NODE_VERSION} AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN corepack enable pnpm && pnpm build

# ============================================
# Stage 3: Production
# ============================================
FROM node:${NODE_VERSION} AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Install OpenSSL and libc6-compat for Prisma Query Engine on Alpine
RUN apk add --no-cache openssl libc6-compat

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
```

### 10.2 docker-compose.yml
```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@db:5432/anistream
      - REDIS_URL=redis://redis:6379
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET:-dev-secret-change-me}
      - NEXTAUTH_URL=${NEXTAUTH_URL:-http://localhost:3000}
      - CONSUMET_API_URL=${CONSUMET_API_URL:-https://api.consumet.org}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_DB=anistream
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=postgres
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  nginx:
    image: nginx:1.27-alpine
    ports:
      - "80:80"
    volumes:
      - ./docker/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### 10.3 nginx.conf
```nginx
events {
    worker_connections 1024;
}

http {
    upstream nextjs {
        server app:3000;
    }

    # Proxy cache storage path
    proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=STATIC:10m inactive=7d use_temp_path=off;

    # Rate limiting zones
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=search:10m rate=5r/s;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
    gzip_min_length 256;

    server {
        listen 80;
        server_name _;

        # Security headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;

        # Static assets (cached 1 year with Nginx memory zone)
        location /_next/static/ {
            proxy_pass http://nextjs;
            proxy_cache STATIC;
            proxy_cache_valid 200 365d;
            add_header Cache-Control "public, max-age=31536000, immutable";
        }

        # API routes (rate limited)
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://nextjs;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Search API (tighter rate limit)
        location /api/v1/search {
            limit_req zone=search burst=10 nodelay;
            proxy_pass http://nextjs;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
        }

        # All other routes
        location / {
            proxy_pass http://nextjs;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### 10.4 Production Commands
```bash
# 1. Start database and cache first
docker compose up -d db redis

# 2. Run Prisma schema migration (using dev container or local runner)
pnpm prisma db push

# 3. Start full stack with application
docker compose up -d --build

# 4. View application logs
docker compose logs -f app

# 5. Stop services
docker compose down

# 6. Stop + remove volumes
docker compose down -v
```

---

## 11. Dependencies

```json
{
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "next-auth": "^5.0.0-beta.25",
    "lucide-react": "^0.400.0",
    "prisma": "^5.0.0",
    "@prisma/client": "^5.0.0",
    "ioredis": "^5.4.0",
    "lru-cache": "^10.2.0",
    "hls.js": "^1.5.0",
    "bcryptjs": "^2.4.3",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.4.0",
    "motion": "^11.0.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@types/bcryptjs": "^2.4.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0"
  }
}
```

---

## 12. Environment Variables

```env
# .env.example — copy to .env.local

# Database (PostgreSQL)
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/anistream"

# Cache (Redis - with automatic in-memory fallback if offline)
REDIS_URL="redis://localhost:6379"

# Auth (NextAuth v5 / Auth.js)
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="http://localhost:3000"

# Anime Metadata APIs (public, no key required)
ANILIST_API_URL="https://graphql.anilist.co"
JIKAN_API_URL="https://api.jikan.moe/v4"

# Anime Video Extractor Provider (Consumet / Zoro / Gogo stream source)
CONSUMET_API_URL="https://api.consumet.org"
CORS_PROXY_URL=""

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="AniStream"
```

---

## 13. Color Theme

```css
:root {
  --color-bg: #0a0a0f;
  --color-surface: #12121a;
  --color-card: #1a1a2e;
  --color-card-hover: #222240;
  --color-fg: #f1faee;
  --color-fg-muted: #a8dadc;
  --color-accent: #e63946;
  --color-accent-hover: #ff6b6b;
  --color-border: rgba(255, 255, 255, 0.08);
  --color-border-hover: rgba(255, 255, 255, 0.15);
}
```

---

## 14. AniList Genre IDs

```
Action: 1, Adventure: 2, Comedy: 4, Drama: 8, Ecchi: 9,
Fantasy: 10, Horror: 14, Mahou Shoujo: 15, Mecha: 18, Music: 19,
Mystery: 7, Psychological: 40, Romance: 22, Sci-Fi: 24,
Slice of Life: 36, Sports: 30, Supernatural: 37, Thriller: 41
```

---

## 15. Phase Gate Checklist

Before proceeding to the next phase, verify:

| Phase | Gate Condition |
|-------|---------------|
| 1 | `pnpm dev` runs, homepage renders |
| 2 | Prisma schema synced, Redis connects |
| 3 | AniList fetch returns typed data, cache works |
| 4 | Layout renders with all nav elements |
| 5 | Homepage shows AniList data in all sections |
| 6 | `/anime/[id]` shows full detail page |
| 7 | Video player plays, episode nav works |
| 8 | All discovery pages render, filters work |
| 9 | Search returns results, pagination works |
| 10 | Auth flow complete, watchlist/history saves |
| 11 | Progress auto-saves, resume works |
| 12 | Docker compose starts full stack on port 80 |
