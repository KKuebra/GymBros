import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";

const UNIQUE_VIOLATION = "P2002";

/** Owns the `swipe_decisions` table. Decisions are immutable. */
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
}
