import { randomUUID } from "node:crypto";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EnvironmentVariables } from "../src/config/environment";
import { PrismaService } from "../src/database/prisma.service";
import { GymSeeder } from "../src/database/seed/gym-seeder";
import { CURATED_GYMS } from "../src/database/seed/gyms.curated";
import type { CuratedGym } from "../src/database/seed/gyms.curated";
import {
  OSM_GYMS_FILE,
  readOsmGymDataset,
} from "../src/database/seed/osm/osm-gym-dataset";
import type { OsmGymRow } from "../src/database/seed/osm/osm-gym-dataset";
import {
  applyMigration,
  createScratchDatabase,
  migrationNames,
} from "./support/scratch-database";
import type { ScratchDatabase } from "./support/scratch-database";

// Runs in a scratch database on the server of DATABASE_URL: thousands of gyms in the shared
// ticket database would disturb the other suites.

const SETUP_TIMEOUT_MS = 60_000;
const MAX_FIRST_RUN_MS = 60_000;
const MAX_SECOND_RUN_MS = 30_000;
const SEED_TEST_TIMEOUT_MS = 120_000;

const GERMAN_ROWS = 800;
const THAI_ROWS = 400;
/** 1,200 invented rows = 3 batches; the node ids are 1 to 1,200. */
const FIXTURE_ROWS: readonly OsmGymRow[] = [
  ...Array.from({ length: GERMAN_ROWS }, (_, index): OsmGymRow => [
    "node",
    index + 1,
    `Testgym ${index + 1}`,
    "Teststadt",
    "DE",
  ]),
  ...Array.from({ length: THAI_ROWS }, (_, index): OsmGymRow => [
    "node",
    GERMAN_ROWS + index + 1,
    `ค่ายมวยไทย ${index + 1}`,
    null,
    "TH",
  ]),
];
/** The first two clubs are in the fixture "OSM" as nodes 1 and 2. */
const MATCHED_CLUBS = 2;
const FIXTURE_CLUBS: readonly CuratedGym[] = CURATED_GYMS.map(
  (gym, index): CuratedGym => ({
    ...gym,
    osm: index < MATCHED_CLUBS ? { type: "node", id: index + 1 } : null,
  }),
);
const FIXTURE_OSM_GYMS = FIXTURE_ROWS.length - MATCHED_CLUBS;

// A type alias (not an interface) so it satisfies pg's QueryResultRow index signature.
type GymVersion = {
  readonly id: string;
  readonly version: string;
};

type ClubRow = {
  readonly id: string;
  readonly name: string;
  readonly isWellpass: boolean;
  readonly osmType: string | null;
  readonly osmId: string | null;
};

type MembershipRow = {
  readonly userId: string;
  readonly gymId: string;
};

describe("gym seed (integration)", () => {
  let database: ScratchDatabase;
  let prisma: PrismaService;
  let seeder: GymSeeder;
  let log: jest.SpyInstance;

  beforeAll(async () => {
    database = await createScratchDatabase("gb028_seed");
    for (const name of migrationNames()) {
      await applyMigration(database.client, name);
    }
    prisma = new PrismaService(
      new ConfigService<EnvironmentVariables, true>({
        DATABASE_URL: database.url,
      }),
    );
    seeder = new GymSeeder(prisma);
  }, SETUP_TIMEOUT_MS);

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, "log").mockImplementation(() => {});
    await database.client.query("TRUNCATE gyms CASCADE");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await database.drop();
  });

  /** `xmin` changes whenever a row is written. */
  async function readVersions(): Promise<GymVersion[]> {
    const result = await database.client.query<GymVersion>(
      `SELECT id::text AS id, xmin::text AS version FROM gyms ORDER BY id`,
    );
    return result.rows;
  }

  async function readClubs(): Promise<ClubRow[]> {
    const result = await database.client.query<ClubRow>(
      `SELECT id::text AS id, name, is_wellpass AS "isWellpass",
              osm_type AS "osmType", osm_id::text AS "osmId"
       FROM gyms WHERE name = ANY($1) ORDER BY name COLLATE "C"`,
      [CURATED_GYMS.map((gym) => gym.name)],
    );
    return result.rows;
  }

  async function insertMember(gymId: string): Promise<void> {
    await database.client.query(
      `WITH member AS (
         INSERT INTO users (email, password_hash, age_confirmed_at, terms_version,
                            terms_accepted_at, updated_at)
         VALUES ($1, '$argon2id$test', now(), '2026-12-draft', now(), now())
         RETURNING id
       )
       INSERT INTO gym_memberships (user_id, gym_id, updated_at)
       SELECT id, $2::uuid, now() FROM member`,
      [`gb028-${randomUUID()}@seed.test`, gymId],
    );
  }

  async function readMemberships(): Promise<MembershipRow[]> {
    const result = await database.client.query<MembershipRow>(
      `SELECT user_id::text AS "userId", gym_id::text AS "gymId"
       FROM gym_memberships ORDER BY user_id`,
    );
    return result.rows;
  }

  /** The state after GB-027: 9 curated clubs without OSM ids, one Wellpass, with members. */
  async function insertMigratedClubs(): Promise<void> {
    await prisma.gym.createMany({
      data: CURATED_GYMS.map((gym, index) => ({
        name: gym.name,
        city: gym.city,
        countryCode: "DE",
        source: "curated",
        isWellpass: index === 0,
      })),
    });
    const clubs = await readClubs();
    for (const club of clubs) await insertMember(club.id);
  }

  it("keeps one row per club with id, flag and members, and sets the OSM id (AC-8)", async () => {
    await insertMigratedClubs();
    const clubsBefore = await readClubs();
    const membershipsBefore = await readMemberships();

    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    const osmIdByName = new Map(
      FIXTURE_CLUBS.map((gym) => [gym.name, gym.osm?.id.toString() ?? null]),
    );
    const expected = clubsBefore.map((club) => {
      const osmId = osmIdByName.get(club.name) ?? null;
      return { ...club, osmId, osmType: osmId && "node" };
    });
    expect(expected).toHaveLength(9);
    expect(await readClubs()).toEqual(expected);
    expect(await readMemberships()).toEqual(membershipsBefore);
  });

  it("adds no second row for a curated club's OSM element (AC-9)", async () => {
    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    const clubElements = await prisma.gym.findMany({
      where: { osmType: "node", osmId: { lte: MATCHED_CLUBS } },
      select: { source: true },
    });
    expect(clubElements).toEqual([
      { source: "curated" },
      { source: "curated" },
    ]);
    expect(await prisma.gym.count({ where: { source: "osm" } })).toBe(
      FIXTURE_OSM_GYMS,
    );
  });

  it("never resets a flag or status changed by hand (AC-10, AC-13)", async () => {
    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);
    const changed = { isWellpass: true, status: "hidden" };
    const osmGym = { osmType: "node", osmId: 100 };
    const club = { name: CURATED_GYMS[0]?.name ?? "", source: "curated" };
    await prisma.gym.updateMany({ where: osmGym, data: changed });
    await prisma.gym.updateMany({ where: club, data: { isWellpass: true } });

    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    expect(await prisma.gym.findFirst({ where: osmGym })).toMatchObject(
      changed,
    );
    expect(await prisma.gym.findFirst({ where: club })).toMatchObject({
      isWellpass: true,
    });
  });

  it("writes nothing in a second run (AC-11)", async () => {
    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);
    const before = await readVersions();
    log.mockClear();

    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    expect(before).toHaveLength(CURATED_GYMS.length + FIXTURE_OSM_GYMS);
    expect(await readVersions()).toEqual(before);
    expect(log.mock.calls).toEqual([
      [
        "Gym seed: 0 curated upserted, 0 OSM inserted, 1200 OSM already present.",
      ],
    ]);
  });

  it("stores OSM gyms active, by country, without flag or creator (AC-12)", async () => {
    await seeder.seed([], FIXTURE_ROWS);

    const groups = await prisma.gym.groupBy({
      by: ["countryCode", "status", "source", "isWellpass", "createdByUserId"],
      _count: { _all: true },
      orderBy: { countryCode: "asc" },
    });
    const common = {
      status: "active",
      source: "osm",
      isWellpass: false,
      createdByUserId: null,
    };
    expect(groups).toEqual([
      { ...common, countryCode: "DE", _count: { _all: GERMAN_ROWS } },
      { ...common, countryCode: "TH", _count: { _all: THAI_ROWS } },
    ]);
  });

  it("creates the curated clubs in an empty table without the Wellpass flag (FR-8)", async () => {
    await seeder.seed(FIXTURE_CLUBS, []);

    const clubs = await prisma.gym.findMany({ where: { source: "curated" } });
    expect(clubs).toHaveLength(9);
    expect(clubs.every((club) => club.countryCode === "DE")).toBe(true);
    expect(clubs.every((club) => club.status === "active")).toBe(true);
    expect(clubs.some((club) => club.isWellpass)).toBe(false);
  });

  it("completes an earlier partial run", async () => {
    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS.slice(0, 700));

    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    expect(await prisma.gym.count({ where: { source: "osm" } })).toBe(
      FIXTURE_OSM_GYMS,
    );
  });

  it("fails instead of skipping a row that violates a CHECK (spec edge case)", async () => {
    const tooLong: OsmGymRow = ["node", 5_000, "x".repeat(121), null, "DE"];

    await expect(seeder.seed([], [tooLong])).rejects.toThrow();

    expect(await prisma.gym.count()).toBe(0);
  });

  it("keeps a same-named OSM gym next to a club without OSM id (spec edge case)", async () => {
    const name = CURATED_GYMS[2]?.name ?? "";
    const sameName: OsmGymRow = ["node", 5_000, name, "München", "DE"];
    await seeder.seed(FIXTURE_CLUBS, [sameName]);
    const before = await readVersions();

    await seeder.seed(FIXTURE_CLUBS, [sameName]);

    expect(await prisma.gym.count({ where: { name } })).toBe(2);
    expect(await readVersions()).toEqual(before);
  });

  it("makes no HTTP request (AC-14)", async () => {
    const fetchSpy = jest.spyOn(globalThis, "fetch");

    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("logs one line with the three counts and no gym name (AC-15)", async () => {
    await seeder.seed(FIXTURE_CLUBS, FIXTURE_ROWS);

    expect(log.mock.calls).toEqual([
      [
        "Gym seed: 9 curated upserted, 1198 OSM inserted, 2 OSM already present.",
      ],
    ]);
  });

  // Uses the committed file; fails until `osm:extract` has created it.
  it(
    "loads the committed file next to the migrated clubs in time (AC-8, AC-9, AC-11)",
    async () => {
      const { rows } = readOsmGymDataset(OSM_GYMS_FILE);
      await insertMigratedClubs();
      const clubsBefore = await readClubs();
      const membershipsBefore = await readMemberships();

      const firstStart = Date.now();
      await seeder.seed(CURATED_GYMS, rows);
      const firstRunMs = Date.now() - firstStart;
      const versions = await readVersions();
      const secondStart = Date.now();
      await seeder.seed(CURATED_GYMS, rows);
      const secondRunMs = Date.now() - secondStart;

      const identity = ({ id, name, isWellpass }: ClubRow) => ({
        id,
        name,
        isWellpass,
      });
      const matched = CURATED_GYMS.filter((gym) => gym.osm !== null);
      expect((await readClubs()).map(identity)).toEqual(
        clubsBefore.map(identity),
      );
      expect(await readMemberships()).toEqual(membershipsBefore);
      expect(
        (await readClubs()).map(({ name, osmType, osmId }) => ({
          name,
          osmType,
          osmId,
        })),
      ).toEqual(
        CURATED_GYMS.map(({ name, osm }) => ({
          name,
          osmType: osm?.type ?? null,
          osmId: osm?.id.toString() ?? null,
        })),
      );
      expect(await prisma.gym.count({ where: { source: "osm" } })).toBe(
        rows.length - matched.length,
      );
      expect(await readVersions()).toEqual(versions);
      expect(firstRunMs).toBeLessThan(MAX_FIRST_RUN_MS);
      expect(secondRunMs).toBeLessThan(MAX_SECOND_RUN_MS);
    },
    SEED_TEST_TIMEOUT_MS,
  );
});
