import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import type { HttpResponse } from "./http-types";

/** Injects the request's correlation id, set by `correlationIdMiddleware`. */
export const CorrelationId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined => {
    const header = context
      .switchToHttp()
      .getResponse<HttpResponse>()
      .getHeader("x-correlation-id");
    return typeof header === "string" ? header : undefined;
  },
);
