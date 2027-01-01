import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type {
  BlockListResponse,
  ChatSummary,
  DeckResponse,
  MatchListResponse,
  ProblemDetails,
} from "@gymbro/shared";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import type { SeedGym } from "../src/database/seed/demo-data";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { SeedModule } from "../src/database/seed/seed.module";
import { AuthService } from "../src/modules/auth/auth.service";
import { TokenService } from "../src/modules/auth/token.service";
import { SwipeRepository } from "../src/modules/swipe/swipe.repository";

const PARALLEL_ROUNDS = 10;

jest.setTimeout(60_000);

interface Person {
  readonly userId: string;
  readonly auth: { Authorization: string };
}

// Black-box additions of the test phase for GB-035, against the real PostgreSQL.
describe("blocking: acceptance and edge cases (integration)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const userIds: string[] = [];
  const gymIds: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function createGym(isWellpass = false): Promise<SeedGym> {
    const gym: SeedGym = {
      id: randomUUID(),
      name: `Acceptance Gym ${randomUUID()}`,
      city: "Test",
      countryCode: "DE",
      source: "curated",
      isWellpass,
    };
    await prisma.gym.create({ data: gym });
    gymIds.push(gym.id);
    return gym;
  }

  /** `gym: null` is a Wellpass user without a gym. */
  async function createPerson(gym: SeedGym | null): Promise<Person> {
    const email = `${randomUUID()}@acceptance.test`;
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
    await app.get(DemoOnboarding).complete(userId, {
      email,
      displayName: `Jörg-Müller ${userId.slice(-8)}`,
      color: "#336699",
      gym,
      likesEveryone: false,
      assessments: [{ sportId: "bodybuilding", scores: [2, 2, 2] }],
      goals: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    });
    const { accessToken } = await app.get(TokenService).startSession(userId);
    return { userId, auth: { Authorization: `Bearer ${accessToken}` } };
  }

  async function createPair(): Promise<{ a: Person; b: Person }> {
    const gym = await createGym();
    return { a: await createPerson(gym), b: await createPerson(gym) };
  }

  const block = (from: Person, userId: string): request.Test =>
    http().put(`/v1/me/blocks/${userId}`).set(from.auth);
  const unblock = (from: Person, userId: string): request.Test =>
    http().delete(`/v1/me/blocks/${userId}`).set(from.auth);

  async function getAs<T>(person: Person, path: string): Promise<T> {
    const response = await http().get(path).set(person.auth).expect(200);
    return response.body as T;
  }

  const deckIds = async (person: Person): Promise<string[]> =>
    (await getAs<DeckResponse>(person, "/v1/deck?limit=20")).items.map(
      (card) => card.userId,
    );

  async function makeContact(a: Person, b: Person): Promise<string> {
    await prisma.swipeDecision.createMany({
      data: [
        { swiperId: a.userId, targetId: b.userId, decision: "like" },
        { swiperId: b.userId, targetId: a.userId, decision: "like" },
      ],
    });
    const match = await prisma.match.create({
      data: {
        members: { create: [{ userId: a.userId }, { userId: b.userId }] },
      },
    });
    await prisma.message.create({
      data: {
        matchId: match.id,
        senderId: b.userId,
        clientMessageId: randomUUID(),
        body: "Hallo",
      },
    });
    return match.id;
  }

  async function contactOf(a: Person, b: Person) {
    const pair = { in: [a.userId, b.userId] };
    const [blocks, matches, messages, decisions] = await Promise.all([
      prisma.block.count({ where: { blockerId: pair, blockedId: pair } }),
      prisma.match.count({
        where: { members: { some: { userId: a.userId } } },
      }),
      prisma.message.count({ where: { senderId: pair } }),
      prisma.swipeDecision.count({ where: { swiperId: pair, targetId: pair } }),
    ]);
    return { blocks, matches, messages, decisions };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [SeedModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.match.deleteMany({
      where: { members: { some: { userId: { in: userIds } } } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.gym.deleteMany({ where: { id: { in: gymIds } } });
    await app.close();
  });

  it("restores the deleted match when the decision deletion fails, and a retry works (AC-18, FR-3)", async () => {
    const { a, b } = await createPair();
    await makeContact(a, b);
    const spy = jest
      .spyOn(app.get(SwipeRepository), "deleteDecisionsBetween")
      .mockRejectedValueOnce(new Error("injected database error"));

    const response = await block(a, b.userId).expect(500);

    expect((response.body as ProblemDetails).code).toBe("INTERNAL_ERROR");
    expect(response.text).not.toContain("injected");
    expect(await contactOf(a, b)).toEqual({
      blocks: 0,
      matches: 1,
      messages: 1,
      decisions: 2,
    });
    spy.mockRestore();
    await block(a, b.userId).expect(204);
    expect(await contactOf(a, b)).toEqual({
      blocks: 1,
      matches: 0,
      messages: 0,
      decisions: 0,
    });
  });

  it("hides a match that exists despite the block, for both sides (AC-5, FR-8)", async () => {
    const { a, b } = await createPair();
    await block(a, b.userId).expect(204);
    // A match that slipped in during the block (race named in the plan).
    const matchId = await makeContact(a, b);

    for (const person of [a, b]) {
      const list = await getAs<MatchListResponse>(person, "/v1/matches");
      expect(list.items).toEqual([]);
      const summary = await getAs<ChatSummary>(person, "/v1/me/chat-summary");
      expect(summary.matchesWithUnread).toBe(0);
      const path = `/v1/matches/${matchId}`;
      await http().get(path).set(person.auth).expect(404);
      await http().get(`${path}/messages`).set(person.auth).expect(404);
      await http()
        .post(`${path}/messages`)
        .set(person.auth)
        .send({ clientMessageId: randomUUID(), body: "Hi" })
        .expect(404);
    }
  });

  it("hides the profile photos both ways until unblocked (AC-5, AC-9, FR-7)", async () => {
    const { a, b } = await createPair();
    const photoPath = async (person: Person): Promise<string> =>
      (
        await getAs<{ profile: { photo: { thumbPath: string } } }>(
          person,
          "/v1/me/profile",
        )
      ).profile.photo.thumbPath;
    const [ofA, ofB] = [await photoPath(a), await photoPath(b)];
    await http().get(ofB).set(a.auth).expect(200);

    await block(a, b.userId).expect(204);

    await http().get(ofB).set(a.auth).expect(404);
    await http().get(ofA).set(b.auth).expect(404);
    await http().get(ofA).set(a.auth).expect(200);
    await unblock(a, b.userId).expect(204);
    await http().get(ofB).set(a.auth).expect(200);
    await http().get(ofA).set(b.auth).expect(200);
  });

  it("applies the same rules when a Wellpass user blocks a gym member (edge case)", async () => {
    const wellpass = await createPerson(null);
    const member = await createPerson(await createGym(true));
    expect(await deckIds(wellpass)).toContain(member.userId);
    expect(await deckIds(member)).toContain(wellpass.userId);
    await makeContact(wellpass, member);

    await block(wellpass, member.userId).expect(204);

    expect(await deckIds(wellpass)).not.toContain(member.userId);
    expect(await deckIds(member)).not.toContain(wellpass.userId);
    expect(await contactOf(wellpass, member)).toEqual({
      blocks: 1,
      matches: 0,
      messages: 0,
      decisions: 0,
    });
  });

  it("treats ids case-insensitively (FR-2, AC-7, AC-8)", async () => {
    const { a, b } = await createPair();

    const own = await block(a, a.userId.toUpperCase()).expect(400);
    await block(a, b.userId.toUpperCase()).expect(204);
    await block(a, b.userId).expect(204);

    expect((own.body as ProblemDetails).errors).toEqual([
      { field: "userId", code: "CANNOT_BLOCK_SELF" },
    ]);
    const rows = await prisma.block.count({ where: { blockerId: a.userId } });
    expect(rows).toBe(1);
    await unblock(a, b.userId.toUpperCase()).expect(204);
    expect(await prisma.block.count({ where: { blockerId: a.userId } })).toBe(
      0,
    );
  });

  it("ignores a foreign blocker id sent by the client (AC-16)", async () => {
    const { a, b } = await createPair();
    const victim = await createPerson(await createGym());

    await block(a, b.userId)
      .query({ blockerId: victim.userId })
      .send({ blockerId: victim.userId })
      .expect(204);

    const rows = await prisma.block.findMany({
      where: { blockedId: b.userId },
    });
    expect(rows.map((row) => row.blockerId)).toEqual([a.userId]);
  });

  it.each([
    ["limit=-1", "limit", "OUT_OF_RANGE"],
    ["limit=1.5", "limit", "OUT_OF_RANGE"],
    ["limit=", "limit", "OUT_OF_RANGE"],
    ["limit=1&limit=2", "limit", "OUT_OF_RANGE"],
    ["cursor=", "cursor", "INVALID_VALUE"],
    ["cursor=aGFsbG8", "cursor", "INVALID_VALUE"],
    [`cursor=${"a".repeat(201)}`, "cursor", "INVALID_VALUE"],
    ["cursor=a&cursor=b", "cursor", "INVALID_VALUE"],
    [
      `cursor=${Buffer.from('{"t":"2027-01-01T00:00:00Z","id":"1 OR 1=1"}').toString("base64url")}`,
      "cursor",
      "INVALID_VALUE",
    ],
  ])("rejects ?%s (AC-13)", async (query, field, code) => {
    const person = await createPerson(await createGym());

    const response = await http()
      .get(`/v1/me/blocks?${query}`)
      .set(person.auth)
      .expect(400);

    expect((response.body as ProblemDetails).errors).toContainEqual({
      field,
      code,
    });
  });

  it("does not show another person's blocks through their cursor (AC-14)", async () => {
    const { a, b } = await createPair();
    const c = await createPerson(await createGym());
    await block(a, b.userId).expect(204);
    await block(a, c.userId).expect(204);
    const page = await getAs<BlockListResponse>(a, "/v1/me/blocks?limit=1");

    const foreign = await getAs<BlockListResponse>(
      b,
      `/v1/me/blocks?cursor=${page.nextCursor}`,
    );

    expect(foreign).toEqual({ items: [], nextCursor: null });
  });

  it("survives repeated mutual blocks at the same time without 500 or deadlock (edge case)", async () => {
    const { a, b } = await createPair();
    for (let round = 0; round < PARALLEL_ROUNDS; round += 1) {
      await prisma.block.deleteMany({
        where: { blockerId: { in: [a.userId, b.userId] } },
      });
      await makeContact(a, b);

      const responses = await Promise.all([
        block(a, b.userId),
        block(b, a.userId),
        block(a, b.userId),
        block(b, a.userId),
      ]);

      expect(responses.map(({ status }) => status)).toEqual([
        204, 204, 204, 204,
      ]);
      expect(await contactOf(a, b)).toEqual({
        blocks: 2,
        matches: 0,
        messages: 0,
        decisions: 0,
      });
    }
  });

  it("probe: answer to a cursor with an extreme year (recorded in the test report)", async () => {
    const person = await createPerson(await createGym());
    for (const t of ["+200000-01-01T00:00:00Z", "-200000-01-01T00:00:00Z"]) {
      const cursor = Buffer.from(
        JSON.stringify({ t, id: randomUUID() }),
      ).toString("base64url");
      const response = await http()
        .get(`/v1/me/blocks?cursor=${cursor}`)
        .set(person.auth);
      process.stdout.write(`probe cursor ${t}: ${response.status}\n`);
    }
  });
});
