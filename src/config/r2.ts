import { S3Client } from "@aws-sdk/client-s3";
import {
  R2_ACCOUNT_ID,
  R2_ENDPOINT,
  R2_ID_ACCESS_KEY,
  R2_SECRET_ACCES_KEY,
} from "./env.js";

let r2Client: S3Client | null = null;

export function getR2Endpoint(): string | null {
  if (R2_ENDPOINT) {
    return R2_ENDPOINT.replace(/\/+$/, "");
  }
  if (R2_ACCOUNT_ID) {
    return `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  }
  return null;
}

export function getR2Client(): S3Client | null {
  const endpoint = getR2Endpoint();
  if (!endpoint || !R2_ID_ACCESS_KEY || !R2_SECRET_ACCES_KEY) {
    return null;
  }

  if (!r2Client) {
    r2Client = new S3Client({
      region: "auto",
      endpoint,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId: R2_ID_ACCESS_KEY,
        secretAccessKey: R2_SECRET_ACCES_KEY,
      },
    });
  }

  return r2Client;
}
