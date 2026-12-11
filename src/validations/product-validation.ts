import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { AppError } from "../utils/app-error.js";

const sizingItemSchema = z.object({
  size: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field size cannot be empty"
          : "Invalid input on size",
    })
    .trim()
    .min(1, "Field size cannot be empty"),
  additional_price: z
    .number({
      error: () => "Field additional_price must be a number",
    })
    .min(0, "Field additional_price cannot be negative")
    .nullable()
    .optional(),
});

const urlStringSchema = z
  .url("Must be a valid URL")
  .trim();

const createProductSchema = z.object({
  name: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field name cannot be empty"
          : "Invalid input on name",
    })
    .trim()
    .min(1, "Field name cannot be empty")
    .max(200, "Field name is too long"),
  description: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field description cannot be empty"
          : "Invalid input on description",
    })
    .trim()
    .min(1, "Field description cannot be empty"),
  price: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field price cannot be empty"
          : "Field price must be a number",
    })
    .min(0, "Field price cannot be negative"),
  shirts: z
    .boolean({
      error: () => "Field shirts must be a boolean",
    })
    .default(false),
  long_sleeve: z
    .boolean({
      error: () => "Field long_sleeve must be a boolean",
    })
    .default(false),
  thumbnail_url: urlStringSchema,
  image_url: z
    .array(urlStringSchema, {
      error: (iss) =>
        iss.input === undefined
          ? "Field image_url cannot be empty"
          : "Field image_url must be an array of valid URLs",
    })
    .min(1, "Field image_url must contain at least 1 URL"),
  sizings: z.array(sizingItemSchema).optional(),
});

const putProductSchema = z.object({
  name: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field name cannot be empty"
          : "Invalid input on name",
    })
    .trim()
    .min(1, "Field name cannot be empty")
    .max(200, "Field name is too long"),
  description: z
    .string({
      error: (iss) =>
        iss.input === undefined
          ? "Field description cannot be empty"
          : "Invalid input on description",
    })
    .trim()
    .min(1, "Field description cannot be empty"),
  price: z
    .number({
      error: (iss) =>
        iss.input === undefined
          ? "Field price cannot be empty"
          : "Field price must be a number",
    })
    .min(0, "Field price cannot be negative"),
  shirts: z.boolean({
    error: (iss) =>
      iss.input === undefined
        ? "Field shirts cannot be empty"
        : "Field shirts must be a boolean",
  }),
  long_sleeve: z.boolean({
    error: (iss) =>
      iss.input === undefined
        ? "Field long_sleeve cannot be empty"
        : "Field long_sleeve must be a boolean",
  }),
  thumbnail_url: urlStringSchema,
  image_url: z
    .array(urlStringSchema, {
      error: (iss) =>
        iss.input === undefined
          ? "Field image_url cannot be empty"
          : "Field image_url must be an array of valid URLs",
    })
    .min(1, "Field image_url must contain at least 1 URL"),
  sizings: z.array(sizingItemSchema).optional(),
});

const patchProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Field name cannot be empty")
      .max(200, "Field name is too long")
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, "Field description cannot be empty")
      .optional(),
    price: z
      .number({ error: () => "Field price must be a number" })
      .min(0, "Field price cannot be negative")
      .optional(),
    shirts: z
      .boolean({ error: () => "Field shirts must be a boolean" })
      .optional(),
    long_sleeve: z
      .boolean({ error: () => "Field long_sleeve must be a boolean" })
      .optional(),
    thumbnail_url: urlStringSchema.optional(),
    image_url: z
      .array(urlStringSchema, {
        error: () => "Field image_url must be an array of valid URLs",
      })
      .min(1, "Field image_url must contain at least 1 URL")
      .optional(),
    sizings: z.array(sizingItemSchema).optional(),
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

export function productIdParamValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    next(new AppError("Invalid product id", 400, "INVALID_PRODUCT_ID"));
    return;
  }
  next();
}

export const createProductValidation = validateBody(createProductSchema);
export const putProductValidation = validateBody(putProductSchema);
export const patchProductValidation = validateBody(patchProductSchema);
