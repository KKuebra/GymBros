import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ConfigService } from "@nestjs/config";
import { Client } from "pg";
import type { EnvironmentVariables } from "../../src/config/environment";
import { PrismaService } from "../../src/database/prisma.service";

const MIGRATIONS_DIR = join(__dirname, "../../src/database/migrations");

/** Creating and migrating a database takes longer than Jest's default timeout. */
export const SCRATCH_DATABASE_TIMEOUT_MS = 60_000;

export interface ScratchDatabase {
  /** Use with `overrideProvider(PrismaService).useValue(…)`. */
  readonly prisma: PrismaService;
  /** Call after `app.close()`. */
  drop(): Promise<void>;
}

async function withClient(
  connectionString: string,
  work: (client: Client) => Promise<unknown>,
): Promise<void> {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

async function applyMigrations(client: Client): Promise<void> {
  const names = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const name of names) {
    await client.query(
      readFileSync(join(MIGRATIONS_DIR, name, "migration.sql"), "utf8"),
    );
  }
}

/**
 * An empty, migrated database on the server of DATABASE_URL, for suites that
 * assert exact result sets. Needs the CREATEDB privilege.
 */
export async function createScratchDatabase(
  label: string,
): Promise<ScratchDatabase> {
  const baseUrl = process.env.DATABASE_URL ?? "";
  const database = `${label}_${randomUUID().slice(0, 8)}`;
  const url = new URL(baseUrl);
  url.pathname = `/${database}`;
  await withClient(baseUrl, (admin) =>
    admin.query(`CREATE DATABASE "${database}"`),
  );
  await withClient(url.toString(), applyMigrations);
  const prisma = new PrismaService(
    new ConfigService<EnvironmentVariables, true>({
      DATABASE_URL: url.toString(),
    }),
  );
  return {
    prisma,
    async drop() {
      await prisma.$disconnect();
      await withClient(baseUrl, (admin) =>
        admin.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`),
      );
    },
  };
}
