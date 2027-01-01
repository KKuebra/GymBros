import type { CountryCode } from "../constants/gym-catalog.js";

/** `pending` = created by the user, waiting for approval; only its creator sees it. */
export type GymStatus = "active" | "pending";

export interface Gym {
  readonly id: string;
  readonly name: string;
  /** `null` for catalog gyms without a known city. */
  readonly city: string | null;
  readonly countryCode: CountryCode;
  /** Part of Wellpass (D39); only German gyms. */
  readonly isWellpass: boolean;
  readonly status: GymStatus;
  /**
   * @deprecated Equals `city ?? ""`. Kept only for the TestFlight build in use;
   * removed by GB-052. New app code reads `city`.
   */
  readonly locationLabel: string;
}

export interface GymListResponse {
  readonly items: readonly Gym[];
}

export interface GymSearchRequest {
  /** 3 to 60 characters after trimming; only the first 5 words count. */
  readonly query: string;
}

export interface GymSearchResponse {
  /** At most `GYM_SEARCH_LIMIT`: active gyms and the caller's own pending ones. */
  readonly items: readonly Gym[];
}

export interface CreateGymRequest {
  readonly name: string;
  readonly city: string;
  readonly countryCode: CountryCode;
}

/** `201` for a new pending gym, `200` when the caller already has the same one pending. */
export interface CreateGymResponse {
  readonly gym: Gym;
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
