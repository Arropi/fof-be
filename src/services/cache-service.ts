import { getRedisClient, isRedisConnected } from "../config/redis.js";

export const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 1800, // 30 minutes
  VERY_LONG: 3600, // 1 hour (for rarely updated resources like products)
  SESSION: 60 * 60 * 24 * 7, // 7 days
} as const;

export const CACHE_KEYS = {
  userById: (userId: number | string) => `cache:user:${userId}`,
  userByEmail: (email: string) => `cache:user:email:${email.toLowerCase()}`,
  productsList: (queryKey = "all") => `cache:products:${queryKey}`,
  productDetail: (productId: number | string) => `cache:product:${productId}`,
  sponsorsList: () => `cache:sponsors:all`,
  authPrefix: (key: string) => `better_auth:${key}`,
} as const;

export async function getCache<T>(key: string): Promise<T | null> {
  if (!isRedisConnected()) return null;
  const client = getRedisClient();
  if (!client) return null;

  try {
    const raw = await client.get(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`Redis getCache error for key "${key}":`, error);
    return null;
  }
}

export async function setCache<T>(
  key: string,
  value: T,
  ttlSeconds: number = CACHE_TTL.MEDIUM,
): Promise<void> {
  if (!isRedisConnected()) return;
  const client = getRedisClient();
  if (!client) return;

  try {
    const serialized = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await client.set(key, serialized, { EX: ttlSeconds });
    } else {
      await client.set(key, serialized);
    }
  } catch (error) {
    console.error(`Redis setCache error for key "${key}":`, error);
  }
}

export async function deleteCache(key: string): Promise<void> {
  if (!isRedisConnected()) return;
  const client = getRedisClient();
  if (!client) return;

  try {
    await client.del(key);
  } catch (error) {
    console.error(`Redis deleteCache error for key "${key}":`, error);
  }
}

export async function deleteCacheByPattern(pattern: string): Promise<number> {
  if (!isRedisConnected()) return 0;
  const client = getRedisClient();
  if (!client) return 0;

  try {
    let deletedCount = 0;
    for await (const keys of client.scanIterator({
      MATCH: pattern,
      COUNT: 100,
    })) {
      if (Array.isArray(keys) && keys.length > 0) {
        deletedCount += await client.del(keys);
      } else if (typeof keys === "string") {
        deletedCount += await client.del(keys);
      }
    }
    return deletedCount;
  } catch (error) {
    console.error(
      `Redis deleteCacheByPattern error for pattern "${pattern}":`,
      error,
    );
    return 0;
  }
}

export async function getOrSetCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const cached = await getCache<T>(key);
  if (cached !== null) {
    return cached;
  }

  const freshData = await fetcher();
  await setCache(key, freshData, ttlSeconds);
  return freshData;
}
