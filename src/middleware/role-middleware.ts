import type { NextFunction, Response } from "express";
import type { UserRole } from "../db/schema.js";
import { AppError } from "../utils/app-error.js";
import type { AuthenticatedRequest } from "./auth-middleware.js";

export function requireRole(...allowedRoles: UserRole[]) {
  return (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): void => {
    try {
      const role = req.auth_user?.role;
      if (!role || !allowedRoles.includes(role)) {
        throw new AppError(
          "Forbidden, you do not have access",
          403,
          "FORBIDDEN",
        );
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export default requireRole("admin");
