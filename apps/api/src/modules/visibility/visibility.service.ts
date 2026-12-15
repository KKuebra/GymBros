import { Injectable } from "@nestjs/common";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { LevelFormService } from "../level-form/level-form.service";
import { ProfileService } from "../profile/profile.service";

/**
 * The one place that decides who may see whom (ADR 2026-12-11-visibility-module).
 * Prototype rule D39: same gym, plus Wellpass users and Wellpass gyms (see
 * visibility-scope), complete accounts only (gym or Wellpass + level ratings +
 * profile).
 */
@Injectable()
export class VisibilityService {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly levelForm: LevelFormService,
    private readonly profiles: ProfileService,
  ) {}

  /** Onboarding finished: gym or Wellpass, level ratings and profile all exist. */
  async isComplete(userId: string): Promise<boolean> {
    const steps = await Promise.all([
      this.memberships.hasMembership(userId),
      this.levelForm.hasAssessment(userId),
      this.profiles.hasProfile(userId),
    ]);
    return steps.every(Boolean);
  }

  /** Complete users the viewer may see; nobody for an incomplete viewer. */
  async listVisibleUserIds(viewerId: string): Promise<string[]> {
    if (!(await this.isComplete(viewerId))) return [];
    const inputs = await this.memberships.getPlacement(viewerId);
    if (!inputs) return [];
    const inScope = (await this.memberships.listUserIdsInScope(inputs)).filter(
      (id) => id !== viewerId,
    );
    const withProfile = await this.profiles.filterUserIdsWithProfile(inScope);
    return this.levelForm.filterUserIdsWithAssessment(withProfile);
  }

  /** Set-based; fine at the planned size (hundreds of users). */
  async canSeeProfile(viewerId: string, targetId: string): Promise<boolean> {
    return (await this.listVisibleUserIds(viewerId)).includes(targetId);
  }

  /** Own media, or media of a person the viewer may see. */
  async canSeeMediaOf(viewerId: string, ownerId: string): Promise<boolean> {
    return viewerId === ownerId || this.canSeeProfile(viewerId, ownerId);
  }
}
