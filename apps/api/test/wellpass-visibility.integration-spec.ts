import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import { SeedModule } from "../src/database/seed/seed.module";
import type { DemoUser, SeedGym } from "../src/database/seed/demo-data";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { PrismaService } from "../src/database/prisma.service";
import { ValidationFailedError } from "../src/common/problem/domain-error";
import { AuthService } from "../src/modules/auth/auth.service";
import { GymMembershipService } from "../src/modules/gym-membership/gym-membership.service";
import { PublicCardService } from "../src/modules/profile/public-card.service";
import { VisibilityService } from "../src/modules/visibility/visibility.service";

// Runs against the real PostgreSQL from DATABASE_URL.
describe("Wellpass without gym (D39, integration)", () => {
  let app: INestApplication;
  const users = new Map<string, string>();

  const newGym = (label: string, isWellpass: boolean): SeedGym => ({
    id: randomUUID(),
    name: `${label} ${randomUUID()}`,
    city: "Test",
    countryCode: "DE",
    source: "curated",
    isWellpass,
  });
  const gymA = newGym("Wellpass Gym A", true);
  const gymB = newGym("Wellpass Gym B", true);
  const gymC = newGym("Plain Gym C", false);

  async function createUser(name: string, gym: SeedGym | null): Promise<void> {
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email: `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@wellpass.test`,
      password: "Sup3rGeheim!",
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    const person: DemoUser = {
      email: "unused@wellpass.test",
      displayName: name,
      color: "#336699",
      gym,
      likesEveryone: false,
      assessments: [{ sportId: "fitness", scores: [2, 2, 2] }],
      goals: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    };
    await app.get(DemoOnboarding).complete(outcome.userId, person);
    users.set(name, outcome.userId);
  }

  /** Names of the test users the viewer sees (other DB users are ignored). */
  async function visibleTo(viewer: string): Promise<string[]> {
    const ids = await app
      .get(VisibilityService)
      .listVisibleUserIds(users.get(viewer) ?? "");
    return [...users].filter(([, id]) => ids.includes(id)).map(([n]) => n);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [SeedModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    for (const gym of [gymA, gymB, gymC]) {
      await app.get(PrismaService).gym.create({ data: gym });
    }
    await createUser("W1", null);
    await createUser("W2", null);
    await createUser("A1", gymA);
    await createUser("A2", gymA);
    await createUser("B1", gymB);
    await createUser("C1", gymC);
    await createUser("C2", gymC);
  });

  afterAll(async () => {
    // Wellpass test users would otherwise show up in a developer's real deck.
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({
      where: { id: { in: [...users.values()] } },
    });
    await prisma.gym.deleteMany({
      where: { id: { in: [gymA.id, gymB.id, gymC.id] } },
    });
    await app.close();
  });

  it("shows a Wellpass user other Wellpass users and Wellpass gym members", async () => {
    expect((await visibleTo("W1")).sort()).toEqual(["A1", "A2", "B1", "W2"]);
  });

  it("shows a member of a Wellpass gym the own gym and Wellpass users", async () => {
    expect((await visibleTo("A1")).sort()).toEqual(["A2", "W1", "W2"]);
  });

  it("shows a member of a non-Wellpass gym only the own gym", async () => {
    expect(await visibleTo("C1")).toEqual(["C2"]);
  });

  it("labels a Wellpass user with Wellpass and others with the gym name", async () => {
    const ids = ["W1", "A1"].map((name) => users.get(name) ?? "");
    const cards = await app.get(PublicCardService).getPublicCards(ids);
    expect(cards.get(ids[0] ?? "")?.gymName).toBe("Wellpass");
    expect(cards.get(ids[1] ?? "")?.gymName).toBe(gymA.name);
  });

  describe("gym membership rules", () => {
    const put = (body: { gymId?: string; hasWellpass: boolean }) =>
      app.get(GymMembershipService).put(users.get("W1") ?? "", body);

    it("rejects a gym together with Wellpass", async () => {
      await expect(put({ gymId: gymC.id, hasWellpass: true })).rejects.toThrow(
        ValidationFailedError,
      );
    });

    it("rejects no gym without Wellpass", async () => {
      await expect(put({ hasWellpass: false })).rejects.toThrow(
        ValidationFailedError,
      );
    });

    it("lets a user switch from a gym to Wellpass and back", async () => {
      const service = app.get(GymMembershipService);
      const userId = users.get("C2") ?? "";
      await service.put(userId, { hasWellpass: true });
      expect((await service.get(userId)).membership?.gym).toBeNull();
      await service.put(userId, { gymId: gymC.id, hasWellpass: false });
      expect((await service.get(userId)).membership?.gym?.id).toBe(gymC.id);
    });
  });

  describe("database CHECK gym_memberships_gym_xor_wellpass_check", () => {
    const insert = (gymId: string | null, hasWellpass: boolean) =>
      app.get(PrismaService).$executeRaw`
        UPDATE gym_memberships
        SET gym_id = ${gymId}::uuid, has_wellpass = ${hasWellpass}
        WHERE user_id = ${users.get("C1") ?? ""}::uuid`;

    it("rejects neither gym nor Wellpass", async () => {
      await expect(insert(null, false)).rejects.toThrow(
        /gym_memberships_gym_xor_wellpass_check/,
      );
    });

    it("rejects a gym together with Wellpass", async () => {
      await expect(insert(gymC.id, true)).rejects.toThrow(
        /gym_memberships_gym_xor_wellpass_check/,
      );
    });
  });
});
