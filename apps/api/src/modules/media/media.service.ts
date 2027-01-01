import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { NotFoundError } from "../../common/problem/domain-error";
import type { MediaVariant } from "./domain/photo";
import { MediaRepository } from "./media.repository";
import type { MediaPurpose, MediaRow } from "./media.repository";
import { MediaStorage } from "./media-storage";
import { PhotoProcessor } from "./photo-processor";

/** Stores and serves re-encoded photos. Access rules live in the caller. */
@Injectable()
export class MediaService {
  constructor(
    private readonly repository: MediaRepository,
    private readonly storage: MediaStorage,
    private readonly processor: PhotoProcessor,
  ) {}

  storeProfilePhoto(ownerId: string, upload: Buffer): Promise<string> {
    return this.storePhoto(ownerId, upload, "profile_photo");
  }

  storePostPhoto(ownerId: string, upload: Buffer): Promise<string> {
    return this.storePhoto(ownerId, upload, "training_post");
  }

  /** Validates and re-encodes `upload`, stores both variants, returns the media id. */
  private async storePhoto(
    ownerId: string,
    upload: Buffer,
    purpose: MediaPurpose,
  ): Promise<string> {
    const processed = await this.processor.process(upload);
    const id = randomUUID();
    await this.storage.write(ownerId, id, {
      full: processed.full,
      thumb: processed.thumb,
    });
    await this.repository.create({
      id,
      purpose,
      ownerUserId: ownerId,
      width: processed.width,
      height: processed.height,
    });
    return id;
  }

  async read(
    media: Pick<MediaRow, "id" | "ownerUserId">,
    variant: MediaVariant,
  ): Promise<Buffer> {
    return this.storage.read(media.ownerUserId, media.id, variant).catch(() => {
      throw new NotFoundError();
    });
  }

  find(mediaId: string): Promise<MediaRow | null> {
    return this.repository.find(mediaId);
  }

  async remove(mediaId: string): Promise<void> {
    const media = await this.repository.find(mediaId);
    if (!media) return;
    await this.repository.delete(mediaId);
    await this.storage.remove(media.ownerUserId, mediaId);
  }

  /** Removes all files of a deleted user; the rows are already gone by cascade. */
  removeAllOfUser(ownerId: string): Promise<void> {
    return this.storage.removeOwner(ownerId);
  }
}
