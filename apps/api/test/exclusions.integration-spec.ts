import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type {
  ChatSummary,
  DeckResponse,
  FeedResponse,
  MatchDetail,
  MatchListResponse,
  OwnTrainingPost,
  ProblemDetails,
} from "@gymbro/shared";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import type { SeedGym } from "../src/database/seed/demo-data";
import { createDemoPostPhoto } from "../src/database/seed/demo-photo";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { SeedModule } from "../src/database/seed/seed.module";
import { AuthService } from "../src/modules/auth/auth.service";
import { TokenService } from "../src/modules/auth/token.service";
import { ExclusionsService } from "../src/modules/safety/exclusions.service";
import { VisibilityService } from "../src/modules/visibility/visibility.service";

const TEST_TIMEOUT_MS = 30_000;
const PERFORMANCE_TIMEOUT_MS = 120_000;
const WARM_UP_CALLS = 20;
const MEASURED_CALLS = 100;

jest.setTimeout(TEST_TIMEOUT_MS);

interface Person {
  readonly userId: string;
  readonly email: string;
  readonly auth: { Authorization: string };
}

// Runs against the real PostgreSQL from DATABASE_URL. Hides are inserted directly until the
// reports API (GB-036) writes them.
describe("exclusions in visibility, deck, matches and messages (integration)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const userIds: string[] = [];
  const gymIds: string[] = [];
  const autoHiddenIds: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function createGym(): Promise<SeedGym> {
    const gym: SeedGym = {
      id: randomUUID(),
      name: `Exclusion Gym ${randomUUID()}`,
      city: "Test",
      countryCode: "DE",
      source: "curated",
      isWellpass: false,
    };
    await prisma.gym.create({ data: gym });
    gymIds.push(gym.id);
    return gym;
  }

  async function createPerson(label: string, gym: SeedGym): Promise<Person> {
    const email = `${label.toLowerCase()}-${randomUUID().slice(0, 8)}@exclusions.test`;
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
      displayName: label,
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
    return {
      userId,
      email,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  async function hidePersonally(
    viewer: Person,
    subjectType: "user" | "post" | "message",
    subjectId: string,
  ): Promise<void> {
    await prisma.personalHide.create({
      data: { viewerId: viewer.userId, subjectType, subjectId },
    });
  }

  async function autoHide(
    subjectType: "user" | "post",
    subjectId: string,
  ): Promise<void> {
    autoHiddenIds.push(subjectId);
    await prisma.autoHide.create({ data: { subjectType, subjectId } });
  }

  /** A match of the two with one unread message from `sender`. */
  async function matchWithMessage(
    receiver: Person,
    sender: Person,
  ): Promise<{ matchId: string; messageId: string }> {
    const match = await prisma.match.create({
      data: {
        members: {
          create: [{ userId: receiver.userId }, { userId: sender.userId }],
        },
      },
    });
    const message = await prisma.message.create({
      data: {
        matchId: match.id,
        senderId: sender.userId,
        clientMessageId: randomUUID(),
        body: "Hallo",
      },
    });
    return { matchId: match.id, messageId: message.id };
  }

  async function createPost(author: Person): Promise<string> {
    const media = await prisma.media.create({
      data: {
        ownerUserId: author.userId,
        purpose: "training_post",
        width: 10,
        height: 10,
      },
    });
    const post = await prisma.trainingPost.create({
      data: {
        authorId: author.userId,
        mediaId: media.id,
        postDay: new Date("2026-12-01T00:00:00Z"),
      },
    });
    return post.id;
  }

  async function getAs<T>(person: Person, path: string): Promise<T> {
    const response = await http().get(path).set(person.auth).expect(200);
    return response.body as T;
  }

  const deckIds = async (person: Person): Promise<string[]> =>
    (await getAs<DeckResponse>(person, "/v1/deck?limit=20")).items.map(
      (card) => card.userId,
    );

  const matchIds = async (person: Person): Promise<string[]> =>
    (await getAs<MatchListResponse>(person, "/v1/matches")).items.map(
      (item) => item.matchId,
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [SeedModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    // Listening (not only init), so the timed deck calls do not include server start-up.
    await app.listen(0);
    prisma = app.get(PrismaService);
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

  describe("hidden people (AC-20)", () => {
    let a: Person;
    let b: Person;
    let c: Person;
    let d: Person;

    const excludedFor = async (viewer: Person): Promise<string[]> => [
      ...(await app.get(ExclusionsService).forViewer(viewer.userId)).userIds,
    ];

    beforeAll(async () => {
      const gym = await createGym();
      a = await createPerson("Anna", gym);
      b = await createPerson("Ben", gym);
      c = await createPerson("Cem", gym);
      d = await createPerson("Dana", gym);
      await hidePersonally(a, "user", b.userId);
      await autoHide("user", d.userId);
    });

    it("excludes personally hidden and auto-hidden people for the viewer (AC-20)", async () => {
      expect(await excludedFor(a)).toEqual(
        expect.arrayContaining([b.userId, d.userId]),
      );
    });

    it("excludes only the auto-hidden person for someone else (AC-20)", async () => {
      const excluded = await excludedFor(c);

      expect(excluded).toContain(d.userId);
      expect(excluded).not.toContain(b.userId);
    });

    it("does not exclude an auto-hidden person from themselves (AC-20)", async () => {
      const excluded = await excludedFor(d);

      expect(excluded).not.toContain(d.userId);
      expect(excluded).not.toContain(b.userId);
    });

    it("removes them from the visible people and the deck (AC-20)", async () => {
      const visible = await app
        .get(VisibilityService)
        .listVisibleUserIds(a.userId);

      expect(visible).toEqual([c.userId]);
      expect(await deckIds(a)).toEqual([c.userId]);
    });

    it("keeps a personal hide one-sided (AC-20)", async () => {
      const deckOfC = await deckIds(c);

      expect(deckOfC).toContain(b.userId);
      expect(deckOfC).not.toContain(d.userId);
      expect(await deckIds(b)).toContain(a.userId);
    });

    it("leaves the auto-hidden person's own view unchanged (AC-20, FR-10)", async () => {
      expect(await deckIds(d)).toEqual(
        expect.arrayContaining([a.userId, b.userId, c.userId]),
      );
      const { profile } = await getAs<{
        profile: { photo: { thumbPath: string } };
      }>(d, "/v1/me/profile");
      await http().get(profile.photo.thumbPath).set(d.auth).expect(200);
      await http().get(profile.photo.thumbPath).set(c.auth).expect(404);
    });
  });

  it("collects hidden posts and messages, never the viewer's own posts (AC-21)", async () => {
    const gym = await createGym();
    const a = await createPerson("Alia", gym);
    const c = await createPerson("Carl", gym);
    const d = await createPerson("Dora", gym);
    const p1 = await createPost(c);
    const p2 = await createPost(d);
    const p3 = await createPost(a);
    const m1 = randomUUID();
    await hidePersonally(a, "post", p1);
    await hidePersonally(a, "message", m1);
    await autoHide("post", p2);
    await autoHide("post", p3);
    const exclusions = app.get(ExclusionsService);

    const forA = await exclusions.forViewer(a.userId);
    const forC = await exclusions.forViewer(c.userId);
    const forD = await exclusions.forViewer(d.userId);

    expect([...forA.postIds]).toEqual(expect.arrayContaining([p1, p2]));
    expect([...forA.postIds]).not.toContain(p3);
    expect([...forD.postIds]).not.toContain(p2);
    expect([...forD.postIds]).not.toContain(p1);
    expect([...forC.postIds]).toEqual(expect.arrayContaining([p2, p3]));
    expect([...forC.postIds]).not.toContain(p1);
    expect([...forA.messageIds]).toEqual([m1]);
    expect([...forC.messageIds]).toEqual([]);
  });

  describe("match with a hidden partner (AC-22)", () => {
    let a: Person;
    let b: Person;
    let matchId: string;
    let messageId: string;

    const operations: Record<string, (id: string) => request.Test> = {
      detail: (id) => http().get(`/v1/matches/${id}`),
      messages: (id) => http().get(`/v1/matches/${id}/messages`),
      send: (id) =>
        http()
          .post(`/v1/matches/${id}/messages`)
          .send({ clientMessageId: randomUUID(), body: "Bist du da?" }),
      "read marker": (id) =>
        http()
          .put(`/v1/matches/${id}/read-marker`)
          .send({ lastReadMessageId: messageId }),
    };

    /** The problem body without the two values that differ per request. */
    async function notFoundBody(
      operation: string,
      id: string,
    ): Promise<Partial<ProblemDetails>> {
      const call = operations[operation];
      if (!call) throw new Error(`Unknown operation ${operation}.`);
      const response = await call(id).set(a.auth).expect(404);
      const body = response.body as ProblemDetails;
      return { ...body, instance: "", correlationId: "" };
    }

    beforeAll(async () => {
      const gym = await createGym();
      a = await createPerson("Ada", gym);
      b = await createPerson("Bea", gym);
      ({ matchId, messageId } = await matchWithMessage(a, b));
      await hidePersonally(a, "user", b.userId);
    });

    it("is missing in the viewer's list but not in the partner's (AC-22)", async () => {
      expect(await matchIds(a)).toEqual([]);
      expect(await matchIds(b)).toEqual([matchId]);
    });

    it.each(["detail", "messages", "send", "read marker"])(
      "answers %s like an unknown match (AC-22)",
      async (operation) => {
        const hidden = await notFoundBody(operation, matchId);

        expect(hidden).toMatchObject({ status: 404, code: "NOT_FOUND" });
        expect(hidden).toEqual(await notFoundBody(operation, randomUUID()));
      },
    );
  });

  it("counts unread only in matches the list shows (AC-29)", async () => {
    const gym = await createGym();
    const a = await createPerson("Arda", gym);
    const b = await createPerson("Bo", gym);
    const c = await createPerson("Cleo", gym);
    await matchWithMessage(a, b);
    const shown = await matchWithMessage(a, c);
    const unread = async (): Promise<number> =>
      (await getAs<ChatSummary>(a, "/v1/me/chat-summary")).matchesWithUnread;
    expect(await unread()).toBe(2);

    await hidePersonally(a, "user", b.userId);

    expect(await unread()).toBe(1);
    expect(await matchIds(a)).toEqual([shown.matchId]);
  });

  it("returns the user id of match partner and feed author, nothing else new (AC-24)", async () => {
    const gym = await createGym();
    const a = await createPerson("Aylin", gym);
    const b = await createPerson("Bruno", gym);
    const { matchId } = await matchWithMessage(a, b);
    const png = await createDemoPostPhoto("TEST", "#336699");
    for (const person of [a, b]) {
      await http()
        .post("/v1/training-posts")
        .set(person.auth)
        .attach("photo", png, { filename: "p.png", contentType: "image/png" })
        .expect(201);
    }

    const list = await getAs<MatchListResponse>(a, "/v1/matches");
    const detail = await getAs<MatchDetail>(a, `/v1/matches/${matchId}`);
    const feed = await getAs<FeedResponse>(a, "/v1/training-posts/feed");

    const [item] = list.items;
    expect(Object.keys(item ?? {}).sort()).toEqual([
      "createdAt",
      "lastActivityAt",
      "lastMessage",
      "matchId",
      "partner",
      "status",
      "unreadCount",
    ]);
    expect(Object.keys(item?.partner ?? {}).sort()).toEqual([
      "displayName",
      "photo",
      "userId",
    ]);
    expect(item?.partner.userId).toBe(b.userId);
    expect(Object.keys(detail.partner).sort()).toEqual([
      "displayName",
      "gymName",
      "photo",
      "ratings",
      "seekingFocus",
      "seekingText",
      "strengthText",
      "userId",
    ]);
    expect(detail.partner.userId).toBe(b.userId);
    expect(feed.items.map((post) => post.author.userId)).toEqual([
      b.userId,
      a.userId,
    ]);
    expect(Object.keys(feed.items[0]?.author ?? {}).sort()).toEqual([
      "displayName",
      "gymName",
      "photo",
      "userId",
    ]);
    const bodies = JSON.stringify([list, detail, feed]);
    expect(bodies).not.toContain(a.email);
    expect(bodies).not.toContain(b.email);
  });

  it("keeps an own post reachable while its author is auto-hidden (FR-10)", async () => {
    const gym = await createGym();
    const a = await createPerson("Alex", gym);
    const png = await createDemoPostPhoto("TEST", "#336699");
    const response = await http()
      .post("/v1/training-posts")
      .set(a.auth)
      .attach("photo", png, { filename: "p.png", contentType: "image/png" })
      .expect(201);
    const post = response.body as OwnTrainingPost;

    await autoHide("user", a.userId);

    const feed = await getAs<FeedResponse>(a, "/v1/training-posts/feed");
    expect(feed.items.map((item) => item.id)).toEqual([post.id]);
    await http().get(post.photo.thumbPath).set(a.auth).expect(200);
  });

  describe("deck performance", () => {
    async function deckP95(person: Person, calls: number): Promise<number> {
      const durations: number[] = [];
      for (let call = 0; call < calls; call += 1) {
        const started = performance.now();
        await deckIds(person);
        durations.push(performance.now() - started);
      }
      durations.sort((left, right) => left - right);
      return durations[Math.ceil(calls * 0.95) - 1] ?? 0;
    }

    it(
      "keeps the deck p95 within 20 % of the value without exclusions",
      async () => {
        const gym = await createGym();
        const viewer = await createPerson("Viewer", gym);
        for (let index = 0; index < 10; index += 1) {
          await createPerson(`Member ${index}`, gym);
        }
        await deckP95(viewer, WARM_UP_CALLS);

        const withExclusions = await deckP95(viewer, MEASURED_CALLS);
        const stub = jest
          .spyOn(app.get(ExclusionsService), "forViewer")
          .mockResolvedValue({
            userIds: new Set(),
            postIds: new Set(),
            messageIds: new Set(),
          });
        const without = await deckP95(viewer, MEASURED_CALLS);
        stub.mockRestore();

        // For the test report.
        process.stdout.write(
          `deck p95: ${withExclusions.toFixed(1)} ms with, ${without.toFixed(1)} ms without exclusions\n`,
        );
        // The 10 ms floor keeps fast, noisy runs from failing.
        expect(withExclusions).toBeLessThanOrEqual(
          Math.max(without * 1.2, without + 10),
        );
      },
      PERFORMANCE_TIMEOUT_MS,
    );
  });
});
