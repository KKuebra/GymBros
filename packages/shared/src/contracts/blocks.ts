/** A person the signed-in user blocked. */
export interface BlockedPerson {
  readonly userId: string;
  /** Empty when the person has no profile. */
  readonly displayName: string;
  readonly blockedAt: string;
}

export interface BlockListResponse {
  /** Newest block first. */
  readonly items: readonly BlockedPerson[];
  readonly nextCursor: string | null;
}
