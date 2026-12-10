import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

interface ExtendedError extends Error {
  statusCode?: number;
  status?: number;
  code?: string | number;
  errorCode?: string;
  body?: {
    message?: string;
    code?: string;
  };
}

export function errorMiddleware(
  err: ExtendedError,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.body?.message || err.message || "Internal server error";
    let errorCode = err.errorCode || err.body?.code;

    if (err instanceof AppError) {
      statusCode = err.statusCode;
      message = err.message;
      errorCode = err.errorCode;
    } else if (err instanceof ZodError) {
      statusCode = 400;
      message = err.issues[0]?.message || "Validation error";
      errorCode = "VALIDATION_ERROR";
    } else if (
      err.code === "SQLITE_CONSTRAINT_UNIQUE" ||
      message.includes("UNIQUE constraint failed")
    ) {
      statusCode = 409;
      message = "Duplicate field value entered";
      errorCode = "DUPLICATE_ENTRY";
    } else if (
      err.code === "SQLITE_CONSTRAINT_FOREIGNKEY" ||
      message.includes("FOREIGN KEY constraint failed")
    ) {
      statusCode = 400;
      message = "Invalid reference ID provided";
      errorCode = "INVALID_REFERENCE";
    }

    if (statusCode >= 500) {
      console.error("[ErrorMiddleware]", err);
    }

    const payload: Record<string, unknown> = {
      message,
    };

    if (errorCode) {
      payload.error_code = errorCode;
    }

    res.status(statusCode).json(payload);
  } catch (error) {
    next(error);
  }
}
