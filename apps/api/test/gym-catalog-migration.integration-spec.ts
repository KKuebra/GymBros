import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ConfigService } from "@nestjs/config";
import type { GymMembership } from "@gymbro/shared";
import type { TestingModule } from "@nestjs/testing";
import { Test } from "@nestjs/testing";
import { Client } from "pg";
import { RateLimitModule } from "../src/common/rate-limit/rate-limit.module";
import { ClockModule } from "../src/common/time/clock";
import { AppConfigModule } from "../src/config/app-config.module";
import type { EnvironmentVariables } from "../src/config/environment";
import { DatabaseModule } from "../src/database/database.module";
import { PrismaService } from "../src/database/prisma.service";
import { PRODUCTION_GYMS } from "../src/database/seed/gyms.production";
import { GymMembershipModule } from "../src/modules/gym-membership/gym-membership.module";
import { GymMembershipService } from "../src/modules/gym-membership/gym-membership.service";

// AC-1 / AC-2: builds the pre-GB-027 schema in a scratch database (all migrations before the new
// one), inserts the old state, applies the new migration and compares. Needs CREATE DATABASE
// (the validation and local users are superusers). Runs against the server of DATABASE_URL.

const MIGRATIONS_DIR = join(__dirname, "../src/database/migrations");
const NEW_MIGRATION = "20261228090000_gym_catalog_country_status";
const MAX_MIGRATION_MS = 10_000;
const SETUP_TIMEOUT_MS = 60_000;

interface OldGym {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
  readonly isWellpass: boolean;
}

// A type alias (not an interface) so it satisfies pg's QueryResultRow index signature.
type MembershipRow = {
  readonly userId: string;
  readonly gymId: string | null;
  readonly hasWellpass: boolean;
};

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

describe("gym catalog migration keeps existing data (integration)", () => {
  const baseUrl = process.env.DATABASE_URL ?? "";
  const database = `gb027_migration_${randomUUID().slice(0, 8)}`;
  const admin = new Client({ connectionString: baseUrl });
  const scratch = new Client({ connectionString: scratchUrl(baseUrl, database) });
  let oldGyms: OldGym[];
  let oldMemberships: MembershipRow[];
  let migrationMs: number;

  async function insertOldGyms(): Promise<void> {
    for (const gym of oldGyms) {
      await scratch.query(
        `INSERT INTO gyms (id, name, location_label, is_wellpass, updated_at)
         VALUES ($1, $2, $3, $4, now())`,
        [gym.id, gym.name, gym.locationLabel, gym.isWellpass],
      );
    }
  }

  async function insertUser(gymId: string | null): Promise<void> {
    const user = await scratch.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, age_confirmed_at, terms_version,
                          terms_accepted_at, updated_at)
       VALUES ($1, '$argon2id$test', now(), '2026-12-draft', now(), now())
       RETURNING id::text AS id`,
      [`gb027-${randomUUID()}@migration.test`],
    );
    await scratch.query(
      `INSERT INTO gym_memberships (user_id, gym_id, has_wellpass, updated_at)
       VALUES ($1, $2, $3, now())`,
      [user.rows[0]?.id, gymId, gymId === null],
    );
  }

  async function readMemberships(): Promise<MembershipRow[]> {
    const result = await scratch.query<MembershipRow>(
      `SELECT user_id::text AS "userId", gym_id::text AS "gymId",
              has_wellpass AS "hasWellpass"
       FROM gym_memberships ORDER BY user_id`,
    );
    return result.rows;
  }

  /** The old state: 9 curated gyms (one Wellpass), 5 members and 2 Wellpass users. */
  async function seedOldState(): Promise<void> {
    oldGyms = PRODUCTION_GYMS.map((gym, index) => ({
      id: randomUUID(),
      name: gym.name,
      locationLabel: gym.city,
      isWellpass: index === 0,
    }));
    await insertOldGyms();
    for (const gym of oldGyms.slice(0, 5)) await insertUser(gym.id);
    for (let i = 0; i < 2; i++) await insertUser(null);
    oldMemberships = await readMemberships();
  }

  async function readMembershipsThroughApi(): Promise<
    (GymMembership | null)[]
  > {
    const prisma = new PrismaService(
      new ConfigService<EnvironmentVariables, true>({
        DATABASE_URL: scratchUrl(baseUrl, database),
      }),
    );
    const moduleRef: TestingModule = await Test.createTestingModule({
      // Clock and rate limit: the gym controllers use `@UserRateLimit`.
      imports: [
        AppConfigModule,
        ClockModule,
        DatabaseModule,
        RateLimitModule,
        GymMembershipModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    try {
      const service = moduleRef.get(GymMembershipService);
      const responses = await Promise.all(
        oldMemberships.map((row) => service.get(row.userId)),
      );
      return responses.map((response) => response.membership);
    } finally {
      await moduleRef.close();
      await prisma.$disconnect();
    }
  }

  beforeAll(async () => {
    await admin.connect();
    await admin.query(`CREATE DATABASE "${database}"`);
    await scratch.connect();
    for (const name of migrationsBefore(NEW_MIGRATION)) {
      await scratch.query(migrationSql(name));
    }
    await seedOldState();
    const started = Date.now();
    await scratch.query(migrationSql(NEW_MIGRATION));
    migrationMs = Date.now() - started;
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await scratch.end();
    await admin.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
    await admin.end();
  });

  it("migrates the gyms as German, curated and active without changing them (AC-1)", async () => {
    const result = await scratch.query<Record<string, unknown>>(
      `SELECT id::text AS id, name, city, is_wellpass AS "isWellpass",
              country_code AS "countryCode", source, status,
              osm_type AS "osmType", osm_id AS "osmId"
       FROM gyms ORDER BY id::text COLLATE "C"`,
    );

    const expected = [...oldGyms]
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .map((gym) => ({
        id: gym.id,
        name: gym.name,
        city: gym.locationLabel,
        isWellpass: gym.isWellpass,
        countryCode: "DE",
        source: "curated",
        status: "active",
        osmType: null,
        osmId: null,
      }));
    expect(result.rows).toEqual(expected);
  });

  it("keeps every membership and each user's gym (AC-1)", async () => {
    expect(await readMemberships()).toEqual(oldMemberships);
  });

  it("returns the old gym fields unchanged in the membership response (AC-2)", async () => {
    const memberships = await readMembershipsThroughApi();

    const oldFieldsOf = (membership: GymMembership | null) => ({
      hasWellpass: membership?.hasWellpass,
      gym: membership?.gym
        ? {
            id: membership.gym.id,
            name: membership.gym.name,
            locationLabel: membership.gym.locationLabel,
            isWellpass: membership.gym.isWellpass,
          }
        : null,
    });
    const expected = oldMemberships.map((row) => ({
      hasWellpass: row.hasWellpass,
      gym: oldGyms.find((gym) => gym.id === row.gymId) ?? null,
    }));
    expect(memberships.map(oldFieldsOf)).toEqual(expected);
  });

  it("finishes the migration in under 10 seconds", () => {
    expect(migrationMs).toBeLessThan(MAX_MIGRATION_MS);
  });

  it("is recorded once by Prisma in the test database (no second apply)", async () => {
    const result = await admin.query(
      `SELECT 1 FROM _prisma_migrations
       WHERE migration_name = $1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL`,
      [NEW_MIGRATION],
    );

    expect(result.rowCount).toBe(1);
  });
});
