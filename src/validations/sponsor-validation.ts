import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

const sponsorPayloadSchema = z.object({
  name: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field name cannot be empty"
          : "Invalid input on name",
    })
    .trim()
    .min(1, "Field name cannot be empty")
    .max(150, "Field name is too long"),
  url_image: z
    .url("Field url_image must be a valid URL")
    .trim()
    .nullable()
    .optional(),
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

export function sponsorIdParamValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    next(new AppError("Invalid sponsor id", 400, "INVALID_SPONSOR_ID"));
    return;
  }
  next();
}

export const createSponsorValidation = validateBody(sponsorPayloadSchema);
export const updateSponsorValidation = validateBody(sponsorPayloadSchema);
