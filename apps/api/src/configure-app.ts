import { ValidationPipe, VersioningType } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import helmet from "helmet";

export const DEFAULT_API_VERSION = "1";

/**
 * Global HTTP setup shared by main.ts and the integration tests, so tests run
 * against the same pipeline as production: security headers, URI versioning
 * (/v1/...) and DTO validation that rejects unknown fields.
 */
export function configureApp(app: INestApplication): void {
  app.use(helmet());
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: DEFAULT_API_VERSION,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
