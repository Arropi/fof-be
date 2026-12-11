import crypto from "node:crypto";

/**
 * 32-character unambiguous uppercase alphabet (excludes 0, O, 1, I to avoid visual confusion).
 * Because 32 divides 256 evenly, `byte & 31` has zero modulo bias.
 * Entropy: 32^8 = 1,099,511,627,776 (~1.1 trillion) possible codes (40 bits).
 */
const REDEEM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let segment = "";
  for (let i = 0; i < length; i++) {
    segment += REDEEM_ALPHABET[bytes[i] & 31];
  }
  return segment;
}

/**
 * Generates a cryptographically secure redeem code in format: `ISIP-XXXX-XXXX`
 */
export function generateRedeemCode(): string {
  return `ISIP-${randomSegment(4)}-${randomSegment(4)}`;
}

export function normalizeRedeemCode(code: string): string {
  return code.trim().toUpperCase();
}
