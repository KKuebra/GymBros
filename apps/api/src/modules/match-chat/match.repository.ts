import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import type { Transaction } from "../../database/transaction";
import type { Cursor } from "./domain/cursor";

export interface MatchSummaryRow {
  readonly matchId: string;
  readonly createdAt: Date;
  readonly lastActivityAt: Date;
  readonly partnerId: string;
}

export interface PageQuery {
  readonly userId: string;
  readonly limit: number;
  /** Matches with these partners are left out. */
  readonly excludedUserIds: readonly string[];
  readonly cursor?: Cursor | undefined;
  readonly onlyMatchId?: string;
}

export interface LastMessageRow {
  readonly matchId: string;
  readonly senderId: string;
  readonly body: string;
  readonly createdAt: Date;
}

interface MatchIdRow {
  readonly matchId: string;
}

interface UnreadRow {
  readonly matchId: string;
  readonly unread: number;
}

/** Owns `matches` and `match_members`. */
@Injectable()
export class MatchRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates the match of two users unless one exists. The advisory lock on the
   * pair makes two simultaneous mutual likes produce exactly one match.
   */
  createOrGet(userA: string, userB: string): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockPair(tx, userA, userB);
      const existing = await this.findBetweenIn(tx, userA, userB);
      if (existing) return existing;
      const match = await tx.match.create({
        data: { members: { create: [{ userId: userA }, { userId: userB }] } },
        select: { id: true },
      });
      return match.id;
    });
  }

  findBetween(userA: string, userB: string): Promise<string | undefined> {
    return this.findBetweenIn(this.prisma, userA, userB);
  }

  /** Match id per partner for every active match of `userId`. */
  async findMatchIdsByPartner(userId: string): Promise<Map<string, string>> {
    const rows = await this.prisma.$queryRaw<
      { matchId: string; partnerId: string }[]
    >`
      SELECT me.match_id::text AS "matchId", p.user_id::text AS "partnerId"
      FROM match_members me
      JOIN match_members p ON p.match_id = me.match_id AND p.user_id <> me.user_id
      WHERE me.user_id = ${userId}::uuid`;
    return new Map(rows.map((row) => [row.partnerId, row.matchId]));
  }

  /** The other member of the match, or `undefined` when `userId` is not a member. */
  async findPartnerId(
    matchId: string,
    userId: string,
  ): Promise<string | undefined> {
    const members = await this.prisma.matchMember.findMany({
      where: { matchId },
      select: { userId: true },
    });
    if (!members.some((member) => member.userId === userId)) return undefined;
    return members.find((member) => member.userId !== userId)?.userId;
  }

  async findSummary(
    matchId: string,
    userId: string,
    excludedUserIds: readonly string[],
  ): Promise<MatchSummaryRow | undefined> {
    const rows = await this.queryPage({
      userId,
      limit: 1,
      excludedUserIds,
      onlyMatchId: matchId,
    });
    return rows[0];
  }

  /** Newest activity first; keyset on `(lastActivityAt, matchId)`. */
  queryPage(query: PageQuery): Promise<MatchSummaryRow[]> {
    const { userId, limit, excludedUserIds, cursor, onlyMatchId } = query;
    const after = cursor
      ? Prisma.sql`AND (m.last_activity_at, m.id) < (${cursor.timestamp}, ${cursor.id}::uuid)`
      : Prisma.empty;
    const only = onlyMatchId
      ? Prisma.sql`AND m.id = ${onlyMatchId}::uuid`
      : Prisma.empty;
    return this.prisma.$queryRaw<MatchSummaryRow[]>`
      SELECT m.id::text AS "matchId", m.created_at AS "createdAt",
             m.last_activity_at AS "lastActivityAt", p.user_id::text AS "partnerId"
      FROM match_members me
      JOIN matches m ON m.id = me.match_id
      JOIN match_members p ON p.match_id = m.id AND p.user_id <> me.user_id
      WHERE me.user_id = ${userId}::uuid
        AND p.user_id <> ALL(${[...excludedUserIds]}::uuid[]) ${after} ${only}
      ORDER BY m.last_activity_at DESC, m.id DESC
      LIMIT ${limit}`;
  }

  lastMessages(matchIds: readonly string[]): Promise<LastMessageRow[]> {
    return this.prisma.$queryRaw<LastMessageRow[]>`
      SELECT DISTINCT ON (match_id) match_id::text AS "matchId", sender_id::text AS "senderId",
             body, created_at AS "createdAt"
      FROM messages
      WHERE match_id = ANY(${[...matchIds]}::uuid[])
      ORDER BY match_id, created_at DESC, id DESC`;
  }

  /** Partner messages newer than the caller's read marker, per match. */
  async unreadCounts(
    userId: string,
    matchIds: readonly string[],
  ): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<UnreadRow[]>`
      SELECT msg.match_id::text AS "matchId", count(*)::int AS unread
      FROM messages msg
      JOIN match_members me ON me.match_id = msg.match_id AND me.user_id = ${userId}::uuid
      WHERE msg.match_id = ANY(${[...matchIds]}::uuid[]) AND msg.sender_id <> me.user_id
        AND (me.last_read_at IS NULL OR msg.created_at > me.last_read_at)
      GROUP BY msg.match_id`;
    return new Map(rows.map((row) => [row.matchId, row.unread]));
  }

  /** Counts only matches that the match list shows. */
  async countMatchesWithUnread(
    userId: string,
    excludedUserIds: readonly string[],
  ): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ total: number }[]>`
      SELECT count(DISTINCT msg.match_id)::int AS total
      FROM messages msg
      JOIN match_members me ON me.match_id = msg.match_id AND me.user_id = ${userId}::uuid
      JOIN match_members p ON p.match_id = msg.match_id AND p.user_id <> me.user_id
      WHERE msg.sender_id <> me.user_id
        AND p.user_id <> ALL(${[...excludedUserIds]}::uuid[])
        AND (me.last_read_at IS NULL OR msg.created_at > me.last_read_at)`;
    return rows[0]?.total ?? 0;
  }

  /** Moves the member's read marker forward, never back. */
  async advanceReadMarker(
    matchId: string,
    userId: string,
    readUntil: Date,
  ): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE match_members SET last_read_at = ${readUntil}, updated_at = now()
      WHERE match_id = ${matchId}::uuid AND user_id = ${userId}::uuid
        AND (last_read_at IS NULL OR last_read_at < ${readUntil})`;
  }

  async delete(matchId: string): Promise<void> {
    await this.prisma.match.deleteMany({ where: { id: matchId } });
  }

  /** Deletes the match of the pair, if any, in `tx` or in a transaction of its own. */
  deleteBetween(userA: string, userB: string, tx?: Transaction): Promise<void> {
    if (tx) return this.deleteBetweenIn(tx, userA, userB);
    return this.prisma.$transaction((own) =>
      this.deleteBetweenIn(own, userA, userB),
    );
  }

  private async deleteBetweenIn(
    tx: Transaction,
    userA: string,
    userB: string,
  ): Promise<void> {
    await this.lockPair(tx, userA, userB);
    const matchId = await this.findBetweenIn(tx, userA, userB);
    if (matchId) await tx.match.deleteMany({ where: { id: matchId } });
  }

  /** Serialises creating and deleting the match of a pair until the transaction ends. */
  private async lockPair(
    tx: Transaction,
    userA: string,
    userB: string,
  ): Promise<void> {
    const [low, high] = [userA, userB].sort();
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${low}:${high}`}, 0))`;
  }

  private async findBetweenIn(
    client: Transaction | PrismaService,
    userA: string,
    userB: string,
  ): Promise<string | undefined> {
    const rows = await client.$queryRaw<MatchIdRow[]>`
      SELECT a.match_id::text AS "matchId"
      FROM match_members a
      JOIN match_members b ON b.match_id = a.match_id
      WHERE a.user_id = ${userA}::uuid AND b.user_id = ${userB}::uuid
      LIMIT 1`;
    return rows[0]?.matchId;
  }
}
