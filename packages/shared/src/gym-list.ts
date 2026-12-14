// Gym list contract: the hand-maintained list of gyms.
// Source: docs/features/gym-list/design.md "API contract".

/** One gym of the list (gym-list design "API contract"). */
export interface Gym {
  id: string;
  name: string;
  locationLabel: string;
}

/** `GET /v1/gyms` body (gym-list design "API contract"). */
export interface GymListResponse {
  items: Gym[];
}
