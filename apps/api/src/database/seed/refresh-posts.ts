import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DemoPostSeeder } from "./demo-post-seeder";
import { refuseInProduction } from "./production-guard";
import { SeedModule } from "./seed.module";

/** Dev-only: demo users post for today (the community feed resets every day). */
async function main(): Promise<void> {
  refuseInProduction("demo:refresh-posts");
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ["error", "warn", "log"],
  });
  try {
    await app.get(DemoPostSeeder).seedToday();
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
