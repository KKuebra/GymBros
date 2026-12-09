import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

export const OPENAPI_PATH = "docs";

/**
 * Serves the OpenAPI document generated from the controllers and DTOs:
 * UI at /docs, JSON at /docs-json. Not exposed in production (main.ts).
 */
export function setupOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("GymBro API")
    .setDescription("REST API of the GymBro app.")
    .setVersion("1")
    .build();
  SwaggerModule.setup(OPENAPI_PATH, app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
