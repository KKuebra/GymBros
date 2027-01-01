import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createTransport } from "nodemailer";
import type { Transporter } from "nodemailer";
import type { EnvironmentVariables } from "../../config/environment";
import { Mailer } from "./mailer";
import type { MailMessage } from "./mailer";

function rawMessageOf(info: unknown): Buffer {
  if (typeof info === "object" && info !== null && "message" in info) {
    if (Buffer.isBuffer(info.message)) return info.message;
  }
  throw new Error("Mail transport did not return a buffered message.");
}

/** Builds each mail with nodemailer and writes it as `<timestamp>-<id>.eml`. */
@Injectable()
export class FileOutboxMailer extends Mailer {
  private readonly transport: Transporter = createTransport({
    streamTransport: true,
    buffer: true,
    newline: "unix",
  });
  private readonly outboxDirectory: string;
  private readonly from: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    super();
    this.outboxDirectory = resolve(
      config.get("MAIL_OUTBOX_DIR", { infer: true }),
    );
    this.from = config.get("MAIL_FROM", { infer: true });
  }

  async send(message: MailMessage): Promise<void> {
    const built: unknown = await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    const raw = rawMessageOf(built);
    await mkdir(this.outboxDirectory, { recursive: true });
    const fileName = `${new Date().toISOString().replaceAll(":", "-")}-${randomUUID().slice(0, 8)}.eml`;
    await writeFile(join(this.outboxDirectory, fileName), raw);
  }
}
