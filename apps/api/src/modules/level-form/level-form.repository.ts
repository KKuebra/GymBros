import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import type { AssessmentRow } from "./domain/rows";

export interface AssessmentWrite {
  readonly sportId: string;
  readonly disciplineId: string;
  readonly answerIds: readonly string[];
  readonly followUpAnswerId: string | null;
  readonly level: number | null;
}

const SELECT = {
  userId: true,
  sportId: true,
  disciplineId: true,
  answerIds: true,
  followUpAnswerId: true,
  level: true,
} as const;

@Injectable()
export class LevelFormRepository {
  constructor(private readonly prisma: PrismaService) {}

  listByUserIds(userIds: readonly string[]): Promise<AssessmentRow[]> {
    return this.prisma.levelAssessment.findMany({
      where: { userId: { in: [...userIds] } },
      select: SELECT,
    });
  }

  /** Stores the result for the user's sport and discipline, replacing an earlier one. */
  async upsert(userId: string, write: AssessmentWrite): Promise<void> {
    const data = {
      answerIds: [...write.answerIds],
      followUpAnswerId: write.followUpAnswerId,
      level: write.level,
    };
    await this.prisma.levelAssessment.upsert({
      where: {
        userId_sportId_disciplineId: {
          userId,
          sportId: write.sportId,
          disciplineId: write.disciplineId,
        },
      },
      create: {
        userId,
        sportId: write.sportId,
        disciplineId: write.disciplineId,
        ...data,
      },
      update: data,
    });
  }
}
