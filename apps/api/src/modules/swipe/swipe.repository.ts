import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import type { Transaction } from "../../database/transaction";

const UNIQUE_VIOLATION = "P2002";

export interface LikeRow {
  readonly targetId: string;
  readonly createdAt: Date;
}

export interface ReceivedLikeRow {
  readonly swiperId: string;
  readonly createdAt: Date;
}

/** Owns the `swipe_decisions` table. A decision changes only by a withdrawn like or a block. */
@Injectable()
export class SwipeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findDecision(
    swiperId: string,
    targetId: string,
  ): Promise<string | undefined> {
    const row = await this.prisma.swipeDecision.findUnique({
      where: { swiperId_targetId: { swiperId, targetId } },
      select: { decision: true },
    });
    return row?.decision;
  }

  /** `false` when a decision for this pair already exists (lost a race). */
  async insertDecision(
    swiperId: string,
    targetId: string,
    decision: string,
  ): Promise<boolean> {
    try {
      await this.prisma.swipeDecision.create({
        data: { swiperId, targetId, decision },
      });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        return false;
      }
      throw error;
    }
  }

  async listDecidedTargetIds(swiperId: string): Promise<string[]> {
    const rows = await this.prisma.swipeDecision.findMany({
      where: { swiperId },
      select: { targetId: true },
    });
    return rows.map((row) => row.targetId);
  }

  /** Likes of the swiper, newest first. */
  listLikes(swiperId: string): Promise<LikeRow[]> {
    return this.prisma.swipeDecision.findMany({
      where: { swiperId, decision: "like" },
      orderBy: [{ createdAt: "desc" }, { targetId: "desc" }],
      select: { targetId: true, createdAt: true },
    });
  }

  /** Likes other people gave the target, newest first (decided or not). */
  listLikesReceived(targetId: string): Promise<ReceivedLikeRow[]> {
    return this.prisma.swipeDecision.findMany({
      where: { targetId, decision: "like" },
      orderBy: [{ createdAt: "desc" }, { swiperId: "desc" }],
      select: { swiperId: true, createdAt: true },
    });
  }

  /** Withdraws a like so the person may show up in the deck again. */
  async deleteLike(swiperId: string, targetId: string): Promise<void> {
    await this.prisma.swipeDecision.deleteMany({
      where: { swiperId, targetId, decision: "like" },
    });
  }

  /** Turns a like into a skip: gone from the likes, never in the deck again. */
  async turnLikeIntoSkip(swiperId: string, targetId: string): Promise<void> {
    await this.prisma.swipeDecision.updateMany({
      where: { swiperId, targetId, decision: "like" },
      data: { decision: "skip" },
    });
  }

  /** Deletes the decisions of the pair in both directions, like or skip. */
  async deleteDecisionsBetween(
    userA: string,
    userB: string,
    tx?: Transaction,
  ): Promise<void> {
    const client: Transaction = tx ?? this.prisma;
    await client.swipeDecision.deleteMany({
      where: {
        OR: [
          { swiperId: userA, targetId: userB },
          { swiperId: userB, targetId: userA },
        ],
      },
    });
  }
}
