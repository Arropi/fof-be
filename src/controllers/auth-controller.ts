import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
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
} from "../services/auth-service.js";
import { formatSessionResponse } from "../utils/response.js";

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
  try {
    const redirectUrl =
      typeof req.query.redirect_url === "string"
        ? req.query.redirect_url
        : undefined;

    const result = await googleOAuthCompleteService(
      fromNodeHeaders(req.headers),
    );

    if (redirectUrl) {
      const target = new URL(redirectUrl);
      target.searchParams.set("need_password", String(result.data.need_password));
      target.searchParams.set(
        "account_linked",
        String(Boolean(result.data.account_linked)),
      );
      target.searchParams.set("access_token", result.data.access_token);
      if (result.data.refresh_token) {
        target.searchParams.set("refresh_token", result.data.refresh_token);
      }
      res.redirect(target.toString());
      return;
    }

    res.status(result.status).json({
      message: result.message,
      ...result.data,
    });
  } catch (error) {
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

    res.status(200).json({
      message: "Logout successfully",
    });
  } catch (error) {
    next(error);
  }
}
