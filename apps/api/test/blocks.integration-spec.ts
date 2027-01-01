import { randomUUID } from "node:crypto";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type {
  BlockListResponse,
  DeckResponse,
  FeedResponse,
  LikesResponse,
  MatchListResponse,
  OwnTrainingPost,
  ProblemDetails,
  ReceivedLikesResponse,
} from "@gymbro/shared";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../src/common/auth/access-token.verifier";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import type { SeedGym } from "../src/database/seed/demo-data";
import { createDemoPostPhoto } from "../src/database/seed/demo-photo";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { SeedModule } from "../src/database/seed/seed.module";
import { TransactionRunner } from "../src/database/transaction";
import { AuthService } from "../src/modules/auth/auth.service";
import { TokenService } from "../src/modules/auth/token.service";
import { MatchRepository } from "../src/modules/match-chat/match.repository";
import { MatchService } from "../src/modules/match-chat/match.service";
import { SwipeService } from "../src/modules/swipe/swipe.service";

const SECOND_MS = 1000;
const HOUR_MS = 60 * 60 * SECOND_MS;
const BLOCK_LIMIT = 30;
const MESSAGE_TEXT = "Geheimer Treffpunkt 4711";

jest.setTimeout(30_000);

/** Real time plus an offset, so stored times stay after the database's own timestamps. */
class MutableClock extends Clock {
  private offset = 0;

  now(): Date {
    return new Date(Date.now() + this.offset);
  }

  advance(ms: number): void {
    this.offset += ms;
  }
}

class CapturingMailer extends Mailer {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

class CollectingLogger implements LoggerService {
  readonly lines: string[] = [];

  log(...args: unknown[]): void {
    this.collect(args);
  }
  error(...args: unknown[]): void {
    this.collect(args);
  }
  warn(...args: unknown[]): void {
    this.collect(args);
  }
  debug(...args: unknown[]): void {
    this.collect(args);
  }
  verbose(...args: unknown[]): void {
    this.collect(args);
  }
  fatal(...args: unknown[]): void {
    this.collect(args);
  }

  private collect(args: unknown[]): void {
    this.lines.push(JSON.stringify(args));
  }
}

interface Account {
  readonly userId: string;
  readonly email: string;
  readonly auth: { Authorization: string };
}

interface Person extends Account {
  readonly displayName: string;
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("blocking people (integration)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let png: Buffer;
  const clock = new MutableClock();
  const mailer = new CapturingMailer();
  const logger = new CollectingLogger();
  const people: Person[] = [];
  const userIds: string[] = [];
  const gymIds: string[] = [];
  const autoHiddenIds: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function createGym(): Promise<SeedGym> {
    const gym: SeedGym = {
      id: randomUUID(),
      name: `Block Gym ${randomUUID()}`,
      city: "Test",
      countryCode: "DE",
      source: "curated",
      isWellpass: false,
    };
    await prisma.gym.create({ data: gym });
    gymIds.push(gym.id);
    return gym;
  }

  /** A verified account that has not started onboarding. */
  async function createAccount(): Promise<Account> {
    const email = `${randomUUID()}@blocks.test`;
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email,
      password: "Sup3rGeheim!",
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    const { userId } = outcome;
    userIds.push(userId);
    await auth.markEmailVerified(userId);
    const { accessToken } = await app.get(TokenService).startSession(userId);
    return {
      userId,
      email,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  async function createPerson(label: string, gym: SeedGym): Promise<Person> {
    const account = await createAccount();
    const displayName = `${label} ${randomUUID().slice(0, 8)}`;
    await app.get(DemoOnboarding).complete(account.userId, {
      email: account.email,
      displayName,
      color: "#336699",
      gym,
      likesEveryone: false,
      assessments: [{ sportId: "bodybuilding", scores: [2, 2, 2] }],
      goals: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    });
    const person = { ...account, displayName };
    people.push(person);
    return person;
  }

  async function createPair(): Promise<{ a: Person; b: Person; gym: SeedGym }> {
    const gym = await createGym();
    const a = await createPerson("Anna", gym);
    const b = await createPerson("Ben", gym);
    return { a, b, gym };
  }

  const block = (from: Account, userId: string): request.Test =>
    http().put(`/v1/me/blocks/${userId}`).set(from.auth);
  const unblock = (from: Account, userId: string): request.Test =>
    http().delete(`/v1/me/blocks/${userId}`).set(from.auth);
  const swipe = (from: Person, targetUserId: string): request.Test =>
    http()
      .post("/v1/swipes")
      .set(from.auth)
      .send({ targetUserId, decision: "like" });

  async function getAs<T>(account: Account, path: string): Promise<T> {
    const response = await http().get(path).set(account.auth).expect(200);
    return response.body as T;
  }

  const blocksOf = (account: Account, query = ""): Promise<BlockListResponse> =>
    getAs<BlockListResponse>(account, `/v1/me/blocks${query}`);
  const deckIds = async (person: Person): Promise<string[]> =>
    (await getAs<DeckResponse>(person, "/v1/deck?limit=20")).items.map(
      (card) => card.userId,
    );
  const receivedIds = async (person: Person): Promise<string[]> =>
    (
      await getAs<ReceivedLikesResponse>(person, "/v1/me/likes-received")
    ).items.map((item) => item.userId);
  const sentIds = async (person: Person): Promise<string[]> =>
    (await getAs<LikesResponse>(person, "/v1/me/likes")).items.map(
      (item) => item.userId,
    );
  const partnerIds = async (person: Person): Promise<string[]> =>
    (await getAs<MatchListResponse>(person, "/v1/matches")).items.map(
      (item) => item.partner.userId,
    );
  const feedAuthorIds = async (person: Person): Promise<string[]> =>
    (
      await getAs<FeedResponse>(person, "/v1/training-posts/feed")
    ).items.map((post) => post.author.userId);

  async function like(from: Person, to: Person): Promise<void> {
    await prisma.swipeDecision.create({
      data: { swiperId: from.userId, targetId: to.userId, decision: "like" },
    });
  }

  /** Training partners: both liked, one match, one message from each. */
  async function makePartners(a: Person, b: Person): Promise<string> {
    await like(a, b);
    await like(b, a);
    const match = await prisma.match.create({
      data: { members: { create: [{ userId: a.userId }, { userId: b.userId }] } },
    });
    await prisma.message.createMany({
      data: [a, b].map((sender) => ({
        matchId: match.id,
        senderId: sender.userId,
        clientMessageId: randomUUID(),
        body: MESSAGE_TEXT,
      })),
    });
    return match.id;
  }

  /** Row counts of everything the two share. */
  async function contactOf(a: Person, b: Person, matchId: string) {
    const pair = { in: [a.userId, b.userId] };
    const [matches, members, messages, decisions] = await Promise.all([
      prisma.match.count({ where: { id: matchId } }),
      prisma.matchMember.count({ where: { matchId } }),
      prisma.message.count({ where: { matchId } }),
      prisma.swipeDecision.count({ where: { swiperId: pair, targetId: pair } }),
    ]);
    return { matches, members, messages, decisions };
  }
  const FULL_CONTACT = { matches: 1, members: 2, messages: 2, decisions: 2 };
  const NO_CONTACT = { matches: 0, members: 0, messages: 0, decisions: 0 };

  const blockRows = (a: Account, b: Account) => {
    const pair = { in: [a.userId, b.userId] };
    return prisma.block.findMany({
      where: { blockerId: pair, blockedId: pair },
    });
  };

  async function post(person: Person): Promise<OwnTrainingPost> {
    const response = await http()
      .post("/v1/training-posts")
      .set(person.auth)
      .attach("photo", png, { filename: "p.png", contentType: "image/png" })
      .expect(201);
    return response.body as OwnTrainingPost;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [SeedModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    // Listening (not only init) so parallel supertest calls share one port.
    await app.listen(0);
    prisma = app.get(PrismaService);
    png = await createDemoPostPhoto("TEST", "#336699");
  });

  afterAll(async () => {
    await prisma.autoHide.deleteMany({
      where: { subjectId: { in: autoHiddenIds } },
    });
    await prisma.match.deleteMany({
      where: { members: { some: { userId: { in: userIds } } } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
    await app.close();
  });

  describe("ending the contact of a pair (FR-3)", () => {
    it("deletes only the rows of the pair", async () => {
      const { a, b, gym } = await createPair();
      const c = await createPerson("Cem", gym);
      const matchId = await makePartners(a, b);
      const otherMatchId = await makePartners(a, c);

      await app.get(MatchService).endBetween(a.userId, b.userId);
      await app.get(SwipeService).forgetDecisionsBetween(a.userId, b.userId);

      expect(await contactOf(a, b, matchId)).toEqual(NO_CONTACT);
      expect(await contactOf(a, c, otherMatchId)).toEqual(FULL_CONTACT);
    });

    it("rolls back with the surrounding transaction", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);

      const work = app.get(TransactionRunner).run(async (tx) => {
        await app.get(MatchService).endBetween(a.userId, b.userId, tx);
        await app
          .get(SwipeService)
          .forgetDecisionsBetween(a.userId, b.userId, tx);
        throw new Error("rolled back on purpose");
      });

      await expect(work).rejects.toThrow("rolled back on purpose");
      expect(await contactOf(a, b, matchId)).toEqual(FULL_CONTACT);
    });
  });

  describe("PUT /v1/me/blocks/{userId}", () => {
    it("stores the block and deletes match, messages and decisions (AC-4)", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);

      const response = await block(a, b.userId).expect(204);

      expect(response.text).toBe("");
      expect(await blockRows(a, b)).toMatchObject([
        { blockerId: a.userId, blockedId: b.userId },
      ]);
      expect(await contactOf(a, b, matchId)).toEqual(NO_CONTACT);
    });

    it("hides both from each other everywhere, but not from others (AC-5)", async () => {
      const { a, b, gym } = await createPair();
      const c = await createPerson("Cem", gym);
      const postOfA = await post(a);
      const postOfB = await post(b);
      await post(c);
      await makePartners(a, b);

      await block(a, b.userId).expect(204);

      expect(await deckIds(a)).toEqual([c.userId]);
      expect(await deckIds(b)).toEqual([c.userId]);
      expect(await partnerIds(a)).toEqual([]);
      expect(await partnerIds(b)).toEqual([]);
      expect(await feedAuthorIds(a)).toEqual([c.userId, a.userId]);
      expect(await feedAuthorIds(b)).toEqual([c.userId, b.userId]);
      await http().get(postOfB.photo.thumbPath).set(a.auth).expect(404);
      await http().get(postOfA.photo.thumbPath).set(b.auth).expect(404);
      expect(await deckIds(c)).toEqual(
        expect.arrayContaining([a.userId, b.userId]),
      );
      expect(await feedAuthorIds(c)).toEqual([c.userId, b.userId, a.userId]);
      await http().get(postOfA.photo.thumbPath).set(c.auth).expect(200);
      await http().get(postOfB.photo.thumbPath).set(c.auth).expect(200);
    });

    it("hides requests even if a decision row exists (AC-5)", async () => {
      const { a, b } = await createPair();
      await block(a, b.userId).expect(204);
      // A like that slipped in during the block.
      await like(a, b);
      await like(b, a);

      expect(await sentIds(a)).toEqual([]);
      expect(await sentIds(b)).toEqual([]);
      await prisma.swipeDecision.deleteMany({ where: { swiperId: a.userId } });
      expect(await receivedIds(a)).toEqual([]);
      await prisma.swipeDecision.deleteMany({ where: { swiperId: b.userId } });
      await like(a, b);
      expect(await receivedIds(b)).toEqual([]);
    });

    it("deletes a pending request (edge case)", async () => {
      const { a, b } = await createPair();
      await like(b, a);
      expect(await receivedIds(a)).toEqual([b.userId]);

      await block(a, b.userId).expect(204);

      const left = await prisma.swipeDecision.count({
        where: { swiperId: b.userId },
      });
      expect(left).toBe(0);
    });

    it("does not tell the blocked person (AC-6, AC-14)", async () => {
      const { a, b } = await createPair();
      await makePartners(a, b);
      const mailsBefore = mailer.sent.length;

      await block(a, b.userId).expect(204);

      expect(mailer.sent).toHaveLength(mailsBefore);
      expect(await blocksOf(b)).toEqual({ items: [], nextCursor: null });
      expect(await getAs(b, "/v1/me/chat-summary")).toEqual({
        matchesWithUnread: 0,
      });
    });

    it("keeps the first block when repeated (AC-7)", async () => {
      const { a, b } = await createPair();
      await block(a, b.userId).expect(204);
      const first = await blockRows(a, b);
      clock.advance(SECOND_MS);

      await block(a, b.userId).expect(204);

      expect(first).toHaveLength(1);
      expect(await blockRows(a, b)).toEqual(first);
    });

    it("rejects a malformed, own or unknown id without a row (AC-8)", async () => {
      const a = await createAccount();

      const malformed = await block(a, "abc").expect(400);
      const own = await block(a, a.userId).expect(400);
      const unknown = await block(a, randomUUID()).expect(404);

      expect(malformed.body).toMatchObject({
        code: "VALIDATION_ERROR",
        errors: [{ field: "userId", code: "INVALID_FORMAT" }],
      });
      expect(own.body).toMatchObject({
        code: "VALIDATION_ERROR",
        errors: [{ field: "userId", code: "CANNOT_BLOCK_SELF" }],
      });
      expect(unknown.body).toMatchObject({ code: "NOT_FOUND" });
      const rows = await prisma.block.count({ where: { blockerId: a.userId } });
      expect(rows).toBe(0);
    });

    it("handles two people blocking each other at the same time (edge case)", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);

      const responses = await Promise.all([
        block(a, b.userId),
        block(b, a.userId),
      ]);

      expect(responses.map((response) => response.status)).toEqual([204, 204]);
      expect(await blockRows(a, b)).toHaveLength(2);
      expect(await contactOf(a, b, matchId)).toEqual(NO_CONTACT);
    });

    it("handles a double tap (edge case)", async () => {
      const { a, b } = await createPair();

      const responses = await Promise.all([
        block(a, b.userId),
        block(a, b.userId),
      ]);

      expect(responses.map((response) => response.status)).toEqual([204, 204]);
      expect(await blockRows(a, b)).toHaveLength(1);
    });

    it("ends the chat for messages sent afterwards (edge case)", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);
      await block(a, b.userId).expect(204);

      const response = await http()
        .post(`/v1/matches/${matchId}/messages`)
        .set(b.auth)
        .send({ clientMessageId: randomUUID(), body: MESSAGE_TEXT })
        .expect(404);

      expect(response.body).toMatchObject({ code: "NOT_FOUND" });
    });

    it("allows 30 blocks per hour and user (AC-17)", async () => {
      const a = await createAccount();
      const other = await createAccount();
      const targets = Array.from({ length: BLOCK_LIMIT + 1 }, () =>
        randomUUID(),
      );
      const now = new Date();
      await prisma.user.createMany({
        data: targets.map((id) => ({
          id,
          email: `${id}@blocks.test`,
          passwordHash: "$argon2id$test-only-hash",
          ageConfirmedAt: now,
          termsVersion: "test",
          termsAcceptedAt: now,
        })),
      });
      userIds.push(...targets);
      const last = targets[BLOCK_LIMIT] ?? "";
      for (const target of targets.slice(0, BLOCK_LIMIT)) {
        await block(a, target).expect(204);
      }

      const limited = await block(a, last).expect(429);

      expect(limited.body).toMatchObject({ code: "RATE_LIMITED" });
      expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);
      await block(other, last).expect(204);
      clock.advance(HOUR_MS);
      await block(a, last).expect(204);
    });

    it("changes nothing when deleting the match fails (AC-18)", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);
      jest
        .spyOn(app.get(MatchRepository), "deleteBetween")
        .mockRejectedValueOnce(new Error("injected database error"));

      const response = await block(a, b.userId).expect(500);

      const problem = response.body as ProblemDetails;
      expect(problem.code).toBe("INTERNAL_ERROR");
      expect(problem).not.toHaveProperty("detail");
      expect(response.text).not.toContain("injected");
      expect(await blockRows(a, b)).toEqual([]);
      expect(await contactOf(a, b, matchId)).toEqual(FULL_CONTACT);
    });

    it("works together with an earlier or later report (AC-19)", async () => {
      const { a, b, gym } = await createPair();
      const c = await createPerson("Cem", gym);
      const hide = (subjectId: string) =>
        prisma.personalHide.create({
          data: { viewerId: a.userId, subjectType: "user", subjectId },
        });

      await hide(b.userId);
      await block(a, b.userId).expect(204);
      await block(a, c.userId).expect(204);
      await hide(c.userId);

      expect(await deckIds(a)).toEqual([]);
    });

    it("allows blocking an auto-hidden person (edge case)", async () => {
      const { a, b } = await createPair();
      autoHiddenIds.push(b.userId);
      await prisma.autoHide.create({
        data: { subjectType: "user", subjectId: b.userId },
      });

      await block(a, b.userId).expect(204);
    });

    it("answers a swipe like one toward a person out of scope (AC-23)", async () => {
      const { a, b } = await createPair();
      const outsider = await createPerson("Olga", await createGym());
      await block(a, b.userId).expect(204);
      const swipeProblem = async (from: Person, target: Person) => {
        const response = await swipe(from, target.userId).expect(404);
        return { ...(response.body as ProblemDetails), correlationId: "" };
      };

      const outOfScope = await swipeProblem(a, outsider);

      expect(await swipeProblem(a, b)).toEqual(outOfScope);
      expect(await swipeProblem(b, a)).toEqual(outOfScope);
      const decisions = await prisma.swipeDecision.count({
        where: { swiperId: { in: [a.userId, b.userId] } },
      });
      expect(decisions).toBe(0);
    });
  });

  describe("DELETE /v1/me/blocks/{userId}", () => {
    it("makes the two new to each other again (AC-9)", async () => {
      const { a, b } = await createPair();
      const matchId = await makePartners(a, b);
      await block(a, b.userId).expect(204);

      await unblock(a, b.userId).expect(204);

      expect(await blockRows(a, b)).toEqual([]);
      expect(await deckIds(a)).toEqual([b.userId]);
      expect(await deckIds(b)).toEqual([a.userId]);
      expect(await partnerIds(a)).toEqual([]);
      expect(await receivedIds(a)).toEqual([]);
      expect(await sentIds(a)).toEqual([]);
      expect(await contactOf(a, b, matchId)).toEqual(NO_CONTACT);
    });

    it("answers 204 when there is no block, 400 for a malformed id (AC-9)", async () => {
      const a = await createAccount();
      const b = await createAccount();
      await block(a, b.userId).expect(204);
      await unblock(a, b.userId).expect(204);

      await unblock(a, b.userId).expect(204);
      await unblock(a, randomUUID()).expect(204);
      const malformed = await unblock(a, "abc").expect(400);

      expect(malformed.body).toMatchObject({
        errors: [{ field: "userId", code: "INVALID_FORMAT" }],
      });
    });

    it("keeps both hidden until both unblocked (AC-10)", async () => {
      const { a, b } = await createPair();
      await block(a, b.userId).expect(204);
      await block(b, a.userId).expect(204);

      await unblock(a, b.userId).expect(204);
      expect(await deckIds(a)).toEqual([]);
      expect(await deckIds(b)).toEqual([]);

      await unblock(b, a.userId).expect(204);
      expect(await deckIds(a)).toEqual([b.userId]);
      expect(await deckIds(b)).toEqual([a.userId]);
    });

    it("keeps a person hidden who is also hidden personally (FR-12)", async () => {
      const { a, b } = await createPair();
      await prisma.personalHide.create({
        data: { viewerId: a.userId, subjectType: "user", subjectId: b.userId },
      });
      await block(a, b.userId).expect(204);

      await unblock(a, b.userId).expect(204);

      expect(await deckIds(a)).toEqual([]);
      expect(await deckIds(b)).toEqual([a.userId]);
    });

    it("blocks again with a new time after an unblock (edge case)", async () => {
      const { a, b } = await createPair();
      await block(a, b.userId).expect(204);
      const [first] = await blockRows(a, b);
      await unblock(a, b.userId).expect(204);
      const matchId = await makePartners(a, b);
      clock.advance(SECOND_MS);

      await block(a, b.userId).expect(204);

      const [second] = await blockRows(a, b);
      expect(second?.createdAt.getTime()).toBeGreaterThan(
        first?.createdAt.getTime() ?? Number.POSITIVE_INFINITY,
      );
      expect(await contactOf(a, b, matchId)).toEqual(NO_CONTACT);
    });

    it("never removes another user's block (AC-16)", async () => {
      const a = await createAccount();
      const b = await createAccount();
      const c = await createAccount();
      await block(a, b.userId).expect(204);

      await unblock(b, a.userId).expect(204);
      await unblock(c, b.userId).expect(204);

      expect(await blockRows(a, b)).toMatchObject([
        { blockerId: a.userId, blockedId: b.userId },
      ]);
    });
  });

  describe("GET /v1/me/blocks", () => {
    it("lists the blocked people newest first, in pages (AC-11)", async () => {
      const { a, b, gym } = await createPair();
      const c = await createPerson("Cem", gym);
      const d = await createPerson("Dana", gym);
      for (const person of [b, c, d]) {
        await block(a, person.userId).expect(204);
        clock.advance(SECOND_MS);
      }

      const all = await blocksOf(a);
      const firstPage = await blocksOf(a, "?limit=2");
      const secondPage = await blocksOf(
        a,
        `?limit=2&cursor=${firstPage.nextCursor}`,
      );

      expect(
        all.items.map(({ userId, displayName }) => ({ userId, displayName })),
      ).toEqual(
        [d, c, b].map(({ userId, displayName }) => ({ userId, displayName })),
      );
      expect(Object.keys(all.items[0] ?? {}).sort()).toEqual([
        "blockedAt",
        "displayName",
        "userId",
      ]);
      expect(all.items[0]?.blockedAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );
      expect(all.nextCursor).toBeNull();
      expect(firstPage.items).toEqual(all.items.slice(0, 2));
      expect(firstPage.nextCursor).toEqual(expect.any(String));
      expect(secondPage).toEqual({
        items: all.items.slice(2),
        nextCursor: null,
      });
    });

    it("pages through blocks of the same instant by user id (FR-5)", async () => {
      const a = await createAccount();
      const targets = [await createAccount(), await createAccount()];
      const createdAt = new Date("2027-01-01T10:00:00.000Z");
      await prisma.block.createMany({
        data: targets.map(({ userId }) => ({
          blockerId: a.userId,
          blockedId: userId,
          createdAt,
        })),
      });

      const first = await blocksOf(a, "?limit=1");
      const second = await blocksOf(a, `?limit=1&cursor=${first.nextCursor}`);

      const listed = [...first.items, ...second.items].map(
        (item) => item.userId,
      );
      expect(listed).toEqual(targets.map(({ userId }) => userId).sort());
      expect(second.nextCursor).toBeNull();
    });

    it("is empty without blocks (AC-12)", async () => {
      const a = await createAccount();

      expect(await blocksOf(a)).toEqual({ items: [], nextCursor: null });
    });

    it.each([
      ["limit", "0", "OUT_OF_RANGE"],
      ["limit", "101", "OUT_OF_RANGE"],
      ["limit", "abc", "OUT_OF_RANGE"],
      ["cursor", "%%%", "INVALID_VALUE"],
    ])("rejects %s=%s with %s (AC-13)", async (field, value, code) => {
      const a = await createAccount();

      const response = await http()
        .get("/v1/me/blocks")
        .query({ [field]: value })
        .set(a.auth)
        .expect(400);

      const problem = response.body as ProblemDetails;
      expect(problem.code).toBe("VALIDATION_ERROR");
      expect(problem.errors).toContainEqual({ field, code });
    });

    it("accepts limit 100 (AC-13)", async () => {
      const a = await createAccount();

      expect((await blocksOf(a, "?limit=100")).items).toEqual([]);
    });

    it("never shows who blocked the caller (AC-14)", async () => {
      const a = await createAccount();
      const b = await createAccount();
      await block(b, a.userId).expect(204);

      expect((await blocksOf(a)).items).toEqual([]);
    });

    it("shows an empty name for a person without profile (AC-15)", async () => {
      const a = await createAccount();
      const unfinished = await createAccount();
      await block(a, unfinished.userId).expect(204);

      expect((await blocksOf(a)).items).toMatchObject([
        { userId: unfinished.userId, displayName: "" },
      ]);
    });

    it("drops a person who deleted the account (edge case)", async () => {
      const a = await createAccount();
      const b = await createAccount();
      await block(a, b.userId).expect(204);

      await prisma.user.delete({ where: { id: b.userId } });

      expect((await blocksOf(a)).items).toEqual([]);
    });
  });

  it.each([
    ["GET", () => http().get("/v1/me/blocks")],
    ["PUT", () => http().put(`/v1/me/blocks/${randomUUID()}`)],
    ["DELETE", () => http().delete(`/v1/me/blocks/${randomUUID()}`)],
  ])("answers %s with 401 for a bad token (AC-16)", async (_method, call) => {
    const a = await createAccount();
    const jwt = app.get(JwtService);
    const { sid } = jwt.decode<{ sid: string }>(
      a.auth.Authorization.replace("Bearer ", ""),
    );
    const expired = await jwt.signAsync(
      { sub: a.userId, sid, exp: Math.floor(Date.now() / SECOND_MS) - 60 },
      { algorithm: "HS256", issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE },
    );

    const responses = [
      await call(),
      await call().set({ Authorization: `Bearer ${expired}` }),
      await call().set({ Authorization: "Bearer not-a-token" }),
    ];

    expect(responses.map((response) => response.status)).toEqual([
      401, 401, 401,
    ]);
    expect(
      responses.map((response) => (response.body as ProblemDetails).code),
    ).toEqual(["UNAUTHENTICATED", "UNAUTHENTICATED", "UNAUTHENTICATED"]);
  });

  // Last on purpose: also checks every line logged by the tests above.
  it("logs no id pair, name, email or message text (AC-26)", async () => {
    const { a, b } = await createPair();
    await makePartners(a, b);
    await block(a, b.userId).expect(204);
    await blocksOf(a);
    await unblock(a, b.userId).expect(204);

    const secrets = [
      MESSAGE_TEXT,
      ...people.flatMap(({ email, displayName }) => [email, displayName]),
    ];
    const leaking = logger.lines.filter(
      (line) =>
        secrets.some((secret) => line.includes(secret)) ||
        userIds.filter((id) => line.includes(id)).length > 1,
    );

    expect(leaking).toEqual([]);
  });
});
