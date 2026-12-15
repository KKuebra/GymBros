import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import type {
  LevelAssessmentsResponse,
  SubmitLevelAssessmentResponse,
} from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { configureApp } from "../src/configure-app";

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

const BODYBUILDING_1_2_3 = [
  "bodybuilding.q1.1",
  "bodybuilding.q2.2",
  "bodybuilding.q3.3",
];

// Runs against the real PostgreSQL from DATABASE_URL.
describe("level assessments (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  /** A verified user with a Wellpass membership, so "levels" is the next onboarding step. */
  async function registerWithMembership(): Promise<string> {
    const email = `lvl-${randomUUID().slice(0, 8)}@level.test`;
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
    const token = (verified.body as { accessToken: string }).accessToken;
    await http()
      .put("/v1/me/gym-membership")
      .set(bearer(token))
      .send({ hasWellpass: true })
      .expect(200);
    return token;
  }

  const submit = (token: string, body: object) =>
    http().post("/v1/me/level-assessments").set(bearer(token)).send(body);

  async function stored(token: string): Promise<LevelAssessmentsResponse> {
    const res = await http()
      .get("/v1/me/level-assessments")
      .set(bearer(token))
      .expect(200);
    return res.body as LevelAssessmentsResponse;
  }

  async function nextStep(token: string): Promise<string | null> {
    const res = await http().get("/v1/me").set(bearer(token)).expect(200);
    return (res.body as { nextOnboardingStep: string | null })
      .nextOnboardingStep;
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
  });

  afterAll(async () => {
    await app.close();
  });

  it("stores a settled level and finishes the levels onboarding step", async () => {
    const token = await registerWithMembership();
    expect(await nextStep(token)).toBe("levels");

    const res = await submit(token, {
      sportId: "bodybuilding",
      answers: ["bodybuilding.q1.1", "bodybuilding.q2.1", "bodybuilding.q3.2"],
    }).expect(200);

    expect(res.body).toEqual({
      status: "assessed",
      assessment: {
        sportId: "bodybuilding",
        disciplineId: null,
        answers: [
          "bodybuilding.q1.1",
          "bodybuilding.q2.1",
          "bodybuilding.q3.2",
        ],
        followUp: null,
        level: 1,
      },
    });
    expect((await stored(token)).assessments).toHaveLength(1);
    expect(await nextStep(token)).toBe("profile");
  });

  it("asks for the follow-up without storing, then stores the tie-break", async () => {
    const token = await registerWithMembership();

    const first = await submit(token, {
      sportId: "bodybuilding",
      answers: BODYBUILDING_1_2_3,
    }).expect(200);
    expect(first.body).toEqual({ status: "follow-up-required" });
    expect((await stored(token)).assessments).toEqual([]);
    expect(await nextStep(token)).toBe("levels");

    const second = await submit(token, {
      sportId: "bodybuilding",
      answers: BODYBUILDING_1_2_3,
      followUp: "bodybuilding.extra.3",
    }).expect(200);
    expect(
      (second.body as SubmitLevelAssessmentResponse & { status: "assessed" })
        .assessment,
    ).toMatchObject({ level: 3, followUp: "bodybuilding.extra.3" });
  });

  it("stores an open level (null) when the follow-up is skipped and still completes onboarding", async () => {
    const token = await registerWithMembership();

    const res = await submit(token, {
      sportId: "bodybuilding",
      answers: BODYBUILDING_1_2_3,
      followUp: "skip",
    }).expect(200);

    expect(res.body).toMatchObject({
      status: "assessed",
      assessment: { level: null, followUp: "skip" },
    });
    expect(await nextStep(token)).toBe("profile");
  });

  it("keeps one result per sport and discipline and replaces on resubmit", async () => {
    const token = await registerWithMembership();
    const boxing = (score: 1 | 2 | 3) => ({
      sportId: "martial",
      disciplineId: "boxing",
      answers: [
        `martial.partner.striking.${score}`,
        `martial.guidance.${score}`,
        `martial.change.${score}`,
      ],
    });

    await submit(token, boxing(1)).expect(200);
    await submit(token, boxing(3)).expect(200);
    await submit(token, {
      sportId: "martial",
      disciplineId: "bjj",
      answers: [
        "martial.partner.grappling.2",
        "martial.guidance.2",
        "martial.change.2",
      ],
    }).expect(200);

    const levels = (await stored(token)).assessments.map(
      ({ sportId, disciplineId, level }) => ({ sportId, disciplineId, level }),
    );
    expect(levels).toEqual([
      { sportId: "martial", disciplineId: "boxing", level: 3 },
      { sportId: "martial", disciplineId: "bjj", level: 2 },
    ]);
  });

  it("rejects an answer id that does not belong to the question", async () => {
    const token = await registerWithMembership();

    const res = await submit(token, {
      sportId: "bodybuilding",
      answers: ["bodybuilding.q2.1", "bodybuilding.q2.2", "bodybuilding.q3.3"],
    }).expect(400);

    expect(res.body).toMatchObject({
      code: "VALIDATION_ERROR",
      errors: [{ field: "answers[0]", code: "INVALID_VALUE" }],
    });
  });

  it("rejects a missing discipline and a wrong number of answers", async () => {
    const token = await registerWithMembership();

    const noDiscipline = await submit(token, {
      sportId: "martial",
      answers: ["a", "b", "c"],
    }).expect(400);
    const twoAnswers = await submit(token, {
      sportId: "fitness",
      answers: ["fitness.q1.1", "fitness.q2.1"],
    }).expect(400);

    expect(noDiscipline.body).toMatchObject({
      errors: [{ field: "disciplineId", code: "REQUIRED" }],
    });
    expect(twoAnswers.body).toMatchObject({
      errors: [{ field: "answers", code: "INVALID_COUNT" }],
    });
  });

  it("requires authentication and never shows another user's assessments", async () => {
    const owner = await registerWithMembership();
    const other = await registerWithMembership();
    await submit(owner, {
      sportId: "fitness",
      answers: ["fitness.q1.2", "fitness.q2.2", "fitness.q3.2"],
    }).expect(200);

    await http().get("/v1/me/level-assessments").expect(401);
    expect((await stored(other)).assessments).toEqual([]);
  });
});
