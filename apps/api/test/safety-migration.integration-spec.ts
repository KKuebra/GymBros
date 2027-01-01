import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

// AC-3: builds the pre-GB-035 schema in a scratch database, inserts data, applies the safety
// migration and compares every old table. Needs CREATE DATABASE (the validation and local users
// are superusers). Runs against the server of DATABASE_URL.

const MIGRATIONS_DIR = join(__dirname, "../src/database/migrations");
const NEW_MIGRATION = "20270101090000_safety";
const SETUP_TIMEOUT_MS = 60_000;
const NEW_TABLES = [
  "auto_hides",
  "blocks",
  "personal_hides",
  "report_messages",
  "reports",
];

/** Table name to all of its rows as JSON text. */
type Snapshot = Record<string, string>;

function migrationSql(name: string): string {
  return readFileSync(join(MIGRATIONS_DIR, name, "migration.sql"), "utf8");
}

function migrationsBefore(target: string): string[] {
  return readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name < target)
    .map((entry) => entry.name)
    .sort();
}

function scratchUrl(baseUrl: string, database: string): string {
  const url = new URL(baseUrl);
  url.pathname = `/${database}`;
  return url.toString();
}

describe("safety migration keeps existing data (integration)", () => {
  const baseUrl = process.env.DATABASE_URL ?? "";
  const database = `gb035_migration_${randomUUID().slice(0, 8)}`;
  const admin = new Client({ connectionString: baseUrl });
  const scratch = new Client({
    connectionString: scratchUrl(baseUrl, database),
  });
  let before: Snapshot;
  let after: Snapshot;

  async function insertUser(): Promise<string> {
    const id = randomUUID();
    await scratch.query(
      `INSERT INTO users (id, email, password_hash, age_confirmed_at, terms_version,
                          terms_accepted_at, updated_at)
       VALUES ($1, $2, '$argon2id$test', now(), 'test', now(), now())`,
      [id, `gb035-${id}@migration.test`],
    );
    return id;
  }

  /** Two people who liked each other, with a match and a message. */
  async function seedOldState(): Promise<void> {
    const [userA, userB] = [await insertUser(), await insertUser()];
    const matchId = randomUUID();
    await scratch.query(
      `INSERT INTO swipe_decisions (swiper_id, target_id, decision)
       VALUES ($1, $2, 'like'), ($2, $1, 'like')`,
      [userA, userB],
    );
    await scratch.query(
      "INSERT INTO matches (id, updated_at) VALUES ($1, now())",
      [matchId],
    );
    await scratch.query(
      `INSERT INTO match_members (match_id, user_id, updated_at)
       VALUES ($1, $2, now()), ($1, $3, now())`,
      [matchId, userA, userB],
    );
    await scratch.query(
      `INSERT INTO messages (match_id, sender_id, client_message_id, body)
       VALUES ($1, $2, $3, 'Hallo')`,
      [matchId, userA, randomUUID()],
    );
  }

  async function takeSnapshot(): Promise<Snapshot> {
    const tables = await scratch.query<{ name: string }>(
      `SELECT tablename::text AS name FROM pg_tables
       WHERE schemaname = 'public' ORDER BY tablename`,
    );
    const snapshot: Snapshot = {};
    for (const { name } of tables.rows) {
      const result = await scratch.query<{ content: string }>(
        `SELECT coalesce(json_agg(t ORDER BY t::text), '[]')::text AS content FROM "${name}" t`,
      );
      snapshot[name] = result.rows[0]?.content ?? "";
    }
    return snapshot;
  }

  beforeAll(async () => {
    await admin.connect();
    await admin.query(`CREATE DATABASE "${database}"`);
    await scratch.connect();
    for (const name of migrationsBefore(NEW_MIGRATION)) {
      await scratch.query(migrationSql(name));
    }
    await seedOldState();
    before = await takeSnapshot();
    await scratch.query(migrationSql(NEW_MIGRATION));
    after = await takeSnapshot();
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await scratch.end();
    await admin.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
    await admin.end();
  });

  it("changes no existing table or row (AC-3)", () => {
    expect(before["messages"]).toContain("Hallo");
    expect(after).toMatchObject(before);
  });

  it("adds exactly the five safety tables, all empty (AC-3)", () => {
    const added = Object.keys(after).filter((name) => !(name in before));

    expect(added).toEqual(NEW_TABLES);
    expect(added.map((name) => after[name])).toEqual(
      NEW_TABLES.map(() => "[]"),
    );
  });

  it("is recorded once by Prisma in the test database (AC-3)", async () => {
    const result = await admin.query(
      `SELECT 1 FROM _prisma_migrations
       WHERE migration_name = $1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL`,
      [NEW_MIGRATION],
    );

    expect(result.rowCount).toBe(1);
  });
});
