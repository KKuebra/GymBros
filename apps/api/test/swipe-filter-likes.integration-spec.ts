import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type { DeckResponse, LikesResponse, TrainingGoal } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import type { DemoAssessment } from "../src/database/seed/demo-data";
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

interface NewPerson {
  readonly name: string;
  readonly assessment: DemoAssessment;
  /** Further sports the person assessed. */
  readonly more?: readonly DemoAssessment[];
  readonly goals: TrainingGoal[];
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("deck filter, training goals and likes (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;
  let gymId: string;
  let viewer: Person;
  let bodybuilder: Person;
  let boxer: Person;
  let beginner: Person;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function register(person: NewPerson): Promise<Person> {
    const email = `${person.name.toLowerCase()}-${randomUUID().slice(0, 8)}@filter.test`;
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
    await http()
      .put("/v1/me/gym-membership")
      .set(auth)
      .send({ gymId, hasWellpass: false })
      .expect(200);
    await http()
      .post("/v1/me/level-assessments")
      .set(auth)
      .send(toRequest(person.assessment))
      .expect(200);
    for (const assessment of person.more ?? []) {
      await http()
        .post("/v1/me/level-assessments")
        .set(auth)
        .send(toRequest(assessment))
        .expect(200);
    }
    await http()
      .put("/v1/me/training-goals")
      .set(auth)
      .send({ goals: person.goals })
      .expect(200);
    await http()
      .post("/v1/me/profile")
      .set(auth)
      .field("displayName", person.name)
      .expect(201);
    const me = await http().get("/v1/me").set(auth).expect(200);
    return {
      name: person.name,
      auth,
      userId: (me.body as { userId: string }).userId,
    };
  }

  async function deckNames(person: Person): Promise<string[]> {
    const deck = await http().get("/v1/deck").set(person.auth).expect(200);
    return (deck.body as DeckResponse).items.map((card) => card.displayName);
  }

  const putFilter = (body: object, person: Person = viewer) =>
    http().put("/v1/me/deck-filter").set(person.auth).send(body);

  const swipe = (from: Person, to: Person, decision: "like" | "skip") =>
    http()
      .post("/v1/swipes")
      .set(from.auth)
      .send({ targetUserId: to.userId, decision });

  const likes = async (person: Person) =>
    (await http().get("/v1/me/likes").set(person.auth).expect(200))
      .body as LikesResponse;

  beforeAll(async () => {
    mailer = new CapturingMailer();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    const gym = await app.get(PrismaService).gym.create({
      data: {
        id: randomUUID(),
        name: `Filter Gym ${randomUUID()}`,
        city: "Test",
        countryCode: "DE",
        source: "curated",
      },
    });
    gymId = gym.id;
    viewer = await register({
      name: "Vera",
      assessment: { sportId: "bodybuilding", scores: [2, 2, 2] },
      goals: [],
    });
    bodybuilder = await register({
      name: "Bruno",
      assessment: { sportId: "bodybuilding", scores: [3, 3, 3] },
      goals: ["muscle_gain", "strength"],
    });
    boxer = await register({
      name: "Boxi",
      assessment: {
        sportId: "martial",
        disciplineId: "boxing",
        scores: [3, 3, 3],
      },
      goals: ["endurance"],
    });
    beginner = await register({
      name: "Berta",
      assessment: { sportId: "bodybuilding", scores: [1, 1, 1] },
      goals: ["muscle_gain"],
    });
    await register({
      name: "Rita",
      assessment: {
        sportId: "endurance",
        disciplineId: "running",
        scores: [2, 2, 2],
      },
      more: [{ sportId: "martial", disciplineId: "bjj", scores: [1, 1, 1] }],
      goals: [],
    });
    // Follow-up skipped: the bodybuilding level stays open ("Level offen").
    await register({
      name: "Olli",
      assessment: {
        sportId: "bodybuilding",
        scores: [3, 2, 1],
        followUp: null,
      },
      goals: [],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe("training goals", () => {
    it("stores goals in list order and returns them", async () => {
      const put = await http()
        .put("/v1/me/training-goals")
        .set(viewer.auth)
        .send({ goals: ["strength", "muscle_gain"] })
        .expect(200);

      expect((put.body as { goals: string[] }).goals).toEqual([
        "muscle_gain",
        "strength",
      ]);
      await http()
        .put("/v1/me/training-goals")
        .set(viewer.auth)
        .send({ goals: [] })
        .expect(200);
    });

    it.each([
      [{ goals: ["flying"] }, "INVALID_VALUE"],
      [{ goals: ["strength", "strength"] }, "DUPLICATE_GOAL"],
    ])("rejects %j with %s", async (body, code) => {
      const response = await http()
        .put("/v1/me/training-goals")
        .set(viewer.auth)
        .send(body)
        .expect(400);

      expect(JSON.stringify(response.body)).toContain(code);
    });

    it("shows the goals on the deck card", async () => {
      const deck = await http().get("/v1/deck").set(viewer.auth).expect(200);
      const card = (deck.body as DeckResponse).items.find(
        (item) => item.displayName === "Bruno",
      );

      expect(card?.goals).toEqual(["muscle_gain", "strength"]);
    });
  });

  describe("deck filter", () => {
    afterEach(async () => {
      await http().delete("/v1/me/deck-filter").set(viewer.auth).expect(204);
    });

    it("shows everyone without a filter", async () => {
      expect((await deckNames(viewer)).sort()).toEqual([
        "Berta",
        "Boxi",
        "Bruno",
        "Olli",
        "Rita",
      ]);
    });

    it("keeps everyone assessed in the chosen sport, an open level included", async () => {
      await putFilter({ sportIds: ["bodybuilding"] }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual([
        "Berta",
        "Bruno",
        "Olli",
      ]);
    });

    it("leaves out an open level once a level range is set", async () => {
      await putFilter({
        sportIds: ["bodybuilding"],
        levelFrom: 1,
        levelTo: 3,
      }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual(["Berta", "Bruno"]);
    });

    it("applies the level range to the chosen sport", async () => {
      await putFilter({
        sportIds: ["bodybuilding"],
        levelFrom: 2,
        levelTo: 3,
      }).expect(200);

      expect(await deckNames(viewer)).toEqual(["Bruno"]);
    });

    it("keeps people who share at least one selected goal", async () => {
      await putFilter({ goals: ["endurance", "strength"] }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual(["Boxi", "Bruno"]);
    });

    it("saves the filter per user and returns it", async () => {
      await putFilter({ goals: ["strength"] }).expect(200);

      const mine = await http()
        .get("/v1/me/deck-filter")
        .set(viewer.auth)
        .expect(200);
      const theirs = await http()
        .get("/v1/me/deck-filter")
        .set(boxer.auth)
        .expect(200);

      expect(mine.body).toEqual({
        filter: {
          sportIds: [],
          disciplineIds: [],
          levelFrom: null,
          levelTo: null,
          goals: ["strength"],
        },
      });
      expect(theirs.body).toEqual({ filter: null });
    });

    it("hints that the filter is too narrow when nobody fits", async () => {
      await putFilter({ sportIds: ["calisthenics"] }).expect(200);

      const deck = await http().get("/v1/deck").set(viewer.auth).expect(200);

      expect(deck.body).toEqual({
        items: [],
        emptyReason: "NO_ONE_FITS_FILTER",
      });
    });

    it("treats a filter without restrictions as no filter", async () => {
      const response = await putFilter({}).expect(200);

      expect(response.body).toEqual({ filter: null });
    });

    it("keeps people who did any of several selected sports", async () => {
      const response = await putFilter({
        sportIds: ["martial", "bodybuilding"],
        goals: [],
      }).expect(200);

      expect(response.body).toMatchObject({
        filter: { sportIds: ["bodybuilding", "martial"] },
      });
      expect((await deckNames(viewer)).sort()).toEqual([
        "Berta",
        "Boxi",
        "Bruno",
        "Olli",
        "Rita",
      ]);
    });

    it("counts the whole sport for sports without a chosen discipline", async () => {
      await putFilter({
        sportIds: ["martial", "endurance"],
        disciplineIds: ["boxing"],
      }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual(["Boxi", "Rita"]);
    });

    it("narrows a sport to the chosen disciplines only", async () => {
      await putFilter({
        sportIds: ["martial", "bodybuilding"],
        disciplineIds: ["judo"],
      }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual([
        "Berta",
        "Bruno",
        "Olli",
      ]);
    });

    it("matches the level range on any of the selected sports", async () => {
      await putFilter({
        sportIds: ["martial", "bodybuilding"],
        levelFrom: 3,
        levelTo: 3,
      }).expect(200);

      expect((await deckNames(viewer)).sort()).toEqual(["Boxi", "Bruno"]);
    });

    it("returns lists in catalogue order", async () => {
      const response = await putFilter({
        sportIds: ["endurance", "martial"],
        disciplineIds: ["running", "boxing"],
      }).expect(200);

      expect(response.body).toEqual({
        filter: {
          sportIds: ["martial", "endurance"],
          disciplineIds: ["boxing", "running"],
          levelFrom: null,
          levelTo: null,
          goals: [],
        },
      });
    });

    it.each([
      [{ sportIds: ["martial"], levelFrom: 3, levelTo: 1 }, "RANGE_INVALID"],
      [{ sportIds: ["martial"], levelFrom: 1 }, "REQUIRED"],
      [{ levelFrom: 1 }, "NOT_ALLOWED_WITHOUT_SPORT"],
      [{ disciplineIds: ["boxing"] }, "NOT_ALLOWED_WITHOUT_SPORT"],
      [{ sportIds: ["yoga"] }, "INVALID_VALUE"],
      [{ sportIds: "martial" }, "INVALID_VALUE"],
      [{ sportIds: ["martial", "martial"] }, "DUPLICATE_VALUE"],
      [{ sportIds: ["martial"], disciplineIds: ["running"] }, "INVALID_VALUE"],
      [{ sportIds: ["martial"], disciplineIds: ["parkour"] }, "INVALID_VALUE"],
      [
        { sportIds: ["martial"], disciplineIds: ["boxing", "boxing"] },
        "DUPLICATE_VALUE",
      ],
      [{ sportIds: ["martial"], levelFrom: 0, levelTo: 4 }, "INVALID_VALUE"],
      [{ sportId: "martial" }, "UNKNOWN_FIELD"],
      [{ disciplineId: "boxing" }, "UNKNOWN_FIELD"],
      [{ goals: ["flying"] }, "INVALID_VALUE"],
      [{ extra: true }, "UNKNOWN_FIELD"],
    ])("rejects %j with %s", async (body, code) => {
      const response = await putFilter(body).expect(400);

      expect(JSON.stringify(response.body)).toContain(code);
    });

    it("requires a token", async () => {
      await http().get("/v1/me/deck-filter").expect(401);
    });
  });

  describe("likes", () => {
    it("lists a like as not matched and brings the person back to the deck when withdrawn", async () => {
      await swipe(viewer, boxer, "like").expect(201);

      const listed = (await likes(viewer)).items;
      expect(listed.map((item) => [item.displayName, item.matched])).toEqual([
        ["Boxi", false],
      ]);
      expect(listed[0]).toMatchObject({
        ratings: [{ sportId: "martial", disciplineId: "boxing", level: 3 }],
        goals: ["endurance"],
      });
      expect(await deckNames(viewer)).not.toContain("Boxi");

      await http()
        .delete(`/v1/me/likes/${boxer.userId}`)
        .set(viewer.auth)
        .expect(204);

      expect((await likes(viewer)).items).toEqual([]);
      expect(await deckNames(viewer)).toContain("Boxi");
    });

    it("does not list skipped people and cannot withdraw a skip", async () => {
      await swipe(viewer, beginner, "skip").expect(201);

      expect((await likes(viewer)).items).toEqual([]);
      await http()
        .delete(`/v1/me/likes/${beginner.userId}`)
        .set(viewer.auth)
        .expect(404);
    });

    it("ends the match with a withdrawn like and keeps the pair out of both decks", async () => {
      await swipe(bodybuilder, viewer, "like").expect(201);
      const matched = await swipe(viewer, bodybuilder, "like").expect(201);
      const matchId = (matched.body as { match: { matchId: string } }).match
        .matchId;
      expect((await likes(viewer)).items[0]).toMatchObject({
        displayName: "Bruno",
        matched: true,
        matchId,
      });

      await http()
        .delete(`/v1/me/likes/${bodybuilder.userId}`)
        .set(viewer.auth)
        .expect(204);

      await http().get(`/v1/matches/${matchId}`).set(viewer.auth).expect(404);
      await http()
        .get(`/v1/matches/${matchId}`)
        .set(bodybuilder.auth)
        .expect(404);
      expect((await likes(viewer)).items).toEqual([]);
      expect(await deckNames(viewer)).not.toContain("Bruno");
      expect(await deckNames(bodybuilder)).not.toContain("Vera");
      await swipe(viewer, bodybuilder, "like").expect(409);
    });

    it("answers 404 for a person the viewer never liked", async () => {
      await http()
        .delete(`/v1/me/likes/${randomUUID()}`)
        .set(viewer.auth)
        .expect(404);
    });

    it("rejects a malformed id and a missing token", async () => {
      await http()
        .delete("/v1/me/likes/not-a-uuid")
        .set(viewer.auth)
        .expect(400);
      await http().get("/v1/me/likes").expect(401);
    });
  });
});
