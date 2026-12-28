import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type { DeckResponse, ReceivedLikesResponse } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import { toRequest } from "../src/database/seed/demo-assessment-request";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";

class CapturingMailer extends Mailer {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  codeFor(email: string): string {
    const mail = this.sent.findLast((message) => message.to === email);
    return /\d{6}/.exec(mail?.text ?? "")?.[0] ?? "";
  }
}

interface Person {
  readonly name: string;
  readonly userId: string;
  readonly auth: { Authorization: string };
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("received likes, 'Mich geliked' (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;
  let gymId: string;
  let otherGymId: string;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function signUp(name: string): Promise<Person> {
    const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@received.test`;
    await http()
      .post("/v1/accounts")
      .send({
        email,
        password: "Sup3rGeheim!",
        birthDate: "1990-05-01",
        acceptedTermsVersion: "2026-12-draft",
      })
      .expect(202);
    const verified = await http()
      .post("/v1/accounts/email-verification")
      .send({ email, code: mailer.codeFor(email) })
      .expect(200);
    const auth = {
      Authorization: `Bearer ${(verified.body as { accessToken: string }).accessToken}`,
    };
    const me = await http().get("/v1/me").set(auth).expect(200);
    return { name, auth, userId: (me.body as { userId: string }).userId };
  }

  async function onboard(name: string, studio: string): Promise<Person> {
    const person = await signUp(name);
    await http()
      .put("/v1/me/gym-membership")
      .set(person.auth)
      .send({ gymId: studio, hasWellpass: false })
      .expect(200);
    await http()
      .post("/v1/me/level-assessments")
      .set(person.auth)
      .send(toRequest({ sportId: "bodybuilding", scores: [2, 2, 2] }))
      .expect(200);
    await http()
      .post("/v1/me/profile")
      .set(person.auth)
      .field("displayName", name)
      .expect(201);
    return person;
  }

  const swipe = (from: Person, to: Person, decision: "like" | "skip") =>
    http()
      .post("/v1/swipes")
      .set(from.auth)
      .send({ targetUserId: to.userId, decision });

  const received = async (person: Person): Promise<string[]> =>
    (
      (await http().get("/v1/me/likes-received").set(person.auth).expect(200))
        .body as ReceivedLikesResponse
    ).items.map((item) => item.displayName);

  const deckNames = async (person: Person): Promise<string[]> =>
    (
      (await http().get("/v1/deck").set(person.auth).expect(200))
        .body as DeckResponse
    ).items.map((card) => card.displayName);

  async function createGym(label: string): Promise<string> {
    const gym = await app.get(PrismaService).gym.create({
      data: {
        id: randomUUID(),
        name: `${label} ${randomUUID()}`,
        city: "Test",
        countryCode: "DE",
        source: "curated",
      },
    });
    return gym.id;
  }

  beforeAll(async () => {
    mailer = new CapturingMailer();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    gymId = await createGym("Received Gym");
    otherGymId = await createGym("Elsewhere Gym");
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists people who liked me, newest first, and keeps them in my deck", async () => {
    const me = await onboard("Mara", gymId);
    const first = await onboard("Erik", gymId);
    const second = await onboard("Zoe", gymId);
    await swipe(first, me, "like").expect(201);
    await swipe(second, me, "like").expect(201);

    expect(await received(me)).toEqual(["Zoe", "Erik"]);
    const [newest] = (
      (await http().get("/v1/me/likes-received").set(me.auth).expect(200))
        .body as ReceivedLikesResponse
    ).items;
    expect(newest).toMatchObject({
      ratings: [{ sportId: "bodybuilding", disciplineId: null, level: 2 }],
      goals: [],
      seekingFocus: [],
    });
    expect(await deckNames(me)).toEqual(
      expect.arrayContaining(["Zoe", "Erik"]),
    );
  });

  it("creates the match when I like back and removes the entry", async () => {
    const me = await onboard("Mia", gymId);
    const liker = await onboard("Lars", gymId);
    await swipe(liker, me, "like").expect(201);

    const response = await swipe(me, liker, "like").expect(201);

    expect(
      (response.body as { match: { partner: { displayName: string } } }).match
        .partner.displayName,
    ).toBe("Lars");
    expect(await received(me)).toEqual([]);
  });

  it("removes the entry when I skip the person", async () => {
    const me = await onboard("Mo", gymId);
    const liker = await onboard("Lena", gymId);
    await swipe(liker, me, "like").expect(201);

    await swipe(me, liker, "skip").expect(201);

    expect(await received(me)).toEqual([]);
    expect(await deckNames(me)).not.toContain("Lena");
  });

  it("drops a like the person withdrew again", async () => {
    const me = await onboard("Max", gymId);
    const liker = await onboard("Lia", gymId);
    await swipe(liker, me, "like").expect(201);
    await http()
      .delete(`/v1/me/likes/${me.userId}`)
      .set(liker.auth)
      .expect(204);

    expect(await received(me)).toEqual([]);
  });

  it("leaves out a pair that ended after a match", async () => {
    const me = await onboard("Mona", gymId);
    const liker = await onboard("Leo", gymId);
    await swipe(liker, me, "like").expect(201);
    await swipe(me, liker, "like").expect(201);
    await http()
      .delete(`/v1/me/likes/${liker.userId}`)
      .set(me.auth)
      .expect(204);

    expect(await received(me)).toEqual([]);
  });

  it("leaves out people outside my visibility scope", async () => {
    const me = await onboard("Mick", gymId);
    const outsider = await onboard("Olga", otherGymId);
    const insider = await onboard("Ingo", gymId);
    await swipe(insider, me, "like").expect(201);
    await app.get(PrismaService).swipeDecision.create({
      data: {
        swiperId: outsider.userId,
        targetId: me.userId,
        decision: "like",
      },
    });

    expect(await received(me)).toEqual(["Ingo"]);
  });

  it("leaves out a liker who has not finished onboarding", async () => {
    const me = await onboard("Mell", gymId);
    const unfinished = await signUp("Uwe");
    await app.get(PrismaService).swipeDecision.create({
      data: {
        swiperId: unfinished.userId,
        targetId: me.userId,
        decision: "like",
      },
    });

    expect(await received(me)).toEqual([]);
  });

  it("is empty for a viewer who has not finished onboarding", async () => {
    const liker = await onboard("Lutz", gymId);
    const newcomer = await signUp("Neo");
    await app.get(PrismaService).swipeDecision.create({
      data: {
        swiperId: liker.userId,
        targetId: newcomer.userId,
        decision: "like",
      },
    });

    expect(await received(newcomer)).toEqual([]);
  });

  it("requires a token", async () => {
    await http().get("/v1/me/likes-received").expect(401);
  });
});
