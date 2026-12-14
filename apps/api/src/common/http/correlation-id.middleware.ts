import { randomUUID } from "node:crypto";
import type { HttpRequest, HttpResponse, NextHandler } from "./http-types";

const CORRELATION_HEADER = "x-correlation-id";

/** Gives every request a correlation id (echoed in the response and in problems). */
export function correlationIdMiddleware(
  request: HttpRequest,
  response: HttpResponse,
  next: NextHandler,
): void {
  const incoming = request.header(CORRELATION_HEADER);
  const valid = incoming !== undefined && /^[\w-]{8,64}$/.test(incoming);
  response.setHeader(CORRELATION_HEADER, valid ? incoming : randomUUID());
  next();
}
