import { randomUUID } from "node:crypto";
import { Client } from "pg";

// Runs raw SQL against the real PostgreSQL from DATABASE_URL (migrated schema).
// The pg driver exposes SQLSTATE (`code`) and the violated `constraint` exactly.

const CHECK_VIOLATION = "23514";
const NOT_NULL_VIOLATION = "23502";
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

const COLUMNS = {
  name: "name",
  city: "city",
  countryCode: "country_code",
  status: "status",
  source: "source",
  osmType: "osm_type",
  osmId: "osm_id",
  isWellpass: "is_wellpass",
  createdBy: "created_by_user_id",
} as const;

/** `undefined` leaves the column out of the INSERT (database default or NOT NULL). */
type GymFields = Partial<Record<keyof typeof COLUMNS, unknown>>;

describe("gym catalog schema constraints (integration)", () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  const tag = `GB027 ${randomUUID().slice(0, 8)}`;
  const userIds: string[] = [];
  let counter = 0;

  const uniqueName = (): string => `${tag} ${++counter}`;
  const gym = (overrides: GymFields = {}): GymFields => ({
    name: uniqueName(),
    city: "Teststadt",
    countryCode: "DE",
    source: "curated",
    ...overrides,
  });

  async function insertGym(fields: GymFields): Promise<string> {
    const keys = (Object.keys(fields) as (keyof GymFields)[]).filter(
      (key) => fields[key] !== undefined,
    );
    const columns = keys.map((key) => COLUMNS[key]);
    const params = keys.map((_, index) => `$${index + 1}`);
    const result = await db.query<{ id: string }>(
      `INSERT INTO gyms (${[...columns, "updated_at"].join(", ")})
       VALUES (${[...params, "now()"].join(", ")})
       RETURNING id::text AS id`,
      keys.map((key) => fields[key]),
    );
    return result.rows[0]?.id ?? "";
  }

  async function insertUser(): Promise<string> {
    const result = await db.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, age_confirmed_at, terms_version,
                          terms_accepted_at, updated_at)
       VALUES ($1, '$argon2id$test', now(), '2026-12-draft', now(), now())
       RETURNING id::text AS id`,
      [`gb027-${randomUUID()}@constraints.test`],
    );
    const id = result.rows[0]?.id ?? "";
    userIds.push(id);
    return id;
  }

  async function addMembership(userId: string, gymId: string): Promise<void> {
    await db.query(
      `INSERT INTO gym_memberships (user_id, gym_id, has_wellpass, updated_at)
       VALUES ($1, $2, false, now())`,
      [userId, gymId],
    );
  }

  async function gymExists(id: string): Promise<boolean> {
    const result = await db.query("SELECT 1 FROM gyms WHERE id = $1", [id]);
    return result.rowCount === 1;
  }

  beforeAll(async () => {
    await db.connect();
  });

  afterAll(async () => {
    await db.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [userIds]);
    await db.query("DELETE FROM gyms WHERE name LIKE $1", [`${tag}%`]);
    await db.end();
  });

  describe("country, status and source (AC-3)", () => {
    it.each([
      ["country_code 'FR'", { countryCode: "FR" }, "gyms_country_code_check"],
      ["status 'open'", { status: "open" }, "gyms_status_check"],
      ["source 'x'", { source: "x" }, "gyms_source_check"],
    ])("rejects %s", async (_case, overrides, constraint) => {
      await expect(insertGym(gym(overrides))).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint,
      });
    });

    it.each([
      ["country_code", { countryCode: undefined }],
      ["source", { source: undefined }],
    ])("requires %s", async (column, overrides) => {
      await expect(insertGym(gym(overrides))).rejects.toMatchObject({
        code: NOT_NULL_VIOLATION,
        column,
      });
    });

    it("defaults the status to active", async () => {
      const id = await insertGym(gym());

      const result = await db.query<{ status: string }>(
        "SELECT status FROM gyms WHERE id = $1",
        [id],
      );
      expect(result.rows[0]?.status).toBe("active");
    });
  });

  describe("Wellpass only in Germany (AC-4)", () => {
    it("rejects inserting a Thai Wellpass gym", async () => {
      await expect(
        insertGym(gym({ countryCode: "TH", isWellpass: true })),
      ).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint: "gyms_wellpass_germany_check",
      });
    });

    it("rejects updating a Thai gym to Wellpass", async () => {
      const id = await insertGym(gym({ countryCode: "TH" }));

      await expect(
        db.query("UPDATE gyms SET is_wellpass = true WHERE id = $1", [id]),
      ).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint: "gyms_wellpass_germany_check",
      });
    });

    it("accepts a German Wellpass gym, inserted and updated", async () => {
      await expect(
        insertGym(gym({ isWellpass: true })),
      ).resolves.toBeTruthy();
      const id = await insertGym(gym());
      await expect(
        db.query("UPDATE gyms SET is_wellpass = true WHERE id = $1", [id]),
      ).resolves.toMatchObject({ rowCount: 1 });
    });
  });

  describe("OSM identity (AC-5)", () => {
    const osmId = Number.parseInt(randomUUID().slice(0, 8), 16);

    it("rejects a second row with the same OSM type and id", async () => {
      await insertGym(gym({ source: "osm", osmType: "node", osmId }));

      await expect(
        insertGym(gym({ source: "osm", osmType: "node", osmId })),
      ).rejects.toMatchObject({
        code: UNIQUE_VIOLATION,
        constraint: "gyms_osm_type_osm_id_key",
      });
    });

    it("accepts several rows without OSM ids", async () => {
      await insertGym(gym());

      await expect(insertGym(gym())).resolves.toBeTruthy();
    });

    it.each([
      ["a type without id", { osmType: "way" }, "gyms_osm_pair_check"],
      ["an id without type", { osmId }, "gyms_osm_pair_check"],
      ["an unknown type", { osmType: "area", osmId }, "gyms_osm_type_check"],
    ])("rejects %s", async (_case, overrides, constraint) => {
      await expect(
        insertGym(gym({ source: "osm", ...overrides })),
      ).rejects.toMatchObject({ code: CHECK_VIOLATION, constraint });
    });
  });

  describe("name and city length (AC-6)", () => {
    const nameOfLength = (length: number): string =>
      `${tag} `.padEnd(length, "x");

    it.each([
      ["an empty name", { name: "" }, "gyms_name_length_check"],
      [
        "a 121-character name",
        { name: nameOfLength(121) },
        "gyms_name_length_check",
      ],
      [
        "a 121-character city",
        { city: "c".repeat(121) },
        "gyms_city_length_check",
      ],
      [
        "a user gym without city",
        { source: "user", city: null },
        "gyms_user_gym_has_city_check",
      ],
    ])("rejects %s", async (_case, overrides, constraint) => {
      await expect(insertGym(gym(overrides))).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint,
      });
    });

    it.each([
      ["a 120-character name", { name: nameOfLength(120) }],
      ["a 120-character city", { city: "c".repeat(120) }],
      ["an OSM gym without city", { source: "osm", city: null }],
    ])("accepts %s", async (_case, overrides) => {
      await expect(insertGym(gym(overrides))).resolves.toBeTruthy();
    });

    it("counts characters, not bytes, and keeps Thai script and emoji", async () => {
      const start = `${tag} ยิม💪`;
      // 120 code points, far more than 120 bytes in UTF-8.
      const name = start + "ม".repeat(120 - [...start].length);
      const id = await insertGym(gym({ name, countryCode: "TH" }));

      const result = await db.query<{ name: string }>(
        "SELECT name FROM gyms WHERE id = $1",
        [id],
      );
      expect(result.rows[0]?.name).toBe(name);
    });
  });

  it("allows two OSM gyms with the same name and city (AC-7)", async () => {
    const name = uniqueName();
    const base = { name, source: "osm", osmType: "node" };
    await insertGym(gym({ ...base, osmId: Date.now() }));

    await expect(
      insertGym(gym({ ...base, osmId: Date.now() + 1 })),
    ).resolves.toBeTruthy();
  });

  describe("one pending gym per user, name, city and country (AC-8)", () => {
    let userU: string;
    let userV: string;
    let name: string;
    const pending = (createdBy: string, overrides: GymFields = {}): GymFields =>
      gym({
        name: name.toUpperCase(),
        city: "köln",
        source: "user",
        status: "pending",
        createdBy,
        ...overrides,
      });

    beforeAll(async () => {
      userU = await insertUser();
      userV = await insertUser();
      name = `${tag} Iron Box`;
      await insertGym(pending(userU, { name, city: "Köln" }));
    });

    it("rejects the same gym in other letter case for the same user", async () => {
      await expect(insertGym(pending(userU))).rejects.toMatchObject({
        code: UNIQUE_VIOLATION,
        constraint: "gyms_pending_dedupe_key",
      });
    });

    it.each([
      ["another user", "V", {}],
      ["another country", "U", { countryCode: "TH" }],
      ["an active gym", "U", { status: "active" }],
    ])("accepts the same values for %s", async (_case, who, overrides) => {
      const creator = who === "U" ? userU : userV;

      await expect(insertGym(pending(creator, overrides))).resolves.toBeTruthy();
    });
  });

  it("deletes a user's pending gym and membership with the user (AC-9)", async () => {
    const userId = await insertUser();
    const pendingGym = await insertGym(
      gym({ source: "user", status: "pending", createdBy: userId }),
    );
    const activeGym = await insertGym(gym());
    await addMembership(userId, pendingGym);

    await db.query("DELETE FROM users WHERE id = $1", [userId]);

    const memberships = await db.query(
      "SELECT 1 FROM gym_memberships WHERE user_id = $1",
      [userId],
    );
    expect(memberships.rowCount).toBe(0);
    expect(await gymExists(pendingGym)).toBe(false);
    expect(await gymExists(activeGym)).toBe(true);
  });

  it("refuses to delete a gym that still has members (AC-10)", async () => {
    const userId = await insertUser();
    const gymId = await insertGym(gym());
    await addMembership(userId, gymId);

    await expect(
      db.query("DELETE FROM gyms WHERE id = $1", [gymId]),
    ).rejects.toMatchObject({
      code: FOREIGN_KEY_VIOLATION,
      constraint: "gym_memberships_gym_id_fkey",
    });
    expect(await gymExists(gymId)).toBe(true);
  });

  it("gives a gym inserted without id a UUID version 7 (AC-14)", async () => {
    const id = await insertGym(gym());

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
