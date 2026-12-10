import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { TURSO_AUTH_TOKEN, TURSO_DATABASE_URL } from "./env.js";
import * as schema from "../db/schema.js";

if (!TURSO_DATABASE_URL) {
  throw new Error("TURSO_DATABASE_URL is required");
}

export const tursoClient = createClient({
  url: TURSO_DATABASE_URL,
  authToken: TURSO_AUTH_TOKEN || undefined,
});

export const db = drizzle(tursoClient, { schema });

export async function connectDB(): Promise<void> {
  try {
    await tursoClient.execute("SELECT 1");
    console.log("Connected to Turso database");
  } catch (error) {
    console.error("Error connecting to Turso database:", error);
    process.exit(1);
  }
}
