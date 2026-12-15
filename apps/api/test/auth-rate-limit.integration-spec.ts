import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getOptionsToken } from "@nestjs/throttler";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/configure-app";

const LIMIT = 3;

// Runs against the real PostgreSQL from DATABASE_URL.
describe("rate limits on public auth endpoints (integration)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      // The shared integration env lifts the limit; this suite wants a low one.
      .overrideProvider(getOptionsToken())
      .useValue({ throttlers: [{ limit: LIMIT, ttl: 60_000 }] })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const signIn = (): request.Test =>
    request(app.getHttpServer())
      .post("/v1/auth/sessions")
      .send({ email: "nobody@rate-limit.test", password: "Wrong-Passw0rd!" });

  it("answers 429 as a problem with Retry-After once the limit is used up", async () => {
    for (let attempt = 0; attempt < LIMIT; attempt += 1) {
      await signIn().expect(401);
    }

    const response = await signIn().expect(429);

    expect(response.headers["content-type"]).toContain(
      "application/problem+json",
    );
    expect(Number(response.headers["retry-after"])).toBeGreaterThan(0);
    expect(response.body).toMatchObject({
      status: 429,
      title: "Too many requests",
      code: "RATE_LIMITED",
      instance: "/v1/auth/sessions",
    });
  });

  it("counts every endpoint separately", async () => {
    const response = await request(app.getHttpServer())
      .post("/v1/auth/sessions/refresh")
      .send({ refreshToken: "not-a-real-token" });

    expect(response.status).not.toBe(429);
  });
});
