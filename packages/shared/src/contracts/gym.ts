export interface Gym {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
}

export interface GymListResponse {
  readonly items: readonly Gym[];
}

export interface GymMembership {
  readonly gym: Gym;
  readonly hasWellpass: boolean;
}

export interface GymMembershipResponse {
  readonly membership: GymMembership | null;
}

export interface PutGymMembershipRequest {
  readonly gymId: string;
  readonly hasWellpass: boolean;
}
