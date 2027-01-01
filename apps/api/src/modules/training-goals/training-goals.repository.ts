import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface UserGoalRow {
  readonly userId: string;
  readonly goal: string;
}

/** Owns `training_goals`. */
@Injectable()
export class TrainingGoalsRepository {
  constructor(private readonly prisma: PrismaService) {}

  listByUserIds(userIds: readonly string[]): Promise<UserGoalRow[]> {
    return this.prisma.trainingGoal.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, goal: true },
    });
  }

  /** Replaces the whole set atomically. */
  async replaceAll(userId: string, goals: readonly string[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.trainingGoal.deleteMany({ where: { userId } }),
      this.prisma.trainingGoal.createMany({
        data: goals.map((goal) => ({ userId, goal })),
      }),
    ]);
  }
}
