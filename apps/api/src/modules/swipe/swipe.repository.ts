import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";

const UNIQUE_VIOLATION = "P2002";

export interface LikeRow {
  readonly targetId: string;
  readonly createdAt: Date;
}

/** Owns the `swipe_decisions` table. A decision changes only by a withdrawn like. */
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
}
