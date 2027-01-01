import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EnvironmentVariables } from "../../config/environment";
import { FileOutboxMailer } from "./file-outbox-mailer";
import { Mailer } from "./mailer";
import { createSmtpTransporter, SmtpMailer } from "./smtp-mailer";

/** Picks the adapter named by MAIL_TRANSPORT (the file outbox is refused in production at startup). */
export function createMailer(
  config: ConfigService<EnvironmentVariables, true>,
): Mailer {
  if (config.get("MAIL_TRANSPORT", { infer: true }) === "smtp") {
    return new SmtpMailer(
      createSmtpTransporter(config),
      config.get("MAIL_FROM", { infer: true }),
    );
  }
  return new FileOutboxMailer(config);
}

@Global()
@Module({
  providers: [
    { provide: Mailer, inject: [ConfigService], useFactory: createMailer },
  ],
  exports: [Mailer],
})
export class MailModule {}
