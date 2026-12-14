import { Injectable } from "@nestjs/common";
import type { ChatSummary, Message, MessagePage } from "@gymbro/shared";
import {
  ConflictError,
  NotFoundError,
  ValidationFailedError,
} from "../../common/problem/domain-error";
import { Clock } from "../../common/time/clock";
import { decodeCursor, encodeCursor } from "./domain/cursor";
import { checkMessageBody } from "./domain/message-body";
import { MatchService } from "./match.service";
import { MessageRepository } from "./message.repository";
import type { MessageRow } from "./message.repository";

export interface PageRequest {
  readonly limit: number;
  /** Cursor of the page before (older than) this one. */
  readonly before?: string | undefined;
}

export interface OutgoingMessage {
  readonly clientMessageId: string;
  readonly body: string;
}

function toMessage(row: MessageRow, viewerId: string): Message {
  const isMine = row.senderId === viewerId;
  return {
    id: row.id,
    author: isMine ? "me" : "partner",
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    clientMessageId: isMine ? row.clientMessageId : null,
  };
}

@Injectable()
export class MessageService {
  constructor(
    private readonly matches: MatchService,
    private readonly repository: MessageRepository,
    private readonly clock: Clock,
  ) {}

  /** History, newest first; the cursor of a page points at the next older one. */
  async list(
    userId: string,
    matchId: string,
    page: PageRequest,
  ): Promise<MessagePage> {
    await this.matches.requirePartnerId(matchId, userId);
    const before = page.before
      ? decodeCursor(page.before, "before")
      : undefined;
    const rows = await this.repository.listPage(matchId, page.limit, before);
    const last = rows.at(-1);
    return {
      items: rows.map((row) => toMessage(row, userId)),
      nextCursor:
        rows.length === page.limit && last
          ? encodeCursor({ timestamp: last.createdAt, id: last.id })
          : null,
    };
  }

  /**
   * Stores a message once per `clientMessageId`: a retry with the same id and
   * text returns the stored message, the same id with another text conflicts.
   */
  async send(
    userId: string,
    matchId: string,
    outgoing: OutgoingMessage,
  ): Promise<Message> {
    const error = checkMessageBody(outgoing.body);
    if (error) throw new ValidationFailedError([error]);
    await this.matches.requirePartnerId(matchId, userId);

    const stored = await this.repository.insert({
      matchId,
      senderId: userId,
      clientMessageId: outgoing.clientMessageId,
      body: outgoing.body,
      createdAt: this.clock.now(),
    });
    if (stored) return toMessage(stored, userId);
    return this.replay(userId, outgoing);
  }

  /** Moves the caller's read marker to the given message (never backwards). */
  async markRead(
    userId: string,
    matchId: string,
    lastReadMessageId: string,
  ): Promise<void> {
    await this.matches.requirePartnerId(matchId, userId);
    const message = await this.repository.findInMatch(
      matchId,
      lastReadMessageId,
    );
    if (!message) throw new NotFoundError();
    await this.matches.advanceReadMarker(matchId, userId, message.createdAt);
  }

  async chatSummary(userId: string): Promise<ChatSummary> {
    return {
      matchesWithUnread: await this.matches.countMatchesWithUnread(userId),
    };
  }

  private async replay(
    userId: string,
    outgoing: OutgoingMessage,
  ): Promise<Message> {
    const existing = await this.repository.findByClientId(
      userId,
      outgoing.clientMessageId,
    );
    if (!existing || existing.body !== outgoing.body) {
      throw new ConflictError(
        "IDEMPOTENCY_CONFLICT",
        "This message id was used with another text.",
      );
    }
    return toMessage(existing, userId);
  }
}
