import { config } from "dotenv";

if (process.env.NODE_ENV !== "production") {
  config({ path: ".env" });
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 8080),
  BASE_URL: process.env.BASE_URL || `http://localhost:${process.env.PORT || 8080}`,
  FRONTEND_BASE_URL: process.env.FRONTEND_BASE_URL || "http://localhost:3000",

  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || "",
  BETTER_AUTH_URL:
    process.env.BETTER_AUTH_URL ||
    process.env.BASE_URL ||
    `http://localhost:${process.env.PORT || 8080}`,

  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",

  TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL || "",
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN || "",

  REDIS_USERNAME: process.env.REDIS_USERNAME || "default",
  REDIS_PASSWORD: process.env.REDIS_PASSWORD || "",
  REDIS_HOST: process.env.REDIS_HOST || "",
  REDIS_PORT: Number(process.env.REDIS_PORT || 6379),
  REDIS_TLS: process.env.REDIS_TLS === "true",

  R2_TOKEN: process.env.R2_TOKEN || "",
  R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID || "",
  R2_ENDPOINT: process.env.R2_ENDPOINT || "",
  R2_BUCKET_NAME: process.env.R2_BUCKET_NAME || "",
  R2_PUBLIC_URL: (
    process.env.R2_PUBLIC_URL ||
    process.env.R2_PUBLIC_BUCKET_DEV ||
    ""
  ).replace(/\/+$/, ""),
  R2_ID_ACCESS_KEY: process.env.R2_ACCESS_KEY_ID || "",
  R2_SECRET_ACCES_KEY: process.env.R2_SECRET_ACCESS_KEY || "",
} as const;

export const {
  NODE_ENV,
  PORT,
  BASE_URL,
  FRONTEND_BASE_URL,
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  TURSO_DATABASE_URL,
  TURSO_AUTH_TOKEN,
  REDIS_USERNAME,
  REDIS_PASSWORD,
  REDIS_HOST,
  REDIS_PORT,
  REDIS_TLS,
  R2_TOKEN,
  R2_ACCOUNT_ID,
  R2_ENDPOINT,
  R2_BUCKET_NAME,
  R2_PUBLIC_URL,
  R2_ID_ACCESS_KEY,
  R2_SECRET_ACCES_KEY,
} = env;
