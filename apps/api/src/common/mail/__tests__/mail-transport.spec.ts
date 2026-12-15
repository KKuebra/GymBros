import { ConfigService } from "@nestjs/config";
import type { EnvironmentVariables } from "../../../config/environment";
import {
  InvalidEnvironmentError,
  validateEnvironment,
} from "../../../config/environment";
import { FileOutboxMailer } from "../file-outbox-mailer";
import { createMailer } from "../mail.module";
import { SmtpMailer } from "../smtp-mailer";
import type { MailTransporter } from "../smtp-mailer";

const BASE_ENV = {
  DATABASE_URL: "postgresql://gymbro:gymbro@localhost:5432/gymbro",
  JWT_SECRET: "development-only-jwt-secret-0123456789",
  CODE_HMAC_SECRET: "development-only-code-secret-0123456789",
};
const SMTP_ENV = {
  MAIL_TRANSPORT: "smtp",
  SMTP_HOST: "smtp.example.test",
  SMTP_USER: "login",
  SMTP_KEY: "key-value",
};

function configFor(
  values: Record<string, unknown>,
): ConfigService<EnvironmentVariables, true> {
  return new ConfigService(validateEnvironment({ ...BASE_ENV, ...values }));
}

describe("SmtpMailer", () => {
  it("hands from, to, subject and text to the transport", async () => {
    const sent: unknown[] = [];
    const transporter: MailTransporter = {
      sendMail: (mail) => {
        sent.push(mail);
        return Promise.resolve({});
      },
    };

    await new SmtpMailer(transporter, "GymBros <no-reply@example.test>").send({
      to: "tester@example.test",
      subject: "Code",
      text: "123456",
    });

    expect(sent).toEqual([
      {
        from: "GymBros <no-reply@example.test>",
        to: "tester@example.test",
        subject: "Code",
        text: "123456",
      },
    ]);
  });

  it("lets a transport failure reach the caller", async () => {
    const transporter: MailTransporter = {
      sendMail: () => Promise.reject(new Error("relay down")),
    };
    const mailer = new SmtpMailer(transporter, "from@example.test");

    await expect(
      mailer.send({ to: "a@example.test", subject: "s", text: "t" }),
    ).rejects.toThrow("relay down");
  });
});

describe("createMailer", () => {
  it("uses the file outbox by default", () => {
    expect(createMailer(configFor({}))).toBeInstanceOf(FileOutboxMailer);
  });

  it("uses SMTP when MAIL_TRANSPORT=smtp", () => {
    expect(createMailer(configFor(SMTP_ENV))).toBeInstanceOf(SmtpMailer);
  });
});

describe("mail settings validation", () => {
  it("refuses the file outbox in production", () => {
    expect(() =>
      validateEnvironment({ ...BASE_ENV, NODE_ENV: "production" }),
    ).toThrow(/MAIL_TRANSPORT/);
  });

  it("accepts SMTP in production", () => {
    expect(
      validateEnvironment({ ...BASE_ENV, ...SMTP_ENV, NODE_ENV: "production" })
        .MAIL_TRANSPORT,
    ).toBe("smtp");
  });

  it("requires host, user and key for SMTP and never prints their values", () => {
    const attempt = (): unknown =>
      validateEnvironment({
        ...BASE_ENV,
        MAIL_TRANSPORT: "smtp",
        SMTP_KEY: "",
      });

    expect(attempt).toThrow(InvalidEnvironmentError);
    expect(attempt).toThrow(/SMTP_HOST, SMTP_USER, SMTP_KEY/);
  });

  it("rejects an unknown transport", () => {
    expect(() =>
      validateEnvironment({ ...BASE_ENV, MAIL_TRANSPORT: "carrier-pigeon" }),
    ).toThrow(/MAIL_TRANSPORT/);
  });
});
