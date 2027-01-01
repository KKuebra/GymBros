import { Injectable } from "@nestjs/common";
import { GYM_SEARCH_LIMIT } from "@gymbro/shared";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import type { StoredGym } from "./domain/gym-mapper";
import type { GymSearchPatterns } from "./domain/gym-search-query";
import { withoutQueryData } from "./without-query-data";

/** A gym as stored; `countryCode` and `status` are the raw database strings. */
export type GymRow = StoredGym;

const MAX_GYMS = 500;

// `created_by_user_id` is personal data and deliberately never selected.
export const GYM_COLUMNS = {
  id: true,
  name: true,
  city: true,
  countryCode: true,
  status: true,
  isWellpass: true,
} as const;

/** The same columns for raw SQL. */
export const SELECT_GYM = Prisma.sql`
  SELECT id::text AS id, name, city, country_code AS "countryCode",
         status, is_wellpass AS "isWellpass"
  FROM gyms`;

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

  /**
   * Active gyms and the caller's own pending ones where every token occurs in the
   * name or the city; names starting with the first token come first.
   */
  search(patterns: GymSearchPatterns, userId: string): Promise<GymRow[]> {
    const tokenMatches = patterns.tokens.map(
      (pattern) => Prisma.sql`(name ILIKE ${pattern} OR city ILIKE ${pattern})`,
    );
    return withoutQueryData(
      () => this.prisma.$queryRaw<GymRow[]>`
        ${SELECT_GYM}
        WHERE (status = 'active'
               OR (status = 'pending' AND created_by_user_id = ${userId}::uuid))
          AND ${Prisma.join(tokenMatches, " AND ")}
        ORDER BY (name ILIKE ${patterns.namePrefix}) DESC,
                 name COLLATE "und-x-icu", city COLLATE "und-x-icu", gyms.id
        LIMIT ${GYM_SEARCH_LIMIT}`,
    );
  }

  /** Any status: a member always sees the own gym, including a pending or hidden one. */
  findById(id: string): Promise<GymRow | null> {
    return this.prisma.gym.findUnique({ where: { id }, select: GYM_COLUMNS });
  }

  /** A gym the user may join: active, or pending and created by the user. */
  findSelectableById(id: string, userId: string): Promise<GymRow | null> {
    return this.prisma.gym.findFirst({
      where: {
        id,
        OR: [
          { status: "active" },
          { status: "pending", createdByUserId: userId },
        ],
      },
      select: GYM_COLUMNS,
    });
  }
}
