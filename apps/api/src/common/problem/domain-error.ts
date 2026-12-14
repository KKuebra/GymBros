import type { FieldError } from "@gymbro/shared";

/**
 * Base of every error that services throw on purpose. The exception filter
 * turns it into an RFC 9457 problem response with the stable `code`.
 */
export class DomainError extends Error {
  /** Per-field details; only validation errors carry any. */
  readonly fieldErrors: readonly FieldError[] = [];

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(code = "NOT_FOUND", message = "Resource not found.") {
    super(404, code, message);
  }
}

export class UnauthenticatedError extends DomainError {
  constructor(code = "UNAUTHENTICATED", message = "Authentication required.") {
    super(401, code, message);
  }
}

export class ForbiddenError extends DomainError {
  constructor(code: string, message: string) {
    super(403, code, message);
  }
}

export class ConflictError extends DomainError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

export class BadRequestError extends DomainError {
  constructor(code: string, message: string) {
    super(400, code, message);
  }
}

/** 400 VALIDATION_ERROR with one entry per invalid field. */
export class ValidationFailedError extends DomainError {
  override readonly fieldErrors: readonly FieldError[];

  constructor(fieldErrors: readonly FieldError[]) {
    super(400, "VALIDATION_ERROR", "The request is invalid.");
    this.fieldErrors = fieldErrors;
  }
}
