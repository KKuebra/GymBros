import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createTransport } from "nodemailer";
import type { EnvironmentVariables } from "../../config/environment";
import { Mailer } from "./mailer";
import type { MailMessage } from "./mailer";

/** The part of a nodemailer transporter the adapter needs; tests pass a fake. */
export interface MailTransporter {
  sendMail(mail: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }): Promise<unknown>;
}

const IMPLICIT_TLS_PORT = 465;

export function createSmtpTransporter(
  config: ConfigService<EnvironmentVariables, true>,
): MailTransporter {
  const port = config.get("SMTP_PORT", { infer: true });
  return createTransport({
    host: config.get("SMTP_HOST", { infer: true }),
    port,
    secure: port === IMPLICIT_TLS_PORT,
    // On 587 the connection must upgrade to TLS; never fall back to plain text.
    requireTLS: port !== IMPLICIT_TLS_PORT,
    auth: {
      user: config.get("SMTP_USER", { infer: true }),
      pass: config.get("SMTP_KEY", { infer: true }),
    },
  });
}

/** Sends mail through an SMTP relay (production). Never logs recipient or text. */
@Injectable()
export class SmtpMailer extends Mailer {
  constructor(
    private readonly transporter: MailTransporter,
    private readonly from: string,
  ) {
    super();
  }

  async send(message: MailMessage): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  }
}
