import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface MediaRow {
  readonly id: string;
  readonly ownerUserId: string;
}

export interface NewMedia {
  readonly id: string;
  readonly ownerUserId: string;
  readonly width: number;
  readonly height: number;
}

const PROFILE_PHOTO_PURPOSE = "profile_photo";

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(media: NewMedia): Promise<void> {
    await this.prisma.media.create({
      data: { ...media, purpose: PROFILE_PHOTO_PURPOSE },
    });
  }

  find(id: string): Promise<MediaRow | null> {
    return this.prisma.media.findUnique({
      where: { id },
      select: { id: true, ownerUserId: true },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.media.deleteMany({ where: { id } });
  }
}
