import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { ORDER_STATUS_VALUES, type OrderStatus } from "../db/schema.js";
import { AppError } from "../utils/app-error.js";

const checkoutSchema = z
  .object({
    cart_ids: z
      .array(
        z
          .number({ error: () => "Each cart_id must be a positive integer" })
          .int("Each cart_id must be an integer")
          .positive("Each cart_id must be positive"),
      )
      .min(1, "Field cart_ids cannot be empty")
      .optional(),
    notes: z.string().trim().max(500, "Field notes is too long").optional(),
    item_notes: z
      .record(
        z.string(),
        z.string().trim().max(500, "Item note is too long"),
      )
      .optional(),
  })
  .optional();

const cancelOrderSchema = z
  .object({
    reason: z.string().trim().max(500, "Field reason is too long").optional(),
  })
  .optional();

const adminUpdateStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES, {
    error: (iss) =>
      iss.input === undefined
        ? "Field status cannot be empty"
        : `Invalid status. Allowed values: ${ORDER_STATUS_VALUES.join(", ")}`,
  }),
  reject_reason: z
    .string()
    .trim()
    .max(500, "Field reject_reason is too long")
    .optional(),
});

function validateBody(schema: z.ZodType, allowEmptyBody = false) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (!allowEmptyBody && (!req.body || typeof req.body !== "object")) {
        throw new AppError("Bad Request: No data provided", 400, "NO_BODY");
      }
      req.body = schema.parse(req.body ?? {}) ?? {};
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

export function orderIdParamValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    next(new AppError("Invalid order id", 400, "INVALID_ORDER_ID"));
    return;
  }
  next();
}

export function orderStatusQueryValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const rawStatus = req.query.status;
  if (rawStatus === undefined || rawStatus === "") {
    next();
    return;
  }

  if (
    typeof rawStatus !== "string" ||
    !ORDER_STATUS_VALUES.includes(rawStatus as OrderStatus)
  ) {
    next(
      new AppError(
        `Invalid status query filter. Allowed values: ${ORDER_STATUS_VALUES.join(", ")}`,
        400,
        "INVALID_STATUS_FILTER",
      ),
    );
    return;
  }

  next();
}

export function adminOrdersQueryValidation(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const { page, limit, status } = req.query;

  if (page !== undefined && page !== "") {
    const parsedPage = Number(page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      next(
        new AppError(
          "Query parameter page must be a positive integer",
          400,
          "INVALID_PAGINATION",
        ),
      );
      return;
    }
  }

  if (limit !== undefined && limit !== "") {
    const parsedLimit = Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      next(
        new AppError(
          "Query parameter limit must be an integer between 1 and 100",
          400,
          "INVALID_PAGINATION",
        ),
      );
      return;
    }
  }

  if (status !== undefined && status !== "") {
    if (
      typeof status !== "string" ||
      !ORDER_STATUS_VALUES.includes(status as OrderStatus)
    ) {
      next(
        new AppError(
          `Invalid status query filter. Allowed values: ${ORDER_STATUS_VALUES.join(", ")}`,
          400,
          "INVALID_STATUS_FILTER",
        ),
      );
      return;
    }
  }

  next();
}

export const checkoutValidation = validateBody(checkoutSchema, true);
export const cancelOrderValidation = validateBody(cancelOrderSchema, true);
export const adminUpdateOrderStatusValidation = validateBody(
  adminUpdateStatusSchema,
  false,
);
