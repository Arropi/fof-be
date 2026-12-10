import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "../config/database.js";
import { user_session, type UserSessionRecord } from "../db/schema.js";

const DEFAULT_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function findSessionByToken(
  sessionToken: string,
): Promise<UserSessionRecord | null> {
  const [found] = await db
    .select()
    .from(user_session)
    .where(eq(user_session.session_token, sessionToken))
    .limit(1);

  return found ?? null;
}

export async function findSessionByRefreshToken(
  refreshToken: string,
): Promise<UserSessionRecord | null> {
  const [found] = await db
    .select()
    .from(user_session)
    .where(eq(user_session.refresh_token, refreshToken))
    .limit(1);

  return found ?? null;
}

export async function findLatestSessionByUserId(
  userId: number,
): Promise<UserSessionRecord | null> {
  const [found] = await db
    .select()
    .from(user_session)
    .where(eq(user_session.user_id, userId))
    .orderBy(desc(user_session.created_at))
    .limit(1);

  return found ?? null;
}

export async function ensureSessionHasRefreshToken(
  sessionRecord: UserSessionRecord,
): Promise<UserSessionRecord> {
  if (sessionRecord.refresh_token) {
    return sessionRecord;
  }

  const refreshToken = crypto.randomBytes(32).toString("hex");
  const [updated] = await db
    .update(user_session)
    .set({
      refresh_token: refreshToken,
      updated_at: new Date(),
    })
    .where(eq(user_session.id, sessionRecord.id))
    .returning();

  return updated;
}

export async function createUserSession(data: {
  user_id: number;
  ip_address?: string | null;
  user_agent?: string | null;
  ttl_ms?: number;
}): Promise<UserSessionRecord> {
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + (data.ttl_ms ?? DEFAULT_SESSION_TTL_MS),
  );
  const sessionToken = crypto.randomBytes(32).toString("hex");
  const refreshToken = crypto.randomBytes(32).toString("hex");

  const [created] = await db
    .insert(user_session)
    .values({
      user_id: data.user_id,
      session_token: sessionToken,
      refresh_token: refreshToken,
      expires_at: expiresAt,
      ip_address: data.ip_address ?? null,
      user_agent: data.user_agent ?? null,
      created_at: now,
      updated_at: now,
    })
    .returning();

  return created;
}

export async function rotateUserSession(
  sessionId: number,
  ttlMs: number = DEFAULT_SESSION_TTL_MS,
): Promise<UserSessionRecord> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);
  const newSessionToken = crypto.randomBytes(32).toString("hex");
  const newRefreshToken = crypto.randomBytes(32).toString("hex");

  const [updated] = await db
    .update(user_session)
    .set({
      session_token: newSessionToken,
      refresh_token: newRefreshToken,
      expires_at: expiresAt,
      updated_at: now,
    })
    .where(eq(user_session.id, sessionId))
    .returning();

  return updated;
}

export async function deleteSessionByToken(sessionToken: string): Promise<void> {
  await db
    .delete(user_session)
    .where(eq(user_session.session_token, sessionToken));
}

export async function deleteSessionsByUserId(userId: number): Promise<void> {
  await db.delete(user_session).where(eq(user_session.user_id, userId));
}
