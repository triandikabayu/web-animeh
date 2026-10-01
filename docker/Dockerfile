# ============================================
# Stage 1: Dependencies
# ============================================
# ARG NODE_VERSION=20-bookworm-slim

# FROM node:${NODE_VERSION} AS deps

# WORKDIR /app

# RUN corepack enable pnpm

# COPY package.json pnpm-lock.yaml ./
ARG NODE_VERSION=20-bookworm-slim

# RUN pnpm install --frozen-lockfile
FROM node:${NODE_VERSION} AS deps

# Jalankan corepack untuk mengaktifkan pnpm bawaan, atau install manual
RUN npm install -g pnpm

WORKDIR /app

# Salin manifes dan lockfile terlebih dahulu (memanfaatkan Docker cache)
# pnpm-workspace.yaml wajib: berisi approval build scripts (allowBuilds) untuk pnpm 12
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml ./

# Jalankan install
RUN pnpm install --frozen-lockfile

# ============================================
# Stage 2: Build
# ============================================
FROM node:${NODE_VERSION} AS builder

WORKDIR /app

RUN corepack enable pnpm

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm prisma generate && pnpm build

# ============================================
# Stage 3: Production
# ============================================
FROM node:${NODE_VERSION} AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# OpenSSL untuk Prisma Query Engine (Debian bookworm)
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs
RUN useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
# Prisma query engine — file tracing Next.js standalone sering melewatkan binary .so.node
COPY --from=builder /app/node_modules/.pnpm/@prisma+client@5.22.0_prisma@5.22.0/node_modules/.prisma/client ./node_modules/.pnpm/@prisma+client@5.22.0_prisma@5.22.0/node_modules/.prisma/client

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
