import { randomUUID } from "node:crypto";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { AppLocale } from "@gymbro/shared";
import request from "supertest";
import type { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { Mailer } from "../src/common/mail/mailer";
import type { MailMessage } from "../src/common/mail/mailer";
import { configureApp } from "../src/configure-app";
import { PrismaService } from "../src/database/prisma.service";
import {
  alreadyRegisteredMail,
  verificationCodeMail,
} from "../src/modules/account/mail/templates";

const DOMAIN = "locale.test";
const PASSWORD = "Sup3rGeheim!";
/** Satisfies `users_password_hash_check` for rows inserted by raw SQL. */
const RAW_PASSWORD_HASH = "$argon2id$test-only-hash";

class CapturingMailer extends Mailer {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  to(email: string): MailMessage[] {
    return this.sent.filter((message) => message.to === email);
  }

  last(email: string): MailMessage | undefined {
    return this.to(email).at(-1);
  }

  codeFor(email: string): string {
    return /\d{6}/.exec(this.last(email)?.text ?? "")?.[0] ?? "";
  }
}

/** Collects every log line of the app (AC-12). */
class CapturingLogger implements LoggerService {
  readonly lines: string[] = [];

  log(message: unknown, ...rest: unknown[]): void {
    this.capture(message, rest);
  }
  error(message: unknown, ...rest: unknown[]): void {
    this.capture(message, rest);
  }
  warn(message: unknown, ...rest: unknown[]): void {
    this.capture(message, rest);
  }
  debug(message: unknown, ...rest: unknown[]): void {
    this.capture(message, rest);
  }
  verbose(message: unknown, ...rest: unknown[]): void {
    this.capture(message, rest);
  }

  private capture(message: unknown, rest: unknown[]): void {
    this.lines.push([message, ...rest].map((part) => String(part)).join(" "));
  }
}

function newEmail(): string {
  return `user-${randomUUID().slice(0, 8)}@${DOMAIN}`;
}

// Runs against the real PostgreSQL from DATABASE_URL.
describe("user locale for mails (integration)", () => {
  let app: INestApplication<App>;
  let mailer: CapturingMailer;
  let logger: CapturingLogger;
  const usedEmails: string[] = [];

  const http = (): ReturnType<typeof request> => request(app.getHttpServer());
  const prisma = (): PrismaService => app.get(PrismaService);

  function signUp(email: string, locale?: unknown): request.Test {
    usedEmails.push(email);
    return http()
      .post("/v1/accounts")
      .send({
        email,
        password: PASSWORD,
        birthDate: "1990-05-01",
        acceptedTermsVersion: "2026-12-draft",
        ...(locale === undefined ? {} : { locale }),
      });
  }

  async function storedLocale(email: string): Promise<string | undefined> {
    const user = await prisma().user.findUnique({
      where: { email },
      select: { locale: true },
    });
    return user?.locale;
  }

  async function verifiedAccount(locale: AppLocale): Promise<string> {
    const email = newEmail();
    await signUp(email, locale).expect(202);
    await http()
      .post("/v1/accounts/email-verification")
      .send({ email, code: mailer.codeFor(email) })
      .expect(200);
    return email;
  }

  async function unverifiedAccount(locale: AppLocale): Promise<string> {
    const email = newEmail();
    await signUp(email, locale).expect(202);
    return email;
  }

  beforeAll(async () => {
    mailer = new CapturingMailer();
    logger = new CapturingLogger();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile();
    app = moduleRef.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.init();
    logger.lines.length = 0;
  });

  afterAll(async () => {
    await prisma().user.deleteMany({
      where: { email: { endsWith: `@${DOMAIN}` } },
    });
    await app.close();
  });

  describe("sign-up", () => {
    it("sends the English code mail and stores en (AC-1)", async () => {
      const email = newEmail();

      await signUp(email, "en").expect(202);

      const code = mailer.codeFor(email);
      expect(mailer.to(email)).toEqual([
        { to: email, ...verificationCodeMail("en", code) },
      ]);
      expect(mailer.last(email)?.subject).toBe("Your GymBro verification code");
      expect(await storedLocale(email)).toBe("en");
    });

    it.each([["de"], [undefined]])(
      "sends the German code mail and stores de for locale %p (AC-2)",
      async (locale) => {
        const email = newEmail();

        await signUp(email, locale).expect(202);

        const code = mailer.codeFor(email);
        expect(mailer.to(email)).toEqual([
          { to: email, ...verificationCodeMail("de", code) },
        ]);
        expect(mailer.last(email)?.subject).toBe(
          "Dein GymBro-Bestätigungscode",
        );
        expect(await storedLocale(email)).toBe("de");
      },
    );

    it.each([["th"], ["EN"], ["en-US"], [""], [null], [1], [" en"]])(
      "rejects locale %p without creating a user or sending a mail (AC-4)",
      async (locale) => {
        const email = newEmail();

        const response = await signUp(email, locale).expect(400);

        expect(response.body).toMatchObject({
          code: "VALIDATION_ERROR",
          errors: [{ field: "locale", code: "INVALID_VALUE" }],
        });
        expect(await storedLocale(email)).toBeUndefined();
        expect(mailer.to(email)).toEqual([]);
      },
    );

    it("gives a replaced unverified account the new locale (AC-8)", async () => {
      const email = await unverifiedAccount("de");

      await signUp(email, "en").expect(202);

      expect(await storedLocale(email)).toBe("en");
      expect(mailer.last(email)).toEqual({
        to: email,
        ...verificationCodeMail("en", mailer.codeFor(email)),
      });
    });

    it("ends with one account for two parallel sign-ups and no 500", async () => {
      const email = newEmail();

      const responses = await Promise.all([
        signUp(email, "en"),
        signUp(email, "de"),
      ]);

      expect(responses.map((response) => response.status)).toEqual([202, 202]);
      expect(await prisma().user.count({ where: { email } })).toBe(1);
      expect(["de", "en"]).toContain(await storedLocale(email));
    });
  });

  describe("already registered", () => {
    it("uses the stored en, keeps it and answers like a new sign-up (AC-5)", async () => {
      const email = await verifiedAccount("en");

      const response = await signUp(email, "de").expect(202);

      expect(response.body).toEqual({ status: "accepted" });
      expect(mailer.last(email)).toEqual({
        to: email,
        ...alreadyRegisteredMail("en"),
      });
      expect(await storedLocale(email)).toBe("en");
    });

    it("uses the stored de when the request says en (AC-6)", async () => {
      const email = await verifiedAccount("de");

      await signUp(email, "en").expect(202);

      expect(mailer.last(email)).toEqual({
        to: email,
        ...alreadyRegisteredMail("de"),
      });
      expect(await storedLocale(email)).toBe("de");
    });
  });

  describe("resend code", () => {
    it.each(["en", "de"] as const)(
      "sends the new code in the stored locale %s (AC-7)",
      async (locale) => {
        const email = await unverifiedAccount(locale);
        const firstCode = mailer.codeFor(email);

        await http()
          .post("/v1/accounts/email-verification/code")
          .send({ email })
          .expect(202);

        const code = mailer.codeFor(email);
        expect(mailer.to(email)).toHaveLength(2);
        expect(code).not.toBe(firstCode);
        expect(mailer.last(email)).toEqual({
          to: email,
          ...verificationCodeMail(locale, code),
        });
      },
    );
  });

  describe("no enumeration (AC-10)", () => {
    it("answers new, replaced and already-registered emails the same way", async () => {
      const replaced = await unverifiedAccount("de");
      const registered = await verifiedAccount("en");

      const responses = [
        await signUp(newEmail(), "en"),
        await signUp(replaced, "en"),
        await signUp(registered, "de"),
      ];

      const shapes = responses.map((response) => ({
        status: response.status,
        body: response.body as unknown,
        headers: Object.keys(
          response.headers as Record<string, unknown>,
        ).sort(),
      }));
      expect(shapes[0]?.status).toBe(202);
      expect(shapes[1]).toEqual(shapes[0]);
      expect(shapes[2]).toEqual(shapes[0]);
    });
  });

  describe("logs (AC-12)", () => {
    it("never contain an email, a code or a locale value", () => {
      const codes = mailer.sent
        .map((message) => /\d{6}/.exec(message.text)?.[0])
        .filter((code): code is string => code !== undefined);
      const forbidden = [...usedEmails, ...codes, `@${DOMAIN}`];

      expect(mailer.sent.length).toBeGreaterThan(0);
      for (const line of logger.lines) {
        for (const value of forbidden) expect(line).not.toContain(value);
        expect(line).not.toMatch(/\blocale\b|\b(de|en)\b/i);
      }
    });
  });

  describe("migration user_locale (AC-9)", () => {
    const insert = (email: string, locale?: string) =>
      locale === undefined
        ? prisma().$executeRaw`
            INSERT INTO users (email, password_hash, age_confirmed_at, terms_version,
              terms_accepted_at, updated_at)
            VALUES (${email}, ${RAW_PASSWORD_HASH}, now(), '2026-12-draft', now(), now())`
        : prisma().$executeRaw`
            INSERT INTO users (email, password_hash, age_confirmed_at, terms_version,
              terms_accepted_at, updated_at, locale)
            VALUES (${email}, ${RAW_PASSWORD_HASH}, now(), '2026-12-draft', now(), now(), ${locale})`;

    it("gives users created without a locale de", async () => {
      const email = newEmail();

      await insert(email);

      expect(await storedLocale(email)).toBe("de");
    });

    it("keeps de for users that never sent a locale", async () => {
      const others = await prisma().user.count({
        where: {
          email: { not: { endsWith: `@${DOMAIN}` } },
          locale: { not: "de" },
        },
      });

      expect(others).toBe(0);
    });

    it("rejects a locale outside de and en", async () => {
      await expect(insert(newEmail(), "th")).rejects.toThrow(
        /users_locale_check/,
      );
    });
  });
});
