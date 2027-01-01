import { Injectable } from "@nestjs/common";
import { GymMembershipService } from "../gym-membership/gym-membership.service";
import { ExclusionsService } from "../safety/exclusions.service";
import { CompleteAccountsService } from "./complete-accounts.service";

/**
 * The one place that decides who may see whom (ADR 2026-12-11-visibility-module).
 * Prototype rule D39: same gym, plus Wellpass users and Wellpass gyms (see
 * visibility-scope), complete accounts only (gym or Wellpass + level ratings +
 * profile). Blocked and hidden people are left out.
 */
@Injectable()
export class VisibilityService {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly accounts: CompleteAccountsService,
    private readonly exclusions: ExclusionsService,
  ) {}

  /** Onboarding finished: gym or Wellpass, level ratings and profile all exist. */
  isComplete(userId: string): Promise<boolean> {
    return this.accounts.isComplete(userId);
  }

  /** Complete users the viewer may see; nobody for an incomplete viewer. */
  async listVisibleUserIds(viewerId: string): Promise<string[]> {
    if (!(await this.isComplete(viewerId))) return [];
    const inputs = await this.memberships.getPlacement(viewerId);
    if (!inputs) return [];
    const [inScope, excluded] = await Promise.all([
      this.memberships.listUserIdsInScope(inputs),
      this.exclusions.forViewer(viewerId),
    ]);
    return this.accounts.filterComplete(
      inScope.filter((id) => id !== viewerId && !excluded.userIds.has(id)),
    );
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
