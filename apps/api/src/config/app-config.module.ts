import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateEnvironment } from "./environment";

/**
 * Global, validated configuration. Read values through
 * `ConfigService<EnvironmentVariables, true>` with `{ infer: true }`.
 * Variables set in the process environment win over apps/api/.env.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnvironment,
    }),
  ],
})
export class AppConfigModule {}
