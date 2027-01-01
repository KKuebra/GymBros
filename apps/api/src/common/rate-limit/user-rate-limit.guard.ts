import { Inject, Injectable, Logger } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import {
  getOptionsToken,
  ThrottlerException,
  ThrottlerGuard,
} from "@nestjs/throttler";
import type {
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from "@nestjs/throttler";
import type { HttpResponse } from "../http/http-types";
import { USER_RATE_LIMIT_STORAGE } from "./user-rate-limit.storage";

/** Key for a request that has neither an authenticated user nor a client IP. */
export const FALLBACK_TRACKER = "unknown";

// A type alias, not an interface: the throttler's request record casts to it.
type TrackedRequest = {
  readonly user?: { readonly userId?: unknown } | null;
  readonly ip?: unknown;
};

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

/**
 * Counter key of a request: the authenticated user id. Without a user (the
 * decorator on a public route, a developer mistake) the client IP, else a
 * fixed key. Never throws.
 */
export function userRateLimitTracker(
  request: TrackedRequest | undefined,
): string {
  const userId = request?.user?.userId;
  if (nonEmpty(userId)) return `user:${userId}`;
  const ip = request?.ip;
  if (nonEmpty(ip)) return `ip:${ip}`;
  return FALLBACK_TRACKER;
}

/** The one log line of a rejected request: route, user id, correlation id. */
export function rateLimitedEvent(context: ExecutionContext): string {
  const http = context.switchToHttp();
  const userId = http.getRequest<TrackedRequest | undefined>()?.user?.userId;
  const header = http
    .getResponse<HttpResponse>()
    .getHeader("x-correlation-id");
  const route = `${context.getClass().name}.${context.getHandler().name}`;
  return [
    "rate_limited",
    `route=${route}`,
    `userId=${nonEmpty(userId) ? userId : "-"}`,
    `correlationId=${typeof header === "string" ? header : "-"}`,
  ].join(" ");
}

/**
 * Throttler guard behind `@UserRateLimit`: counts per authenticated user and
 * route in its own storage. Runs after the global AccessTokenGuard, so
 * unauthenticated requests are answered 401 and never counted.
 */
@Injectable()
export class UserRateLimitGuard extends ThrottlerGuard {
  // Not named `logger`: ThrottlerGuard declares its own member of that name.
  private readonly rateLimitLogger = new Logger(UserRateLimitGuard.name);

  constructor(
    @Inject(getOptionsToken()) options: ThrottlerModuleOptions,
    @Inject(USER_RATE_LIMIT_STORAGE) storage: ThrottlerStorage,
    reflector: Reflector,
  ) {
    super(options, storage, reflector);
  }

  protected override getTracker(
    request: Record<string, unknown>,
  ): Promise<string> {
    return Promise.resolve(userRateLimitTracker(request as TrackedRequest));
  }

  protected override throwThrottlingException(
    context: ExecutionContext,
  ): Promise<void> {
    this.rateLimitLogger.warn(rateLimitedEvent(context));
    // ProblemDetailsFilter maps it to 429 RATE_LIMITED; Retry-After is set.
    throw new ThrottlerException();
  }
}
