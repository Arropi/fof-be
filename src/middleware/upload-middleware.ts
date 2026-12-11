import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import {
  ALLOWED_PAYMENT_PROOF_MIME_TYPES,
  PAYMENT_PROOF_MAX_BYTES,
} from "../services/storage-service.js";
import { AppError } from "../utils/app-error.js";

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: PAYMENT_PROOF_MAX_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          "Invalid payment proof file type. Allowed formats: JPEG, PNG, WEBP, PDF",
          400,
          "INVALID_FILE_TYPE",
        ),
      );
      return;
    }
    cb(null, true);
  },
}).fields([
  { name: "proof", maxCount: 1 },
  { name: "evidence", maxCount: 1 },
  { name: "file", maxCount: 1 },
]);

export interface UploadPaymentProofRequest extends Request {
  uploaded_file?: Express.Multer.File;
}

export function paymentProofUploadMiddleware(
  req: UploadPaymentProofRequest,
  res: Response,
  next: NextFunction,
): void {
  uploader(req, res, (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          next(
            new AppError(
              "Payment proof file size must not exceed 2MB",
              400,
              "FILE_TOO_LARGE",
            ),
          );
          return;
        }
        next(new AppError(err.message, 400, "UPLOAD_ERROR"));
        return;
      }
      next(err);
      return;
    }

    const filesMap = req.files as
      | Record<string, Express.Multer.File[]>
      | undefined;
    const uploadedFile =
      filesMap?.proof?.[0] ?? filesMap?.evidence?.[0] ?? filesMap?.file?.[0];

    if (!uploadedFile) {
      next(
        new AppError(
          "Payment proof file is required (multipart field: proof, evidence, or file)",
          400,
          "FILE_REQUIRED",
        ),
      );
      return;
    }

    if (uploadedFile.size > PAYMENT_PROOF_MAX_BYTES) {
      next(
        new AppError(
          "Payment proof file size must not exceed 2MB",
          400,
          "FILE_TOO_LARGE",
        ),
      );
      return;
    }

    req.uploaded_file = uploadedFile;
    next();
  });
}
