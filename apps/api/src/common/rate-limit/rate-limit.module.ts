import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import type { EnvironmentVariables } from "../../config/environment";
import {
  USER_RATE_LIMIT_STORAGE,
  UserRateLimitStorage,
} from "./user-rate-limit.storage";

const MILLISECONDS_PER_SECOND = 1000;

/**
 * In-memory counters (one API process; they reset on restart). Two limiters:
 * - `@AuthRateLimit()`: per client IP and endpoint, AUTH_RATE_LIMIT per
 *   AUTH_RATE_WINDOW_SECONDS, default throttler storage.
 * - `@UserRateLimit(limit, windowSeconds)`: per authenticated user and route,
 *   own Clock-based storage (USER_RATE_LIMIT_STORAGE).
 * Global, so both decorators work in any module without extra wiring.
 */
@Global()
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        throttlers: [
          {
            limit: config.get("AUTH_RATE_LIMIT", { infer: true }),
            ttl:
              config.get("AUTH_RATE_WINDOW_SECONDS", { infer: true }) *
              MILLISECONDS_PER_SECOND,
          },
        ],
      }),
    }),
  ],
  providers: [
    { provide: USER_RATE_LIMIT_STORAGE, useClass: UserRateLimitStorage },
  ],
  exports: [ThrottlerModule, USER_RATE_LIMIT_STORAGE],
})
export class RateLimitModule {}
