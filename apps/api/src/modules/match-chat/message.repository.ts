import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import type { Cursor } from "./domain/cursor";

export interface MessageRow {
  readonly id: string;
  readonly senderId: string;
  readonly clientMessageId: string;
  readonly body: string;
  readonly createdAt: Date;
}

export interface NewMessage {
  readonly matchId: string;
  readonly senderId: string;
  readonly clientMessageId: string;
  readonly body: string;
  readonly createdAt: Date;
}

const MESSAGE_SELECT = {
  id: true,
  senderId: true,
  clientMessageId: true,
  body: true,
  createdAt: true,
} as const;

const UNIQUE_VIOLATION = "P2002";

/** Owns the `messages` table. */
@Injectable()
export class MessageRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByClientId(
    senderId: string,
    clientMessageId: string,
  ): Promise<MessageRow | null> {
    return this.prisma.message.findUnique({
      where: { senderId_clientMessageId: { senderId, clientMessageId } },
      select: MESSAGE_SELECT,
    });
  }

  findInMatch(matchId: string, messageId: string): Promise<MessageRow | null> {
    return this.prisma.message.findFirst({
      where: { id: messageId, matchId },
      select: MESSAGE_SELECT,
    });
  }

  /**
   * Inserts the message and moves the match's activity in one transaction.
   * Returns `undefined` when the (sender, clientMessageId) pair already exists.
   */
  async insert(message: NewMessage): Promise<MessageRow | undefined> {
    try {
      const [created] = await this.prisma.$transaction([
        this.prisma.message.create({ data: message, select: MESSAGE_SELECT }),
        this.prisma.$executeRaw`
          UPDATE matches SET last_activity_at = ${message.createdAt}, updated_at = now(),
            first_message_at = COALESCE(first_message_at, ${message.createdAt})
          WHERE id = ${message.matchId}::uuid`,
      ]);
      return created;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        return undefined;
      }
      throw error;
    }
  }

  /** Newest first; keyset on `(createdAt, id)` strictly before `before`. */
  listPage(
    matchId: string,
    limit: number,
    before?: Cursor,
  ): Promise<MessageRow[]> {
    return this.prisma.message.findMany({
      where: {
        matchId,
        ...(before
          ? {
              OR: [
                { createdAt: { lt: before.timestamp } },
                { createdAt: before.timestamp, id: { lt: before.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: MESSAGE_SELECT,
    });
  }
}
