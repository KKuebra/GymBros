import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppConfigModule } from "../../config/app-config.module";
import { DatabaseModule } from "../database.module";
import { assertNoPlaceholder, GymSeeder } from "./gym-seeder";
import { PRODUCTION_GYMS } from "./gyms.production";

/** Only config and database: no mail, no HTTP, no demo providers. */
@Module({
  imports: [AppConfigModule, DatabaseModule],
  providers: [GymSeeder],
})
class GymSeedModule {}

/** The seed for every environment (`db:seed:gyms`): the real gyms only, no demo data. */
async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    assertNoPlaceholder(PRODUCTION_GYMS);
  }
  const app = await NestFactory.createApplicationContext(GymSeedModule, {
    logger: ["error", "warn", "log"],
  });
  try {
    await app.get(GymSeeder).seed(PRODUCTION_GYMS);
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
