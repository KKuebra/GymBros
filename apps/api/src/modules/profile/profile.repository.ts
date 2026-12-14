import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface ProfileRow {
  readonly userId: string;
  readonly displayName: string;
  readonly photoMediaId: string | null;
}

const PROFILE_SELECT = {
  userId: true,
  displayName: true,
  photoMediaId: true,
} as const;

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  find(userId: string): Promise<ProfileRow | null> {
    return this.prisma.profile.findUnique({
      where: { userId },
      select: PROFILE_SELECT,
    });
  }

  findMany(userIds: readonly string[]): Promise<ProfileRow[]> {
    return this.prisma.profile.findMany({
      where: { userId: { in: [...userIds] } },
      select: PROFILE_SELECT,
    });
  }

  async create(profile: ProfileRow): Promise<void> {
    await this.prisma.profile.create({ data: profile });
  }

  async updateDisplayName(userId: string, displayName: string): Promise<void> {
    await this.prisma.profile.update({
      where: { userId },
      data: { displayName },
    });
  }

  async updatePhoto(userId: string, photoMediaId: string): Promise<void> {
    await this.prisma.profile.update({
      where: { userId },
      data: { photoMediaId },
    });
  }
}
