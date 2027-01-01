import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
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

interface Tokens {
  accessToken: string;
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("prototype flow: register to chat (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;
  let gymId: string;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  async function register(name: string): Promise<string> {
    const email = `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@flow.test`;
    const password = "Sup3rGeheim!";
    await http()
      .post("/v1/accounts")
      .send({
        email,
        password,
        birthDate: "1990-05-01",
        acceptedTermsVersion: "2026-12-draft",
      })
      .expect(202);
    const verified = await http()
      .post("/v1/accounts/email-verification")
      .send({ email, code: mailer.codeFor(email) })
      .expect(200);
    const tokens = verified.body as Tokens;
    await onboard(tokens.accessToken, name);
    return tokens.accessToken;
  }

  async function onboard(token: string, name: string): Promise<void> {
    const auth = { Authorization: `Bearer ${token}` };
    await http()
      .put("/v1/me/gym-membership")
      .set(auth)
      .send({ gymId, hasWellpass: false })
      .expect(200);
    await http()
      .post("/v1/me/level-assessments")
      .set(auth)
      .send({
        sportId: "fitness",
        answers: ["fitness.q1.2", "fitness.q2.2", "fitness.q3.2"],
      })
      .expect(200);
    await http()
      .post("/v1/me/profile")
      .set(auth)
      .field("displayName", name)
      .expect(201);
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
        name: `Flow Gym ${randomUUID()}`,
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

  it("lets two new users match and chat", async () => {
    const anna = await register("Anna");
    const ben = await register("Ben");
    const asAnna = { Authorization: `Bearer ${anna}` };
    const asBen = { Authorization: `Bearer ${ben}` };

    const deck = await http().get("/v1/deck").set(asAnna).expect(200);
    const benCard = (
      deck.body as { items: { userId: string; displayName: string }[] }
    ).items.find((card) => card.displayName === "Ben");
    const annaCard = (
      (await http().get("/v1/deck").set(asBen).expect(200)).body as {
        items: { userId: string; displayName: string }[];
      }
    ).items.find((card) => card.displayName === "Anna");
    expect(benCard).toBeDefined();
    expect(annaCard).toBeDefined();

    const first = await http()
      .post("/v1/swipes")
      .set(asAnna)
      .send({ targetUserId: benCard?.userId, decision: "like" })
      .expect(201);
    expect((first.body as { match: unknown }).match).toBeNull();
    const second = await http()
      .post("/v1/swipes")
      .set(asBen)
      .send({ targetUserId: annaCard?.userId, decision: "like" })
      .expect(201);
    const matchId = (second.body as { match: { matchId: string } }).match
      .matchId;

    await http()
      .post(`/v1/matches/${matchId}/messages`)
      .set(asAnna)
      .send({
        clientMessageId: "flow-message-000001",
        body: "Training morgen?",
      })
      .expect(201);
    const list = await http().get("/v1/matches").set(asBen).expect(200);
    expect(
      (list.body as { items: { unreadCount: number }[] }).items[0]?.unreadCount,
    ).toBe(1);
  });

  it("rejects requests without a token", async () => {
    await http().get("/v1/gyms").expect(401);
  });

  it("does not let an outsider read a match", async () => {
    const outsider = await register("Cleo");

    await http()
      .get(`/v1/matches/${randomUUID()}/messages`)
      .set({ Authorization: `Bearer ${outsider}` })
      .expect(404);
  });

  it("never returns the email in /v1/me", async () => {
    const token = await register("Dora");

    const me = await http()
      .get("/v1/me")
      .set({ Authorization: `Bearer ${token}` })
      .expect(200);

    expect(JSON.stringify(me.body)).not.toContain("@");
  });
});
