import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/configure-app";

// Runs against the real PostgreSQL from DATABASE_URL (validation: the
// per-ticket database; locally: see docs/onboarding.md).
describe("GET /v1/health (integration)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("answers 200 with the database up", async () => {
    const response = await request(app.getHttpServer()).get("/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "ok",
      info: { database: { status: "up" } },
    });
  });

  it("sends security headers", async () => {
    const response = await request(app.getHttpServer()).get("/v1/health");

    expect(response.headers).toMatchObject({
      "x-content-type-options": "nosniff",
    });
  });

  it("serves the API only under a version prefix", async () => {
    const response = await request(app.getHttpServer()).get("/health");

    expect(response.status).toBe(404);
  });
});
