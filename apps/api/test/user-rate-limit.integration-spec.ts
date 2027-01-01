import { randomUUID } from "node:crypto";
import { Controller, Get, Module, Post } from "@nestjs/common";
import type { LoggerService } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { getOptionsToken } from "@nestjs/throttler";
import request from "supertest";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../src/common/auth/access-token.verifier";
import { Public } from "../src/common/auth/public.decorator";
import { AuthRateLimit } from "../src/common/rate-limit/auth-rate-limit.decorator";
import { UserRateLimit } from "../src/common/rate-limit/user-rate-limit.decorator";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";
import { TokenService } from "../src/modules/auth/token.service";

const PASSWORD = "Sup3rGeheim!";
const SECOND = 1000;
const AUTH_LIMIT = 2;
const BASE = "/v1/user-rate-limit-test";

// Test-only routes; not part of the production module tree.
@Controller("user-rate-limit-test")
class UserLimitedController {
  @Get("three")
  @UserRateLimit(3, 60)
  three(): { ok: boolean } {
    return { ok: true };
  }

  @Get("pair-one")
  @UserRateLimit(2, 60)
  pairOne(): { ok: boolean } {
    return { ok: true };
  }

  @Get("pair-two")
  @UserRateLimit(2, 60)
  pairTwo(): { ok: boolean } {
    return { ok: true };
  }

  @Get("burst")
  @UserRateLimit(5, 60)
  burst(): { ok: boolean } {
    return { ok: true };
  }

  @Post("echo")
  @UserRateLimit(3, 60)
  echo(): { ok: boolean } {
    return { ok: true };
  }

  @Get("public")
  @Public()
  @UserRateLimit(2, 60)
  publicRoute(): { ok: boolean } {
    return { ok: true };
  }

  @Get("auth-limited")
  @Public()
  @AuthRateLimit()
  authLimited(): { ok: boolean } {
    return { ok: true };
  }
}

@Controller("user-rate-limit-test/class")
@UserRateLimit(2, 60)
class ClassLimitedController {
  @Get("a")
  a(): { ok: boolean } {
    return { ok: true };
  }

  @Get("b")
  b(): { ok: boolean } {
    return { ok: true };
  }
}

@Module({ controllers: [UserLimitedController, ClassLimitedController] })
class UserRateLimitTestModule {}

class MutableClock extends Clock {
  private current = Date.now();

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

class CollectingLogger implements LoggerService {
  readonly lines: string[] = [];

  log(...args: unknown[]): void {
    this.collect(args);
  }
  error(...args: unknown[]): void {
    this.collect(args);
  }
  warn(...args: unknown[]): void {
    this.collect(args);
  }
  debug(...args: unknown[]): void {
    this.collect(args);
  }
  verbose(...args: unknown[]): void {
    this.collect(args);
  }
  fatal(...args: unknown[]): void {
    this.collect(args);
  }

  private collect(args: unknown[]): void {
    this.lines.push(JSON.stringify(args));
  }
}

interface TestUser {
  readonly userId: string;
  readonly email: string;
  readonly token: string;
  readonly auth: { Authorization: string };
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("per-user rate limit @UserRateLimit (integration)", () => {
  let app: NestExpressApplication;
  const clock = new MutableClock();
  const logger = new CollectingLogger();
  const userIds: string[] = [];

  const http = (): ReturnType<typeof request> =>
    request(app.getHttpServer());
  const call = (path: string, user?: TestUser, ip = "203.0.113.10") =>
    http()
      .get(`${BASE}/${path}`)
      .set(user ? user.auth : {})
      .set("X-Forwarded-For", ip);

  async function createUser(label: string): Promise<TestUser> {
    const email = `${label}-${randomUUID().slice(0, 8)}@user-rate-limit.test`;
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    userIds.push(outcome.userId);
    const { accessToken } = await app
      .get(TokenService)
      .startSession(outcome.userId);
    return {
      userId: outcome.userId,
      email,
      token: accessToken,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  async function expectStatuses(
    calls: (() => request.Test)[],
    status: number,
  ): Promise<void> {
    for (const next of calls) await next().expect(status);
  }

  const times = (count: number, next: () => request.Test) =>
    Array.from({ length: count }, () => next);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, UserRateLimitTestModule],
    })
      .overrideProvider(Clock)
      .useValue(clock)
      // Low per-IP limit for the @AuthRateLimit cross-check (AC-10).
      .overrideProvider(getOptionsToken())
      .useValue({ throttlers: [{ limit: AUTH_LIMIT, ttl: 60_000 }] })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.useLogger(logger);
    // As in main.ts: the client IP comes from X-Forwarded-For (one proxy).
    app.set("trust proxy", 1);
    configureApp(app);
    // Listening (not only init) so parallel supertest calls share one port.
    await app.listen(0);
  });

  afterAll(async () => {
    await app.get(PrismaService).user.deleteMany({
      where: { id: { in: userIds } },
    });
    await app.close();
  });

  it("answers 429 as a problem with Retry-After after the limit (AC-1)", async () => {
    const a = await createUser("a1");
    await expectStatuses(times(3, () => call("three", a)), 200);

    const response = await call("three", a).expect(429);

    expect(response.headers["content-type"]).toContain(
      "application/problem+json",
    );
    expect(response.body).toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      instance: `${BASE}/three`,
    });
    const retryAfter = String(response.headers["retry-after"]);
    expect(retryAfter).toMatch(/^\d+$/);
    expect(Number(retryAfter)).toBeGreaterThanOrEqual(1);
    expect(Number(retryAfter)).toBeLessThanOrEqual(60);
  });

  it("keeps separate counters for two users behind one IP (AC-2)", async () => {
    const a = await createUser("a2");
    const b = await createUser("b2");
    await expectStatuses(times(3, () => call("three", a)), 200);
    await call("three", a).expect(429);

    await expectStatuses(times(3, () => call("three", b)), 200);
    await call("three", b).expect(429);
  });

  it("does not change a user's counter by another user's requests (AC-2)", async () => {
    const a = await createUser("a2b");
    const b = await createUser("b2b");
    await expectStatuses(times(2, () => call("three", a)), 200);

    await expectStatuses(times(3, () => call("three", b)), 200);
    await call("three", b).expect(429);

    await call("three", a).expect(200);
    await call("three", a).expect(429);
  });

  it("shares one counter for one user across client addresses (AC-3)", async () => {
    const a = await createUser("a3");
    await call("three", a, "203.0.113.1").expect(200);
    await call("three", a, "203.0.113.2").expect(200);
    await call("three", a, "203.0.113.1").expect(200);

    await call("three", a, "203.0.113.2").expect(429);
    await call("three", a, "198.51.100.99").expect(429);
  });

  it("isolates the counters per route (AC-4)", async () => {
    const a = await createUser("a4");
    await expectStatuses(times(2, () => call("pair-one", a)), 200);

    await call("pair-two", a).expect(200);
    await call("pair-one", a).expect(429);
  });

  it("gives each handler of a class-decorated controller its own counter", async () => {
    const a = await createUser("class");
    await expectStatuses(times(2, () => call("class/a", a)), 200);
    await call("class/a", a).expect(429);

    await call("class/b", a).expect(200);
  });

  it("ends the window exactly after windowSeconds (AC-5)", async () => {
    const a = await createUser("a5");
    await expectStatuses(times(3, () => call("three", a)), 200);

    clock.advance(59 * SECOND);
    const blocked = await call("three", a).expect(429);
    expect(blocked.headers["retry-after"]).toBe("1");

    clock.advance(1 * SECOND);
    await expectStatuses(times(3, () => call("three", a)), 200);
    await call("three", a).expect(429);
  });

  it("does not move the end of the window by a rejected request (AC-6)", async () => {
    const a = await createUser("a6");
    await expectStatuses(times(3, () => call("three", a)), 200);

    clock.advance(20 * SECOND);
    const blocked = await call("three", a).expect(429);
    expect(blocked.headers["retry-after"]).toBe("40");

    clock.advance(40 * SECOND);
    await call("three", a).expect(200);
  });

  it("answers 401 to invalid tokens without counting them (AC-7)", async () => {
    const a = await createUser("a7");
    const jwt = app.get(JwtService);
    const { sid } = jwt.decode<{ sid: string }>(a.token);
    const expired = await jwt.signAsync(
      { sub: a.userId, sid, exp: Math.floor(Date.now() / SECOND) - 60 },
      { algorithm: "HS256", issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE },
    );
    const invalid = [
      {},
      { Authorization: `Bearer ${expired}` },
      { Authorization: "Bearer not-a-token" },
    ];

    for (const headers of invalid) {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const response = await http()
          .get(`${BASE}/three`)
          .set(headers)
          .expect(401);
        expect(response.body).toMatchObject({ code: "UNAUTHENTICATED" });
      }
    }

    await expectStatuses(times(3, () => call("three", a)), 200);
    await call("three", a).expect(429);
  });

  it("falls back to the client IP on a route without user, never 500 (FR-7)", async () => {
    const ip = "192.0.2.50";
    await expectStatuses(
      times(2, () => call("public", undefined, ip)),
      200,
    );
    await call("public", undefined, ip).expect(429);

    await call("public", undefined, "192.0.2.51").expect(200);
  });

  it("keeps @AuthRateLimit and @UserRateLimit independent (AC-10)", async () => {
    const ipOne = "198.51.100.10";
    await expectStatuses(
      times(AUTH_LIMIT, () => call("auth-limited", undefined, ipOne)),
      200,
    );
    await call("auth-limited", undefined, ipOne).expect(429);
    const d = await createUser("a10d");
    await call("pair-one", d, ipOne).expect(200);

    const ipTwo = "198.51.100.11";
    const e = await createUser("a10e");
    await expectStatuses(times(2, () => call("pair-two", e, ipTwo)), 200);
    await call("pair-two", e, ipTwo).expect(429);
    await expectStatuses(
      times(AUTH_LIMIT, () => call("auth-limited", undefined, ipTwo)),
      200,
    );
  });

  it("logs a 429 without body, token or email (AC-11)", async () => {
    const f = await createUser("a11");
    const correlationId = "corr-ac11-000001";
    const echo = () =>
      http()
        .post(`${BASE}/echo`)
        .set(f.auth)
        .set("X-Correlation-Id", correlationId)
        .send({ note: "geheim4711", email: f.email });
    logger.lines.length = 0;

    await expectStatuses(times(3, echo), 201);
    await echo().expect(429);

    const lines = [...logger.lines];
    for (const secret of ["geheim4711", f.token, f.email]) {
      expect(lines.filter((line) => line.includes(secret))).toEqual([]);
    }
    const events = lines.filter((line) => line.includes("rate_limited"));
    expect(events).toHaveLength(1);
    expect(events[0]).toContain("route=UserLimitedController.echo");
    expect(events[0]).toContain(`userId=${f.userId}`);
    expect(events[0]).toContain(`correlationId=${correlationId}`);
  });

  it("counts parallel requests exactly (AC-12)", async () => {
    const g = await createUser("a12");

    const responses = await Promise.all(
      Array.from({ length: 20 }, () => call("burst", g)),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(5);
    expect(statuses.filter((status) => status === 429)).toHaveLength(15);
  });

  it("gives a new account a fresh counter after the old one was deleted", async () => {
    const old = await createUser("deleted");
    await expectStatuses(times(3, () => call("three", old)), 200);
    await call("three", old).expect(429);
    await app.get(PrismaService).user.delete({ where: { id: old.userId } });

    const fresh = await createUser("fresh");

    await call("three", fresh).expect(200);
  });
});
