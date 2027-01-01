import { Injectable } from "@nestjs/common";
import type { Photo, ProfileDetails, SportLevel } from "@gymbro/shared";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { LevelFormService } from "../level-form/level-form.service";
import { toPhoto } from "../media/domain/photo";
import { toProfileDetails } from "./domain/profile-details";
import { ProfileRepository } from "./profile.repository";

/** What other people see of a person (never age or email); `gymName` is "Wellpass" for Wellpass users. */
export interface PublicCard extends ProfileDetails {
  readonly userId: string;
  readonly displayName: string;
  readonly photo: Photo | null;
  readonly gymName: string;
  readonly ratings: readonly SportLevel[];
}

/** Builds the public cards used by the deck and the match screens. */
@Injectable()
export class PublicCardService {
  constructor(
    private readonly repository: ProfileRepository,
    private readonly memberships: GymMembershipService,
    private readonly levelForm: LevelFormService,
  ) {}

  /** Cards for users with a profile; others are absent from the map. */
  async getPublicCards(
    userIds: readonly string[],
  ): Promise<Map<string, PublicCard>> {
    const [rows, gymLabels, ratings] = await Promise.all([
      this.repository.findMany(userIds),
      this.memberships.getGymLabels(userIds),
      this.levelForm.getSportLevelsFor(userIds),
    ]);
    return new Map(
      rows.map((row) => [
        row.userId,
        {
          userId: row.userId,
          displayName: row.displayName,
          photo: row.photoMediaId ? toPhoto(row.photoMediaId) : null,
          gymName: gymLabels.get(row.userId) ?? "",
          ratings: ratings.get(row.userId) ?? [],
          ...toProfileDetails(row),
        },
      ]),
    );
  }
}
