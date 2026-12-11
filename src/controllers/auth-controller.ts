import type { CookieOptions, NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { NODE_ENV } from "../config/env.js";
import type { AuthenticatedRequest } from "../middleware/auth-middleware.js";
import {
  getCurrentUserService,
  getSetCookieHeaders,
  googleOAuthCompleteService,
  googleOAuthInitiateService,
  loginService,
  logoutService,
  refreshSessionService,
  registerService,
  setPasswordService,
  validateRedirectUrl,
} from "../services/auth-service.js";
import { formatSessionResponse } from "../utils/response.js";

const AUTH_COOKIE_BASE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: NODE_ENV === "production",
  path: "/",
};

function resolveCookieExpiry(expiresAt?: string): Date {
  if (expiresAt) {
    const parsed = new Date(expiresAt);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

function setAuthCookies(
  res: Response,
  payload: {
    access_token: string;
    refresh_token: string | null;
    expires_at?: string;
  },
): void {
  const expires = resolveCookieExpiry(payload.expires_at);
  res.cookie("access_token", payload.access_token, {
    ...AUTH_COOKIE_BASE_OPTIONS,
    expires,
  });
  if (payload.refresh_token) {
    res.cookie("refresh_token", payload.refresh_token, {
      ...AUTH_COOKIE_BASE_OPTIONS,
      expires,
    });
  }
}

function clearAuthCookies(res: Response): void {
  res.clearCookie("access_token", AUTH_COOKIE_BASE_OPTIONS);
  res.clearCookie("refresh_token", AUTH_COOKIE_BASE_OPTIONS);
}

function forwardCookies(res: Response, headers?: Headers): void {
  const cookies = getSetCookieHeaders(headers);
  for (const cookie of cookies) {
    res.append("Set-Cookie", cookie);
  }
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password, full_name, phone_number } = req.body;
    const result = await registerService(
      { email, password, full_name, phone_number },
      fromNodeHeaders(req.headers),
    );

    forwardCookies(res, result.response_headers);
    setAuthCookies(res, {
      access_token: result.data.access_token,
      refresh_token: result.data.refresh_token,
      expires_at: result.data.session.expires_at,
    });

    res.status(result.status).json({
      message: result.message,
      ...result.data,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password } = req.body;
    const result = await loginService(
      { email, password },
      fromNodeHeaders(req.headers),
    );

    forwardCookies(res, result.response_headers);
    setAuthCookies(res, {
      access_token: result.data.access_token,
      refresh_token: result.data.refresh_token,
      expires_at: result.data.session.expires_at,
    });

    res.status(result.status).json({
      message: result.message,
      ...result.data,
    });
  } catch (error) {
    next(error);
  }
}

export async function googleOAuthRedirect(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const redirectUrl =
      typeof req.query.redirect_url === "string"
        ? req.query.redirect_url
        : undefined;
    const mode =
      typeof req.query.mode === "string" ? req.query.mode : "json";

    const result = await googleOAuthInitiateService(
      fromNodeHeaders(req.headers),
      redirectUrl,
    );

    forwardCookies(res, result.response_headers);

    if (mode === "redirect") {
      res.redirect(result.auth_url);
      return;
    }

    res.status(200).json({
      message: "Google OAuth URL generated successfully",
      auth_url: result.auth_url,
    });
  } catch (error) {
    next(error);
  }
}

export async function googleOAuthComplete(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const rawRedirectUrl =
    typeof req.query.redirect_url === "string"
      ? req.query.redirect_url
      : undefined;

  let safeRedirectUrl: string | undefined;
  try {
    safeRedirectUrl = validateRedirectUrl(rawRedirectUrl);
  } catch (error) {
    next(error);
    return;
  }

  try {
    const result = await googleOAuthCompleteService(
      fromNodeHeaders(req.headers),
    );

    setAuthCookies(res, {
      access_token: result.data.access_token,
      refresh_token: result.data.refresh_token,
      expires_at: result.data.session.expires_at,
    });

    if (safeRedirectUrl) {
      const target = new URL(safeRedirectUrl);
      if (result.data.user.role === "admin" && target.pathname === "/akun") {
        target.pathname = "/admin";
      }
      if (result.data.need_password) {
        target.searchParams.set("need_password", "true");
      }
      res.redirect(target.toString());
      return;
    }

    res.status(result.status).json({
      message: result.message,
      ...result.data,
    });
  } catch (error) {
    if (safeRedirectUrl) {
      const fallback = new URL("/login", new URL(safeRedirectUrl).origin);
      fallback.searchParams.set("error", "oauth_failed");
      res.redirect(fallback.toString());
      return;
    }
    next(error);
  }
}

export async function setPassword(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.auth_user!.id;
    const { new_password } = req.body;
    const result = await setPasswordService(userId, new_password);

    res.status(200).json({
      message: "Password set successfully",
      user: result.user,
      need_password: result.need_password,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await getCurrentUserService(req.auth_user!.id);
    const session = req.auth_session
      ? formatSessionResponse(req.auth_session)
      : null;

    res.status(200).json({
      message: "Authenticated user retrieved successfully",
      user,
      session,
      need_password: user.need_password,
    });
  } catch (error) {
    next(error);
  }
}

export async function refreshSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { refresh_token } = req.body;
    const result = await refreshSessionService(refresh_token);

    setAuthCookies(res, {
      access_token: result.data.access_token,
      refresh_token: result.data.refresh_token,
      expires_at: result.data.session.expires_at,
    });

    res.status(result.status).json({
      message: result.message,
      ...result.data,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await logoutService(
      fromNodeHeaders(req.headers),
      req.auth_session?.session_token,
      req.auth_user?.id,
    );

    forwardCookies(res, result.response_headers);
    clearAuthCookies(res);

    res.status(200).json({
      message: "Logout successfully",
    });
  } catch (error) {
    next(error);
  }
}
