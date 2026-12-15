import { UseGuards } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";

/**
 * Limits requests per client IP on a public account or session endpoint
 * (AUTH_RATE_LIMIT per AUTH_RATE_WINDOW_SECONDS). Answers 429 with Retry-After.
 */
export const AuthRateLimit = (): MethodDecorator & ClassDecorator =>
  UseGuards(ThrottlerGuard);
