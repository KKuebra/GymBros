import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { AppConfigModule } from "../src/config/app-config.module";
import { DatabaseModule } from "../src/database/database.module";
import { PrismaService } from "../src/database/prisma.service";
import { GymSeeder } from "../src/database/seed/gym-seeder";

// Runs against the real PostgreSQL from DATABASE_URL.
describe("production gym seed (integration)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, DatabaseModule],
      providers: [GymSeeder],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("is idempotent and updates the Wellpass flag in place", async () => {
    const name = `Seed Gym ${randomUUID().slice(0, 8)}`;
    const gym = { name, city: "Teststadt", isWellpass: false };
    const seeder = app.get(GymSeeder);

    await seeder.seed([gym]);
    await seeder.seed([{ ...gym, isWellpass: true }]);

    const rows = await app
      .get(PrismaService)
      .gym.findMany({ where: { name, city: "Teststadt" } });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.isWellpass).toBe(true);
    expect(rows[0]?.countryCode).toBe("DE");
    expect(rows[0]?.source).toBe("curated");
  });
});
