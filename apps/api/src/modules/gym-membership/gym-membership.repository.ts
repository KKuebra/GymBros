import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface MembershipRow {
  readonly gymId: string;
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

  async upsert(userId: string, membership: MembershipRow): Promise<void> {
    await this.prisma.gymMembership.upsert({
      where: { userId },
      create: { userId, ...membership },
      update: membership,
    });
  }

  /** Everyone who trains at the gym or has Wellpass (visible in all gyms). */
  async listUserIdsInGymOrWellpass(gymId: string): Promise<string[]> {
    const rows = await this.prisma.gymMembership.findMany({
      where: { OR: [{ gymId }, { hasWellpass: true }] },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }

  async findGymNames(userIds: readonly string[]): Promise<Map<string, string>> {
    const rows = await this.prisma.gymMembership.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, gym: { select: { name: true } } },
    });
    return new Map(rows.map((row) => [row.userId, row.gym.name]));
  }

  async listAllUserIds(): Promise<string[]> {
    const rows = await this.prisma.gymMembership.findMany({
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }
}
