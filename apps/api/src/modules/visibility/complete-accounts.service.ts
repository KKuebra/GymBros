import { Injectable } from "@nestjs/common";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { LevelFormService } from "../level-form/level-form.service";
import { ProfileService } from "../profile/profile.service";

/** Who finished onboarding: gym or Wellpass, level ratings and profile all exist. */
@Injectable()
export class CompleteAccountsService {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly levelForm: LevelFormService,
    private readonly profiles: ProfileService,
  ) {}

  async isComplete(userId: string): Promise<boolean> {
    const steps = await Promise.all([
      this.memberships.hasMembership(userId),
      this.levelForm.hasAssessment(userId),
      this.profiles.hasProfile(userId),
    ]);
    return steps.every(Boolean);
  }

  /** The complete ones among people who already have a gym or Wellpass. */
  async filterComplete(memberIds: readonly string[]): Promise<string[]> {
    const withProfile = await this.profiles.filterUserIdsWithProfile(memberIds);
    return this.levelForm.filterUserIdsWithAssessment(withProfile);
  }
}
