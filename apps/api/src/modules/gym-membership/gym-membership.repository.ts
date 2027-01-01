import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import { WELLPASS_LABEL } from "./domain/visibility-scope";
import type {
  MemberPlacement,
  VisibilityScope,
} from "./domain/visibility-scope";

/** What is stored per user: a gym, or Wellpass (never both, see the CHECK). */
export interface MembershipRow {
  readonly gymId: string | null;
  readonly hasWellpass: boolean;
}

@Injectable()
export class GymMembershipRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(userId: string): Promise<MembershipRow | null> {
    return this.prisma.gymMembership.findUnique({
      where: { userId },
      select: { gymId: true, hasWellpass: true },
    });
  }

  async findPlacement(userId: string): Promise<MemberPlacement | null> {
    const row = await this.prisma.gymMembership.findUnique({
      where: { userId },
      select: {
        gymId: true,
        hasWellpass: true,
        gym: { select: { isWellpass: true } },
      },
    });
    if (!row) return null;
    return {
      gymId: row.gymId,
      hasWellpass: row.hasWellpass,
      gymIsWellpass: row.gym?.isWellpass ?? false,
    };
  }

  /** Country of the user's gym (DB string, unchecked); `null` without a gym. */
  async findCountryCode(userId: string): Promise<string | null> {
    const row = await this.prisma.gymMembership.findUnique({
      where: { userId },
      select: { gym: { select: { countryCode: true } } },
    });
    return row?.gym?.countryCode ?? null;
  }

  async upsert(userId: string, membership: MembershipRow): Promise<void> {
    await this.prisma.gymMembership.upsert({
      where: { userId },
      create: { userId, ...membership },
      update: membership,
    });
  }

  /** Union of the groups the scope allows (may include the viewer). */
  async listUserIdsInScope(scope: VisibilityScope): Promise<string[]> {
    const groups: Prisma.GymMembershipWhereInput[] = [];
    if (scope.gymId !== null) groups.push({ gymId: scope.gymId });
    if (scope.wellpassUsers) groups.push({ hasWellpass: true });
    if (scope.wellpassGymMembers) groups.push({ gym: { isWellpass: true } });
    if (groups.length === 0) return [];
    const rows = await this.prisma.gymMembership.findMany({
      where: { OR: groups },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }

  /** Display label per user: gym name, or "Wellpass" for Wellpass users. */
  async findGymLabels(
    userIds: readonly string[],
  ): Promise<Map<string, string>> {
    const rows = await this.prisma.gymMembership.findMany({
      where: { userId: { in: [...userIds] } },
      select: {
        userId: true,
        hasWellpass: true,
        gym: { select: { name: true } },
      },
    });
    return new Map(
      rows.map((row) => [
        row.userId,
        row.hasWellpass ? WELLPASS_LABEL : (row.gym?.name ?? ""),
      ]),
    );
  }
}
