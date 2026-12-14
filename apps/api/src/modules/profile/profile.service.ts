import { Injectable } from "@nestjs/common";
import type { ProfileResponse } from "@gymbro/shared";
import {
  ConflictError,
  NotFoundError,
} from "../../common/problem/domain-error";
import { toPhoto } from "../media/domain/photo";
import { MediaService } from "../media/media.service";
import { ProfileRepository } from "./profile.repository";
import type { ProfileRow } from "./profile.repository";

function toResponse(row: ProfileRow | null): ProfileResponse {
  if (!row) return { profile: null };
  return {
    profile: {
      displayName: row.displayName,
      photo: row.photoMediaId ? toPhoto(row.photoMediaId) : null,
    },
  };
}

@Injectable()
export class ProfileService {
  constructor(
    private readonly repository: ProfileRepository,
    private readonly media: MediaService,
  ) {}

  async get(userId: string): Promise<ProfileResponse> {
    return toResponse(await this.repository.find(userId));
  }

  /** Creates the profile; the photo is optional in the prototype. */
  async create(
    userId: string,
    displayName: string,
    photo?: Buffer,
  ): Promise<ProfileResponse> {
    if (await this.repository.find(userId)) {
      throw new ConflictError("PROFILE_EXISTS", "The profile already exists.");
    }
    const photoMediaId = photo
      ? await this.media.storeProfilePhoto(userId, photo)
      : null;
    await this.repository.create({ userId, displayName, photoMediaId });
    return this.get(userId);
  }

  async updateDisplayName(
    userId: string,
    displayName: string,
  ): Promise<ProfileResponse> {
    await this.requireProfile(userId);
    await this.repository.updateDisplayName(userId, displayName);
    return this.get(userId);
  }

  async replacePhoto(userId: string, photo: Buffer): Promise<ProfileResponse> {
    const current = await this.requireProfile(userId);
    const newMediaId = await this.media.storeProfilePhoto(userId, photo);
    await this.repository.updatePhoto(userId, newMediaId);
    if (current.photoMediaId) await this.media.remove(current.photoMediaId);
    return this.get(userId);
  }

  async hasProfile(userId: string): Promise<boolean> {
    return (await this.repository.find(userId)) !== null;
  }

  async filterUserIdsWithProfile(
    userIds: readonly string[],
  ): Promise<string[]> {
    const rows = await this.repository.findMany(userIds);
    const withProfile = new Set(rows.map((row) => row.userId));
    return userIds.filter((id) => withProfile.has(id));
  }

  private async requireProfile(userId: string): Promise<ProfileRow> {
    const row = await this.repository.find(userId);
    if (!row)
      throw new NotFoundError(
        "PROFILE_NOT_FOUND",
        "Create your profile first.",
      );
    return row;
  }
}
