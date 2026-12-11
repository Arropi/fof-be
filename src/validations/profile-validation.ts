import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

const updateProfileSchema = z
  .object({
    full_name: z
      .string({
        error: () => "Invalid input on full_name",
      })
      .trim()
      .min(1, "Field full_name cannot be empty")
      .max(120, "Field full_name is too long")
      .optional(),
    phone_number: z
      .string({
        error: () => "Invalid input on phone_number",
      })
      .trim()
      .min(8, "Field phone_number must be at least 8 characters")
      .max(20, "Field phone_number is too long")
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.full_name !== undefined || data.phone_number !== undefined,
    {
      message: "At least one of full_name or phone_number must be provided",
    },
  );

const setProfilePasswordSchema = z
  .object({
    current_password: z
      .string({
        error: () => "Invalid input on current_password",
      })
      .min(1, "Field current_password cannot be empty")
      .optional(),
    new_password: z
      .string({
        error: (iss) =>
          iss.input === undefined
            ? "Field new_password cannot be empty"
            : "Invalid input on new_password",
      })
      .min(8, "Field new_password must be at least 8 characters")
      .max(128, "Field new_password is too long"),
    confirm_password: z
      .string({
        error: () => "Invalid input on confirm_password",
      })
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.confirm_password === undefined ||
      data.new_password === data.confirm_password,
    {
      message: "Field new_password and confirm_password do not match",
      path: ["confirm_password"],
    },
  );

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

export const updateProfileValidation = validateBody(updateProfileSchema);
export const setProfilePasswordValidation = validateBody(
  setProfilePasswordSchema,
);
