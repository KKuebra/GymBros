import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_TTL_MS = 15 * 60 * 1000;
export const MAX_FAILED_ATTEMPTS = 5;
const CODE_DIGITS = 6;
const CODE_UPPER_BOUND = 10 ** CODE_DIGITS;

/** Six random digits, zero-padded. */
export function generateCode(): string {
  return String(randomInt(CODE_UPPER_BOUND)).padStart(CODE_DIGITS, "0");
}

/** Codes are stored as HMAC-SHA256 with a server secret, never in clear text. */
export function hashCode(code: string, secret: string): string {
  return createHmac("sha256", secret).update(code).digest("hex");
}

export function codeMatches(
  code: string,
  storedHash: string,
  secret: string,
): boolean {
  const actual = Buffer.from(hashCode(code, secret));
  const expected = Buffer.from(storedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
