import { Injectable } from "@nestjs/common";
import type { LevelRating } from "@gymbro/shared";
import { PrismaService } from "../../database/prisma.service";

export interface UserRatingRow {
  readonly userId: string;
  readonly category: string;
  readonly level: string;
}

@Injectable()
export class LevelFormRepository {
  constructor(private readonly prisma: PrismaService) {}

  listByUserIds(userIds: readonly string[]): Promise<UserRatingRow[]> {
    return this.prisma.levelRating.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, category: true, level: true },
    });
  }

  /** Replaces the whole set atomically. */
  async replaceAll(
    userId: string,
    ratings: readonly LevelRating[],
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.levelRating.deleteMany({ where: { userId } }),
      this.prisma.levelRating.createMany({
        data: ratings.map((rating) => ({ userId, ...rating })),
      }),
    ]);
  }
}
