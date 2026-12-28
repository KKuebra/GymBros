import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type {
  DeckResponse,
  MatchDetail,
  ProfileResponse,
} from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { toRequest } from "../src/database/seed/demo-assessment-request";
import type { DemoAssessment } from "../src/database/seed/demo-data";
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
  readonly userId: string;
  readonly auth: { Authorization: string };
}

const BOXING_BEGINNER: DemoAssessment = {
  sportId: "martial",
  disciplineId: "boxing",
  scores: [1, 1, 1],
};

// Runs against the real PostgreSQL from DATABASE_URL.
describe("discipline filter and profile texts (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;
  let gymId: string;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function register(
    name: string,
    assessment: DemoAssessment | null,
  ): Promise<Person> {
    const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@profile.test`;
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
    if (assessment) {
      await http()
        .post("/v1/me/level-assessments")
        .set(auth)
        .send(toRequest(assessment))
        .expect(200);
    }
    await http()
      .post("/v1/me/profile")
      .set(auth)
      .field("displayName", name)
      .expect(201);
    const me = await http().get("/v1/me").set(auth).expect(200);
    return { auth, userId: (me.body as { userId: string }).userId };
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
    const gym = await app.get(PrismaService).gym.create({
      data: {
        id: randomUUID(),
        name: `Profile Gym ${randomUUID()}`,
        city: "Test",
        countryCode: "DE",
        source: "curated",
      },
    });
    gymId = gym.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe("deck filter by discipline", () => {
    let viewer: Person;

    const putFilter = (body: object) =>
      http().put("/v1/me/deck-filter").set(viewer.auth).send(body);

    const deckNames = async (): Promise<string[]> => {
      const deck = await http().get("/v1/deck").set(viewer.auth).expect(200);
      return (deck.body as DeckResponse).items.map((c) => c.displayName).sort();
    };

    beforeAll(async () => {
      viewer = await register("Vio", {
        sportId: "fitness",
        scores: [1, 1, 1],
      });
      await register("Boxer", BOXING_BEGINNER);
      await register("Grappler", {
        sportId: "martial",
        disciplineId: "bjj",
        scores: [3, 3, 3],
      });
      await register("Runner", {
        sportId: "endurance",
        disciplineId: "running",
        scores: [2, 2, 2],
      });
    });

    afterEach(async () => {
      await http().delete("/v1/me/deck-filter").set(viewer.auth).expect(204);
    });

    it("narrows a sport to one discipline", async () => {
      await putFilter({
        sportIds: ["martial"],
        disciplineIds: ["boxing"],
      }).expect(200);

      expect(await deckNames()).toEqual(["Boxer"]);
    });

    it("keeps every discipline of the sport when none is chosen", async () => {
      await putFilter({ sportIds: ["martial"] }).expect(200);

      expect(await deckNames()).toEqual(["Boxer", "Grappler"]);
    });

    it("applies the level range to the assessment of the discipline", async () => {
      await putFilter({
        sportIds: ["martial"],
        disciplineIds: ["bjj"],
        levelFrom: 1,
        levelTo: 2,
      }).expect(200);

      expect(await deckNames()).toEqual([]);
    });

    it("returns the saved discipline", async () => {
      await putFilter({
        sportIds: ["endurance"],
        disciplineIds: ["running"],
      }).expect(200);

      const saved = await http()
        .get("/v1/me/deck-filter")
        .set(viewer.auth)
        .expect(200);

      expect(saved.body).toMatchObject({
        filter: { sportIds: ["endurance"], disciplineIds: ["running"] },
      });
    });

    it.each([
      [{ sportIds: ["endurance"], disciplineIds: ["boxing"] }, "INVALID_VALUE"],
      [
        { sportIds: ["bodybuilding"], disciplineIds: ["boxing"] },
        "INVALID_VALUE",
      ],
      [{ disciplineIds: ["boxing"] }, "NOT_ALLOWED_WITHOUT_SPORT"],
    ])("rejects %j with %s", async (body, code) => {
      const response = await putFilter(body).expect(400);

      expect(JSON.stringify(response.body)).toContain(code);
    });
  });

  describe("profile texts", () => {
    let me: Person;
    let partner: Person;

    const patch = (body: object, person: Person = me) =>
      http().patch("/v1/me/profile").set(person.auth).send(body);

    beforeAll(async () => {
      me = await register("Texter", BOXING_BEGINNER);
      partner = await register("Partner", BOXING_BEGINNER);
    });

    it("starts without texts and focus", async () => {
      const response = await http()
        .get("/v1/me/profile")
        .set(me.auth)
        .expect(200);

      expect((response.body as ProfileResponse).profile).toMatchObject({
        strengthText: null,
        seekingText: null,
        seekingFocus: [],
      });
    });

    it("saves trimmed texts and the focus in catalogue order", async () => {
      const response = await patch({
        strengthText: "  Boxen, Technik  ",
        seekingText: "Ausdauer für Hyrox aufbauen",
        seekingFocus: [
          { sportId: "hyrox" },
          { sportId: "martial", disciplineId: "bjj" },
          { sportId: "martial", disciplineId: null },
        ],
      }).expect(200);

      expect((response.body as ProfileResponse).profile).toMatchObject({
        displayName: "Texter",
        strengthText: "Boxen, Technik",
        seekingText: "Ausdauer für Hyrox aufbauen",
        seekingFocus: [
          { sportId: "hyrox", disciplineId: null },
          { sportId: "martial", disciplineId: null },
          { sportId: "martial", disciplineId: "bjj" },
        ],
      });
    });

    it("keeps untouched fields and clears a text with a blank value", async () => {
      const response = await patch({ strengthText: "   " }).expect(200);

      expect((response.body as ProfileResponse).profile).toMatchObject({
        strengthText: null,
        seekingText: "Ausdauer für Hyrox aufbauen",
      });
      expect(
        (response.body as ProfileResponse).profile?.seekingFocus,
      ).toHaveLength(3);
    });

    it("replaces the whole focus list and empties it with []", async () => {
      await patch({ seekingFocus: [{ sportId: "crossfit" }] }).expect(200);
      const response = await patch({ seekingFocus: [] }).expect(200);

      expect((response.body as ProfileResponse).profile?.seekingFocus).toEqual(
        [],
      );
    });

    it("shows the texts on the deck card and to the match partner", async () => {
      await patch({
        strengthText: "Sparring",
        seekingText: "Lauf-Buddy",
      }).expect(200);
      const deck = await http().get("/v1/deck").set(partner.auth).expect(200);
      const card = (deck.body as DeckResponse).items.find(
        (item) => item.userId === me.userId,
      );
      await http()
        .post("/v1/swipes")
        .set(partner.auth)
        .send({ targetUserId: me.userId, decision: "like" })
        .expect(201);
      const matched = await http()
        .post("/v1/swipes")
        .set(me.auth)
        .send({ targetUserId: partner.userId, decision: "like" })
        .expect(201);
      const matchId = (matched.body as { match: { matchId: string } }).match
        .matchId;
      const detail = await http()
        .get(`/v1/matches/${matchId}`)
        .set(partner.auth)
        .expect(200);

      expect(card).toMatchObject({
        strengthText: "Sparring",
        seekingText: "Lauf-Buddy",
      });
      expect((detail.body as MatchDetail).partner).toMatchObject({
        strengthText: "Sparring",
        seekingText: "Lauf-Buddy",
      });
    });

    it.each([
      [{ strengthText: "x".repeat(81) }, "strengthText", "TOO_LONG"],
      [{ seekingText: "x".repeat(81) }, "seekingText", "TOO_LONG"],
      [{ strengthText: "Zeile\neins" }, "strengthText", "INVALID_CHARACTERS"],
      [{ strengthText: 5 }, "strengthText", "INVALID_VALUE"],
      [{ displayName: null }, "displayName", "REQUIRED"],
      [
        { seekingFocus: [{ sportId: "yoga" }] },
        "seekingFocus[0].sportId",
        "INVALID_VALUE",
      ],
      [
        { seekingFocus: [{ sportId: "endurance", disciplineId: "boxing" }] },
        "seekingFocus[0].disciplineId",
        "INVALID_VALUE",
      ],
      [
        { seekingFocus: [{ sportId: "hyrox", disciplineId: "x" }] },
        "seekingFocus[0].disciplineId",
        "NOT_ALLOWED",
      ],
      [
        { seekingFocus: [{ sportId: "hyrox" }, { sportId: "hyrox" }] },
        "seekingFocus[1]",
        "DUPLICATE",
      ],
      [{ seekingFocus: "hyrox" }, "seekingFocus", "INVALID_VALUE"],
      [{ extra: true }, "extra", "UNKNOWN_FIELD"],
    ])("rejects %j", async (body, field, code) => {
      const response = await patch(body).expect(400);

      expect((response.body as { errors: unknown[] }).errors).toContainEqual({
        field,
        code,
      });
    });

    it("rejects more than ten focus entries", async () => {
      const focus = Array.from({ length: 11 }, () => ({ sportId: "hyrox" }));

      const response = await patch({ seekingFocus: focus }).expect(400);

      expect(JSON.stringify(response.body)).toContain("TOO_MANY");
    });

    it("requires a token", async () => {
      await http().patch("/v1/me/profile").send({}).expect(401);
    });
  });
});
