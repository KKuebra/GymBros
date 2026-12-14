import { Global, Module } from "@nestjs/common";
import { FileOutboxMailer } from "./file-outbox-mailer";
import { Mailer } from "./mailer";

@Global()
@Module({
  providers: [{ provide: Mailer, useClass: FileOutboxMailer }],
  exports: [Mailer],
})
export class MailModule {}
