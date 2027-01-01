import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type {
  CreateGymResponse,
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

interface TestUser {
  readonly userId: string;
  readonly auth: { Authorization: string };
}

async function createUser(app: INestApplication<App>): Promise<TestUser> {
  const auth = app.get(AuthService);
  const outcome = await auth.registerUnverified({
    email: `gb029-${randomUUID().slice(0, 8)}@gym-selection.test`,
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
    auth: { Authorization: `Bearer ${accessToken}` },
  };
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("PUT /v1/me/gym-membership with searched and created gyms (integration)", () => {
  let app: INestApplication<App>;
  let userA: TestUser;
  let userB: TestUser;
  const tag = `GB029 ${randomUUID().slice(0, 8)}`;
  const gymIds: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function insertGym(name: string, status: string): Promise<string> {
    const gym = await app.get(PrismaService).gym.create({
      data: {
        name: `${tag} ${name}`,
        city: "Köln",
        countryCode: "DE",
        source: "curated",
        status,
      },
    });
    gymIds.push(gym.id);
    return gym.id;
  }

  async function createPendingGym(
    user: TestUser,
    name: string,
  ): Promise<string> {
    const response = await http()
      .post("/v1/gyms")
      .set(user.auth)
      .send({ name: `${tag} ${name}`, city: "Köln", countryCode: "DE" })
      .expect(201);
    return (response.body as CreateGymResponse).gym.id;
  }

  const join = (user: TestUser, gymId: string): request.Test =>
    http()
      .put("/v1/me/gym-membership")
      .set(user.auth)
      .send({ gymId, hasWellpass: false });

  async function membershipOf(user: TestUser): Promise<GymMembershipResponse> {
    const response = await http()
      .get("/v1/me/gym-membership")
      .set(user.auth)
      .expect(200);
    return response.body as GymMembershipResponse;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    userA = await createUser(app);
    userB = await createUser(app);
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({
      where: { id: { in: [userA.userId, userB.userId] } },
    });
    await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
    await app.close();
  });

  it("accepts the caller's own pending gym (AC-23)", async () => {
    const gymId = await createPendingGym(userA, "Own Box");

    await join(userA, gymId).expect(200);

    const { membership } = await membershipOf(userA);
    expect(membership?.gym).toMatchObject({ id: gymId, status: "pending" });
  });

  it("rejects foreign pending, hidden and unknown gyms and keeps the membership (AC-24)", async () => {
    await join(userA, await insertGym("Before", "active")).expect(200);
    const before = await membershipOf(userA);
    const rejected = [
      await createPendingGym(userB, "Foreign Box"),
      await insertGym("Hidden", "hidden"),
      randomUUID(),
    ];

    for (const gymId of rejected) {
      const response = await join(userA, gymId).expect(400);
      expect(response.body as ProblemDetails).toMatchObject({
        code: "VALIDATION_ERROR",
        errors: [{ field: "gymId", code: "UNKNOWN_GYM" }],
      });
    }

    await expect(membershipOf(userA)).resolves.toEqual(before);
  });

  it("changes the membership to an active gym found by search (AC-25)", async () => {
    await join(userA, await insertGym("Alpha", "active")).expect(200);
    const bravoId = await insertGym("Bravo", "active");
    const found = await http()
      .post("/v1/gym-searches")
      .set(userA.auth)
      .send({ query: `${tag} bravo` })
      .expect(200);
    const { items } = found.body as GymSearchResponse;
    expect(items.map((gym) => gym.id)).toEqual([bravoId]);

    await join(userA, bravoId).expect(200);

    const { membership } = await membershipOf(userA);
    expect(membership).toEqual({ gym: items[0], hasWellpass: false });
  });
});

// Own database: the list must contain exactly the gyms of this test.
describe("deprecated GET /v1/gyms (integration)", () => {
  let app: INestApplication<App>;
  let database: ScratchDatabase;

  beforeAll(async () => {
    database = await createScratchDatabase("gb029_list");
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(database.prisma)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  }, SCRATCH_DATABASE_TIMEOUT_MS);

  afterAll(async () => {
    await app.close();
    await database.drop();
  });

  it("lists exactly the active curated gyms, sorted by name (AC-26)", async () => {
    const user = await createUser(app);
    const german = { city: "München", countryCode: "DE" };
    const curatedNames = Array.from(
      { length: 9 },
      (_, index) => `Curated ${index + 1}`,
    );
    await database.prisma.gym.createMany({
      data: [
        ...curatedNames
          .map((name) => ({ ...german, name, source: "curated" }))
          .reverse(),
        { ...german, name: "Osm 1", source: "osm", osmType: "node", osmId: 1n },
        { ...german, name: "Osm 2", source: "osm", osmType: "node", osmId: 2n },
        {
          ...german,
          name: "Own Pending",
          source: "user",
          status: "pending",
          createdByUserId: user.userId,
        },
        {
          ...german,
          name: "GymBro Review",
          source: "curated",
          status: "hidden",
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get("/v1/gyms")
      .set(user.auth)
      .expect(200);

    const { items } = response.body as GymListResponse;
    expect(items.map((gym) => gym.name)).toEqual(curatedNames);
    expect(items.map((gym) => gym.locationLabel)).toEqual(
      items.map((gym) => gym.city),
    );
  });

  it("answers 401 without a token (AC-26)", async () => {
    await request(app.getHttpServer()).get("/v1/gyms").expect(401);
  });
});
