import { Injectable } from "@nestjs/common";
import type {
  Gym,
  GymMembershipResponse,
  PutGymMembershipRequest,
} from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { toCountryCode } from "../gym-list/domain/gym-mapper";
import { GymListService } from "../gym-list/gym-list.service";
import { GymMembershipRepository } from "./gym-membership.repository";
import { timeZoneOf } from "./domain/time-zone";
import { visibilityScopeOf } from "./domain/visibility-scope";
import type { MemberPlacement } from "./domain/visibility-scope";

@Injectable()
export class GymMembershipService {
  constructor(
    private readonly repository: GymMembershipRepository,
    private readonly gyms: GymListService,
  ) {}

  async get(userId: string): Promise<GymMembershipResponse> {
    const row = await this.repository.find(userId);
    if (!row) return { membership: null };
    const gym = row.gymId ? await this.gyms.findById(row.gymId) : undefined;
    return { membership: { gym: gym ?? null, hasWellpass: row.hasWellpass } };
  }

  /**
   * Idempotent. A Wellpass user has no gym (D39); everyone else has exactly
   * one: an active gym or a pending gym the user created.
   */
  async put(
    userId: string,
    request: PutGymMembershipRequest,
  ): Promise<GymMembershipResponse> {
    const gym = await this.resolveGym(userId, request);
    await this.repository.upsert(userId, {
      gymId: gym?.id ?? null,
      hasWellpass: request.hasWellpass,
    });
    return { membership: { gym, hasWellpass: request.hasWellpass } };
  }

  private async resolveGym(
    userId: string,
    request: PutGymMembershipRequest,
  ): Promise<Gym | null> {
    if (request.hasWellpass) {
      if (request.gymId === undefined) return null;
      throw new ValidationFailedError([
        { field: "gymId", code: "NOT_ALLOWED_WITH_WELLPASS" },
      ]);
    }
    const gym =
      request.gymId === undefined
        ? undefined
        : await this.gyms.findSelectableById(request.gymId, userId);
    if (gym) return gym;
    throw new ValidationFailedError([
      { field: "gymId", code: request.gymId ? "UNKNOWN_GYM" : "REQUIRED" },
    ]);
  }

  async hasMembership(userId: string): Promise<boolean> {
    return (await this.repository.find(userId)) !== null;
  }

  /** IANA time zone the user's days follow: that of the gym's country, Germany without a gym. */
  async getTimeZone(userId: string): Promise<string> {
    const country = await this.repository.findCountryCode(userId);
    return timeZoneOf(country === null ? null : toCountryCode(country));
  }

  /** Gym name per user, "Wellpass" for Wellpass users, for cards. */
  getGymLabels(userIds: readonly string[]): Promise<Map<string, string>> {
    return this.repository.findGymLabels(userIds);
  }

  /** `null` when the user has not chosen yet (an incomplete viewer sees nobody). */
  getPlacement(userId: string): Promise<MemberPlacement | null> {
    return this.repository.findPlacement(userId);
  }

  /** Users the viewer shares a scope with (D39); may include the viewer. */
  listUserIdsInScope(viewer: MemberPlacement): Promise<string[]> {
    return this.repository.listUserIdsInScope(visibilityScopeOf(viewer));
  }
}
