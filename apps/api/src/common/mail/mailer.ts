export interface MailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

/**
 * Port for outgoing mail. Adapters: file outbox (local development, see
 * docs/shared/decisions/2026-12-11-mail-port-and-local-outbox.md), in-memory
 * fake in tests. Never log recipients or content.
 */
export abstract class Mailer {
  abstract send(message: MailMessage): Promise<void>;
}
