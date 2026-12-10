import type { NextFunction, Request, Response } from "express";
import { CACHE_TTL, getCache, setCache } from "../services/cache-service.js";

/**
 * Reusable Express GET response caching middleware powered by Redis.
 * Ready to attach to read-heavy routes (e.g., products, sponsors, etc.).
 */
export function cacheMiddleware(
  ttlSeconds: number = CACHE_TTL.MEDIUM,
  prefix = "http",
) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    if (req.method !== "GET") {
      next();
      return;
    }

    const cacheKey = `cache:${prefix}:${req.originalUrl}`;
    const cached = await getCache<unknown>(cacheKey);

    if (cached !== null) {
      res.setHeader("X-Cache", "HIT");
      res.status(200).json(cached);
      return;
    }

    res.setHeader("X-Cache", "MISS");
    const originalJson = res.json.bind(res);

    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        void setCache(cacheKey, body, ttlSeconds);
      }
      return originalJson(body);
    }) as Response["json"];

    next();
  };
}
