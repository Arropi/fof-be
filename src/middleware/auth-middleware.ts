import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";
import {
  findAccountByUserAndProvider,
  findUserById,
} from "../repositories/user-repository.js";
import { findSessionByToken } from "../repositories/session-repository.js";
import { AppError } from "../utils/app-error.js";
import {
  formatUserResponse,
  type SanitizedUserResponse,
} from "../utils/response.js";
import type { UserSessionRecord } from "../db/schema.js";

export interface AuthenticatedRequest extends Request {
  auth_user?: SanitizedUserResponse;
  auth_session?: UserSessionRecord;
}

function extractBearerToken(req: Request): string | null {
  const authorization = req.headers.authorization;
  if (!authorization) return null;
  const [scheme, token] = authorization.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
}

function extractAccessTokenCookie(req: Request): string | null {
  const cookieToken = req.cookies?.access_token;
  if (typeof cookieToken !== "string") return null;
  const trimmed = cookieToken.trim();
  return trimmed || null;
}

export default async function authMiddleware(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    let userId: number | null = null;
    let sessionRecord: UserSessionRecord | null = null;

    // 1. Validate via BetterAuth (supports signed cookies & BetterAuth bearer plugin)
    const betterAuthSession = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (betterAuthSession?.session && betterAuthSession?.user) {
      userId = Number(betterAuthSession.user.id);
      sessionRecord = await findSessionByToken(betterAuthSession.session.token);
    }

    // 2. Fallback to direct Bearer or httpOnly access_token cookie lookup in Turso user_session
    if (!userId || !sessionRecord) {
      const sessionToken =
        extractBearerToken(req) ?? extractAccessTokenCookie(req);
      if (sessionToken) {
        const dbSession = await findSessionByToken(sessionToken);
        if (dbSession && dbSession.expires_at.getTime() > Date.now()) {
          userId = dbSession.user_id;
          sessionRecord = dbSession;
        }
      }
    }

    if (!userId || !sessionRecord) {
      const hasAuthHeaderOrCookie = Boolean(
        req.headers.authorization || req.headers.cookie,
      );
      if (!hasAuthHeaderOrCookie) {
        throw new AppError("Token needed", 401, "TOKEN_REQUIRED");
      }
      throw new AppError("Authorize failed", 401, "UNAUTHORIZED");
    }

    if (sessionRecord.expires_at.getTime() <= Date.now()) {
      throw new AppError("Session expired", 401, "SESSION_EXPIRED");
    }

    const userRecord = await findUserById(userId);
    if (!userRecord) {
      throw new AppError("Authorize failed", 401, "USER_NOT_FOUND");
    }

    const credentialAccount = await findAccountByUserAndProvider(
      userRecord.id,
      "credential",
    );
    const hasPassword = Boolean(
      userRecord.password || credentialAccount?.password,
    );

    req.auth_user = formatUserResponse(userRecord, hasPassword);
    req.auth_session = sessionRecord;
    next();
  } catch (error) {
    next(error);
  }
}
