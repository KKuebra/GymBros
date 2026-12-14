import type {
  GymListResponse,
  GymMembershipResponse,
  PutGymMembershipRequest,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type { Gym, GymMembership, GymMembershipResponse } from "@gymbro/shared";

export function fetchGyms(): Promise<GymListResponse> {
  return apiRequest("/gyms");
}

export function fetchMembership(): Promise<GymMembershipResponse> {
  return apiRequest("/me/gym-membership");
}

export function putMembership(
  gymId: string,
  hasWellpass: boolean,
): Promise<GymMembershipResponse> {
  const body: PutGymMembershipRequest = { gymId, hasWellpass };
  return apiRequest("/me/gym-membership", { method: "PUT", body });
}
