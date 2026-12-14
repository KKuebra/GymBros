// Error contract of every feature: RFC 9457 problem details with stable codes.
// Source: docs/features/account/design.md "API contract" > "Problem details".

/** Prefix of every problem `type` URL (account design "Problem details", spec GB-003 A5). */
export const PROBLEM_TYPE_BASE_URL = "https://gymbros.app/problems/";

/** Request and response header that carries the correlation id (architecture §6). */
export const CORRELATION_ID_HEADER = "x-correlation-id";

/** Top-level problem codes; one `CODE_INVALID` covers wrong, expired and dead codes (account design "Codes"). */
export const PROBLEM_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "NOT_FOUND",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "CODE_INVALID",
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_VERIFIED",
  "REFRESH_TOKEN_INVALID",
  "PROFILE_EXISTS",
  "PROFILE_NOT_FOUND",
] as const;

/** One of `PROBLEM_CODES` (account design "Problem details"). */
export type ProblemCode = (typeof PROBLEM_CODES)[number];

/** Field-level codes inside `errors[]`; `UNKNOWN_FIELD` added by spec GB-003 A4 (M1 designs, "API contract"). */
export const FIELD_ERROR_CODES = [
  "REQUIRED",
  "INVALID_VALUE",
  "INVALID_FORMAT",
  "UNKNOWN_FIELD",
  "INVALID_EMAIL",
  "TOO_SHORT",
  "TOO_LONG",
  "TOO_COMMON",
  "INVALID_DATE",
  "UNDERAGE",
  "TERMS_NOT_ACCEPTED",
  "TERMS_VERSION_OUTDATED",
  "WRONG_PASSWORD",
  "UNKNOWN_GYM",
  "AT_LEAST_ONE_REQUIRED",
  "DUPLICATE_CATEGORY",
  "INVALID_CHARACTERS",
  "UNSUPPORTED_FORMAT",
  "TOO_LARGE",
] as const;

/** One of `FIELD_ERROR_CODES` (M1 designs, "API contract"). */
export type FieldErrorCode = (typeof FIELD_ERROR_CODES)[number];

/** One rejected request field (account design "Problem details"). */
export interface FieldError {
  field: string;
  code: FieldErrorCode;
}

/** Body of every `application/problem+json` error response (account design "Problem details"). */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance: string;
  code: ProblemCode;
  errors?: FieldError[];
  correlationId: string;
}
