import Redis from "ioredis";
import { LRUCache } from "lru-cache";

const memoryCache = new LRUCache<string, string>({
  max: 1000,
  ttl: 1000 * 60 * 15, // 15 min default
});

export const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null, // fail fast, fall back to memory
    })
  : null;

if (redis) {
  redis.on("error", (err) => {
    // Graceful warning without crashing Next.js dev server
    console.warn("[Redis Warning] Offline, using in-memory cache:", err.message);
  });
  redis.connect().catch(() => {});
}

export async function getCache<T>(key: string): Promise<T | null> {
  try {
    if (redis && redis.status === "ready") {
      const val = await redis.get(key);
      if (val) return JSON.parse(val) as T;
    }
  } catch {
    // fall through to memory cache
  }
  const mem = memoryCache.get(key);
  return mem ? (JSON.parse(mem) as T) : null;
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
