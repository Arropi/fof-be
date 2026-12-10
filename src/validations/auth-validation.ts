import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

const registerSchema = z
  .object({
    email: z
      .email({
        error: (iss) =>
          iss.input === undefined
            ? "Field email cannot be empty"
            : "Invalid email format",
      })
      .trim()
      .toLowerCase(),
    password: z
      .string({
        error: (iss) =>
          iss.input === undefined
            ? "Field password cannot be empty"
            : "Invalid input on password",
      })
      .min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().optional(),
    full_name: z
      .string()
      .trim()
      .min(1, "Field full_name cannot be empty")
      .max(120, "Field full_name is too long")
      .optional(),
    phone_number: z
      .string()
      .trim()
      .min(8, "Field phone_number must be at least 8 characters")
      .max(20, "Field phone_number is too long")
      .optional(),
  })
  .refine(
    (data) =>
      data.confirm_password === undefined ||
      data.password === data.confirm_password,
    {
      message: "Password and confirm_password do not match",
      path: ["confirm_password"],
    },
  );

const loginSchema = z.object({
  email: z
    .email({
      error: (iss) =>
        iss.input === undefined
          ? "Field email cannot be empty"
          : "Invalid email format",
    })
    .trim()
    .toLowerCase(),
  password: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field password cannot be empty"
          : "Invalid input on password",
    })
    .min(1, "Field password cannot be empty"),
});

const setPasswordSchema = z
  .object({
    new_password: z
      .string({
        error: (iss) =>
          iss.input === undefined
            ? "Field new_password cannot be empty"
            : "Invalid input on new_password",
      })
      .min(8, "Password must be at least 8 characters"),
    confirm_password: z.string().optional(),
  })
  .refine(
    (data) =>
      data.confirm_password === undefined ||
      data.new_password === data.confirm_password,
    {
      message: "Field new_password and confirm_password do not match",
      path: ["confirm_password"],
    },
  );

const refreshSessionSchema = z.object({
  refresh_token: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field refresh_token cannot be empty"
          : "Invalid input on refresh_token",
    })
    .min(1, "Field refresh_token cannot be empty"),
});

function validateBody(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (!req.body || typeof req.body !== "object") {
        throw new AppError("Bad Request: No data provided", 400, "NO_BODY");
      }
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new AppError(
            error.issues[0]?.message || "Validation error",
            400,
            "VALIDATION_ERROR",
          ),
        );
      } else {
        next(error);
      }
    }
  };
}

export const registerValidation = validateBody(registerSchema);
export const loginValidation = validateBody(loginSchema);
export const setPasswordValidation = validateBody(setPasswordSchema);
export const refreshSessionValidation = validateBody(refreshSessionSchema);