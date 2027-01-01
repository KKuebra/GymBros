import type { ValidationError } from "class-validator";
import type { FieldError } from "@gymbro/shared";
import { ValidationFailedError } from "./domain-error";

/** Codes for class-validator constraints that carry no explicit code message. */
const CODE_BY_CONSTRAINT: Readonly<Record<string, string>> = {
  isNotEmpty: "REQUIRED",
  isDefined: "REQUIRED",
  isBoolean: "REQUIRED",
  maxLength: "TOO_LONG",
  minLength: "TOO_SHORT",
  isUuid: "INVALID_FORMAT",
  matches: "INVALID_FORMAT",
  whitelistValidation: "UNKNOWN_FIELD",
};
const FALLBACK_CODE = "INVALID_VALUE";
const EXPLICIT_CODE = /^[A-Z][A-Z_]+$/;

function codeOf(constraint: string, message: string): string {
  return EXPLICIT_CODE.test(message)
    ? message
    : (CODE_BY_CONSTRAINT[constraint] ?? FALLBACK_CODE);
}

function flatten(error: ValidationError, parentPath: string): FieldError[] {
  const field = parentPath
    ? /^\d+$/.test(error.property)
      ? `${parentPath}[${error.property}]`
      : `${parentPath}.${error.property}`
    : error.property;
  const own = Object.entries(error.constraints ?? {}).map(
    ([constraint, message]) => ({ field, code: codeOf(constraint, message) }),
  );
  const nested = (error.children ?? []).flatMap((child) =>
    flatten(child, field),
  );
  return [...own, ...nested];
}

/**
 * `exceptionFactory` of the global ValidationPipe: DTO decorators give a
 * constraint message that is already a code (e.g. `TOO_SHORT`) or fall back to
 * a code derived from the constraint name.
 */
export function toValidationFailedError(
  errors: readonly ValidationError[],
): ValidationFailedError {
  return new ValidationFailedError(errors.flatMap((e) => flatten(e, "")));
}
