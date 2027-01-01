import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const MIGRATIONS_DIR = join(__dirname, "../../src/database/migrations");

/** An empty database on the server of DATABASE_URL; the role needs CREATEDB. */
export interface ScratchDatabase {
  readonly url: string;
  /** Connected to the scratch database. */
  readonly client: Client;
  /** Connected to the database of DATABASE_URL. */
  readonly admin: Client;
  readonly drop: () => Promise<void>;
}

export async function createScratchDatabase(
  prefix: string,
): Promise<ScratchDatabase> {
  const baseUrl = process.env.DATABASE_URL ?? "";
  const name = `${prefix}_${randomUUID().slice(0, 8)}`;
  const url = scratchUrl(baseUrl, name);
  const admin = new Client({ connectionString: baseUrl });
  const client = new Client({ connectionString: url });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${name}"`);
  await client.connect();
  const drop = async (): Promise<void> => {
    await client.end();
    await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await admin.end();
  };
  return { url, client, admin, drop };
}

/** All migration folders in the order Prisma applies them. */
export function migrationNames(): string[] {
  return readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export async function applyMigration(
  client: Client,
  name: string,
): Promise<void> {
  const file = join(MIGRATIONS_DIR, name, "migration.sql");
  await client.query(readFileSync(file, "utf8"));
}

function scratchUrl(baseUrl: string, database: string): string {
  const url = new URL(baseUrl);
  url.pathname = `/${database}`;
  return url.toString();
}
