import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

const createCartItemSchema = z.object({
  product_id: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field product_id cannot be empty"
          : "Field product_id must be an integer",
    })
    .int("Field product_id must be an integer")
    .positive("Field product_id must be positive"),
  long_sleeve: z
    .boolean({
      error: () => "Field long_sleeve must be a boolean",
    })
    .default(false),
  include_shirt: z
    .boolean({
      error: () => "Field include_shirt must be a boolean",
    })
    .default(false),
  jersey_size: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_size cannot be empty"
          : "Invalid input on jersey_size",
    })
    .trim()
    .min(1, "Field jersey_size cannot be empty")
    .max(20, "Field jersey_size is too long"),
  jersey_name: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_name cannot be empty"
          : "Invalid input on jersey_name",
    })
    .trim()
    .max(50, "Field jersey_name is too long"),
  jersey_number: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_number cannot be empty"
          : "Field jersey_number must be an integer",
    })
    .int("Field jersey_number must be an integer")
    .min(0, "Field jersey_number cannot be negative")
    .max(999, "Field jersey_number is too large"),
  quantity: z
    .number({
      error: () => "Field quantity must be an integer",
    })
    .int("Field quantity must be an integer")
    .min(1, "Field quantity must be at least 1")
    .default(1),
});

const putCartItemSchema = z.object({
  product_id: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field product_id cannot be empty"
          : "Field product_id must be an integer",
    })
    .int("Field product_id must be an integer")
    .positive("Field product_id must be positive"),
  long_sleeve: z.boolean({
    error: (iss) =>
      iss.input === undefined
        ? "Field long_sleeve cannot be empty"
        : "Field long_sleeve must be a boolean",
  }),
  include_shirt: z.boolean({
    error: (iss) =>
      iss.input === undefined
        ? "Field include_shirt cannot be empty"
        : "Field include_shirt must be a boolean",
  }),
  jersey_size: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_size cannot be empty"
          : "Invalid input on jersey_size",
    })
    .trim()
    .min(1, "Field jersey_size cannot be empty")
    .max(20, "Field jersey_size is too long"),
  jersey_name: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_name cannot be empty"
          : "Invalid input on jersey_name",
    })
    .trim()
    .max(50, "Field jersey_name is too long"),
  jersey_number: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field jersey_number cannot be empty"
          : "Field jersey_number must be an integer",
    })
    .int("Field jersey_number must be an integer")
    .min(0, "Field jersey_number cannot be negative")
    .max(999, "Field jersey_number is too large"),
  quantity: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field quantity cannot be empty"
          : "Field quantity must be an integer",
    })
    .int("Field quantity must be an integer")
    .min(1, "Field quantity must be at least 1"),
});

const patchCartItemSchema = z
  .object({
    product_id: z
      .number({ error: () => "Field product_id must be an integer" })
      .int("Field product_id must be an integer")
      .positive("Field product_id must be positive")
      .optional(),
    long_sleeve: z
      .boolean({ error: () => "Field long_sleeve must be a boolean" })
      .optional(),
    include_shirt: z
      .boolean({ error: () => "Field include_shirt must be a boolean" })
      .optional(),
    jersey_size: z
      .string()
      .trim()
      .min(1, "Field jersey_size cannot be empty")
      .max(20, "Field jersey_size is too long")
      .optional(),
    jersey_name: z
      .string()
      .trim()
      .max(50, "Field jersey_name is too long")
      .optional(),
    jersey_number: z
      .number({ error: () => "Field jersey_number must be an integer" })
      .int("Field jersey_number must be an integer")
      .min(0, "Field jersey_number cannot be negative")
      .max(999, "Field jersey_number is too large")
      .optional(),
    quantity: z
      .number({ error: () => "Field quantity must be an integer" })
      .int("Field quantity must be an integer")
      .min(1, "Field quantity must be at least 1")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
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

export function cartIdParamValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    next(new AppError("Invalid cart item id", 400, "INVALID_CART_ID"));
    return;
  }
  next();
}

export const createCartItemValidation = validateBody(createCartItemSchema);
export const putCartItemValidation = validateBody(putCartItemSchema);
export const patchCartItemValidation = validateBody(patchCartItemSchema);
