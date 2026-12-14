import type { ProblemDetails, ProblemField } from "./contract";

/** Error for every non-2xx answer and for a network failure (status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: readonly ProblemField[];

  constructor(problem: ProblemDetails) {
    // The message carries the code only: never a body, token or user input.
    super(`API error ${problem.status} ${problem.code}`);
    this.name = "ApiError";
    this.status = problem.status;
    this.code = problem.code;
    this.fields = problem.errors ?? [];
  }

  hasFieldCode(field: string, code: string): boolean {
    return this.fields.some((f) => f.field === field && f.code === code);
  }
}

export const NETWORK_ERROR_CODE = "NETWORK_ERROR";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseFields(value: unknown): ProblemField[] {
  if (!Array.isArray(value)) return [];
  return (value as unknown[]).flatMap((item) =>
    isRecord(item) &&
    typeof item["field"] === "string" &&
    typeof item["code"] === "string"
      ? [{ field: item["field"], code: item["code"] }]
      : [],
  );
}

/** Builds an ApiError from a problem+json body; tolerates any other body. */
export function toApiError(status: number, body: unknown): ApiError {
  const code =
    isRecord(body) && typeof body["code"] === "string"
      ? body["code"]
      : "UNKNOWN";
  const errors = isRecord(body) ? parseFields(body["errors"]) : [];
  return new ApiError({ status, code, errors });
}
