import { hashPassword } from "better-auth/crypto";
import { auth } from "../config/auth.js";
import { BASE_URL, FRONTEND_BASE_URL } from "../config/env.js";
import {
  findAccountByUserAndProvider,
  findUserByEmail,
  findUserById,
  updateUserGoogleMetadata,
  updateUserPassword,
  upsertCredentialAccount,
} from "../repositories/user-repository.js";
import {
  createUserSession,
  deleteSessionByToken,
  ensureSessionHasRefreshToken,
  findLatestSessionByUserId,
  findSessionByRefreshToken,
  findSessionByToken,
  rotateUserSession,
} from "../repositories/session-repository.js";
import {
  CACHE_KEYS,
  CACHE_TTL,
  deleteCache,
  getOrSetCache,
  setCache,
} from "./cache-service.js";
import { AppError } from "../utils/app-error.js";
import {
  formatSessionResponse,
  formatUserResponse,
  type SanitizedSessionResponse,
  type SanitizedUserResponse,
} from "../utils/response.js";

export interface AuthResponsePayload {
  user: SanitizedUserResponse;
  session: SanitizedSessionResponse;
  access_token: string;
  refresh_token: string | null;
  need_password: boolean;
  account_linked?: boolean;
}

export interface AuthServiceResult {
  status: number;
  message: string;
  data: AuthResponsePayload;
  response_headers?: Headers;
}

function getSetCookieHeaders(headers?: Headers): string[] {
  if (!headers) return [];
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

export { getSetCookieHeaders };

async function resolveHasPassword(userId: number): Promise<boolean> {
  const userRecord = await findUserById(userId);
  if (!userRecord) return false;
  if (userRecord.password && userRecord.password.length > 0) return true;

  const credentialAccount = await findAccountByUserAndProvider(
    userId,
    "credential",
  );
  if (credentialAccount?.password) {
    await updateUserPassword(userId, credentialAccount.password);
    return true;
  }
  return false;
}

function extractBetterAuthError(error: unknown, fallbackMessage: string): AppError {
  if (error instanceof AppError) return error;
  const err = error as {
    statusCode?: number;
    status?: number;
    body?: { message?: string; code?: string };
    message?: string;
  };
  const statusCode =
    typeof err?.statusCode === "number"
      ? err.statusCode
      : typeof err?.status === "number"
        ? err.status
        : 400;
  const message = err?.body?.message || err?.message || fallbackMessage;
  const errorCode = err?.body?.code;
  return new AppError(message, statusCode, errorCode);
}

/**
 * POST /auth/register — Register with email & password credentials via BetterAuth
 */
export async function registerService(
  input: {
    email: string;
    password: string;
    full_name?: string;
    phone_number?: string;
  },
  headers: Headers,
): Promise<AuthServiceResult> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    throw new AppError(
      "Email is already registered",
      409,
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const derivedFullName =
    input.full_name?.trim() || normalizedEmail.split("@")[0] || "User";

  try {
    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: normalizedEmail,
        password: input.password,
        name: derivedFullName,
      },
      headers,
      returnHeaders: true,
    });

    const userId = Number(signUpResult.response.user.id);
    if (input.phone_number?.trim()) {
      await updateUserGoogleMetadata(userId, {
        phone_number: input.phone_number.trim(),
      });
    }
    const userRecord = await findUserById(userId);
    if (!userRecord) {
      throw new AppError("Failed to load registered user", 500);
    }

    // Ensure ERD user.password column stays synced with BetterAuth credential account
    const hasPassword = await resolveHasPassword(userId);

    const sessionToken = signUpResult.response.token;
    let sessionRecord = sessionToken
      ? await findSessionByToken(sessionToken)
      : await findLatestSessionByUserId(userId);

    if (!sessionRecord) {
      sessionRecord = await createUserSession({ user_id: userId });
    } else {
      sessionRecord = await ensureSessionHasRefreshToken(sessionRecord);
    }

    const formattedUser = formatUserResponse(userRecord, hasPassword);
    const formattedSession = formatSessionResponse(sessionRecord);

    await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

    return {
      status: 201,
      message: "User registered successfully",
      response_headers: signUpResult.headers,
      data: {
        user: formattedUser,
        session: formattedSession,
        access_token: formattedSession.session_token,
        refresh_token: formattedSession.refresh_token,
        need_password: formattedUser.need_password,
      },
    };
  } catch (error) {
    throw extractBetterAuthError(error, "Failed to register user");
  }
}

/**
 * POST /auth/login — Sign in with email & password credentials via BetterAuth
 */
export async function loginService(
  input: {
    email: string;
    password: string;
  },
  headers: Headers,
): Promise<AuthServiceResult> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  if (!existingUser) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const hasPassword = await resolveHasPassword(existingUser.id);
  if (!hasPassword) {
    throw new AppError(
      "This account was created with Google and has no password yet. Please sign in with Google and set a password.",
      400,
      "PASSWORD_NOT_SET",
    );
  }

  try {
    const signInResult = await auth.api.signInEmail({
      body: {
        email: normalizedEmail,
        password: input.password,
      },
      headers,
      returnHeaders: true,
    });

    const userId = Number(signInResult.response.user.id);
    const userRecord = (await findUserById(userId)) ?? existingUser;

    const sessionToken = signInResult.response.token;
    let sessionRecord = sessionToken
      ? await findSessionByToken(sessionToken)
      : await findLatestSessionByUserId(userId);

    if (!sessionRecord) {
      sessionRecord = await createUserSession({ user_id: userId });
    } else {
      sessionRecord = await ensureSessionHasRefreshToken(sessionRecord);
    }

    const formattedUser = formatUserResponse(userRecord, true);
    const formattedSession = formatSessionResponse(sessionRecord);

    await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

    return {
      status: 200,
      message: "Login successfully",
      response_headers: signInResult.headers,
      data: {
        user: formattedUser,
        session: formattedSession,
        access_token: formattedSession.session_token,
        refresh_token: formattedSession.refresh_token,
        need_password: false,
      },
    };
  } catch (error) {
    const mapped = extractBetterAuthError(error, "Invalid email or password");
    if (mapped.statusCode === 400 || mapped.statusCode === 401) {
      throw new AppError(
        "Invalid email or password",
        401,
        "INVALID_CREDENTIALS",
      );
    }
    throw mapped;
  }
}

const ALLOWED_REDIRECT_ORIGINS = new Set(
  [FRONTEND_BASE_URL, "http://localhost:3000", "http://localhost:5173"]
    .filter(Boolean)
    .map((url) => {
      try {
        return new URL(url).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean),
);

export function validateRedirectUrl(redirectUrl?: string): string | undefined {
  if (!redirectUrl) return undefined;
  try {
    const parsed = new URL(redirectUrl);
    if (!ALLOWED_REDIRECT_ORIGINS.has(parsed.origin)) {
      throw new AppError(
        "Redirect URL origin is not allowed",
        400,
        "INVALID_REDIRECT_URL",
      );
    }
    return parsed.toString();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid redirect_url format", 400, "INVALID_REDIRECT_URL");
  }
}

/**
 * GET /auth/google — Initiate BetterAuth Google OAuth flow
 */
export async function googleOAuthInitiateService(
  headers: Headers,
  redirectUrl?: string,
): Promise<{ auth_url: string; response_headers?: Headers }> {
  const safeRedirectUrl = validateRedirectUrl(redirectUrl);
  const completeUrl = new URL("/auth/google/complete", BASE_URL);
  if (safeRedirectUrl) {
    completeUrl.searchParams.set("redirect_url", safeRedirectUrl);
  }

  try {
    const result = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: completeUrl.toString(),
      },
      headers,
      returnHeaders: true,
    });

    const authUrl = result.response?.url;
    if (!authUrl) {
      throw new AppError("Failed to generate Google OAuth URL", 500);
    }

    return {
      auth_url: authUrl,
      response_headers: result.headers,
    };
  } catch (error) {
    throw extractBetterAuthError(error, "Failed to initiate Google OAuth");
  }
}

/**
 * GET /auth/google/complete — Post-BetterAuth Google OAuth callback handler
 * Computes `need_password` and `account_linked` cleanly in snake_case.
 */
export async function googleOAuthCompleteService(
  headers: Headers,
): Promise<AuthServiceResult> {
  const sessionResult = await auth.api.getSession({ headers });
  if (!sessionResult?.user || !sessionResult?.session) {
    throw new AppError(
      "Google authentication session not found",
      401,
      "OAUTH_SESSION_MISSING",
    );
  }

  const userId = Number(sessionResult.user.id);
  const userRecord = await findUserById(userId);
  if (!userRecord) {
    throw new AppError("Authenticated user not found", 404, "USER_NOT_FOUND");
  }

  const hasPassword = await resolveHasPassword(userId);
  const needPassword = !hasPassword;
  const accountLinked = hasPassword;

  let sessionRecord = await findSessionByToken(sessionResult.session.token);
  if (!sessionRecord) {
    sessionRecord = await createUserSession({ user_id: userId });
  } else {
    sessionRecord = await ensureSessionHasRefreshToken(sessionRecord);
  }

  const formattedUser = formatUserResponse(userRecord, hasPassword);
  const formattedSession = formatSessionResponse(sessionRecord);

  await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

  return {
    status: 200,
    message: needPassword
      ? "Login with Google successfully, password setup required"
      : "Login with Google successfully and linked to existing credentials account",
    data: {
      user: formattedUser,
      session: formattedSession,
      access_token: formattedSession.session_token,
      refresh_token: formattedSession.refresh_token,
      need_password: needPassword,
      account_linked: accountLinked,
    },
  };
}

/**
 * POST /auth/set-password — Allows Google users (`need_password: true`) to set a credentials password
 */
export async function setPasswordService(
  userId: number,
  newPassword: string,
): Promise<{
  user: SanitizedUserResponse;
  need_password: boolean;
}> {
  const existingUser = await findUserById(userId);
  if (!existingUser) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  const alreadyHasPassword = await resolveHasPassword(userId);
  if (alreadyHasPassword) {
    throw new AppError(
      "Password is already set for this account",
      400,
      "PASSWORD_ALREADY_SET",
    );
  }

  const hashedPassword = await hashPassword(newPassword);

  await upsertCredentialAccount(userId, hashedPassword);
  const updatedUser = await updateUserPassword(userId, hashedPassword);

  const formattedUser = formatUserResponse(updatedUser, true);
  await deleteCache(CACHE_KEYS.userById(userId));
  await setCache(CACHE_KEYS.userById(userId), formattedUser, CACHE_TTL.MEDIUM);

  return {
    user: formattedUser,
    need_password: false,
  };
}

/**
 * GET /auth/me — Get authenticated user (backed by Redis cache)
 */
export async function getCurrentUserService(
  userId: number,
): Promise<SanitizedUserResponse> {
  return getOrSetCache(
    CACHE_KEYS.userById(userId),
    CACHE_TTL.MEDIUM,
    async () => {
      const userRecord = await findUserById(userId);
      if (!userRecord) {
        throw new AppError("User not found", 404, "USER_NOT_FOUND");
      }
      const hasPassword = await resolveHasPassword(userId);
      return formatUserResponse(userRecord, hasPassword);
    },
  );
}

/**
 * POST /auth/refresh — Rotate session_token & refresh_token
 */
export async function refreshSessionService(
  refreshToken: string,
): Promise<AuthServiceResult> {
  const existingSession = await findSessionByRefreshToken(refreshToken);
  if (!existingSession) {
    throw new AppError("Invalid refresh token", 401, "INVALID_REFRESH_TOKEN");
  }

  if (existingSession.expires_at.getTime() <= Date.now()) {
    await deleteSessionByToken(existingSession.session_token);
    throw new AppError("Refresh token expired", 401, "SESSION_EXPIRED");
  }

  const userRecord = await findUserById(existingSession.user_id);
  if (!userRecord) {
    throw new AppError("User not found", 404, "USER_NOT_FOUND");
  }

  const rotatedSession = await rotateUserSession(existingSession.id);
  const hasPassword = await resolveHasPassword(userRecord.id);

  const formattedUser = formatUserResponse(userRecord, hasPassword);
  const formattedSession = formatSessionResponse(rotatedSession);

  return {
    status: 200,
    message: "Session refreshed successfully",
    data: {
      user: formattedUser,
      session: formattedSession,
      access_token: formattedSession.session_token,
      refresh_token: formattedSession.refresh_token,
      need_password: formattedUser.need_password,
    },
  };
}

/**
 * POST /auth/logout — Revoke current session in BetterAuth, Turso, and Redis
 */
export async function logoutService(
  headers: Headers,
  sessionToken?: string,
  userId?: number,
): Promise<{ response_headers?: Headers }> {
  let responseHeaders: Headers | undefined;

  try {
    const signOutResult = await auth.api.signOut({
      headers,
      returnHeaders: true,
    });
    responseHeaders = signOutResult.headers;
  } catch {
    // Ignore BetterAuth signOut error if session was created via custom bearer flow
  }

  if (sessionToken) {
    await deleteSessionByToken(sessionToken);
  }

  if (userId) {
    await deleteCache(CACHE_KEYS.userById(userId));
  }

  return { response_headers: responseHeaders };
}
