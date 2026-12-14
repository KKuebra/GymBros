import { ValidationFailedError } from "../../../common/problem/domain-error";

export interface Cursor {
  readonly timestamp: Date;
  readonly id: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Opaque keyset cursor: base64url of `{t, id}`. */
export function encodeCursor(cursor: Cursor): string {
  const payload = JSON.stringify({
    t: cursor.timestamp.toISOString(),
    id: cursor.id,
  });
  return Buffer.from(payload).toString("base64url");
}

function parsePayload(value: string): { t: unknown; id: unknown } | undefined {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    );
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "t" in parsed &&
      "id" in parsed
    ) {
      return { t: parsed.t, id: parsed.id };
    }
  } catch {
    // Falls through: a malformed cursor is a client error, reported below.
  }
  return undefined;
}

/** Decodes a cursor; a malformed one is `400 VALIDATION_ERROR` on `field`. */
export function decodeCursor(value: string, field: string): Cursor {
  const payload = parsePayload(value);
  const timestamp =
    typeof payload?.t === "string" ? new Date(payload.t) : undefined;
  if (
    !payload ||
    !timestamp ||
    Number.isNaN(timestamp.getTime()) ||
    typeof payload.id !== "string" ||
    !UUID.test(payload.id)
  ) {
    throw new ValidationFailedError([{ field, code: "INVALID_VALUE" }]);
  }
  return { timestamp, id: payload.id };
}
