import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DemoSeeder } from "./demo-seeder";
import { SeedModule } from "./seed.module";

/**
 * Dev-only: demo users like everyone who has finished onboarding since the seed ran.
 * Optional argument: the e-mail of your own account, to like only that one.
 */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ["error", "warn", "log"],
  });
  try {
    await app.get(DemoSeeder).likeBack(process.argv[2]);
  } finally {
    await app.close();
  }
}

// Rejects on failure; Node then exits non-zero.
void main();
