import { and, eq } from "drizzle-orm";
import { db } from "../config/database.js";
import {
  account,
  user,
  type AccountRecord,
  type AuthProvider,
  type UserRecord,
  type UserRole,
} from "../db/schema.js";

export async function findUserByEmail(
  email: string,
): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const [found] = await db
    .select()
    .from(user)
    .where(eq(user.email, normalized))
    .limit(1);

  return found ?? null;
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  const [found] = await db.select().from(user).where(eq(user.id, id)).limit(1);
  return found ?? null;
}

export async function createUserRecord(data: {
  email: string;
  password?: string | null;
  full_name: string;
  phone_number?: string | null;
  provider: AuthProvider;
  role?: UserRole;
  email_verified?: boolean;
  image?: string | null;
}): Promise<UserRecord> {
  const now = new Date();
  const [created] = await db
    .insert(user)
    .values({
      email: data.email.trim().toLowerCase(),
      password: data.password ?? null,
      full_name: data.full_name,
      phone_number: data.phone_number ?? null,
      provider: data.provider,
      role: data.role ?? "user",
      email_verified: data.email_verified ?? false,
      image: data.image ?? null,
      created_at: now,
      updated_at: now,
    })
    .returning();

  return created;
}

export async function updateUserPassword(
  userId: number,
  hashedPassword: string,
): Promise<UserRecord> {
  const [updated] = await db
    .update(user)
    .set({
      password: hashedPassword,
      updated_at: new Date(),
    })
    .where(eq(user.id, userId))
    .returning();

  return updated;
}

export async function updateUserGoogleMetadata(
  userId: number,
  data: {
    email_verified?: boolean;
    image?: string | null;
    full_name?: string;
    phone_number?: string | null;
  },
): Promise<UserRecord> {
  const [updated] = await db
    .update(user)
    .set({
      ...data,
      updated_at: new Date(),
    })
    .where(eq(user.id, userId))
    .returning();

  return updated;
}

export async function findAccountByUserAndProvider(
  userId: number,
  providerId: string,
): Promise<AccountRecord | null> {
  const [found] = await db
    .select()
    .from(account)
    .where(and(eq(account.user_id, userId), eq(account.provider_id, providerId)))
    .limit(1);

  return found ?? null;
}

export async function upsertCredentialAccount(
  userId: number,
  hashedPassword: string,
): Promise<AccountRecord> {
  const existing = await findAccountByUserAndProvider(userId, "credential");
  const now = new Date();

  if (existing) {
    const [updated] = await db
      .update(account)
      .set({
        password: hashedPassword,
        updated_at: now,
      })
      .where(eq(account.id, existing.id))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(account)
    .values({
      account_id: String(userId),
      provider_id: "credential",
      user_id: userId,
      password: hashedPassword,
      created_at: now,
      updated_at: now,
    })
    .returning();

  return created;
}

export async function upsertGoogleAccount(
  userId: number,
  googleAccountId: string,
  tokens?: {
    access_token?: string | null;
    refresh_token?: string | null;
    id_token?: string | null;
  },
): Promise<AccountRecord> {
  const existing = await findAccountByUserAndProvider(userId, "google");
  const now = new Date();

  if (existing) {
    const [updated] = await db
      .update(account)
      .set({
        account_id: googleAccountId,
        access_token: tokens?.access_token ?? existing.access_token,
        refresh_token: tokens?.refresh_token ?? existing.refresh_token,
        id_token: tokens?.id_token ?? existing.id_token,
        updated_at: now,
      })
      .where(eq(account.id, existing.id))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(account)
    .values({
      account_id: googleAccountId,
      provider_id: "google",
      user_id: userId,
      access_token: tokens?.access_token ?? null,
      refresh_token: tokens?.refresh_token ?? null,
      id_token: tokens?.id_token ?? null,
      created_at: now,
      updated_at: now,
    })
    .returning();

  return created;
}
