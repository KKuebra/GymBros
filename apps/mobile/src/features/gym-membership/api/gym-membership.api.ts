import { apiRequest } from "@/shared/api";

export type Gym = {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
};

export type GymMembership = {
  readonly gym: Gym;
  readonly hasWellpass: boolean;
};
export type GymMembershipResponse = {
  readonly membership: GymMembership | null;
};

export function fetchGyms(): Promise<{ readonly items: readonly Gym[] }> {
  return apiRequest("/gyms");
}

export function fetchMembership(): Promise<GymMembershipResponse> {
  return apiRequest("/me/gym-membership");
}

export function putMembership(
  gymId: string,
  hasWellpass: boolean,
): Promise<GymMembershipResponse> {
  return apiRequest("/me/gym-membership", {
    method: "PUT",
    body: { gymId, hasWellpass },
  });
}
