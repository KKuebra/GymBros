import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { PrismaService } from "../prisma.service";
import { SEED_GYMS } from "./demo-data";
import { DemoPostSeeder } from "./demo-post-seeder";
import { DemoSeeder } from "./demo-seeder";
import { SeedModule } from "./seed.module";

async function upsertGyms(prisma: PrismaService): Promise<void> {
  for (const gym of SEED_GYMS) {
    await prisma.gym.upsert({
      where: { id: gym.id },
      create: gym,
      update: {
        name: gym.name,
        locationLabel: gym.locationLabel,
        isWellpass: gym.isWellpass,
      },
    });
  }
}

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ["error", "warn", "log"],
  });
  try {
    await upsertGyms(app.get(PrismaService));
    await app.get(DemoSeeder).seed();
    await app.get(DemoPostSeeder).seedToday();
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
