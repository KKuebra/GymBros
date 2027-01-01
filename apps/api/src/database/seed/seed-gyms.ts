import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppConfigModule } from "../../config/app-config.module";
import { DatabaseModule } from "../database.module";
import { GymSeeder } from "./gym-seeder";
import { CURATED_GYMS } from "./gyms.curated";
import { OSM_GYMS_FILE, readOsmGymDataset } from "./osm/osm-gym-dataset";

/** Only config and database: no mail, no HTTP, no demo providers. */
@Module({
  imports: [AppConfigModule, DatabaseModule],
  providers: [GymSeeder],
})
class GymSeedModule {}

/** The seed for every environment (`db:seed:gyms`): curated and OSM gyms, no demo data. */
async function main(): Promise<void> {
  const { rows } = readOsmGymDataset(OSM_GYMS_FILE);
  const app = await NestFactory.createApplicationContext(GymSeedModule, {
    logger: ["error", "warn", "log"],
  });
  try {
    await app.get(GymSeeder).seed(CURATED_GYMS, rows);
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
