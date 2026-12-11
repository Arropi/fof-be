import crypto from "node:crypto";
import path from "node:path";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { R2_BUCKET_NAME, R2_PUBLIC_URL } from "../config/env.js";
import { getR2Client, getR2Endpoint } from "../config/r2.js";
import { AppError } from "../utils/app-error.js";

export const PAYMENT_PROOF_MAX_BYTES = 2 * 1024 * 1024; // 2MB

export const ALLOWED_PAYMENT_PROOF_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export interface UploadPaymentProofInput {
  order_id: number;
  buffer: Buffer;
  content_type: string;
  original_name: string;
}

export interface UploadPaymentProofResult {
  key: string;
  url: string;
  size_bytes: number;
  content_type: string;
}

export async function uploadPaymentProofToR2(
  input: UploadPaymentProofInput,
): Promise<UploadPaymentProofResult> {
  if (input.buffer.byteLength > PAYMENT_PROOF_MAX_BYTES) {
    throw new AppError(
      "Payment proof file size must not exceed 2MB",
      400,
      "FILE_TOO_LARGE",
    );
  }

  if (!ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(input.content_type)) {
    throw new AppError(
      "Invalid payment proof file type. Allowed formats: JPEG, PNG, WEBP, PDF",
      400,
      "INVALID_FILE_TYPE",
    );
  }

  const client = getR2Client();
  const endpoint = getR2Endpoint();
  console.log(client, endpoint, R2_BUCKET_NAME)
  if (!client || !endpoint || !R2_BUCKET_NAME) {
    throw new AppError(
      "Cloudflare R2 storage is not fully configured. Ensure R2_ACCOUNT_ID (or R2_ENDPOINT), R2_BUCKET_NAME, R2_ID_ACCESS_KEY, and R2_SECRET_ACCES_KEY are set in .env",
      500,
      "R2_CONFIG_MISSING",
    );
  }

  const rawExt = path.extname(input.original_name).toLowerCase();
  const ext = rawExt || MIME_TO_EXT[input.content_type] || "";
  const uniqueId = crypto.randomUUID().split("-")[0];
  const key = `payment-proofs/order-${input.order_id}-${Date.now()}-${uniqueId}${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: input.buffer,
      ContentType: input.content_type,
      ContentLength: input.buffer.byteLength,
    }),
  );

  const url = R2_PUBLIC_URL
    ? `${R2_PUBLIC_URL.replace(/\/+$/, "")}/${key}`
    : `${endpoint}/${R2_BUCKET_NAME}/${key}`;

  return {
    key,
    url,
    size_bytes: input.buffer.byteLength,
    content_type: input.content_type,
  };
}
