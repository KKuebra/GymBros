import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EnvironmentVariables } from "../../config/environment";
import type { MediaVariant } from "./domain/photo";

/** Files on disk: `<MEDIA_ROOT>/<ownerId>/<mediaId>.<variant>.jpg`. */
@Injectable()
export class MediaStorage {
  private readonly root: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.root = resolve(config.get("MEDIA_ROOT", { infer: true }));
  }

  async write(
    ownerId: string,
    mediaId: string,
    files: Record<MediaVariant, Buffer>,
  ): Promise<void> {
    await mkdir(join(this.root, ownerId), { recursive: true });
    await writeFile(this.pathOf(ownerId, mediaId, "full"), files.full);
    await writeFile(this.pathOf(ownerId, mediaId, "thumb"), files.thumb);
  }

  read(
    ownerId: string,
    mediaId: string,
    variant: MediaVariant,
  ): Promise<Buffer> {
    return readFile(this.pathOf(ownerId, mediaId, variant));
  }

  async remove(ownerId: string, mediaId: string): Promise<void> {
    await rm(this.pathOf(ownerId, mediaId, "full"), { force: true });
    await rm(this.pathOf(ownerId, mediaId, "thumb"), { force: true });
  }

  /** Removes the owner's folder with every file; a missing folder is fine. */
  async removeOwner(ownerId: string): Promise<void> {
    await rm(join(this.root, ownerId), { recursive: true, force: true });
  }

  private pathOf(
    ownerId: string,
    mediaId: string,
    variant: MediaVariant,
  ): string {
    return join(this.root, ownerId, `${mediaId}.${variant}.jpg`);
  }
}
