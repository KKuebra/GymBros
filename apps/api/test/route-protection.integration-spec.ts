import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type { ProblemDetails } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/configure-app";

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
type Method = (typeof METHODS)[number];

interface Route {
  readonly method: Method;
  readonly path: string;
}

/** Every `@Public()` route. A new one must be added here on purpose. */
const PUBLIC_ROUTES = [
  "get /v1/health",
  "post /v1/accounts",
  "post /v1/accounts/email-verification",
  "post /v1/accounts/email-verification/code",
  "post /v1/auth/sessions",
  "post /v1/auth/sessions/refresh",
];

const keyOf = ({ method, path }: Route): string => `${method} ${path}`;

/** All routes of the app, read from the generated OpenAPI document. */
function listRoutes(app: INestApplication): Route[] {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().build(),
  );
  return Object.entries(document.paths).flatMap(([path, operations]) =>
    METHODS.filter((method) => operations[method] !== undefined).map(
      (method) => ({ method, path }),
    ),
  );
}

describe("route protection (integration)", () => {
  let app: INestApplication<App>;
  let routes: Route[];

  async function answerWithoutToken(route: Route): Promise<string> {
    const path = route.path.replace(/\{[^}]+\}/g, randomUUID());
    const response = await request(app.getHttpServer())[route.method](path);
    const { code } = response.body as Partial<ProblemDetails>;
    return `${keyOf(route)} ${response.status} ${code ?? "-"}`;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    routes = listRoutes(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it("knows the new gym routes and every public route (AC-12)", () => {
    expect(routes.map(keyOf)).toEqual(
      expect.arrayContaining([
        "post /v1/gym-searches",
        "post /v1/gyms",
        ...PUBLIC_ROUTES,
      ]),
    );
  });

  it("answers 401 without a token on every route that is not public (AC-12)", async () => {
    const protectedRoutes = routes.filter(
      (route) => !PUBLIC_ROUTES.includes(keyOf(route)),
    );
    const answers: string[] = [];

    for (const route of protectedRoutes) {
      answers.push(await answerWithoutToken(route));
    }

    expect(answers).toEqual(
      protectedRoutes.map((route) => `${keyOf(route)} 401 UNAUTHENTICATED`),
    );
  });
});
