import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION, POST_REQUIRED_CODE } from "@gymbro/shared";
import type {
  CountryCode,
  FeedResponse,
  OwnPostsResponse,
  OwnTrainingPost,
} from "@gymbro/shared";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { createDemoPostPhoto } from "../src/database/seed/demo-photo";
import type { DemoUser, SeedGym } from "../src/database/seed/demo-data";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { SeedModule } from "../src/database/seed/seed.module";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";
import { TrainingPostsService } from "../src/modules/training-posts/training-posts.service";

const PASSWORD = "Sup3rGeheim!";
/** 15 January in both countries. */
const SAME_DAY_NOON = "2027-01-15T12:00:00.000Z";
/** 19:30 on 15 January in Berlin, 01:30 on 16 January in Bangkok. */
const BERLIN_EVENING = "2027-01-15T18:30:00.000Z";

// All instants lie within two days, so no session (30 days) expires in a test.
class MutableClock extends Clock {
  private current = new Date(SAME_DAY_NOON);

  now(): Date {
    return this.current;
  }

  set(instant: string): void {
    this.current = new Date(instant);
  }
}

interface Person {
  readonly userId: string;
  readonly auth: { Authorization: string };
}

function newGym(label: string, countryCode: CountryCode): SeedGym {
  return {
    id: randomUUID(),
    name: `${label} ${randomUUID()}`,
    city: "Test",
    countryCode,
    source: "curated",
    isWellpass: false,
  };
}

// Runs against the real PostgreSQL from DATABASE_URL. Other suites share the
// database, so feeds are checked for "contains", never as a whole.
describe("training posts in the country's time zone (integration)", () => {
  let app: INestApplication<App>;
  const clock = new MutableClock();
  const thaiGym = newGym("Zone Gym TH", "TH");
  const germanGym = newGym("Zone Gym DE", "DE");
  const userIds: string[] = [];
  let png: Buffer;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  /** A verified, signed-in user who has no gym membership yet. */
  async function createAccount(): Promise<Person & { email: string }> {
    const email = `zone-${randomUUID()}@posts.test`;
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    userIds.push(outcome.userId);
    await auth.markEmailVerified(outcome.userId);
    const { accessToken } = await auth.signIn(email, PASSWORD);
    return {
      email,
      userId: outcome.userId,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  /** `null` creates a Wellpass user without a gym. */
  async function createPerson(gym: SeedGym | null): Promise<Person> {
    const account = await createAccount();
    const { email } = account;
    const demo: DemoUser = {
      email,
      displayName: "Zone",
      color: "#336699",
      gym,
      likesEveryone: false,
      assessments: [{ sportId: "fitness", scores: [2, 2, 2] }],
      goals: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    };
    await app.get(DemoOnboarding).complete(account.userId, demo);
    return account;
  }

  async function post(author: Person): Promise<OwnTrainingPost> {
    const response = await http()
      .post("/v1/training-posts")
      .set(author.auth)
      .attach("photo", png, {
        filename: "photo.png",
        contentType: "image/png",
      })
      .expect(201);
    return response.body as OwnTrainingPost;
  }

  async function storedDayOf(postId: string): Promise<string | undefined> {
    const row = await app
      .get(PrismaService)
      .trainingPost.findUnique({ where: { id: postId } });
    return row?.postDay.toISOString().slice(0, 10);
  }

  const requestFeed = (viewer: Person): request.Test =>
    http().get("/v1/training-posts/feed?limit=50").set(viewer.auth);

  async function feedOf(viewer: Person): Promise<FeedResponse> {
    const response = await requestFeed(viewer).expect(200);
    return response.body as FeedResponse;
  }

  async function feedIdsOf(viewer: Person): Promise<string[]> {
    return (await feedOf(viewer)).items.map((item) => item.id);
  }

  async function expectLockedFeed(viewer: Person): Promise<void> {
    const response = await requestFeed(viewer).expect(403);
    expect(response.body).toMatchObject({ code: POST_REQUIRED_CODE });
  }

  async function ownPostsOf(author: Person): Promise<OwnPostsResponse> {
    const response = await http()
      .get("/v1/me/training-posts")
      .set(author.auth)
      .expect(200);
    return response.body as OwnPostsResponse;
  }

  const imageOf = (viewer: Person, postId: string): request.Test =>
    http()
      .get(`/v1/training-posts/${postId}/image?variant=thumb`)
      .set(viewer.auth);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [SeedModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    png = await createDemoPostPhoto("ZONE", "#336699");
    for (const gym of [thaiGym, germanGym]) {
      await app.get(PrismaService).gym.create({ data: gym });
    }
  });

  beforeEach(() => {
    clock.set(SAME_DAY_NOON);
  });

  afterAll(async () => {
    // Wellpass test users would otherwise show up in a developer's real feed.
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.gym.deleteMany({
      where: { id: { in: [thaiGym.id, germanGym.id] } },
    });
    await app.close();
  });

  it.each([
    {
      who: "a Thai member (AC-1)",
      gym: thaiGym,
      instant: BERLIN_EVENING,
      day: "2027-01-16",
    },
    {
      who: "a German member (AC-2)",
      gym: germanGym,
      instant: BERLIN_EVENING,
      day: "2027-01-15",
    },
    {
      who: "a Wellpass user (AC-6)",
      gym: null,
      instant: "2027-01-15T23:30:00.000Z",
      day: "2027-01-16",
    },
  ])("stores the post day of $who", async ({ gym, instant, day }) => {
    const author = await createPerson(gym);
    clock.set(instant);

    const created = await post(author);

    expect(created).toMatchObject({ day, createdAt: instant });
    await expect(storedDayOf(created.id)).resolves.toBe(day);
  });

  it.each([
    { who: "a Thai member", gym: thaiGym, timeZone: "Asia/Bangkok" },
    { who: "a German member", gym: germanGym, timeZone: "Europe/Berlin" },
    { who: "a Wellpass user", gym: null, timeZone: "Europe/Berlin" },
  ])("sends the time zone of $who (AC-7)", async ({ gym, timeZone }) => {
    const person = await createPerson(gym);
    await expect(ownPostsOf(person)).resolves.toEqual({ timeZone, items: [] });

    const own = await post(person);

    await expect(ownPostsOf(person)).resolves.toEqual({
      timeZone,
      items: [own],
    });
    await expect(feedOf(person)).resolves.toMatchObject({ timeZone });
  });

  it("locks, unlocks and ends the day by Bangkok time for Thai members (AC-4)", async () => {
    const author = await createPerson(thaiGym);
    const viewer = await createPerson(thaiGym);
    clock.set(BERLIN_EVENING);
    const { id } = await post(author);

    clock.set("2027-01-15T19:00:00.000Z");
    await expectLockedFeed(viewer);
    await imageOf(viewer, id).expect(404);

    expect((await post(viewer)).day).toBe("2027-01-16");
    expect((await feedOf(viewer)).day).toBe("2027-01-16");
    await expect(feedIdsOf(viewer)).resolves.toContain(id);
    await imageOf(viewer, id).expect(200);

    clock.set("2027-01-16T17:00:00.000Z");
    await expectLockedFeed(viewer);
    await post(viewer);
    await expect(feedIdsOf(viewer)).resolves.not.toContain(id);
    await imageOf(viewer, id).expect(404);
  });

  it("ends the day at Berlin midnight for German members (AC-5)", async () => {
    const author = await createPerson(germanGym);
    const viewer = await createPerson(germanGym);
    const { id } = await post(author);
    await post(viewer);

    clock.set("2027-01-15T22:59:00.000Z");
    await expect(feedIdsOf(viewer)).resolves.toContain(id);
    await imageOf(viewer, id).expect(200);

    clock.set("2027-01-15T23:00:00.000Z");
    await expectLockedFeed(viewer);
    await post(viewer);
    await expect(feedIdsOf(viewer)).resolves.not.toContain(id);
    await imageOf(viewer, id).expect(404);
  });

  it("never mixes Thai posts with German or Wellpass posts of the same day (AC-8)", async () => {
    const thai = await createPerson(thaiGym);
    const german = await createPerson(germanGym);
    const wellpass = await createPerson(null);
    const thaiPost = await post(thai);
    const germanPost = await post(german);
    const wellpassPost = await post(wellpass);
    expect(new Set([thaiPost.day, germanPost.day, wellpassPost.day])).toEqual(
      new Set(["2027-01-15"]),
    );

    const thaiFeed = await feedIdsOf(thai);
    expect(thaiFeed).toContain(thaiPost.id);
    expect(thaiFeed).not.toContain(germanPost.id);
    expect(thaiFeed).not.toContain(wellpassPost.id);
    await expect(feedIdsOf(german)).resolves.not.toContain(thaiPost.id);
    await expect(feedIdsOf(wellpass)).resolves.not.toContain(thaiPost.id);
    await imageOf(thai, germanPost.id).expect(404);
    await imageOf(wellpass, thaiPost.id).expect(404);
  });

  it("answers by Bangkok rules after a change to a Thai gym (AC-10)", async () => {
    const mover = await createPerson(germanGym);
    clock.set(BERLIN_EVENING);
    const { id } = await post(mover);
    await expect(feedIdsOf(mover)).resolves.toContain(id);

    await http()
      .put("/v1/me/gym-membership")
      .set(mover.auth)
      .send({ gymId: thaiGym.id, hasWellpass: false })
      .expect(200);

    await expect(
      app.get(TrainingPostsService).hasPostedToday(mover.userId),
    ).resolves.toBe(false);
    await expectLockedFeed(mover);
    await expect(ownPostsOf(mover)).resolves.toMatchObject({
      timeZone: "Asia/Bangkok",
      items: [{ id, day: "2027-01-15" }],
    });

    // A2: the next post counts for the new zone's day and unlocks the feed again.
    expect((await post(mover)).day).toBe("2027-01-16");
    await expect(feedOf(mover)).resolves.toMatchObject({
      day: "2027-01-16",
      timeZone: "Asia/Bangkok",
    });
  });

  it("uses the Berlin zone for a user without a membership (AC-6, AC-7)", async () => {
    const newcomer = await createAccount();

    await expect(ownPostsOf(newcomer)).resolves.toEqual({
      timeZone: "Europe/Berlin",
      items: [],
    });
  });
});
