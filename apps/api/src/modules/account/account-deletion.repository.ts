import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";

/** What a deletion removes (or would remove). */
export interface DeletionSummary {
  readonly userId: string;
  readonly photos: number;
  readonly trainingPosts: number;
  readonly matches: number;
}

/**
 * Erases an account. Deletes from `users` and `matches`, which other modules
 * own: the erasure must be one transaction (GB-034 plan, the only exception).
 */
@Injectable()
export class AccountDeletionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserIdByEmail(email: string): Promise<string | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    return user?.id;
  }

  /** `undefined` when the user does not exist. */
  async summarize(userId: string): Promise<DeletionSummary | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    return user ? this.countOwned(this.prisma, userId) : undefined;
  }

  /**
   * Deletes the user's matches (with both sides' messages), then the user; all
   * other owned rows go by `ON DELETE CASCADE`. `undefined` when the user does
   * not exist. The row lock makes a parallel deletion wait and then find
   * nothing, and keeps new matches of this user out until the commit.
   */
  deleteUser(userId: string): Promise<DeletionSummary | undefined> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text AS id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      if (locked.length === 0) return undefined;
      const summary = await this.countOwned(tx, userId);
      await tx.match.deleteMany({ where: { members: { some: { userId } } } });
      await tx.user.delete({ where: { id: userId } });
      return summary;
    });
  }

  /** One query after the other: a transaction has a single connection. */
  private async countOwned(
    client: Prisma.TransactionClient | PrismaService,
    userId: string,
  ): Promise<DeletionSummary> {
    const photos = await client.media.count({ where: { ownerUserId: userId } });
    const trainingPosts = await client.trainingPost.count({
      where: { authorId: userId },
    });
    const matches = await client.match.count({
      where: { members: { some: { userId } } },
    });
    return { userId, photos, trainingPosts, matches };
  }
}
