import { argon2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// Argon2id with the OWASP minimum (m = 19 MiB, t = 2, p = 1), ADR 2026-12-09.
const MEMORY_KIB = 19_456;
const PASSES = 2;
const PARALLELISM = 1;
const TAG_LENGTH = 32;
const SALT_LENGTH = 16;
const ARGON2_VERSION = 19;

const argon2Async = promisify(argon2);

interface HashParameters {
  readonly salt: Buffer;
  readonly memory: number;
  readonly passes: number;
  readonly parallelism: number;
}

async function derive(
  password: string,
  params: HashParameters,
): Promise<Buffer> {
  return argon2Async("argon2id", {
    message: password,
    nonce: params.salt,
    memory: params.memory,
    passes: params.passes,
    parallelism: params.parallelism,
    tagLength: TAG_LENGTH,
  });
}

function encodeB64(buffer: Buffer): string {
  return buffer.toString("base64").replaceAll("=", "");
}

/** Hashes a password into a PHC string (`$argon2id$v=19$m=..,t=..,p=..$salt$hash`). */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const params = {
    salt,
    memory: MEMORY_KIB,
    passes: PASSES,
    parallelism: PARALLELISM,
  };
  const hash = await derive(password, params);
  return `$argon2id$v=${ARGON2_VERSION}$m=${MEMORY_KIB},t=${PASSES},p=${PARALLELISM}$${encodeB64(salt)}$${encodeB64(hash)}`;
}

const PHC_PATTERN =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

/** Constant-time check of a password against a PHC string; `false` for malformed hashes. */
export async function verifyPassword(
  password: string,
  phcHash: string,
): Promise<boolean> {
  const match = PHC_PATTERN.exec(phcHash);
  if (!match) return false;
  const [, memory, passes, parallelism, salt, expected] = match;
  const expectedBytes = Buffer.from(expected ?? "", "base64");
  const actual = await derive(password, {
    salt: Buffer.from(salt ?? "", "base64"),
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  });
  return (
    actual.length === expectedBytes.length &&
    timingSafeEqual(actual, expectedBytes)
  );
}
