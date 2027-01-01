import { randomUUID } from "node:crypto";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { CreateGymResponse, Gym, ProblemDetails } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../src/common/auth/access-token.verifier";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";
import { TokenService } from "../src/modules/auth/token.service";

const PASSWORD = "Sup3rGeheim!";
const SECOND = 1000;
const DAY_SECONDS = 24 * 60 * 60;
const IRON_BOX = { name: "Iron Box", city: "Köln", countryCode: "DE" };

class MutableClock extends Clock {
  private current = Date.now();

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

class CapturingLogger implements LoggerService {
  readonly lines: string[] = [];

  log(...args: unknown[]): void {
    this.capture(args);
  }
  error(...args: unknown[]): void {
    this.capture(args);
  }
  warn(...args: unknown[]): void {
    this.capture(args);
  }
  debug(...args: unknown[]): void {
    this.capture(args);
  }
  verbose(...args: unknown[]): void {
    this.capture(args);
  }
  fatal(...args: unknown[]): void {
    this.capture(args);
  }

  private capture(args: unknown[]): void {
    this.lines.push(JSON.stringify(args));
  }
}

interface TestUser {
  readonly userId: string;
  readonly token: string;
  readonly auth: { Authorization: string };
}

// Runs against the real PostgreSQL from DATABASE_URL. Every test uses fresh users:
// the pending limit, the dedupe and the rate limit (5 per day) all count per user.
describe("POST /v1/gyms (integration)", () => {
  let app: INestApplication<App>;
  const clock = new MutableClock();
  const logger = new CapturingLogger();
  const userIds: string[] = [];
  const approvedGymIds: string[] = [];

  const prisma = (): PrismaService => app.get(PrismaService);

  async function createUser(): Promise<TestUser> {
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email: `gb029-${randomUUID().slice(0, 8)}@gym-create.test`,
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
      token: accessToken,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  const post = (user: TestUser, body: object): request.Test =>
    request(app.getHttpServer()).post("/v1/gyms").set(user.auth).send(body);

  const gymOf = (response: request.Response): Gym =>
    (response.body as CreateGymResponse).gym;

  const gymNamed = (name: string) => ({ ...IRON_BOX, name });

  const countGyms = (user: TestUser): Promise<number> =>
    prisma().gym.count({ where: { createdByUserId: user.userId } });

  /** Pending gyms inserted directly, so they do not count for the rate limit. */
  async function givePendingGyms(user: TestUser, count: number): Promise<void> {
    await prisma().gym.createMany({
      data: Array.from({ length: count }, (_, index) => ({
        ...gymNamed(`Pending ${index + 1}`),
        status: "pending",
        source: "user",
        createdByUserId: user.userId,
      })),
    });
  }

  /** What the approval of GB-030 does to the row. */
  async function approve(gymId: string): Promise<void> {
    await prisma().gym.update({
      where: { id: gymId },
      data: { status: "active", createdByUserId: null },
    });
    approvedGymIds.push(gymId);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    // Listening (not only init) so parallel supertest calls share one server.
    await app.listen(0);
  });

  afterAll(async () => {
    await prisma().user.deleteMany({ where: { id: { in: userIds } } });
    await prisma().gym.deleteMany({ where: { id: { in: approvedGymIds } } });
    await app.close();
  });

  it("creates a pending gym and leaves the membership alone (AC-14)", async () => {
    const user = await createUser();
    await prisma().gymMembership.create({
      data: { userId: user.userId, hasWellpass: true },
    });

    const response = await post(user, IRON_BOX).expect(201);

    const gym = gymOf(response);
    expect(response.body).toEqual({
      gym: {
        id: expect.any(String) as string,
        name: "Iron Box",
        city: "Köln",
        countryCode: "DE",
        isWellpass: false,
        status: "pending",
        locationLabel: "Köln",
      },
    });
    await expect(
      prisma().gym.findUniqueOrThrow({ where: { id: gym.id } }),
    ).resolves.toMatchObject({
      status: "pending",
      source: "user",
      createdByUserId: user.userId,
      osmType: null,
      osmId: null,
    });
    await expect(
      prisma().gymMembership.findUniqueOrThrow({
        where: { userId: user.userId },
      }),
    ).resolves.toMatchObject({ gymId: null, hasWellpass: true });
  });

  describe("validation", () => {
    it("reports all invalid fields together and creates nothing (AC-15)", async () => {
      const user = await createUser();

      const response = await post(user, {
        name: "",
        countryCode: "FR",
        status: "active",
      }).expect(400);

      const { code, errors } = response.body as ProblemDetails;
      expect(code).toBe("VALIDATION_ERROR");
      expect(errors).toHaveLength(4);
      expect(errors).toEqual(
        expect.arrayContaining([
          { field: "name", code: "REQUIRED" },
          { field: "city", code: "REQUIRED" },
          { field: "countryCode", code: "INVALID_VALUE" },
          { field: "status", code: "UNKNOWN_FIELD" },
        ]),
      );
      await expect(countGyms(user)).resolves.toBe(0);
    });

    it.each([
      [{ name: "Iron Box", city: "Köln" }, "countryCode", "REQUIRED"],
      [{ ...IRON_BOX, countryCode: "de" }, "countryCode", "INVALID_VALUE"],
      [{ ...IRON_BOX, name: "a".repeat(81) }, "name", "TOO_LONG"],
      [{ ...IRON_BOX, city: "a".repeat(81) }, "city", "TOO_LONG"],
      [{ ...IRON_BOX, name: "Iron\nBox" }, "name", "INVALID_CHARACTERS"],
      [{ ...IRON_BOX, city: "   " }, "city", "REQUIRED"],
    ])("rejects %j with %s %s (AC-15, AC-16)", async (body, field, code) => {
      const user = await createUser();

      const response = await post(user, body).expect(400);

      expect((response.body as ProblemDetails).errors).toEqual([
        { field, code },
      ]);
      await expect(countGyms(user)).resolves.toBe(0);
    });

    it.each([["a".repeat(80)], ["💪".repeat(80)], ["ไทย ยิม"]])(
      "accepts the name %s (AC-16)",
      async (name) => {
        const response = await post(await createUser(), gymNamed(name));

        expect(response.status).toBe(201);
        expect(gymOf(response).name).toBe(name);
      },
    );

    it("stores name and city trimmed (AC-16)", async () => {
      const response = await post(await createUser(), {
        name: "  Trim Box ",
        city: " Köln  ",
        countryCode: "DE",
      }).expect(201);

      await expect(
        prisma().gym.findUniqueOrThrow({ where: { id: gymOf(response).id } }),
      ).resolves.toMatchObject({ name: "Trim Box", city: "Köln" });
    });
  });

  describe("duplicates", () => {
    it("returns the existing gym, ignoring case, even at the limit (AC-17)", async () => {
      const user = await createUser();
      await givePendingGyms(user, 2);
      const first = await post(user, IRON_BOX).expect(201);

      const second = await post(user, {
        name: "IRON BOX",
        city: "köln",
        countryCode: "DE",
      }).expect(200);

      expect(second.body).toEqual(first.body);
      await expect(countGyms(user)).resolves.toBe(3);
    });

    it("compares wildcard characters literally", async () => {
      const user = await createUser();
      await post(user, gymNamed("AxB Box")).expect(201);

      await post(user, gymNamed("A_B Box")).expect(201);
    });

    it("keeps another country and another user apart (AC-18)", async () => {
      const userA = await createUser();
      const userB = await createUser();
      const first = gymOf(await post(userA, IRON_BOX).expect(201));

      const inThailand = gymOf(
        await post(userA, { ...IRON_BOX, countryCode: "TH" }).expect(201),
      );
      const ofUserB = gymOf(await post(userB, IRON_BOX).expect(201));

      expect(new Set([first.id, inThailand.id, ofUserB.id]).size).toBe(3);
    });

    it("creates one gym for two parallel identical requests (AC-20)", async () => {
      const user = await createUser();

      const responses = await Promise.all([
        post(user, IRON_BOX),
        post(user, IRON_BOX),
      ]);

      const statuses = responses.map((response) => response.status).sort();
      expect(statuses).toEqual([200, 201]);
      await expect(countGyms(user)).resolves.toBe(1);
    });
  });

  describe("pending limit (AC-19)", () => {
    it("rejects a fourth pending gym and creates nothing", async () => {
      const user = await createUser();
      await givePendingGyms(user, 3);

      const response = await post(user, IRON_BOX).expect(409);

      expect((response.body as ProblemDetails).code).toBe("PENDING_GYM_LIMIT");
      await expect(countGyms(user)).resolves.toBe(3);
    });

    it("allows a new gym again after an approval", async () => {
      const user = await createUser();
      await givePendingGyms(user, 2);
      const third = gymOf(await post(user, IRON_BOX).expect(201));
      await post(user, gymNamed("Next Box")).expect(409);

      await approve(third.id);

      await post(user, gymNamed("Next Box")).expect(201);
    });

    it("holds for parallel requests with different gyms", async () => {
      const user = await createUser();
      await givePendingGyms(user, 2);

      const responses = await Promise.all([
        post(user, gymNamed("Box One")),
        post(user, gymNamed("Box Two")),
      ]);

      const statuses = responses.map((response) => response.status).sort();
      expect(statuses).toEqual([201, 409]);
      await expect(countGyms(user)).resolves.toBe(3);
    });
  });

  describe("rate limit (AC-21)", () => {
    it("allows five creates per day and user", async () => {
      const userA = await createUser();
      const userB = await createUser();
      for (let i = 1; i <= 5; i += 1) {
        const created = await post(userA, gymNamed(`Day Box ${i}`)).expect(201);
        await approve(gymOf(created).id);
      }

      const limited = await post(userA, gymNamed("Day Box 6")).expect(429);

      expect((limited.body as ProblemDetails).code).toBe("RATE_LIMITED");
      const retryAfter = Number(limited.headers["retry-after"]);
      expect(retryAfter).toBeGreaterThanOrEqual(1);
      expect(retryAfter).toBeLessThanOrEqual(DAY_SECONDS);
      await post(userB, gymNamed("Day Box 6")).expect(201);
      clock.advance(DAY_SECONDS * SECOND);
      await post(userA, gymNamed("Day Box 6")).expect(201);
    });

    it("counts duplicates", async () => {
      const user = await createUser();
      await post(user, IRON_BOX).expect(201);
      for (let i = 0; i < 4; i += 1) await post(user, IRON_BOX).expect(200);

      await post(user, IRON_BOX).expect(429);
    });
  });

  it("never logs name or city (AC-22)", async () => {
    const secretGym = {
      name: "Geheim Gym 4711",
      city: "Geheimstadt",
      countryCode: "DE",
    };
    const user = await createUser();
    const fullUser = await createUser();
    await givePendingGyms(fullUser, 3);
    logger.lines.length = 0;

    await post(user, secretGym).expect(201);
    await post(user, secretGym).expect(200);
    await post(user, { ...secretGym, countryCode: "FR" }).expect(400);
    await request(app.getHttpServer())
      .post("/v1/gyms")
      .set(user.auth)
      .set("Content-Type", "application/json")
      .send('{"name":"Geheim Gym 4711","city":Geheimstadt')
      .expect(400);
    jest
      .spyOn(prisma(), "$transaction")
      .mockRejectedValueOnce(
        new Error(`insert failed: ${JSON.stringify(secretGym)}`),
      );
    await post(user, secretGym).expect(500);
    await post(user, secretGym).expect(200);
    await post(user, secretGym).expect(429);
    await post(fullUser, secretGym).expect(409);

    const output = logger.lines.join("\n");
    expect(output).toContain("gym_query_failed");
    expect(output).toContain("rate_limited");
    expect(output).not.toMatch(/geheim/i);
  });

  it("answers 401 without, with an expired and with a malformed token (AC-12)", async () => {
    const user = await createUser();
    const jwt = app.get(JwtService);
    const { sid } = jwt.decode<{ sid: string }>(user.token);
    const expired = await jwt.signAsync(
      { sub: user.userId, sid, exp: Math.floor(Date.now() / SECOND) - 60 },
      { algorithm: "HS256", issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE },
    );
    const headers = [
      {},
      { Authorization: `Bearer ${expired}` },
      { Authorization: "Bearer not-a-jwt" },
    ];

    for (const header of headers) {
      const response = await request(app.getHttpServer())
        .post("/v1/gyms")
        .set(header)
        .send(IRON_BOX)
        .expect(401);
      expect((response.body as ProblemDetails).code).toBe("UNAUTHENTICATED");
    }
    await expect(countGyms(user)).resolves.toBe(0);
  });
});
