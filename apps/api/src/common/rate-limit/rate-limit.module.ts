import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import type { EnvironmentVariables } from "../../config/environment";

const MILLISECONDS_PER_SECOND = 1000;

/**
 * In-memory per-IP counters (one API process). The limit applies per endpoint
 * to the handlers marked with `@AuthRateLimit()`.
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
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
