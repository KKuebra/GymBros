import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Module } from "@nestjs/common";
import { AppModule } from "../../app.module";
import { AuthModule } from "../../modules/auth/auth.module";
import { GymMembershipModule } from "../../modules/gym-membership/gym-membership.module";
import { LevelFormModule } from "../../modules/level-form/level-form.module";
import { ProfileModule } from "../../modules/profile/profile.module";
import { SwipeModule } from "../../modules/swipe/swipe.module";
import { VisibilityModule } from "../../modules/visibility/visibility.module";
import { PrismaService } from "../prisma.service";
import { SEED_GYMS } from "./demo-data";
import { DemoAccounts, DemoOnboarding, DemoSeeder } from "./demo-seeder";

/** Seeder providers live in their own module so the app itself never loads them. */
@Module({
  imports: [
    AppModule,
    AuthModule,
    GymMembershipModule,
    LevelFormModule,
    ProfileModule,
    SwipeModule,
    VisibilityModule,
  ],
  providers: [DemoOnboarding, DemoAccounts, DemoSeeder],
})
class SeedModule {}

async function upsertGyms(prisma: PrismaService): Promise<void> {
  for (const gym of SEED_GYMS) {
    await prisma.gym.upsert({
      where: { id: gym.id },
      create: gym,
      update: { name: gym.name, locationLabel: gym.locationLabel },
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
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
