/** What cards and profiles show instead of a gym name for a Wellpass user. */
export const WELLPASS_LABEL = "Wellpass";

/** What the visibility rule needs to know about one member (D39). */
export interface MemberPlacement {
  /** `null` for Wellpass users, who do not choose a gym. */
  readonly gymId: string | null;
  readonly hasWellpass: boolean;
  /** Whether the member's gym is part of Wellpass; `false` without a gym. */
  readonly gymIsWellpass: boolean;
}

/** Which groups of members a viewer can see; each flag adds one group. */
export interface VisibilityScope {
  /** Non-Wellpass members of this gym (same-gym rule). */
  readonly gymId: string | null;
  /** Users who have Wellpass. */
  readonly wellpassUsers: boolean;
  /** Members of every Wellpass gym. */
  readonly wellpassGymMembers: boolean;
}

/**
 * D39, symmetric by construction:
 * - a Wellpass user sees Wellpass users and members of Wellpass gyms,
 * - a member of a Wellpass gym sees their own gym and Wellpass users,
 * - a member of any other gym sees their own gym only.
 */
export function visibilityScopeOf(viewer: MemberPlacement): VisibilityScope {
  return {
    gymId: viewer.gymId,
    wellpassUsers: viewer.hasWellpass || viewer.gymIsWellpass,
    wellpassGymMembers: viewer.hasWellpass,
  };
}
