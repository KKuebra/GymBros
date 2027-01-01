import type { DeckResponse, MatchListResponse } from "@gymbro/shared";
import { runDeleteUser } from "../src/database/ops/run-delete-user";
import { AccountDeletionService } from "../src/modules/account/account-deletion.service";
import {
  countRows,
  DELETION_PATH,
  DeletionTestApp,
  NO_ROWS,
} from "./support/deletion-test-app";
import {
  findUnsafeForeignKeys,
  USER_FOREIGN_KEYS_SQL,
} from "./support/user-foreign-keys";
import type { UserForeignKey } from "./support/user-foreign-keys";

// Argon2, photo encoding and many requests per fixture.
jest.setTimeout(60_000);

// Additions of the test phase. Runs against the real PostgreSQL.
describe("account deletion: tester additions (integration)", () => {
  const server = new DeletionTestApp();

  beforeAll(async () => {
    await server.start();
  });

  afterAll(async () => {
    await server.stop();
  });

  // The partner who already swiped never sees A again anyway, so a third,
  // undecided member is needed to prove the deck part.
  it("AC-2: the member leaves the deck and matches that showed it before", async () => {
    const a = await server.registerWithData("Pia");
    const partner = await server.registerWithData("Quin");
    const viewer = await server.registerWithData("Rosa");
    await server.matchAndChat(a, partner);
    const deckOf = async (): Promise<string> => {
      const response = await server
        .http()
        .get("/v1/deck")
        .set(viewer.auth)
        .expect(200);
      return JSON.stringify(response.body as DeckResponse);
    };
    const matchesOfPartner = async (): Promise<number> => {
      const response = await server
        .http()
        .get("/v1/matches")
        .set(partner.auth)
        .expect(200);
      return (response.body as MatchListResponse).items.length;
    };
    expect(await deckOf()).toContain(a.userId);
    expect(await matchesOfPartner()).toBe(1);

    expect((await server.requestDeletion(a.auth)).status).toBe(204);

    expect(await deckOf()).not.toContain(a.userId);
    expect(await matchesOfPartner()).toBe(0);
  });

  it("AC-5: 128 code points reach the password check, 129 do not", async () => {
    const member = await server.register("Sven");

    const atLimit = await server.requestDeletion(member.auth, {
      password: "💪".repeat(128),
    });
    const overLimit = await server.requestDeletion(member.auth, {
      password: "💪".repeat(129),
    });

    expect(atLimit.body).toMatchObject({
      errors: [{ field: "password", code: "WRONG_PASSWORD" }],
    });
    expect(overLimit.body).toMatchObject({
      errors: [{ field: "password", code: "TOO_LONG" }],
    });
  });

  it("AC-5: malformed JSON answers 400 without echoing the body", async () => {
    const member = await server.register("Tina");

    const response = await server
      .http()
      .post(DELETION_PATH)
      .set(member.auth)
      .set("Content-Type", "application/json")
      .send('{"password":"Sup3rGeheim!"');

    expect(response.status).toBe(400);
    expect(response.text).not.toContain("Sup3rGeheim");
    expect(countRows(await server.rowsOf(member.userId)).users).toBe(1);
  });

  it("AC-9: still limits shortly before the window ends", async () => {
    const member = await server.register("Uwe");
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await server.requestDeletion(member.auth, { password: "Wr0ngGeheim!" });
    }

    server.clock.advance(890 * 1000);
    const response = await server.requestDeletion(member.auth);

    expect(response.status).toBe(429);
    expect(Number(response.get("Retry-After"))).toBeLessThanOrEqual(10);
    expect(countRows(await server.rowsOf(member.userId)).users).toBe(1);
  });

  it("AC-15: --confirm on a fully populated account equals AC-1", async () => {
    const a = await server.registerWithData("Vera");
    const b = await server.registerWithData("Wim");
    await server.matchAndChat(a, b);

    const line = await runDeleteUser(server.app.get(AccountDeletionService), {
      kind: "run",
      email: a.email,
      mode: "confirm",
    });

    expect(line).toBe(
      `Deleted user ${a.userId}: 2 photos, 1 training posts, 1 matches.`,
    );
    expect(countRows(await server.rowsOf(a.userId))).toEqual(NO_ROWS);
    expect(server.hasMediaFolder(a.userId)).toBe(false);
    expect(server.hasMediaFolder(b.userId)).toBe(true);
  });

  // Proves the catalog query itself sees offending keys, not only the helper.
  it("AC-12/AC-13: the catalog guard reports a real unsafe foreign key", async () => {
    await server.db.query("BEGIN");
    try {
      await server.db.query(
        `CREATE TABLE reports (
           reporter_id uuid REFERENCES users(id) ON DELETE SET NULL,
           reported_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
           handled_by_id uuid REFERENCES users(id) ON DELETE SET NULL)`,
      );
      await server.db.query(
        "CREATE TABLE gb034_forgotten (user_id uuid REFERENCES users(id))",
      );

      const { rows } = await server.db.query<UserForeignKey>(
        USER_FOREIGN_KEYS_SQL,
      );

      expect(
        findUnsafeForeignKeys(rows).map((key) => `${key.table}.${key.column}`),
      ).toEqual(["gb034_forgotten.user_id", "reports.handled_by_id"]);
    } finally {
      await server.db.query("ROLLBACK");
    }
  });

  it("AC-14: no response or log line contains personal data or credentials", () => {
    expect(server.leaks()).toEqual([]);
  });
});
