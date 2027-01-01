import { Injectable } from "@nestjs/common";
import type { ProfileResponse, UpdateProfileRequest } from "@gymbro/shared";
import {
  ConflictError,
  NotFoundError,
  ValidationFailedError,
} from "../../common/problem/domain-error";
import { toPhoto } from "../media/domain/photo";
import { MediaService } from "../media/media.service";
import {
  findSeekingFocusErrors,
  toProfileDetails,
} from "./domain/profile-details";
import { ProfileRepository } from "./profile.repository";
import type { ProfileRow } from "./profile.repository";

function toResponse(row: ProfileRow | null): ProfileResponse {
  if (!row) return { profile: null };
  return {
    profile: {
      displayName: row.displayName,
      photo: row.photoMediaId ? toPhoto(row.photoMediaId) : null,
      ...toProfileDetails(row),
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

  /** Changes the sent fields only; the focus list is checked against the questionnaire catalogue. */
  async update(
    userId: string,
    request: UpdateProfileRequest,
  ): Promise<ProfileResponse> {
    await this.requireProfile(userId);
    const errors = findSeekingFocusErrors(request.seekingFocus ?? []);
    if (errors.length > 0) throw new ValidationFailedError(errors);
    await this.repository.update(userId, request);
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

  /** Display name per user; users without a profile are absent from the map. */
  async getDisplayNames(
    userIds: readonly string[],
  ): Promise<Map<string, string>> {
    const rows = await this.repository.findMany(userIds);
    return new Map(rows.map((row) => [row.userId, row.displayName]));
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
