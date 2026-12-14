export interface Gym {
  readonly id: string;
  readonly name: string;
  readonly locationLabel: string;
  /** Part of Wellpass (D39). */
  readonly isWellpass: boolean;
}

export interface GymListResponse {
  readonly items: readonly Gym[];
}

export interface GymMembership {
  /** `null` for a Wellpass user, who does not choose a gym (D39). */
  readonly gym: Gym | null;
  readonly hasWellpass: boolean;
}

export interface GymMembershipResponse {
  readonly membership: GymMembership | null;
}

export interface PutGymMembershipRequest {
  /** Required when `hasWellpass` is false; must be omitted when true. */
  readonly gymId?: string;
  readonly hasWellpass: boolean;
}
