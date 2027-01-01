import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface GymRow {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
  readonly isWellpass: boolean;
}

const MAX_GYMS = 500;

@Injectable()
export class GymListRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** German collation sorts umlauts like the letters they derive from. */
  listAll(): Promise<GymRow[]> {
    return this.prisma.$queryRaw<GymRow[]>`
      SELECT id::text AS id, name, location_label AS "locationLabel",
             is_wellpass AS "isWellpass"
      FROM gyms
      ORDER BY name COLLATE "de-x-icu", location_label COLLATE "de-x-icu"
      LIMIT ${MAX_GYMS}`;
  }

  findById(id: string): Promise<GymRow | null> {
    return this.prisma.gym.findUnique({
      where: { id },
      select: { id: true, name: true, locationLabel: true, isWellpass: true },
    });
  }
}
