import { Injectable, Logger } from "@nestjs/common";
import type { AppLocale } from "@gymbro/shared";
import { Mailer } from "../../common/mail/mailer";
import type { MailMessage } from "../../common/mail/mailer";
import { BadRequestError } from "../../common/problem/domain-error";
import { CodeStore } from "./code-store";
import { alreadyRegisteredMail, verificationCodeMail } from "./mail/templates";

export class CodeInvalidError extends BadRequestError {
  constructor() {
    // One answer for every failure: wrong, expired, locked, unknown email.
    super("CODE_INVALID", "The code is wrong or expired. Request a new code.");
  }
}

/** Account that receives a new verification code, in its mail language. */
export interface CodeRecipient {
  readonly userId: string;
  readonly email: string;
  readonly locale: AppLocale;
}

/** Issues and mails email verification codes, and checks them. */
@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly codes: CodeStore,
    private readonly mailer: Mailer,
  ) {}

  async issueAndSend(recipient: CodeRecipient): Promise<void> {
    const code = await this.codes.issue(recipient.userId);
    this.sendInBackground(
      { to: recipient.email, ...verificationCodeMail(recipient.locale, code) },
      "verification_code",
    );
  }

  sendAlreadyRegisteredNotice(email: string, locale: AppLocale): void {
    this.sendInBackground(
      { to: email, ...alreadyRegisteredMail(locale) },
      "already_registered",
    );
  }

  async consume(userId: string, code: string): Promise<void> {
    if (!(await this.codes.consume(userId, code))) throw new CodeInvalidError();
  }

  /** Mail is not awaited (response time must not reveal whether an account exists). */
  private sendInBackground(message: MailMessage, template: string): void {
    this.mailer.send(message).catch(() => {
      // Never log the recipient or content.
      this.logger.error(`mail_send_failed template=${template}`);
    });
  }
}
