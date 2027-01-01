import { Client } from "pg";
import {
  findUnsafeForeignKeys,
  USER_FOREIGN_KEYS_SQL,
} from "./support/user-foreign-keys";
import type { UserForeignKey } from "./support/user-foreign-keys";

const EXPECTED_COLUMNS = [
  "deck_filters.user_id",
  "gym_memberships.user_id",
  "gyms.created_by_user_id",
  "level_assessments.user_id",
  "match_members.user_id",
  "media.owner_user_id",
  "messages.sender_id",
  "one_time_codes.user_id",
  "profiles.user_id",
  "refresh_tokens.user_id",
  "swipe_decisions.swiper_id",
  "swipe_decisions.target_id",
  "training_goals.user_id",
  "training_posts.author_id",
];

function foreignKey(
  table: string,
  column: string,
  deleteRule: string,
): UserForeignKey {
  return { name: `${table}_${column}_fkey`, table, column, deleteRule };
}

// Fails when a new table references users(id) without being erased with the account.
describe("foreign keys to users(id) (integration)", () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });

  beforeAll(async () => {
    await db.connect();
  });

  afterAll(async () => {
    await db.end();
  });

  it("AC-12: every foreign key to users is erased with the account", async () => {
    const { rows } = await db.query<UserForeignKey>(USER_FOREIGN_KEYS_SQL);
    const names = rows.map((key) => key.name);
    process.stdout.write(`Checked foreign keys: ${names.join(", ")}\n`);

    expect(findUnsafeForeignKeys(rows)).toEqual([]);
    expect(rows.map((key) => `${key.table}.${key.column}`)).toEqual(
      expect.arrayContaining(EXPECTED_COLUMNS),
    );
  });

  describe("AC-13: SET NULL is accepted for the two report columns only", () => {
    it("accepts reports.reporter_id and reports.reported_user_id", () => {
      const keys = [
        foreignKey("reports", "reporter_id", "n"),
        foreignKey("reports", "reported_user_id", "n"),
      ];

      expect(findUnsafeForeignKeys(keys)).toEqual([]);
    });

    it("passes without a reports table", () => {
      const keys = [foreignKey("profiles", "user_id", "c")];

      expect(findUnsafeForeignKeys(keys)).toEqual([]);
    });

    it.each([
      [
        "SET NULL on another table",
        foreignKey("blocks", "blocker_id", "n"),
      ],
      [
        "SET NULL on another reports column",
        foreignKey("reports", "handled_by_id", "n"),
      ],
      [
        "NO ACTION on a report column",
        foreignKey("reports", "reporter_id", "a"),
      ],
      ["RESTRICT", foreignKey("profiles", "user_id", "r")],
      ["SET DEFAULT", foreignKey("profiles", "user_id", "d")],
    ])("refuses %s", (_case, key) => {
      expect(findUnsafeForeignKeys([key])).toEqual([key]);
    });
  });
});
