import { applyDecorators, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { UserRateLimitGuard } from "./user-rate-limit.guard";

const MS_PER_SECOND = 1000;

function assertPositiveInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(
      `@UserRateLimit: ${name} must be a positive integer, got ${value}`,
    );
  }
}

/**
 * Limits requests per authenticated user and route: `limit` requests per fixed
 * window of `windowSeconds`, then 429 RATE_LIMITED with Retry-After. Invalid
 * arguments throw when the decorator is evaluated, i.e. at start-up.
 */
export const UserRateLimit = (
  limit: number,
  windowSeconds: number,
): MethodDecorator & ClassDecorator => {
  assertPositiveInteger("limit", limit);
  assertPositiveInteger("windowSeconds", windowSeconds);
  return applyDecorators(
    Throttle({ default: { limit, ttl: windowSeconds * MS_PER_SECOND } }),
    UseGuards(UserRateLimitGuard),
  );
};
