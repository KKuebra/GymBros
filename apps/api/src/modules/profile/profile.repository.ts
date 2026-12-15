import { Injectable } from "@nestjs/common";
import type { UpdateProfileRequest } from "@gymbro/shared";
import { PrismaService } from "../../database/prisma.service";
import type { ProfileDetailsRow } from "./domain/profile-details";

export interface ProfileRow extends ProfileDetailsRow {
  readonly userId: string;
  readonly displayName: string;
  readonly photoMediaId: string | null;
}

export interface NewProfile {
  readonly userId: string;
  readonly displayName: string;
  readonly photoMediaId: string | null;
}

const PROFILE_SELECT = {
  userId: true,
  displayName: true,
  photoMediaId: true,
  strengthText: true,
  seekingText: true,
  seekingFocus: { select: { sportId: true, disciplineId: true } },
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

  async create(profile: NewProfile): Promise<void> {
    await this.prisma.profile.create({ data: profile });
  }

  /** Applies the sent fields; a sent focus list replaces the stored one. */
  async update(userId: string, patch: UpdateProfileRequest): Promise<void> {
    const { seekingFocus, ...columns } = patch;
    await this.prisma.$transaction([
      this.prisma.profile.update({ where: { userId }, data: columns }),
      ...(seekingFocus === undefined
        ? []
        : [
            this.prisma.profileSeekingFocus.deleteMany({ where: { userId } }),
            this.prisma.profileSeekingFocus.createMany({
              data: seekingFocus.map((focus) => ({
                userId,
                sportId: focus.sportId,
                disciplineId: focus.disciplineId ?? "",
              })),
            }),
          ]),
    ]);
  }

  async updatePhoto(userId: string, photoMediaId: string): Promise<void> {
    await this.prisma.profile.update({
      where: { userId },
      data: { photoMediaId },
    });
  }
}
