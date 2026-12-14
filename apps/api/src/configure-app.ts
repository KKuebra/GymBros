import { ValidationPipe, VersioningType } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import helmet from "helmet";
import { correlationIdMiddleware } from "./common/http/correlation-id.middleware";
import { ProblemDetailsFilter } from "./common/problem/problem-details.filter";
import { toValidationFailedError } from "./common/problem/validation-errors";

export const DEFAULT_API_VERSION = "1";

/**
 * Global HTTP setup shared by main.ts and the integration tests, so tests run
 * against the same pipeline as production: security headers, URI versioning
 * (/v1/...), correlation ids, DTO validation that rejects unknown fields and
 * RFC 9457 error responses.
 */
export function configureApp(app: INestApplication): void {
  app.use(correlationIdMiddleware);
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
      exceptionFactory: toValidationFailedError,
    }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter());
}
