import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import type { StoredGym } from "./domain/gym-mapper";

/** A gym as stored; `countryCode` and `status` are the raw database strings. */
export type GymRow = StoredGym;

const MAX_GYMS = 500;

// `created_by_user_id` is personal data and deliberately never selected.
const GYM_COLUMNS = {
  id: true,
  name: true,
  city: true,
  countryCode: true,
  status: true,
  isWellpass: true,
} as const;

@Injectable()
export class GymListRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Active curated gyms only: pending and hidden gyms are never listed, and the thousands
   * of OSM gyms are too many for a list. German collation sorts umlauts like the letters
   * they derive from.
   */
  listAll(): Promise<GymRow[]> {
    return this.prisma.$queryRaw<GymRow[]>`
      SELECT id::text AS id, name, city, country_code AS "countryCode",
             status, is_wellpass AS "isWellpass"
      FROM gyms
      WHERE status = 'active' AND source = 'curated'
      ORDER BY name COLLATE "de-x-icu", city COLLATE "de-x-icu"
      LIMIT ${MAX_GYMS}`;
  }

  /** Any status: a member always sees the own gym, including a pending or hidden one. */
  findById(id: string): Promise<GymRow | null> {
    return this.prisma.gym.findUnique({ where: { id }, select: GYM_COLUMNS });
  }
}
