import { randomUUID } from "node:crypto";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { Gym, GymSearchResponse, ProblemDetails } from "@gymbro/shared";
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
import {
  createScratchDatabase,
  SCRATCH_DATABASE_TIMEOUT_MS,
} from "./support/scratch-database";
import type { ScratchDatabase } from "./support/scratch-database";

const PASSWORD = "Sup3rGeheim!";
const SECOND = 1000;
const SEARCH_LIMIT_PER_MINUTE = 60;
const LONG_TEST_TIMEOUT_MS = 60_000;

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

interface GymSeed {
  readonly id?: string;
  readonly name: string;
  readonly city?: string | null;
  readonly countryCode?: string;
  readonly status?: string;
  readonly source?: string;
  readonly createdByUserId?: string;
}

// Own database: the exact result sets must not depend on gyms of other suites.
describe("POST /v1/gym-searches (integration)", () => {
  let app: INestApplication<App>;
  let database: ScratchDatabase;
  const clock = new MutableClock();
  const logger = new CapturingLogger();

  async function createUser(): Promise<TestUser> {
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email: `gb029-${randomUUID().slice(0, 8)}@gym-search.test`,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    const { accessToken } = await app
      .get(TokenService)
      .startSession(outcome.userId);
    return {
      userId: outcome.userId,
      token: accessToken,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  async function createGyms(seeds: readonly GymSeed[]): Promise<void> {
    await database.prisma.gym.createMany({
      data: seeds.map((seed) => ({
        city: "Köln",
        countryCode: "DE",
        source: "curated",
        ...seed,
      })),
    });
  }

  const post = (user: TestUser, body: object): request.Test =>
    request(app.getHttpServer())
      .post("/v1/gym-searches")
      .set(user.auth)
      .send(body);

  async function search(user: TestUser, query: string): Promise<Gym[]> {
    const response = await post(user, { query }).expect(200);
    return [...(response.body as GymSearchResponse).items];
  }

  const namesOf = (gyms: readonly Gym[]): string[] =>
    gyms.map((gym) => gym.name);

  beforeAll(async () => {
    database = await createScratchDatabase("gb029_search");
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(database.prisma)
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.listen(0);
  }, SCRATCH_DATABASE_TIMEOUT_MS);

  beforeEach(async () => {
    await database.prisma.gym.deleteMany();
    logger.lines.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await database.drop();
  });

  describe("matching", () => {
    it.each([
      {
        query: "laim",
        name: "Fitness First München Laim",
        city: "München",
        countryCode: "DE",
      },
      {
        query: "münchen laim",
        name: "Fitness First München Laim",
        city: "München",
        countryCode: "DE",
      },
      {
        query: "chiang",
        name: "Muay Thai Camp Chiang Mai",
        city: "Chiang Mai",
        countryCode: "TH",
      },
      {
        query: "ยิม",
        name: "ไทย ยิม",
        city: "กรุงเทพมหานคร",
        countryCode: "TH",
      },
    ])(
      "finds exactly the expected gym for $query (AC-1)",
      async ({ query, name, city, countryCode }) => {
        await createGyms([
          { name: "Fitness First München Laim", city: "München" },
          {
            name: "Muay Thai Camp Chiang Mai",
            city: "Chiang Mai",
            countryCode: "TH",
          },
          { name: "ไทย ยิม", city: "กรุงเทพมหานคร", countryCode: "TH" },
        ]);

        const items = await search(await createUser(), query);

        expect(items).toEqual([
          {
            id: expect.any(String) as string,
            name,
            city,
            countryCode,
            isWellpass: false,
            status: "active",
            locationLabel: city,
          },
        ]);
      },
    );

    it("needs every word and ignores case (AC-2)", async () => {
      await createGyms([
        { name: "Fitness First", city: "München" },
        { name: "Fitness Park", city: null },
      ]);
      const user = await createUser();

      await expect(search(user, "fitness muenchen")).resolves.toEqual([]);
      const upper = await search(user, "FITNESS");
      expect(namesOf(upper)).toEqual(["Fitness First", "Fitness Park"]);
      await expect(search(user, "fitness")).resolves.toEqual(upper);
    });

    it.each([
      ["100%", ["100% Gym"]],
      ["a_b", ["A_B Studio"]],
      ["%%%", []],
      ["___", []],
      [String.raw`\sl`, [String.raw`Back\slash Gym`]],
      [String.raw`\xy`, []],
    ])("takes wildcards in %s literally (AC-3)", async (query, expected) => {
      await createGyms([
        { name: "100% Gym" },
        { name: "A_B Studio" },
        { name: "AxB Studio" },
        { name: String.raw`Back\slash Gym` },
      ]);

      const items = await search(await createUser(), query);

      expect(namesOf(items)).toEqual(expected);
    });

    it("treats SQL in the query as text (AC-4)", async () => {
      await createGyms([{ name: "Iron Box" }]);

      const items = await search(
        await createUser(),
        "'; DROP TABLE gyms; --",
      );

      expect(items).toEqual([]);
      await expect(database.prisma.gym.count()).resolves.toBe(1);
    });

    it("uses only the first five words (AC-6)", async () => {
      await createGyms([{ name: "One Two Three Four Five" }]);

      const items = await search(
        await createUser(),
        "one two three four five six seven",
      );

      expect(namesOf(items)).toEqual(["One Two Three Four Five"]);
    });

    it("shows own pending gyms, never foreign pending or hidden ones (AC-7)", async () => {
      const userA = await createUser();
      const userB = await createUser();
      await createGyms([
        {
          name: "Iron Box",
          status: "pending",
          source: "user",
          createdByUserId: userA.userId,
        },
        { name: "GymBro Review", status: "hidden" },
      ]);

      const own = await search(userA, "iron");

      expect(own).toHaveLength(1);
      expect(own[0]).toMatchObject({ name: "Iron Box", status: "pending" });
      expect(own[0]).not.toHaveProperty("createdByUserId");
      await expect(search(userA, "review")).resolves.toEqual([]);
      await expect(search(userB, "iron")).resolves.toEqual([]);
    });

    it("returns an own pending gym next to an active gym of the same name", async () => {
      const user = await createUser();
      await createGyms([
        { name: "Iron Box" },
        {
          name: "Iron Box",
          status: "pending",
          source: "user",
          createdByUserId: user.userId,
        },
      ]);

      const items = await search(user, "iron box");

      expect(items.map((gym) => gym.status).sort()).toEqual([
        "active",
        "pending",
      ]);
    });
  });

  it("sorts prefix matches first, then name, city, id, at most 20 (AC-8)", async () => {
    const idOf = (n: number): string =>
      `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
    const numbered = (prefix: string, count: number): GymSeed[] =>
      Array.from({ length: count }, (_, index) => ({
        name: `${prefix} ${String(index + 1).padStart(2, "0")}`,
      }));
    const ordered: GymSeed[] = [
      { id: idOf(9), name: "Fit Club", city: "Aachen" },
      { id: idOf(1), name: "Fit Club", city: "Berlin" },
      { id: idOf(2), name: "Fit Club", city: "Berlin" },
      ...numbered("Fit Studio", 9),
      ...numbered("Best Fit", 18),
    ].map((seed, index) => ({ id: idOf(100 - index), ...seed }));
    await createGyms([...ordered].reverse());
    const user = await createUser();

    const items = await search(user, "fit");

    expect(items.map((gym) => gym.id)).toEqual(
      ordered.slice(0, 20).map((seed) => seed.id),
    );
    await expect(search(user, "fit")).resolves.toEqual(items);
  });

  it("answers an empty list without a match and on an empty table (AC-9)", async () => {
    const user = await createUser();

    const onEmptyTable = await post(user, { query: "iron" }).expect(200);
    await createGyms([{ name: "Fitness Park" }]);
    const withoutMatch = await post(user, { query: "iron" }).expect(200);

    expect(onEmptyTable.body).toEqual({ items: [] });
    expect(withoutMatch.body).toEqual({ items: [] });
  });

  describe("validation (AC-5)", () => {
    it.each([
      [{ query: "" }, "query", "REQUIRED"],
      [{ query: "   " }, "query", "REQUIRED"],
      [{}, "query", "REQUIRED"],
      [{ query: 123 }, "query", "REQUIRED"],
      [{ query: "ab" }, "query", "TOO_SHORT"],
      [{ query: " ab " }, "query", "TOO_SHORT"],
      [{ query: "a".repeat(61) }, "query", "TOO_LONG"],
      [{ query: "iron\nbox" }, "query", "INVALID_CHARACTERS"],
      [{ query: "iron", limit: 5 }, "limit", "UNKNOWN_FIELD"],
    ])("rejects %j with %s %s", async (body, field, code) => {
      const response = await post(await createUser(), body).expect(400);

      expect(response.body).toMatchObject({
        code: "VALIDATION_ERROR",
        errors: [{ field, code }],
      });
    });

    it.each([["abc"], ["a".repeat(60)], ["ยิม"], ["💪💪💪"]])(
      "accepts %s",
      async (query) => {
        await expect(search(await createUser(), query)).resolves.toEqual([]);
      },
    );
  });

  it(
    "limits searches to 60 per minute and user (AC-10)",
    async () => {
      const userA = await createUser();
      const userB = await createUser();
      for (let i = 0; i < SEARCH_LIMIT_PER_MINUTE; i += 1) {
        await post(userA, { query: "iron" }).expect(200);
      }

      const limited = await post(userA, { query: "iron" }).expect(429);

      expect((limited.body as ProblemDetails).code).toBe("RATE_LIMITED");
      const retryAfter = Number(limited.headers["retry-after"]);
      expect(retryAfter).toBeGreaterThanOrEqual(1);
      expect(retryAfter).toBeLessThanOrEqual(60);
      await post(userB, { query: "iron" }).expect(200);
      clock.advance(60 * SECOND);
      await post(userA, { query: "iron" }).expect(200);
    },
    LONG_TEST_TIMEOUT_MS,
  );

  it(
    "never logs the search text (AC-11)",
    async () => {
      const secret = "geheimtext4711";
      const user = await createUser();
      await post(user, { query: secret }).expect(200);
      await post(user, { query: "ge" }).expect(400);
      await post(user, { query: secret.repeat(5) }).expect(400);
      jest
        .spyOn(database.prisma, "$queryRaw")
        .mockRejectedValueOnce(new Error(`query failed: %${secret}%`));
      await post(user, { query: secret }).expect(500);
      for (let used = 4; used < SEARCH_LIMIT_PER_MINUTE; used += 1) {
        await post(user, { query: secret }).expect(200);
      }
      await post(user, { query: secret }).expect(429);

      const output = logger.lines.join("\n");
      expect(output).toContain("gym_query_failed");
      expect(output).toContain("rate_limited");
      expect(output).not.toContain(secret);
      expect(output).not.toContain("query\\\"");
    },
    LONG_TEST_TIMEOUT_MS,
  );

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
        .post("/v1/gym-searches")
        .set(header)
        .send({ query: "iron" })
        .expect(401);
      expect((response.body as ProblemDetails).code).toBe("UNAUTHENTICATED");
    }
  });

  it(
    "stays fast with 10,000 gyms: p95 below 300 ms, worst below 1 s (AC-13)",
    async () => {
      await database.prisma.$executeRaw`
        INSERT INTO gyms (name, city, country_code, source, updated_at)
        SELECT (ARRAY['Fitness Studio ', 'Muay Thai Camp ', 'Sportpark Laim '])[n % 3 + 1] || n,
               (ARRAY['Berlin', 'Chiang Mai', 'München'])[n % 3 + 1],
               (ARRAY['DE', 'TH', 'DE'])[n % 3 + 1], 'osm', now()
        FROM generate_series(1, 10000) AS n`;
      await database.prisma.$executeRaw`ANALYZE gyms`;
      const user = await createUser();
      const queries = ["fitness", "muay thai", "münchen laim"];
      const durations: number[] = [];

      for (let i = 0; i < 50; i += 1) {
        const started = performance.now();
        const items = await search(user, queries[i % queries.length] ?? "");
        durations.push(performance.now() - started);
        expect(items).toHaveLength(20);
      }

      durations.sort((a, b) => a - b);
      expect(durations[47]).toBeLessThan(300);
      expect(durations[49]).toBeLessThan(1000);
    },
    LONG_TEST_TIMEOUT_MS,
  );
});
