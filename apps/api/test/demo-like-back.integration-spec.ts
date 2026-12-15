import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import { SeedModule } from "../src/database/seed/seed.module";
import { DEMO_USERS, SEED_GYMS } from "../src/database/seed/demo-data";
import type { DemoUser } from "../src/database/seed/demo-data";
import { DemoOnboarding, DemoSeeder } from "../src/database/seed/demo-seeder";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";
import { ReceivedLikesService } from "../src/modules/swipe/received-likes.service";
import { SwipeService } from "../src/modules/swipe/swipe.service";

// Runs against the real PostgreSQL from DATABASE_URL.
// The seed creates about 80 users; a first run on an empty database takes a while.
const SEED_TIMEOUT_MS = 120_000;

describe("demo like-back tooling (integration)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [SeedModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    for (const gym of SEED_GYMS) {
      await app.get(PrismaService).gym.upsert({
        where: { id: gym.id },
        create: gym,
        update: gym,
      });
    }
  });

  afterAll(async () => {
    await app.close();
  });

  async function onboardNewUser(
    email = `like-back-${randomUUID().slice(0, 8)}@flow.test`,
  ): Promise<string> {
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email,
      password: "Sup3rGeheim!",
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    const person: DemoUser = {
      ...(DEMO_USERS[0] as DemoUser),
      displayName: "Newcomer",
    };
    await app.get(DemoOnboarding).complete(outcome.userId, person);
    return outcome.userId;
  }

  it(
    "makes the likes-everyone demo users like a user who onboarded after the seed",
    async () => {
      await app.get(DemoSeeder).seed();
      const newcomerId = await onboardNewUser();

      await app.get(DemoSeeder).likeBack();

      const mia = await app
        .get(AuthService)
        .findAccount(DEMO_USERS[0]?.email ?? "");
      const result = await app
        .get(SwipeService)
        .decide(newcomerId, mia?.userId ?? "", "like");
      expect(result.response.match).not.toBeNull();
    },
    SEED_TIMEOUT_MS,
  );

  it(
    "likes only the named account and lists the likers as received likes",
    async () => {
      await app.get(DemoSeeder).seed();
      const bystanderId = await onboardNewUser();
      const email = `like-back-${randomUUID().slice(0, 8)}@flow.test`;
      const ownId = await onboardNewUser(email);

      await app.get(DemoSeeder).likeBack(email);

      const own = await app.get(ReceivedLikesService).list(ownId);
      expect(own.items.length).toBeGreaterThanOrEqual(5);
      const bystander = await app.get(ReceivedLikesService).list(bystanderId);
      expect(bystander.items).toEqual([]);
    },
    SEED_TIMEOUT_MS,
  );

  it("fails clearly for an unknown e-mail", async () => {
    await expect(
      app.get(DemoSeeder).likeBack("nobody@flow.test"),
    ).rejects.toThrow("No account found");
  });
});
