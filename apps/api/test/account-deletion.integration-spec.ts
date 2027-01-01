import type { Response } from "supertest";
import type {
  DeckResponse,
  FeedResponse,
  MatchListResponse,
} from "@gymbro/shared";
import {
  countRows,
  DeletionTestApp,
  NO_ROWS,
  PASSWORD,
} from "./support/deletion-test-app";
import type { Member, OwnedRows } from "./support/deletion-test-app";

// Argon2, photo encoding and many requests per fixture.
jest.setTimeout(60_000);

const CORRELATION_ID = "corr-gb034-000001";
/** Gone for the partner too, because they belong to the shared match. */
const MATCH_TABLES = ["matches", "match_members", "messages"];

/** The partner's rows that the deletion of `deletedId` must not touch. */
function unrelatedRows(rows: OwnedRows, deletedId: string): OwnedRows {
  return Object.fromEntries(
    Object.entries(rows)
      .filter(([table]) => !MATCH_TABLES.includes(table))
      .map(([table, list]) => [
        table,
        list.filter((row) => !row.includes(deletedId)),
      ]),
  );
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("account deletion: data and sessions (integration)", () => {
  const server = new DeletionTestApp();

  beforeAll(async () => {
    await server.start();
  });

  afterAll(async () => {
    await server.stop();
  });

  async function getAs<T>(member: Member, path: string): Promise<T> {
    const response = await server
      .http()
      .get(path)
      .set(member.auth)
      .expect(200);
    return response.body as T;
  }

  describe("a member with every kind of data deletes the account", () => {
    let a: Member;
    let b: Member;
    let matchId: string;
    let rowsOfA: OwnedRows;
    let rowsOfB: OwnedRows;
    let filesOfA: Record<string, string>;
    let filesOfB: Record<string, string>;
    let feedOfB: FeedResponse;
    let response: Response;

    beforeAll(async () => {
      a = await server.registerWithData("Anna");
      b = await server.registerWithData("Ben");
      const other = await server.register("Cleo");
      await server.onboard(other);
      matchId = await server.matchAndChat(a, b);
      await server.swipe(b, other, "skip");

      rowsOfA = await server.rowsOf(a.userId);
      rowsOfB = await server.rowsOf(b.userId);
      filesOfA = await server.filesOf(a.userId);
      filesOfB = await server.filesOf(b.userId);
      feedOfB = await getAs<FeedResponse>(b, "/v1/training-posts/feed");

      response = await server.requestDeletion({
        ...a.auth,
        "X-Correlation-Id": CORRELATION_ID,
      });
    });

    it("AC-1: the fixture has rows in every table, both decisions and files", () => {
      const counts = countRows(rowsOfA);

      expect(Object.entries(counts).filter(([, n]) => n === 0)).toEqual([]);
      expect(counts).toMatchObject({
        swipe_decisions: 2,
        matches: 1,
        messages: 3,
        media: 2,
      });
      expect(Object.keys(filesOfA)).toHaveLength(4);
    });

    it("AC-1: answers 204 without body and leaves no row and no file", async () => {
      expect(response.status).toBe(204);
      expect(response.text).toBe("");
      expect(countRows(await server.rowsOf(a.userId))).toEqual(NO_ROWS);
      expect(server.hasMediaFolder(a.userId)).toBe(false);
    });

    it("AC-1: removes the shared match with the messages of both sides", async () => {
      const result = await server.db.query<{ total: number }>(
        `SELECT ((SELECT count(*) FROM matches WHERE id = $1)
               + (SELECT count(*) FROM match_members WHERE match_id = $1)
               + (SELECT count(*) FROM messages WHERE match_id = $1))::int AS total`,
        [matchId],
      );

      expect(result.rows[0]?.total).toBe(0);
    });

    it("AC-17: keeps every other row and file of the partner unchanged", async () => {
      const expected = unrelatedRows(rowsOfB, a.userId);

      expect(expected.swipe_decisions).toHaveLength(1);
      expect(
        unrelatedRows(await server.rowsOf(b.userId), a.userId),
      ).toEqual(expected);
      expect(await server.filesOf(b.userId)).toEqual(filesOfB);
    });

    it("AC-2: refuses the old credentials and tokens", async () => {
      const signIn = await server
        .http()
        .post("/v1/auth/sessions")
        .send({ email: a.email, password: PASSWORD })
        .expect(401);
      expect(signIn.body).toMatchObject({ code: "INVALID_CREDENTIALS" });
      const refresh = await server
        .http()
        .post("/v1/auth/sessions/refresh")
        .send({ refreshToken: a.refreshToken })
        .expect(401);
      expect(refresh.body).toMatchObject({ code: "REFRESH_TOKEN_INVALID" });
      for (const path of ["/v1/me", "/v1/deck", "/v1/matches"]) {
        const denied = await server.http().get(path).set(a.auth).expect(401);
        expect(denied.body).toMatchObject({ code: "UNAUTHENTICATED" });
      }
    });

    it("AC-2: the member is gone from the partner's matches, deck and feed", async () => {
      const authorsBefore = feedOfB.items.map((i) => i.author.displayName);
      expect(authorsBefore).toContain(a.displayName);

      const matches = await getAs<MatchListResponse>(b, "/v1/matches");
      const deck = await getAs<DeckResponse>(b, "/v1/deck");
      const feed = await getAs<FeedResponse>(b, "/v1/training-posts/feed");

      expect(matches.items).toEqual([]);
      expect(JSON.stringify(deck)).not.toContain(a.userId);
      expect(feed.items.map((i) => i.author.displayName)).toEqual([
        b.displayName,
      ]);
    });

    it("AC-7: the same request again answers 401", async () => {
      const repeat = await server.requestDeletion(a.auth);

      expect(repeat.status).toBe(401);
      expect(repeat.body).toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("AC-3: the email can sign up again and starts empty", async () => {
      const again = await server.register("Anna2", a.email);

      expect(again.userId).not.toBe(a.userId);
      expect(countRows(await server.rowsOf(again.userId))).toEqual({
        ...NO_ROWS,
        users: 1,
        refresh_tokens: 1,
      });
    });

    it("AC-14: logs one account_deleted event with user id and correlation id", () => {
      const events = server.eventsOf("account_deleted", a.userId);

      expect(events).toHaveLength(1);
      expect(events[0]).toContain(
        `account_deleted userId=${a.userId} correlationId=${CORRELATION_ID}`,
      );
    });
  });

  it("AC-8: two parallel requests answer one 204 and one 401", async () => {
    const member = await server.registerWithData("Dora");

    const responses = await Promise.all([
      server.requestDeletion(member.auth),
      server.requestDeletion(member.auth),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([204, 401]);
    expect(countRows(await server.rowsOf(member.userId))).toEqual(NO_ROWS);
    expect(server.eventsOf("account_deleted", member.userId)).toHaveLength(1);
  });

  it("AC-16: ends the sessions on other devices too", async () => {
    const member = await server.register("Emil");
    const second = await server.signInAgain(member);
    const secondAuth = { Authorization: `Bearer ${second.accessToken}` };
    await server.http().get("/v1/me").set(secondAuth).expect(200);

    expect((await server.requestDeletion(member.auth)).status).toBe(204);

    const onSecondDevice = await server
      .http()
      .get("/v1/me")
      .set(secondAuth)
      .expect(401);
    expect(onSecondDevice.body).toMatchObject({ code: "UNAUTHENTICATED" });
    expect((await server.requestDeletion(member.auth)).status).toBe(401);
  });

  it("AC-14: no response or log line contains personal data or credentials", () => {
    expect(server.leaks()).toEqual([]);
  });
});
