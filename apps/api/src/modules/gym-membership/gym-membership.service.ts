import { Injectable } from "@nestjs/common";
import type {
  GymMembershipResponse,
  PutGymMembershipRequest,
} from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { GymListService } from "../gym-list/gym-list.service";
import { GymMembershipRepository } from "./gym-membership.repository";
import type { MembershipRow } from "./gym-membership.repository";

@Injectable()
export class GymMembershipService {
  constructor(
    private readonly repository: GymMembershipRepository,
    private readonly gyms: GymListService,
  ) {}

  async get(userId: string): Promise<GymMembershipResponse> {
    const row = await this.repository.find(userId);
    if (!row) return { membership: null };
    const gym = await this.gyms.findById(row.gymId);
    return { membership: gym ? { gym, hasWellpass: row.hasWellpass } : null };
  }

  /** Idempotent: sets the user's one gym and Wellpass flag. */
  async put(
    userId: string,
    request: PutGymMembershipRequest,
  ): Promise<GymMembershipResponse> {
    const gym = await this.gyms.findById(request.gymId);
    if (!gym) {
      throw new ValidationFailedError([
        { field: "gymId", code: "UNKNOWN_GYM" },
      ]);
    }
    await this.repository.upsert(userId, request);
    return { membership: { gym, hasWellpass: request.hasWellpass } };
  }

  async hasMembership(userId: string): Promise<boolean> {
    return (await this.repository.find(userId)) !== null;
  }

  /** Gym name per user, for cards; users without a gym are absent. */
  getGymNames(userIds: readonly string[]): Promise<Map<string, string>> {
    return this.repository.findGymNames(userIds);
  }

  /** `null` when the user has no gym yet (an incomplete viewer sees nobody). */
  getVisibilityInputs(userId: string): Promise<MembershipRow | null> {
    return this.repository.find(userId);
  }

  /**
   * Users who can see each other with the viewer (D3, two-sided): a Wellpass
   * viewer sees every member, others see their own gym plus Wellpass members.
   */
  listUserIdsInScope(viewer: MembershipRow): Promise<string[]> {
    return viewer.hasWellpass
      ? this.repository.listAllUserIds()
      : this.repository.listUserIdsInGymOrWellpass(viewer.gymId);
  }
}
