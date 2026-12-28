import { Injectable } from "@nestjs/common";
import type { MeResponse, OnboardingStep } from "@gymbro/shared";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { LevelFormService } from "../level-form/level-form.service";
import { ProfileService } from "../profile/profile.service";

/** Onboarding part of `GET /v1/me`; the terms flag comes from `TermsService`. */
export type OnboardingState = Omit<MeResponse, "termsAcceptanceRequired">;

/** Where the caller is in onboarding (gym -> levels -> profile), computed from the real data. */
@Injectable()
export class OnboardingService {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly levelForm: LevelFormService,
    private readonly profiles: ProfileService,
  ) {}

  async getMe(userId: string): Promise<OnboardingState> {
    return { userId, nextOnboardingStep: await this.nextStep(userId) };
  }

  private async nextStep(userId: string): Promise<OnboardingStep | null> {
    if (!(await this.memberships.hasMembership(userId))) return "gym";
    if (!(await this.levelForm.hasAssessment(userId))) return "levels";
    if (!(await this.profiles.hasProfile(userId))) return "profile";
    return null;
  }
}
