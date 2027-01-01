import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { MeResponse, ProblemDetails } from "@gymbro/shared";
import { AppModule } from "../src/app.module";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../src/common/auth/access-token.verifier";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { Clock } from "../src/common/time/clock";
import { configureApp } from "../src/configure-app";
import { createDemoPostPhoto } from "../src/database/seed/demo-photo";
import { PrismaService } from "../src/database/prisma.service";

const LEGACY_VERSION = "2026-12-draft";
const PASSWORD = "Sup3rGeheim!";
const SIGN_UP_TIME = new Date("2027-01-05T08:00:00Z");
const FIRST_ACCEPT_TIME = new Date("2027-01-10T09:00:00Z");
const REPEAT_ACCEPT_TIME = new Date("2027-01-12T09:00:00Z");
const MIGRATIONS_DIR = resolve(__dirname, "../src/database/migrations");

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

class MutableClock extends Clock {
  current = SIGN_UP_TIME;

  now(): Date {
    return this.current;
  }
}

/** Keeps every log line as text so the test can search it. */
class CapturingLogger implements LoggerService {
  lines: string[] = [];

  log(...args: unknown[]): void {
    this.capture(args);
  }
  error(...args: unknown[]): void {
    this.capture(args);
  }
  warn(...args: unknown[]): void {
    this.capture(args);
  }
  debug(...args: unknown[]): void {
    this.capture(args);
  }
  verbose(...args: unknown[]): void {
    this.capture(args);
  }
  fatal(...args: unknown[]): void {
    this.capture(args);
  }

  private capture(args: unknown[]): void {
    this.lines.push(args.map((arg) => JSON.stringify(arg)).join(" "));
  }
}

interface Account {
  readonly userId: string;
  readonly email: string;
  readonly accessToken: string;
  readonly auth: { Authorization: string };
}

interface TermsRecord {
  readonly termsVersion: string;
  readonly termsAcceptedAt: Date;
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("terms acceptance: GET /v1/me and PUT /v1/me/terms-acceptance (integration)", () => {
  let app: INestApplication<App>;
  const mailer = new CapturingMailer();
  const clock = new MutableClock();
  const logger = new CapturingLogger();
  const createdUserIds: string[] = [];
  let gymId: string;

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());

  function signUp(email: string, version: unknown): request.Test {
    return http().post("/v1/accounts").send({
      email,
      password: PASSWORD,
      birthDate: "1990-05-01",
      acceptedTermsVersion: version,
    });
  }

  async function register(version: string): Promise<Account> {
    const email = `terms-${randomUUID().slice(0, 8)}@terms.test`;
    await signUp(email, version).expect(202);
    const verified = await http()
      .post("/v1/accounts/email-verification")
      .send({ email, code: mailer.codeFor(email) })
      .expect(200);
    const { accessToken } = verified.body as { accessToken: string };
    const auth = { Authorization: `Bearer ${accessToken}` };
    const me = await http().get("/v1/me").set(auth).expect(200);
    const { userId } = me.body as MeResponse;
    createdUserIds.push(userId);
    return { userId, email, accessToken, auth };
  }

  async function onboard(account: Account, name: string): Promise<void> {
    await http()
      .put("/v1/me/gym-membership")
      .set(account.auth)
      .send({ gymId, hasWellpass: false })
      .expect(200);
    await http()
      .post("/v1/me/level-assessments")
      .set(account.auth)
      .send({
        sportId: "fitness",
        answers: ["fitness.q1.2", "fitness.q2.2", "fitness.q3.2"],
      })
      .expect(200);
    await http()
      .post("/v1/me/profile")
      .set(account.auth)
      .field("displayName", name)
      .expect(201);
  }

  /** The feed stays locked (403) until the viewer posted today. */
  async function postToday(account: Account): Promise<void> {
    const photo = await createDemoPostPhoto("TERMS", "#336699");
    await http()
      .post("/v1/training-posts")
      .set(account.auth)
      .attach("photo", photo, {
        filename: "photo.png",
        contentType: "image/png",
      })
      .expect(201);
  }

  async function getMe(account: Account): Promise<MeResponse> {
    const response = await http().get("/v1/me").set(account.auth).expect(200);
    return response.body as MeResponse;
  }

  function accept(account: Account, body: object): request.Test {
    return http()
      .put("/v1/me/terms-acceptance")
      .set(account.auth)
      .send(body);
  }

  function termsOf(userId: string): Promise<TermsRecord> {
    return app.get(PrismaService).user.findUniqueOrThrow({
      where: { id: userId },
      select: { termsVersion: true, termsAcceptedAt: true },
    });
  }

  function fieldErrorsOf(response: request.Response): unknown {
    return (response.body as ProblemDetails).errors;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.init();
    const gym = await app.get(PrismaService).gym.create({
      data: {
        id: randomUUID(),
        name: `Terms Gym ${randomUUID()}`,
        city: "Test",
        countryCode: "DE",
        source: "curated",
      },
    });
    gymId = gym.id;
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.gym.delete({ where: { id: gymId } });
    await app.close();
  });

  describe("a legacy user re-accepts the terms", () => {
    let legacy: Account;

    beforeAll(async () => {
      clock.current = SIGN_UP_TIME;
      legacy = await register(LEGACY_VERSION);
    });

    it("AC-1: GET /v1/me reports that acceptance is required", async () => {
      await expect(getMe(legacy)).resolves.toEqual({
        userId: legacy.userId,
        nextOnboardingStep: "gym",
        termsAcceptanceRequired: true,
      });
    });

    it("AC-5: rejects any version but the current one and changes nothing", async () => {
      logger.lines = [];
      for (const version of [LEGACY_VERSION, "2027-02", "abc"]) {
        const response = await accept(legacy, { version }).expect(400);
        expect(fieldErrorsOf(response)).toEqual([
          { field: "version", code: "TERMS_VERSION_OUTDATED" },
        ]);
      }
      await expect(termsOf(legacy.userId)).resolves.toEqual({
        termsVersion: LEGACY_VERSION,
        termsAcceptedAt: SIGN_UP_TIME,
      });
    });

    it("AC-6: requires a non-blank string and rejects unknown fields", async () => {
      const blankBodies = [
        {},
        { version: "" },
        { version: "   " },
        { version: 5 },
      ];
      for (const body of blankBodies) {
        const response = await accept(legacy, body).expect(400);
        expect(fieldErrorsOf(response)).toEqual([
          { field: "version", code: "REQUIRED" },
        ]);
      }
      const unknown = await accept(legacy, {
        version: CURRENT_TERMS_VERSION,
        userId: "x",
      }).expect(400);
      expect(fieldErrorsOf(unknown)).toEqual([
        { field: "userId", code: "UNKNOWN_FIELD" },
      ]);
      await expect(termsOf(legacy.userId)).resolves.toEqual({
        termsVersion: LEGACY_VERSION,
        termsAcceptedAt: SIGN_UP_TIME,
      });
    });

    it("AC-3: stores the current version with the clock's time and answers 204", async () => {
      clock.current = FIRST_ACCEPT_TIME;

      const response = await accept(legacy, {
        version: CURRENT_TERMS_VERSION,
      }).expect(204);

      expect(response.text).toBe("");
      await expect(termsOf(legacy.userId)).resolves.toEqual({
        termsVersion: CURRENT_TERMS_VERSION,
        termsAcceptedAt: FIRST_ACCEPT_TIME,
      });
      expect((await getMe(legacy)).termsAcceptanceRequired).toBe(false);
    });

    it("AC-4: a repeat answers 204 and keeps the first acceptance time", async () => {
      clock.current = REPEAT_ACCEPT_TIME;

      await accept(legacy, { version: CURRENT_TERMS_VERSION }).expect(204);

      await expect(termsOf(legacy.userId)).resolves.toEqual({
        termsVersion: CURRENT_TERMS_VERSION,
        termsAcceptedAt: FIRST_ACCEPT_TIME,
      });
    });

    it("AC-13: logs one terms_accepted event with the user id and no body or email", () => {
      const accepted = logger.lines.filter((line) =>
        line.includes("terms_accepted"),
      );
      expect(accepted).toHaveLength(1);
      expect(accepted[0]).toContain(`userId=${legacy.userId}`);
      for (const line of logger.lines) {
        expect(line).not.toContain(legacy.email);
        expect(line).not.toContain("@");
        // Body traces: the field name or a rejected value (`abc` could occur in a UUID).
        expect(line).not.toMatch(/version|2027-02/i);
      }
    });
  });

  describe("sign-up terms check (AC-8, AC-2)", () => {
    beforeAll(() => {
      clock.current = SIGN_UP_TIME;
    });

    it("stores the current version with the acceptance time; no acceptance required", async () => {
      const account = await register(CURRENT_TERMS_VERSION);

      await expect(termsOf(account.userId)).resolves.toEqual({
        termsVersion: CURRENT_TERMS_VERSION,
        termsAcceptedAt: SIGN_UP_TIME,
      });
      expect((await getMe(account)).termsAcceptanceRequired).toBe(false);
    });

    it("stores the legacy version as sent; acceptance is then required", async () => {
      const account = await register(LEGACY_VERSION);

      await expect(termsOf(account.userId)).resolves.toEqual({
        termsVersion: LEGACY_VERSION,
        termsAcceptedAt: SIGN_UP_TIME,
      });
      expect((await getMe(account)).termsAcceptanceRequired).toBe(true);
    });

    it.each([
      ["abc", "TERMS_VERSION_OUTDATED"],
      ["2027-02", "TERMS_VERSION_OUTDATED"],
      ["", "TERMS_NOT_ACCEPTED"],
    ])("rejects %p with %s", async (version, code) => {
      const email = `terms-${randomUUID().slice(0, 8)}@terms.test`;

      const response = await signUp(email, version).expect(400);

      expect(fieldErrorsOf(response)).toEqual([
        { field: "acceptedTermsVersion", code },
      ]);
    });
  });

  describe("authentication and ownership (AC-7)", () => {
    async function expiredTokenOf(account: Account): Promise<string> {
      const claims = app
        .get(JwtService)
        .decode<{ sub: string; sid: string }>(account.accessToken);
      return app.get(JwtService).signAsync(
        {
          sub: claims.sub,
          sid: claims.sid,
          exp: Math.floor(Date.now() / 1000) - 60,
        },
        { algorithm: "HS256", issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE },
      );
    }

    it("answers 401 UNAUTHENTICATED without, with an expired and with a malformed token", async () => {
      clock.current = SIGN_UP_TIME;
      const account = await register(LEGACY_VERSION);
      const headers = [
        {},
        { Authorization: `Bearer ${await expiredTokenOf(account)}` },
        { Authorization: "Bearer not-a-jwt" },
      ];
      for (const header of headers) {
        const put = await http()
          .put("/v1/me/terms-acceptance")
          .set(header)
          .send({ version: CURRENT_TERMS_VERSION })
          .expect(401);
        expect((put.body as ProblemDetails).code).toBe("UNAUTHENTICATED");
        const get = await http().get("/v1/me").set(header).expect(401);
        expect((get.body as ProblemDetails).code).toBe("UNAUTHENTICATED");
      }
      await expect(termsOf(account.userId)).resolves.toMatchObject({
        termsVersion: LEGACY_VERSION,
      });
    });

    it("changes only the caller's row", async () => {
      clock.current = SIGN_UP_TIME;
      const userA = await register(LEGACY_VERSION);
      const userB = await register(LEGACY_VERSION);
      clock.current = FIRST_ACCEPT_TIME;

      await accept(userA, { version: CURRENT_TERMS_VERSION }).expect(204);

      await expect(termsOf(userB.userId)).resolves.toEqual({
        termsVersion: LEGACY_VERSION,
        termsAcceptedAt: SIGN_UP_TIME,
      });
      expect((await getMe(userB)).termsAcceptanceRequired).toBe(true);
    });
  });

  it("AC-11: two parallel accepts both answer 204 and leave one row state", async () => {
    clock.current = SIGN_UP_TIME;
    const account = await register(LEGACY_VERSION);
    clock.current = FIRST_ACCEPT_TIME;

    const responses = await Promise.all([
      accept(account, { version: CURRENT_TERMS_VERSION }),
      accept(account, { version: CURRENT_TERMS_VERSION }),
    ]);

    expect(responses.map((response) => response.status)).toEqual([204, 204]);
    await expect(termsOf(account.userId)).resolves.toEqual({
      termsVersion: CURRENT_TERMS_VERSION,
      termsAcceptedAt: FIRST_ACCEPT_TIME,
    });
  });

  it("AC-9: a legacy user is served like an up-to-date user (no 403)", async () => {
    clock.current = SIGN_UP_TIME;
    const legacy = await register(LEGACY_VERSION);
    const current = await register(CURRENT_TERMS_VERSION);
    await onboard(legacy, "Legacy");
    await onboard(current, "Current");
    await postToday(legacy);
    await postToday(current);
    const paths = [
      "/v1/me/profile",
      "/v1/me/gym-membership",
      "/v1/deck",
      "/v1/training-posts/feed",
      "/v1/matches",
    ];

    for (const path of paths) {
      const asLegacy = await http().get(path).set(legacy.auth);
      const asCurrent = await http().get(path).set(current.auth);
      expect({ path, status: asLegacy.status }).toEqual({
        path,
        status: asCurrent.status,
      });
      expect(asLegacy.status).toBe(200);
    }
  });

  it("AC-12: no migration rewrites users.terms_version", () => {
    const statements = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(MIGRATIONS_DIR, entry.name, "migration.sql"))
      .flatMap((file) => readFileSync(file, "utf8").split(";"))
      .filter((statement) => statement.includes("terms_version"));

    expect(statements.length).toBeGreaterThan(0);
    for (const statement of statements) {
      expect(statement.trim()).toMatch(/^(--[^\n]*\n\s*)*CREATE TABLE "users"/);
    }
  });
});
