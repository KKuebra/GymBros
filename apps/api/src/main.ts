import "reflect-metadata";
import { ConsoleLogger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { setupOpenApi } from "./common/openapi/setup-open-api";
import type { EnvironmentVariables } from "./config/environment";
import { configureApp } from "./configure-app";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({ json: true }),
  });
  configureApp(app);
  app.enableShutdownHooks();

  const config =
    app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  if (config.get("NODE_ENV", { infer: true }) !== "production") {
    setupOpenApi(app);
  }
  await app.listen(config.get("PORT", { infer: true }));
}

// An error during startup (e.g. invalid configuration) rejects here; Node
// then exits with a non-zero code, so the container restarts visibly.
void bootstrap();
