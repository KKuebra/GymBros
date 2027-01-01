import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export type MediaPurpose = "profile_photo" | "training_post";

export interface MediaRow {
  readonly id: string;
  readonly ownerUserId: string;
  readonly purpose: MediaPurpose;
}

export interface NewMedia {
  readonly id: string;
  readonly purpose: MediaPurpose;
  readonly ownerUserId: string;
  readonly width: number;
  readonly height: number;
}

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(media: NewMedia): Promise<void> {
    await this.prisma.media.create({ data: media });
  }

  async find(id: string): Promise<MediaRow | null> {
    const row = await this.prisma.media.findUnique({
      where: { id },
      select: { id: true, ownerUserId: true, purpose: true },
    });
    return row === null ? null : { ...row, purpose: toPurpose(row.purpose) };
  }

  async delete(id: string): Promise<void> {
    await this.prisma.media.deleteMany({ where: { id } });
  }
}

/** The database CHECK allows exactly these purposes. */
function toPurpose(value: string): MediaPurpose {
  return value === "training_post" ? "training_post" : "profile_photo";
}
