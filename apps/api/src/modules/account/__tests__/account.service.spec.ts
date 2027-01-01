import type { SignUpRequest } from "@gymbro/shared";
import { Mailer } from "../../../common/mail/mailer";
import type { MailMessage } from "../../../common/mail/mailer";
import type {
  AuthService,
  KnownAccount,
  RegistrationOutcome,
} from "../../auth/auth.service";
import { AccountService } from "../account.service";
import type { CodeStore } from "../code-store";
import { alreadyRegisteredMail, verificationCodeMail } from "../mail/templates";
import type { SignUpPolicy } from "../sign-up-policy";
import { VerificationService } from "../verification.service";

const EMAIL = "anna@example.test";
const CODE = "482913";

class CapturingMailer extends Mailer {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

function signUpRequest(overrides: Partial<SignUpRequest> = {}): SignUpRequest {
  return {
    email: EMAIL,
    password: "Sup3rGeheim!",
    birthDate: "1990-05-01",
    acceptedTermsVersion: "2026-12-draft",
    ...overrides,
  };
}

function setup(auth: Partial<Record<keyof AuthService, jest.Mock>>) {
  const mailer = new CapturingMailer();
  const codes = { issue: jest.fn().mockResolvedValue(CODE) };
  const verification = new VerificationService(
    codes as unknown as CodeStore,
    mailer,
  );
  const policy = { assertAllowed: jest.fn() };
  const service = new AccountService(
    auth as unknown as AuthService,
    verification,
    policy as unknown as SignUpPolicy,
  );
  return { service, mailer, auth };
}

function registering(outcome: RegistrationOutcome) {
  return setup({ registerUnverified: jest.fn().mockResolvedValue(outcome) });
}

function knowing(account: KnownAccount | undefined) {
  return setup({ findAccount: jest.fn().mockResolvedValue(account) });
}

describe("AccountService.signUp locale", () => {
  it("passes the request locale to the registration", async () => {
    const { service, auth } = registering({
      kind: "created",
      userId: "user-1",
      locale: "en",
    });

    await service.signUp(signUpRequest({ locale: "en" }));

    expect(auth.registerUnverified).toHaveBeenCalledWith(
      expect.objectContaining({ email: EMAIL, locale: "en" }),
    );
  });

  it.each(["created", "replaced"] as const)(
    "sends the code mail in the locale of a %s account",
    async (kind) => {
      const { service, mailer } = registering({
        kind,
        userId: "user-1",
        locale: "en",
      });

      await service.signUp(signUpRequest({ locale: "en" }));

      expect(mailer.sent).toEqual([
        { to: EMAIL, ...verificationCodeMail("en", CODE) },
      ]);
    },
  );

  it.each([
    ["en", "de"],
    ["de", "en"],
  ] as const)(
    "sends the already-registered mail in the stored locale %s, not the request's %s",
    async (stored, requested) => {
      const { service, mailer } = registering({
        kind: "already-verified",
        locale: stored,
      });

      const response = await service.signUp(
        signUpRequest({ locale: requested }),
      );

      expect(response).toEqual({ status: "accepted" });
      expect(mailer.sent).toEqual([
        { to: EMAIL, ...alreadyRegisteredMail(stored) },
      ]);
    },
  );
});

describe("AccountService.resendCode locale", () => {
  it.each(["en", "de"] as const)(
    "sends the new code in the stored locale %s",
    async (locale) => {
      const { service, mailer } = knowing({
        userId: "user-1",
        isVerified: false,
        locale,
      });

      await service.resendCode(EMAIL);

      expect(mailer.sent).toEqual([
        { to: EMAIL, ...verificationCodeMail(locale, CODE) },
      ]);
    },
  );

  it("sends nothing for a verified account", async () => {
    const { service, mailer } = knowing({
      userId: "user-1",
      isVerified: true,
      locale: "en",
    });

    await service.resendCode(EMAIL);

    expect(mailer.sent).toEqual([]);
  });
});
