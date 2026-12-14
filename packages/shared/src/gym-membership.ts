// Gym membership contract: chosen gym and Wellpass checkbox.
// Source: docs/features/gym-membership/design.md "API contract".

import type { Gym } from "./gym-list.js";

/** The member's gym and Wellpass flag (gym-membership design "API contract"). */
export interface GymMembership {
  gym: Gym;
  hasWellpass: boolean;
}

/** `GET`/`PUT /v1/me/gym-membership` body; `null` before the first choice (gym-membership design "API contract"). */
export interface GymMembershipResponse {
  membership: GymMembership | null;
}

/** `PUT /v1/me/gym-membership` body (gym-membership design "API contract"). */
export interface PutGymMembershipRequest {
  gymId: string;
  hasWellpass: boolean;
}
