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

/** A Wellpass user sends no gym (D39). */
export function putMembership(
  body: PutGymMembershipRequest,
): Promise<GymMembershipResponse> {
  return apiRequest("/me/gym-membership", { method: "PUT", body });
}
