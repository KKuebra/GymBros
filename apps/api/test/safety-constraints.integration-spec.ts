import { randomUUID } from "node:crypto";
import { Client } from "pg";

// Runs raw SQL against the real PostgreSQL from DATABASE_URL (migrated schema).
// The pg driver exposes SQLSTATE (`code`) and the violated `constraint` exactly.

const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";
const SAFETY_TABLES = [
  "auto_hides",
  "blocks",
  "personal_hides",
  "report_messages",
  "reports",
];

/** Column name to value; the names are test constants, never input. */
type Row = Record<string, unknown>;

describe("safety schema constraints (integration)", () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  const userIds: string[] = [];
  const reportIds: string[] = [];
  const autoHiddenIds: string[] = [];

  async function insert(table: string, row: Row): Promise<void> {
    const columns = Object.keys(row);
    const params = columns.map((_, index) => `$${index + 1}`);
    await db.query(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${params.join(", ")})`,
      Object.values(row),
    );
  }

  async function count(
    table: string,
    column: string,
    id: string,
  ): Promise<number> {
    const result = await db.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM ${table} WHERE ${column} = $1`,
      [id],
    );
    return result.rows[0]?.total ?? 0;
  }

  async function insertUser(): Promise<string> {
    const id = randomUUID();
    const now = new Date();
    await insert("users", {
      id,
      email: `gb035-${id}@constraints.test`,
      password_hash: "$argon2id$test",
      age_confirmed_at: now,
      terms_version: "test",
      terms_accepted_at: now,
      updated_at: now,
    });
    userIds.push(id);
    return id;
  }

  async function insertReport(overrides: Row = {}): Promise<string> {
    const id = randomUUID();
    reportIds.push(id);
    await insert("reports", {
      id,
      client_report_id: randomUUID(),
      type: "user",
      subject_id: randomUUID(),
      reason: "harassment",
      status: "open",
      updated_at: new Date(),
      ...overrides,
    });
    return id;
  }

  async function insertAutoHide(
    subjectType: string,
    subjectId: string,
  ): Promise<void> {
    autoHiddenIds.push(subjectId);
    await insert("auto_hides", {
      subject_type: subjectType,
      subject_id: subjectId,
    });
  }

  const reportMessage = (reportId: string, overrides: Row = {}): Row => ({
    report_id: reportId,
    position: 1,
    author_role: "reported",
    body: "evidence",
    sent_at: new Date(),
    ...overrides,
  });

  beforeAll(async () => {
    await db.connect();
  });

  afterAll(async () => {
    await db.query("DELETE FROM reports WHERE id = ANY($1::uuid[])", [
      reportIds,
    ]);
    await db.query("DELETE FROM auto_hides WHERE subject_id = ANY($1::uuid[])", [
      autoHiddenIds,
    ]);
    await db.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [userIds]);
    await db.end();
  });

  it("creates the five safety tables (AC-1)", async () => {
    const result = await db.query<{ name: string }>(
      `SELECT table_name::text AS name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = ANY($1::text[])
       ORDER BY table_name`,
      [SAFETY_TABLES],
    );

    expect(result.rows.map((row) => row.name)).toEqual(SAFETY_TABLES);
  });

  describe("blocks and hides (AC-1)", () => {
    it("rejects blocking oneself", async () => {
      const userId = await insertUser();

      await expect(
        insert("blocks", { blocker_id: userId, blocked_id: userId }),
      ).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint: "blocks_not_self_check",
      });
    });

    it("rejects a personal hide of a chat", async () => {
      const viewerId = await insertUser();

      await expect(
        insert("personal_hides", {
          viewer_id: viewerId,
          subject_type: "chat",
          subject_id: randomUUID(),
        }),
      ).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint: "personal_hides_subject_type_check",
      });
    });

    it("rejects an auto-hide of a message", async () => {
      await expect(
        insertAutoHide("message", randomUUID()),
      ).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint: "auto_hides_subject_type_check",
      });
    });

    it("rejects a second auto-hide of the same subject", async () => {
      const subjectId = randomUUID();
      await insertAutoHide("post", subjectId);

      await expect(insertAutoHide("post", subjectId)).rejects.toMatchObject({
        code: UNIQUE_VIOLATION,
        constraint: "auto_hides_subject_type_subject_id_key",
      });
    });
  });

  describe("reports (AC-1)", () => {
    const decidedAt = new Date();

    it.each([
      ["an unknown type", { type: "thread" }, "reports_type_check"],
      ["an unknown reason", { reason: "x" }, "reports_reason_check"],
      [
        "a 301-character comment",
        { comment: "c".repeat(301) },
        "reports_comment_check",
      ],
      ["an unknown status", { status: "new" }, "reports_status_check"],
      [
        "an unknown decision",
        { status: "closed", decision: "x", decided_at: decidedAt },
        "reports_decision_check",
      ],
      [
        "an open report with a decision",
        { decision: "dismissed" },
        "reports_status_decision_check",
      ],
      [
        "an open report with a decision and its time",
        { decision: "dismissed", decided_at: decidedAt },
        "reports_status_decision_check",
      ],
      [
        "a closed report without decision",
        { status: "closed" },
        "reports_status_decision_check",
      ],
      [
        "a closed report without decision time",
        { status: "closed", decision: "dismissed" },
        "reports_status_decision_check",
      ],
    ])("rejects %s", async (_case, overrides, constraint) => {
      await expect(insertReport(overrides)).rejects.toMatchObject({
        code: CHECK_VIOLATION,
        constraint,
      });
    });

    it.each([
      ["an open report with a 300-character comment", { comment: "ü".repeat(300) }],
      [
        "a closed report with decision and time",
        { status: "closed", decision: "dismissed", decided_at: decidedAt },
      ],
    ])("accepts %s", async (_case, overrides) => {
      await expect(insertReport(overrides)).resolves.toBeTruthy();
    });

    it("rejects the same client report id twice for one reporter", async () => {
      const reporter = await insertUser();
      const keys = { reporter_id: reporter, client_report_id: randomUUID() };
      await insertReport(keys);

      await expect(insertReport(keys)).rejects.toMatchObject({
        code: UNIQUE_VIOLATION,
        constraint: "reports_reporter_id_client_report_id_key",
      });
    });
  });

  describe("report messages (AC-1)", () => {
    it.each([
      ["position 0", { position: 0 }, "report_messages_position_check"],
      ["position 11", { position: 11 }, "report_messages_position_check"],
      [
        "an unknown author role",
        { author_role: "other" },
        "report_messages_author_role_check",
      ],
      [
        "a 1001-character body",
        { body: "b".repeat(1001) },
        "report_messages_body_check",
      ],
    ])("rejects %s", async (_case, overrides, constraint) => {
      const reportId = await insertReport();

      await expect(
        insert("report_messages", reportMessage(reportId, overrides)),
      ).rejects.toMatchObject({ code: CHECK_VIOLATION, constraint });
    });
  });

  describe("deleting accounts and reports (AC-2)", () => {
    it("keeps the report and anonymises each deleted user", async () => {
      const reporter = await insertUser();
      const reported = await insertUser();
      const reportId = await insertReport({
        reporter_id: reporter,
        reported_user_id: reported,
        subject_id: reported,
      });
      await insert("report_messages", reportMessage(reportId));
      const readIds = async () =>
        (
          await db.query<Row>(
            "SELECT reporter_id, reported_user_id, subject_id FROM reports WHERE id = $1",
            [reportId],
          )
        ).rows;

      await db.query("DELETE FROM users WHERE id = $1", [reporter]);
      expect(await readIds()).toEqual([
        { reporter_id: null, reported_user_id: reported, subject_id: reported },
      ]);

      await db.query("DELETE FROM users WHERE id = $1", [reported]);
      expect(await readIds()).toEqual([
        { reporter_id: null, reported_user_id: null, subject_id: reported },
      ]);
      expect(await count("report_messages", "report_id", reportId)).toBe(1);
    });

    it("deletes the evidence with its report", async () => {
      const reportId = await insertReport();
      await insert("report_messages", reportMessage(reportId));

      await db.query("DELETE FROM reports WHERE id = $1", [reportId]);

      expect(await count("report_messages", "report_id", reportId)).toBe(0);
    });

    it("deletes a user's blocks in both directions and personal hides", async () => {
      const leaving = await insertUser();
      const staying = await insertUser();
      await insert("blocks", { blocker_id: leaving, blocked_id: staying });
      await insert("blocks", { blocker_id: staying, blocked_id: leaving });
      await insert("personal_hides", {
        viewer_id: leaving,
        subject_type: "user",
        subject_id: staying,
      });

      await db.query("DELETE FROM users WHERE id = $1", [leaving]);

      expect(await count("blocks", "blocker_id", leaving)).toBe(0);
      expect(await count("blocks", "blocked_id", leaving)).toBe(0);
      expect(await count("personal_hides", "viewer_id", leaving)).toBe(0);
    });
  });
});
