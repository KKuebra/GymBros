import { Injectable } from "@nestjs/common";
import type { CreateGymRequest } from "@gymbro/shared";
import type { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import { GYM_COLUMNS, SELECT_GYM } from "./gym-list.repository";
import type { GymRow } from "./gym-list.repository";
import { withoutQueryData } from "./without-query-data";

/** The pending gyms of one creator, inside the creator's lock. */
export interface PendingGymStore {
  /** Same name and city (case-insensitive) in the same country. */
  findDuplicate(gym: CreateGymRequest): Promise<GymRow | undefined>;
  count(): Promise<number>;
  insert(gym: CreateGymRequest): Promise<GymRow>;
}

function pendingGymStore(
  tx: Prisma.TransactionClient,
  userId: string,
): PendingGymStore {
  return {
    async findDuplicate({ name, city, countryCode }) {
      // Same expressions as the unique index gyms_pending_dedupe_key.
      const rows = await tx.$queryRaw<GymRow[]>`
        ${SELECT_GYM}
        WHERE status = 'pending' AND created_by_user_id = ${userId}::uuid
          AND lower(name) = lower(${name}::text)
          AND lower(city) = lower(${city}::text)
          AND country_code = ${countryCode}`;
      return rows[0];
    },
    count: () =>
      tx.gym.count({ where: { status: "pending", createdByUserId: userId } }),
    insert: ({ name, city, countryCode }) =>
      tx.gym.create({
        data: {
          name,
          city,
          countryCode,
          status: "pending",
          source: "user",
          createdByUserId: userId,
        },
        select: GYM_COLUMNS,
      }),
  };
}

@Injectable()
export class GymSubmissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Runs `work` in one transaction while holding a lock on the creator, so parallel
   * requests of one user can neither create a gym twice nor pass the pending limit.
   */
  withCreatorLock<T>(
    userId: string,
    work: (pendingGyms: PendingGymStore) => Promise<T>,
  ): Promise<T> {
    return withoutQueryData(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
        return work(pendingGymStore(tx, userId));
      }),
    );
  }
}
