import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface DeckFilterRow {
  readonly sportIds: readonly string[];
  readonly disciplineIds: readonly string[];
  readonly levelFrom: number | null;
  readonly levelTo: number | null;
  readonly goals: readonly string[];
}

/** Owns `deck_filters` (one row per user, absent = no filter). */
@Injectable()
export class DeckFilterRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(userId: string): Promise<DeckFilterRow | null> {
    return this.prisma.deckFilter.findUnique({
      where: { userId },
      select: {
        sportIds: true,
        disciplineIds: true,
        levelFrom: true,
        levelTo: true,
        goals: true,
      },
    });
  }

  async upsert(userId: string, row: DeckFilterRow): Promise<void> {
    const data = {
      ...row,
      sportIds: [...row.sportIds],
      disciplineIds: [...row.disciplineIds],
      goals: [...row.goals],
    };
    await this.prisma.deckFilter.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  async delete(userId: string): Promise<void> {
    await this.prisma.deckFilter.deleteMany({ where: { userId } });
  }
}
