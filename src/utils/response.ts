import type { UserRecord, UserSessionRecord } from "../db/schema.js";

export interface SanitizedUserResponse {
  id: number;
  email: string;
  full_name: string;
  phone_number: string | null;
  provider: UserRecord["provider"];
  role: UserRecord["role"];
  email_verified: boolean;
  image: string | null;
  need_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface SanitizedSessionResponse {
  id: number;
  user_id: number;
  session_token: string;
  refresh_token: string | null;
  expires_at: string;
}

export function toIsoString(value: Date | string | number | null | undefined): string {
  if (!value) return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  return new Date(value).toISOString();
}

export function formatUserResponse(
  userRecord: UserRecord,
  hasCredentialPassword?: boolean,
): SanitizedUserResponse {
  const hasPassword =
    hasCredentialPassword !== undefined
      ? hasCredentialPassword
      : Boolean(userRecord.password && userRecord.password.length > 0);

  return {
    id: userRecord.id,
    email: userRecord.email,
    full_name: userRecord.full_name,
    phone_number: userRecord.phone_number ?? null,
    provider: userRecord.provider,
    role: userRecord.role,
    email_verified: Boolean(userRecord.email_verified),
    image: userRecord.image ?? null,
    need_password: !hasPassword,
    created_at: toIsoString(userRecord.created_at),
    updated_at: toIsoString(userRecord.updated_at),
  };
}

export function formatSessionResponse(
  sessionRecord: UserSessionRecord,
): SanitizedSessionResponse {
  return {
    id: sessionRecord.id,
    user_id: sessionRecord.user_id,
    session_token: sessionRecord.session_token,
    refresh_token: sessionRecord.refresh_token ?? null,
    expires_at: toIsoString(sessionRecord.expires_at),
  };
}
