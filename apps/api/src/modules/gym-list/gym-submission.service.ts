import { Injectable } from "@nestjs/common";
import { GYM_ERROR_CODES, MAX_PENDING_GYMS_PER_USER } from "@gymbro/shared";
import type { CreateGymRequest, Gym } from "@gymbro/shared";
import { ConflictError } from "../../common/problem/domain-error";
import { toGym } from "./domain/gym-mapper";
import { GymSubmissionRepository } from "./gym-submission.repository";

export interface SubmittedGym {
  readonly gym: Gym;
  /** `false` when the caller already had the same gym pending. */
  readonly created: boolean;
}

/** Gyms created by members; they stay pending until approved. */
@Injectable()
export class GymSubmissionService {
  constructor(private readonly repository: GymSubmissionRepository) {}

  /** Safe to repeat: a duplicate returns the pending gym, even at the limit. */
  submit(userId: string, request: CreateGymRequest): Promise<SubmittedGym> {
    return this.repository.withCreatorLock(userId, async (pendingGyms) => {
      const duplicate = await pendingGyms.findDuplicate(request);
      if (duplicate) return { gym: toGym(duplicate), created: false };
      if ((await pendingGyms.count()) >= MAX_PENDING_GYMS_PER_USER) {
        throw new ConflictError(
          GYM_ERROR_CODES.PENDING_GYM_LIMIT,
          "Too many gyms are waiting for approval.",
        );
      }
      return { gym: toGym(await pendingGyms.insert(request)), created: true };
    });
  }
}
