import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

const LOCAL_ENV_FILE = ".env";

// Prisma 7 no longer loads .env files. Locally we load apps/api/.env with
// Node's built-in loader; variables already set (Docker, CI) take precedence.
if (existsSync(LOCAL_ENV_FILE)) {
  process.loadEnvFile(LOCAL_ENV_FILE);
}

export default defineConfig({
  schema: "src/database/schema.prisma",
  migrations: { path: "src/database/migrations" },
  // `prisma generate` runs on install without a database, so an absent URL
  // must not fail here. Commands that connect still need DATABASE_URL.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
