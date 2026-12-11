import crypto from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "./database.js";
import {
  BASE_URL,
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  FRONTEND_BASE_URL,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
} from "./env.js";
import { getRedisClient, isRedisConnected } from "./redis.js";
import { account, user, user_session, verification } from "../db/schema.js";
import { CACHE_KEYS } from "../services/cache-service.js";

const trustedOrigins = Array.from(
  new Set([
    FRONTEND_BASE_URL,
    BASE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    "http://localhost:3000",
    "http://localhost:5173",
  ].filter(Boolean)),
);

export const auth = betterAuth({
  appName: "Jersey Contingen API",
  baseURL: BETTER_AUTH_URL,
  basePath: "/auth",
  secret: BETTER_AUTH_SECRET,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user,
      user_session,
      account,
      verification,
    },
  }),
  advanced: {
    database: {
      generateId: "serial",
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  socialProviders: {
    google: {
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    },
  },
  user: {
    modelName: "user",
    fields: {
      name: "full_name",
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    additionalFields: {
      password: {
        type: "string",
        required: false,
        input: false,
      },
      phone_number: {
        type: "string",
        required: false,
      },
      provider: {
        type: "string",
        required: false,
        defaultValue: "credentials",
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
    },
  },
  session: {
    modelName: "user_session",
    storeSessionInDatabase: true,
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    fields: {
      token: "session_token",
      userId: "user_id",
      expiresAt: "expires_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    additionalFields: {
      refresh_token: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  account: {
    modelName: "account",
    fields: {
      accountId: "account_id",
      providerId: "provider_id",
      userId: "user_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      allowDifferentEmails: false,
    },
  },
  verification: {
    modelName: "verification",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
  secondaryStorage: {
    get: async (key) => {
      if (!isRedisConnected()) return null;
      const client = getRedisClient();
      if (!client) return null;
      try {
        return await client.get(CACHE_KEYS.authPrefix(key));
      } catch {
        return null;
      }
    },
    getAndDelete: async (key) => {
      if (!isRedisConnected()) return null;
      const client = getRedisClient();
      if (!client) return null;
      try {
        const redisKey = CACHE_KEYS.authPrefix(key);
        return await client.getDel(redisKey);
      } catch {
        return null;
      }
    },
    increment: async (key, ttl) => {
      if (!isRedisConnected()) return 1;
      const client = getRedisClient();
      if (!client) return 1;
      try {
        const redisKey = CACHE_KEYS.authPrefix(key);
        const count = await client.incr(redisKey);
        if (count === 1 && ttl > 0) {
          await client.expire(redisKey, ttl);
        }
        return count;
      } catch {
        return 1;
      }
    },
    set: async (key, value, ttl) => {
      if (!isRedisConnected()) return;
      const client = getRedisClient();
      if (!client) return;
      try {
        if (ttl) {
          await client.set(CACHE_KEYS.authPrefix(key), value, { EX: ttl });
        } else {
          await client.set(CACHE_KEYS.authPrefix(key), value);
        }
      } catch {
        // Fallback safely to Turso database storage
      }
    },
    delete: async (key) => {
      if (!isRedisConnected()) return;
      const client = getRedisClient();
      if (!client) return;
      try {
        await client.del(CACHE_KEYS.authPrefix(key));
      } catch {
        // Ignore Redis deletion failure
      }
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (sessionData) => {
          return {
            data: {
              ...sessionData,
              refresh_token: crypto.randomBytes(32).toString("hex"),
            },
          };
        },
      },
    },
    account: {
      create: {
        after: async (createdAccount) => {
          const userId = Number(createdAccount.userId);
          if (!Number.isFinite(userId)) return;

          if (
            createdAccount.providerId === "credential" &&
            createdAccount.password
          ) {
            await db
              .update(user)
              .set({
                password: createdAccount.password,
                updated_at: new Date(),
              })
              .where(eq(user.id, userId));
          } else if (createdAccount.providerId === "google") {
            const [existingUser] = await db
              .select()
              .from(user)
              .where(eq(user.id, userId))
              .limit(1);

            if (existingUser && !existingUser.password) {
              await db
                .update(user)
                .set({
                  provider: "google",
                  email_verified: true,
                  updated_at: new Date(),
                })
                .where(eq(user.id, userId));
            }
          }
        },
      },
    },
  },
  plugins: [bearer()],
});

export type BetterAuthInstance = typeof auth;
