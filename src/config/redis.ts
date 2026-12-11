import { createClient, type RedisClientType } from "redis";
import {
  REDIS_HOST,
  REDIS_PASSWORD,
  REDIS_PORT,
  REDIS_TLS,
  REDIS_USERNAME,
} from "./env.js";

let redisClient: RedisClientType | null = null;
let isRedisReady = false;

export function getRedisClient(): RedisClientType | null {
  if (!REDIS_HOST) {
    return null;
  }

  if (!redisClient) {
    redisClient = createClient({
      username: REDIS_USERNAME || "default",
      password: REDIS_PASSWORD || undefined,
      socket: {
        host: REDIS_HOST,
        port: REDIS_PORT,
        tls: REDIS_TLS || undefined,
        connectTimeout: 4000,
        reconnectStrategy: (retries) => {
          if (retries > 1) {
            return new Error("Redis max reconnection attempts reached");
          }
          return 500;
        },
      },
    });

    redisClient.on("ready", () => {
      isRedisReady = true;
      console.log("Connected to Redis cache");
    });

    redisClient.on("end", () => {
      isRedisReady = false;
    });

    redisClient.on("error", (err) => {
      isRedisReady = false;
      console.error("Redis client error:", err.message);
    });
  }

  return redisClient;
}

export function isRedisConnected(): boolean {
  return Boolean(redisClient && isRedisReady && redisClient.isOpen);
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  if (!client) {
    console.warn("Redis host not configured; running without Redis cache");
    return;
  }

  if (client.isOpen) {
    return;
  }

  try {
    await client.connect();
    await client.ping();
    isRedisReady = true;
  } catch (error) {
    isRedisReady = false;
    console.error("Failed to connect to Redis (continuing without cache):", error);
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient && redisClient.isOpen) {
    await redisClient.quit();
    isRedisReady = false;
  }
}
