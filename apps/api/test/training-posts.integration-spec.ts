import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION, POST_REQUIRED_CODE } from "@gymbro/shared";
import type { FeedResponse, OwnTrainingPost } from "@gymbro/shared";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { createDemoPostPhoto } from "../src/database/seed/demo-photo";
import type { DemoUser, SeedGym } from "../src/database/seed/demo-data";
import { DemoOnboarding } from "../src/database/seed/demo-seeder";
import { SeedModule } from "../src/database/seed/seed.module";
import { PrismaService } from "../src/database/prisma.service";
import { AuthService } from "../src/modules/auth/auth.service";

const PASSWORD = "Sup3rGeheim!";
const DAY_MS = 24 * 60 * 60 * 1000;

class MutableClock extends Clock {
  current = new Date("2026-12-15T11:00:00Z");

  now(): Date {
    return this.current;
  }
}

interface Person {
  readonly userId: string;
  readonly auth: { Authorization: string };
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("training posts: day lock, visibility, image access (integration)", () => {
  let app: INestApplication<App>;
  const clock = new MutableClock();
  const gymA = newGym("Post Gym A");
  const gymB = newGym("Post Gym B");
  const people: Record<string, Person> = {};
  let png: Buffer;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());
  const as = (name: string): { Authorization: string } =>
    people[name]?.auth ?? { Authorization: "" };

  function newGym(label: string): SeedGym {
    return {
      id: randomUUID(),
      name: `${label} ${randomUUID()}`,
      city: "Test",
      countryCode: "DE",
      source: "curated",
      isWellpass: false,
    };
  }

  async function createPerson(name: string, gym: SeedGym): Promise<void> {
    const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@posts.test`;
    const auth = app.get(AuthService);
    const outcome = await auth.registerUnverified({
      email,
      password: PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
    });
    if (outcome.kind === "already-verified") throw new Error("unexpected");
    await auth.markEmailVerified(outcome.userId);
    const demo: DemoUser = {
      email,
      displayName: name,
      color: "#336699",
      gym,
      likesEveryone: false,
      assessments: [
        { sportId: "martial", disciplineId: "boxing", scores: [1, 1, 1] },
      ],
      goals: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    };
    await app.get(DemoOnboarding).complete(outcome.userId, demo);
    const session = await http()
      .post("/v1/auth/sessions")
      .send({ email, password: PASSWORD })
      .expect(200);
    const { accessToken } = session.body as { accessToken: string };
    people[name] = {
      userId: outcome.userId,
      auth: { Authorization: `Bearer ${accessToken}` },
    };
  }

  async function post(
    name: string,
    caption?: string,
  ): Promise<OwnTrainingPost> {
    const call = http()
      .post("/v1/training-posts")
      .set(as(name))
      .attach("photo", png, {
        filename: "photo.png",
        contentType: "image/png",
      });
    const response = await (
      caption === undefined ? call : call.field("caption", caption)
    ).expect(201);
    return response.body as OwnTrainingPost;
  }

  async function feedOf(name: string): Promise<FeedResponse> {
    const response = await http()
      .get("/v1/training-posts/feed")
      .set(as(name))
      .expect(200);
    return response.body as FeedResponse;
  }

  const imageOf = (viewer: string, postId: string): request.Test =>
    http()
      .get(`/v1/training-posts/${postId}/image?variant=thumb`)
      .set(as(viewer));

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [SeedModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    png = await createDemoPostPhoto("TEST", "#336699");
    for (const gym of [gymA, gymB]) {
      await app.get(PrismaService).gym.create({ data: gym });
    }
    await createPerson("P1", gymA);
    await createPerson("P2", gymA);
    await createPerson("Q1", gymB);
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({
      where: { id: { in: Object.values(people).map((p) => p.userId) } },
    });
    await prisma.gym.deleteMany({ where: { id: { in: [gymA.id, gymB.id] } } });
    await app.close();
  });

  it("locks the feed with a specific 403 before the viewer posted, leaking nothing", async () => {
    const response = await http()
      .get("/v1/training-posts/feed")
      .set(as("P1"))
      .expect(403);
    expect(response.body).toMatchObject({ code: POST_REQUIRED_CODE });
    expect(response.body).not.toHaveProperty("items");
  });

  it("requires authentication on every endpoint", async () => {
    await http().get("/v1/training-posts/feed").expect(401);
    await http().post("/v1/training-posts").expect(401);
    await http().get("/v1/me/training-posts").expect(401);
    await http().delete(`/v1/training-posts/${randomUUID()}`).expect(401);
    await http().get(`/v1/training-posts/${randomUUID()}/image`).expect(401);
  });

  it("unlocks the feed after posting and shows own post first", async () => {
    const own = await post("P1", "Beine");
    const feed = await feedOf("P1");
    expect(feed.day).toBe("2026-12-15");
    expect(feed.items[0]).toMatchObject({
      id: own.id,
      isOwn: true,
      caption: "Beine",
      author: { displayName: "P1", gymName: gymA.name },
    });
  });

  it("keeps the images of others hidden while the viewer has not posted", async () => {
    const [p1Post] = (
      (await http().get("/v1/me/training-posts").set(as("P1")).expect(200))
        .body as { items: OwnTrainingPost[] }
    ).items;
    await imageOf("P2", p1Post?.id ?? "").expect(404);
  });

  it("shows people of the same gym to each other once both posted today", async () => {
    const p2Post = await post("P2");
    const feed = await feedOf("P1");
    expect(feed.items.map((item) => item.id)).toContain(p2Post.id);
    expect(feed.items.map((item) => item.author.displayName)).toEqual([
      "P2",
      "P1",
    ]);
    const image = await imageOf("P1", p2Post.id).expect(200);
    expect(image.headers["content-type"]).toBe("image/jpeg");
  });

  it("hides posts of people outside the visibility scope, feed and image", async () => {
    const q1Post = await post("Q1");
    const feed = await feedOf("P1");
    expect(feed.items.map((item) => item.id)).not.toContain(q1Post.id);
    await imageOf("P1", q1Post.id).expect(404);
    expect((await feedOf("Q1")).items.map((i) => i.id)).toEqual([q1Post.id]);
  });

  it("locks again the next day and hides the posts of past days from others", async () => {
    const p2Post = (await feedOf("P2")).items.find((item) => item.isOwn);
    clock.current = new Date(clock.current.getTime() + DAY_MS);
    await http().get("/v1/training-posts/feed").set(as("P1")).expect(403);
    await imageOf("P1", p2Post?.id ?? "").expect(404);
  });

  it("keeps own posts of past days visible to the author", async () => {
    const own = (
      (await http().get("/v1/me/training-posts").set(as("P1")).expect(200))
        .body as { items: OwnTrainingPost[] }
    ).items;
    expect(own).toHaveLength(1);
    expect(own[0]?.day).toBe("2026-12-15");
    await imageOf("P1", own[0]?.id ?? "").expect(200);
  });

  it("unlocks the new day only with a new post", async () => {
    await post("P1");
    const feed = await feedOf("P1");
    expect(feed.day).toBe("2026-12-16");
    expect(feed.items.map((item) => item.author.displayName)).toEqual(["P1"]);
  });

  it("does not serve post media through the profile media endpoint", async () => {
    const media = await app.get(PrismaService).media.findFirst({
      where: { ownerUserId: people["P1"]?.userId ?? "" },
      orderBy: { createdAt: "desc" },
    });
    await http()
      .get(`/v1/media/${media?.id ?? ""}`)
      .set(as("P1"))
      .expect(404);
  });

  it("rejects a missing photo, an invalid caption and a non-image", async () => {
    const missing = await http()
      .post("/v1/training-posts")
      .set(as("P1"))
      .field("caption", "x")
      .expect(400);
    expect(missing.body).toMatchObject({
      code: "VALIDATION_ERROR",
      errors: [{ field: "photo", code: "REQUIRED" }],
    });
    const tooLong = await http()
      .post("/v1/training-posts")
      .set(as("P1"))
      .field("caption", "x".repeat(141))
      .attach("photo", png, { filename: "p.png", contentType: "image/png" })
      .expect(400);
    expect(tooLong.body).toMatchObject({
      errors: [{ field: "caption", code: "TOO_LONG" }],
    });
    const notImage = await http()
      .post("/v1/training-posts")
      .set(as("P1"))
      .attach("photo", Buffer.from("not an image"), { filename: "p.png" })
      .expect(400);
    expect(notImage.body).toMatchObject({
      errors: [{ field: "photo", code: "UNSUPPORTED_FORMAT" }],
    });
  });

  it("lets only the author delete a post", async () => {
    const own = await post("P2");
    await http()
      .delete(`/v1/training-posts/${own.id}`)
      .set(as("P1"))
      .expect(404);
    await http()
      .delete(`/v1/training-posts/${own.id}`)
      .set(as("P2"))
      .expect(204);
    await imageOf("P2", own.id).expect(404);
    await http()
      .delete(`/v1/training-posts/${own.id}`)
      .set(as("P2"))
      .expect(404);
  });
});
