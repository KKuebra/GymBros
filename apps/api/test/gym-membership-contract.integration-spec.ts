import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { GymListResponse, GymMembershipResponse } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";

const PASSWORD = "Sup3rGeheim!";

// Runs against the real PostgreSQL from DATABASE_URL.
describe("extended Gym contract (integration)", () => {
  let app: INestApplication<App>;
  let auth: { Authorization: string };
  let userId: string;
  const tag = `GB027 ${randomUUID().slice(0, 8)}`;
  const gymIds: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());
  const prisma = (): PrismaService => app.get(PrismaService);

  async function createGym(name: string, city: string | null): Promise<string> {
    const gym = await prisma().gym.create({
      data: { name, city, countryCode: "DE", source: "curated" },
    });
    gymIds.push(gym.id);
    return gym.id;
  }

  /** The App Review gym is created by SQL only (GB-038). */
  async function createHiddenGym(): Promise<string> {
    const rows = await prisma().$queryRaw<{ id: string }[]>`
      INSERT INTO gyms (name, city, country_code, source, status, updated_at)
      VALUES (${`${tag} Review Gym`}, 'München', 'DE', 'curated', 'hidden', now())
      RETURNING id::text AS id`;
    const id = rows[0]?.id ?? "";
    gymIds.push(id);
    return id;
  }

  async function createOsmGym(): Promise<string> {
    const gym = await prisma().gym.create({
      data: {
        name: `${tag} OSM`,
        city: "Köln",
        countryCode: "DE",
        source: "osm",
        osmType: "node",
        osmId: Date.now(),
      },
    });
    gymIds.push(gym.id);
    return gym.id;
  }

  async function signIn(): Promise<void> {
    const email = `gb027-${randomUUID().slice(0, 8)}@contract.test`;
    const service = app.get(AuthService);
    const outcome = await service.registerUnverified({
      email,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await service.markEmailVerified(outcome.userId);
    const session = await http()
      .post("/v1/auth/sessions")
      .send({ email, password: PASSWORD })
      .expect(200);
    const { accessToken } = session.body as { accessToken: string };
    userId = outcome.userId;
    auth = { Authorization: `Bearer ${accessToken}` };
  }

  async function membershipWith(gymId: string): Promise<GymMembershipResponse> {
    await http()
      .put("/v1/me/gym-membership")
      .set(auth)
      .send({ gymId, hasWellpass: false })
      .expect(200);
    return getMembership();
  }

  async function getMembership(): Promise<GymMembershipResponse> {
    const response = await http()
      .get("/v1/me/gym-membership")
      .set(auth)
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
    await signIn();
  });

  afterAll(async () => {
    await prisma().user.delete({ where: { id: userId } });
    await prisma().gym.deleteMany({ where: { id: { in: gymIds } } });
    await app.close();
  });

  it("returns city, country, status and the location label (AC-12)", async () => {
    const gymId = await createGym("Fitness First München Laim", "München");

    const { membership } = await membershipWith(gymId);

    expect(membership?.gym).toEqual({
      id: gymId,
      name: "Fitness First München Laim",
      city: "München",
      countryCode: "DE",
      isWellpass: false,
      status: "active",
      locationLabel: "München",
    });
    expect(membership?.gym).not.toHaveProperty("createdByUserId");
  });

  it("returns city null and an empty location label for a gym without city (AC-12)", async () => {
    const gymId = await createGym(`${tag} Ohne Stadt`, null);

    const { membership } = await membershipWith(gymId);

    expect(membership?.gym?.city).toBeNull();
    expect(membership?.gym?.locationLabel).toBe("");
  });

  it("sends the hidden review gym as active, without any trace of hidden (AC-16)", async () => {
    const gymId = await createHiddenGym();
    // PUT rejects a hidden gym (GB-029 FR-15); GB-038 creates this membership directly.
    await prisma().gymMembership.upsert({
      where: { userId },
      create: { userId, gymId, hasWellpass: false },
      update: { gymId, hasWellpass: false },
    });

    const body = await getMembership();

    expect(body.membership?.gym?.id).toBe(gymId);
    expect(body.membership?.gym?.status).toBe("active");
    expect(JSON.stringify(body)).not.toContain("hidden");
  });

  it("lists active gyms with the extended fields and never the hidden gym (FR-15)", async () => {
    const activeId = await createGym(`${tag} Liste`, "Köln");
    const hiddenId = await createHiddenGym();

    const response = await http().get("/v1/gyms").set(auth).expect(200);

    const { items } = response.body as GymListResponse;
    expect(items.find((gym) => gym.id === activeId)).toEqual({
      id: activeId,
      name: `${tag} Liste`,
      city: "Köln",
      countryCode: "DE",
      isWellpass: false,
      status: "active",
      locationLabel: "Köln",
    });
    expect(items.some((gym) => gym.id === hiddenId)).toBe(false);
  });

  it("lists curated gyms only, no active OSM gym (GB-028)", async () => {
    const curatedId = await createGym(`${tag} Kuratiert`, "Köln");
    const osmId = await createOsmGym();

    const response = await http().get("/v1/gyms").set(auth).expect(200);

    const ids = (response.body as GymListResponse).items.map((gym) => gym.id);
    expect(ids).toContain(curatedId);
    expect(ids).not.toContain(osmId);
  });
});
