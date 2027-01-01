import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/configure-app";

const METHODS = ["get", "put", "post", "patch", "delete"] as const;
type Method = (typeof METHODS)[number];

interface Route {
  readonly method: Method;
  readonly path: string;
}

/** Every other route must need a token. Extend only together with `@Public()`. */
const PUBLIC_ROUTES = [
  "get /v1/health",
  "post /v1/accounts",
  "post /v1/accounts/email-verification",
  "post /v1/accounts/email-verification/code",
  "post /v1/auth/sessions",
  "post /v1/auth/sessions/refresh",
];

const nameOf = ({ method, path }: Route): string => `${method} ${path}`;

// The routes come from the generated OpenAPI document, so new endpoints are covered at once.
describe("route protection (integration)", () => {
  let app: INestApplication<App>;
  let routes: Route[];

  function listRoutes(): Route[] {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    return Object.entries(document.paths).flatMap(([path, item]) =>
      METHODS.filter((method) => item[method] !== undefined).map((method) => ({
        method,
        path,
      })),
    );
  }

  async function statusWithoutToken(route: Route): Promise<number> {
    const url = route.path.replace(/\{[^}]+\}/g, randomUUID());
    const response = await request(app.getHttpServer())[route.method](url);
    return response.status;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    routes = listRoutes();
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists the block routes and every public route (AC-16)", () => {
    expect(routes.map(nameOf)).toEqual(
      expect.arrayContaining([
        ...PUBLIC_ROUTES,
        "get /v1/me/blocks",
        "put /v1/me/blocks/{userId}",
        "delete /v1/me/blocks/{userId}",
      ]),
    );
  });

  it("answers 401 without a token on every route that is not public (AC-16)", async () => {
    const unprotected: string[] = [];
    for (const route of routes) {
      const name = nameOf(route);
      if (PUBLIC_ROUTES.includes(name)) continue;
      if ((await statusWithoutToken(route)) !== 401) unprotected.push(name);
    }

    expect(unprotected).toEqual([]);
  });
});
