import { randomUUID } from "node:crypto";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type {
  CreateGymResponse,
  Gym,
  GymListResponse,
  GymMembershipResponse,
  GymSearchResponse,
  ProblemDetails,
} from "@gymbro/shared";
import { AppModule } from "../src/app.module";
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
const SEARCH = "/v1/gym-searches";
const CREATE = "/v1/gyms";
const SECRET = "geheimtext4711";
const IRON_BOX = { name: "Iron Box", city: "Köln", countryCode: "DE" };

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
  readonly auth: { Authorization: string };
}

describe("gym search and create: edge cases (integration)", () => {
  let app: INestApplication<App>;
  let database: ScratchDatabase;
  const logger = new CapturingLogger();

  async function startSession(userId: string): Promise<TestUser> {
    const { accessToken } = await app.get(TokenService).startSession(userId);
    return { userId, auth: { Authorization: `Bearer ${accessToken}` } };
  }

  async function createUser(): Promise<TestUser> {
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email: `gb029-${randomUUID().slice(0, 8)}@gym-edge.test`,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    return startSession(outcome.userId);
  }

  const post = (user: TestUser, path: string, body: object): request.Test =>
    request(app.getHttpServer()).post(path).set(user.auth).send(body);

  const postRaw = (
    user: TestUser,
    path: string,
    raw: { type: string; body: string },
  ): request.Test =>
    request(app.getHttpServer())
      .post(path)
      .set(user.auth)
      .set("Content-Type", raw.type)
      .send(raw.body);

  const insertActive = (names: readonly string[]): Promise<unknown> =>
    database.prisma.gym.createMany({
      data: names.map((name) => ({
        name,
        city: "München",
        countryCode: "DE",
        source: "curated",
      })),
    });

  async function search(user: TestUser, query: string): Promise<Gym[]> {
    const response = await post(user, SEARCH, { query }).expect(200);
    return [...(response.body as GymSearchResponse).items];
  }

  const namesOf = (gyms: readonly Gym[]): string[] =>
    gyms.map((gym) => gym.name);

  beforeAll(async () => {
    database = await createScratchDatabase("gb029_edge");
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(database.prisma)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.listen(0);
  }, SCRATCH_DATABASE_TIMEOUT_MS);

  beforeEach(async () => {
    await database.prisma.gymMembership.deleteMany();
    await database.prisma.gym.deleteMany();
    logger.lines.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await database.drop();
  });

  describe("odd request bodies", () => {
    it.each([SEARCH, CREATE])(
      "answers 400 for a request without a body on %s",
      async (path) => {
        const user = await createUser();

        const response = await request(app.getHttpServer())
          .post(path)
          .set(user.auth);

        expect(response.status).toBe(400);
      },
    );

    it.each([
      [SEARCH, "text/plain", SECRET],
      [CREATE, "text/plain", SECRET],
      [SEARCH, "application/json", `["${SECRET}"]`],
      [CREATE, "application/json", `["${SECRET}"]`],
      [SEARCH, "application/json", `{"query":"${SECRET}`],
      [SEARCH, "application/json", `{"query":${SECRET}}`],
    ])(
      "answers 400 on %s for %s body %s without logging it",
      async (path, type, body) => {
        const response = await postRaw(await createUser(), path, { type, body });

        expect(response.status).toBe(400);
        expect(logger.lines.join("\n")).not.toContain("geheim");
      },
    );

    it.each([SEARCH, CREATE])(
      "answers 413 for a too large body on %s without logging it",
      async (path) => {
        const response = await post(await createUser(), path, {
          query: SECRET.repeat(20_000),
        });

        expect(response.status).toBe(413);
        expect(logger.lines.join("\n")).not.toContain(SECRET);
        await expect(database.prisma.gym.count()).resolves.toBe(0);
      },
    );
  });

  describe("hostile text", () => {
    it.each([
      ["null", null, "REQUIRED"],
      ["a tab", "iron\tbox", "INVALID_CHARACTERS"],
      ["a NUL byte", "iron\u0000box", "INVALID_CHARACTERS"],
      ["a DEL character", "iron\u007fbox", "INVALID_CHARACTERS"],
      ["an array", ["iron"], "REQUIRED"],
    ])("rejects a query with %s", async (_label, query, code) => {
      const response = await post(await createUser(), SEARCH, { query });

      expect(response.status).toBe(400);
      expect((response.body as ProblemDetails).errors).toEqual([
        { field: "query", code },
      ]);
    });

    it.each([
      [{ ...IRON_BOX, city: "Kö\u0000ln" }, "city", "INVALID_CHARACTERS"],
      [{ ...IRON_BOX, name: "Iron\tBox" }, "name", "INVALID_CHARACTERS"],
      [{ ...IRON_BOX, name: 4711 }, "name", "REQUIRED"],
      [{ ...IRON_BOX, countryCode: "" }, "countryCode", "INVALID_VALUE"],
      [{ ...IRON_BOX, countryCode: ["DE"] }, "countryCode", "INVALID_VALUE"],
    ])("rejects a create of %j", async (body, field, code) => {
      const response = await post(await createUser(), CREATE, body);

      expect(response.status).toBe(400);
      expect((response.body as ProblemDetails).errors).toEqual([
        { field, code },
      ]);
    });

    it("does not fail on an unpaired surrogate", async () => {
      const user = await createUser();

      const searched = await post(user, SEARCH, { query: "iron\ud800" });
      const created = await post(user, CREATE, {
        ...IRON_BOX,
        name: "Iron\ud800",
      });

      expect(searched.status).toBeLessThan(500);
      expect(created.status).toBeLessThan(500);
    });

    it("stores SQL and wildcards in a new gym as plain text", async () => {
      const user = await createUser();
      const name = String.raw`'; DROP TABLE gyms; -- 100%_\ `.trim();

      const created = await post(user, CREATE, { ...IRON_BOX, name });
      const repeated = await post(user, CREATE, { ...IRON_BOX, name });

      expect([created.status, repeated.status]).toEqual([201, 200]);
      expect(namesOf(await search(user, "DROP TABLE"))).toEqual([name]);
      await expect(database.prisma.gym.count()).resolves.toBe(1);
    });
  });

  describe("letters outside ASCII", () => {
    it("matches umlauts in any case (FR-4)", async () => {
      await insertActive(["Übungsraum Süd"]);
      const user = await createUser();

      expect(namesOf(await search(user, "ÜBUNGSRAUM"))).toHaveLength(1);
      expect(namesOf(await search(user, "süd MÜNCHEN"))).toHaveLength(1);
    });

    it("sorts umlauts by ICU rules and prefixes in any case (FR-6)", async () => {
      await insertActive(["Zebra box", "Ärger box", "Apfel box", "BOX Zulu"]);
      const user = await createUser();

      const items = await search(user, "box");

      expect(namesOf(items)).toEqual([
        "BOX Zulu",
        "Apfel box",
        "Ärger box",
        "Zebra box",
      ]);
    });

    it("treats an umlaut duplicate in other case as the same gym (FR-11)", async () => {
      const user = await createUser();
      await post(user, CREATE, { ...IRON_BOX, name: "Übung" }).expect(201);

      await post(user, CREATE, {
        name: "ÜBUNG",
        city: "KÖLN",
        countryCode: "DE",
      }).expect(200);
    });
  });

  describe("limits", () => {
    it("counts search and create separately (FR-8, FR-14)", async () => {
      const user = await createUser();
      for (let i = 0; i < 5; i += 1) await post(user, CREATE, IRON_BOX);
      await post(user, CREATE, IRON_BOX).expect(429);

      await post(user, SEARCH, { query: "iron" }).expect(200);
    });

    it("keeps the create limit across sessions of one user (FR-14)", async () => {
      const user = await createUser();
      for (let i = 0; i < 5; i += 1) await post(user, CREATE, IRON_BOX);

      const secondSession = await startSession(user.userId);

      await post(secondSession, CREATE, IRON_BOX).expect(429);
    });

    it("creates one gym for five parallel identical requests (FR-13)", async () => {
      const user = await createUser();

      const responses = await Promise.all(
        Array.from({ length: 5 }, () => post(user, CREATE, IRON_BOX)),
      );

      const statuses = responses.map((response) => response.status).sort();
      expect(statuses).toEqual([200, 200, 200, 200, 201]);
      await expect(database.prisma.gym.count()).resolves.toBe(1);
    });
  });

  it("hides internals in the body of a 500 (FR-17)", async () => {
    const user = await createUser();
    jest
      .spyOn(database.prisma, "$queryRaw")
      .mockRejectedValueOnce(new Error(`SELECT failed for ${SECRET}`));

    const response = await post(user, SEARCH, { query: SECRET }).expect(500);

    expect(response.body).toEqual({
      type: "https://gymbros.app/problems/internal-error",
      title: "Error",
      status: 500,
      instance: SEARCH,
      code: "INTERNAL_ERROR",
      correlationId: expect.any(String) as string,
    });
  });

  it("carries a member from an empty search to a joined new gym (AC-14, AC-23)", async () => {
    const member = await createUser();
    const stranger = await createUser();
    await expect(search(member, "iron box")).resolves.toEqual([]);

    const created = await post(member, CREATE, IRON_BOX).expect(201);
    const { gym } = created.body as CreateGymResponse;
    await expect(search(member, "iron box")).resolves.toEqual([gym]);
    await request(app.getHttpServer())
      .put("/v1/me/gym-membership")
      .set(member.auth)
      .send({ gymId: gym.id, hasWellpass: false })
      .expect(200);

    const membership = await request(app.getHttpServer())
      .get("/v1/me/gym-membership")
      .set(member.auth)
      .expect(200);
    const list = await request(app.getHttpServer())
      .get(CREATE)
      .set(stranger.auth)
      .expect(200);
    expect((membership.body as GymMembershipResponse).membership?.gym).toEqual(
      gym,
    );
    await expect(search(stranger, "iron box")).resolves.toEqual([]);
    expect((list.body as GymListResponse).items).toEqual([]);
  });

  it("marks only the old list as deprecated in the OpenAPI document (FR-16)", () => {
    const { paths } = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );

    expect(paths[CREATE]?.get?.deprecated).toBe(true);
    expect(paths[CREATE]?.post?.deprecated).toBeFalsy();
    expect(paths[SEARCH]?.post?.deprecated).toBeFalsy();
  });
});
