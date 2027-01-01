import { Catch, HttpException, Logger } from "@nestjs/common";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import type { HttpRequest, HttpResponse } from "../http/http-types";
import type { ProblemDetails } from "@gymbro/shared";
import { DomainError } from "./domain-error";

const PROBLEM_TYPE_BASE = "https://gymbros.app/problems/";
const PROBLEM_CONTENT_TYPE = "application/problem+json";

const TITLE_BY_STATUS: Readonly<Record<number, string>> = {
  400: "Invalid request",
  401: "Authentication required",
  403: "Forbidden",
  404: "Not found",
  409: "Conflict",
  413: "Payload too large",
  429: "Too many requests",
};
const CODE_BY_STATUS: Readonly<Record<number, string>> = {
  400: "VALIDATION_ERROR",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  413: "PAYLOAD_TOO_LARGE",
  429: "RATE_LIMITED",
};

interface Resolved {
  readonly status: number;
  readonly code: string;
  readonly errors: ProblemDetails["errors"];
  readonly detail: string | undefined;
}

function resolve(exception: unknown): Resolved {
  if (exception instanceof DomainError) {
    return {
      status: exception.status,
      code: exception.code,
      errors:
        exception.fieldErrors.length > 0 ? exception.fieldErrors : undefined,
      detail: exception.message,
    };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    return {
      status,
      code: CODE_BY_STATUS[status] ?? "HTTP_ERROR",
      errors: undefined,
      detail: undefined,
    };
  }
  return {
    status: 500,
    code: "INTERNAL_ERROR",
    errors: undefined,
    detail: undefined,
  };
}

function toKebab(code: string): string {
  return code.toLowerCase().replaceAll("_", "-");
}

/** Maps every error to an RFC 9457 problem response; 500s expose no detail. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<HttpRequest>();
    const response = http.getResponse<HttpResponse>();
    const resolved = resolve(exception);
    const header = response.getHeader("x-correlation-id");
    const correlationId = typeof header === "string" ? header : "";

    if (resolved.status >= 500) {
      // Stack only, no request data: bodies may contain secrets or message text.
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(
        `unhandled_error correlationId=${correlationId}`,
        stack,
      );
    }

    const problem: ProblemDetails = {
      type: `${PROBLEM_TYPE_BASE}${toKebab(resolved.code)}`,
      title: TITLE_BY_STATUS[resolved.status] ?? "Error",
      status: resolved.status,
      ...(resolved.detail && resolved.status < 500
        ? { detail: resolved.detail }
        : {}),
      instance: request.path,
      code: resolved.code,
      ...(resolved.errors ? { errors: resolved.errors } : {}),
      correlationId,
    };
    response.status(resolved.status).type(PROBLEM_CONTENT_TYPE).json(problem);
  }
}
