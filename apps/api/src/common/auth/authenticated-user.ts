/** The caller of an authenticated request, set by the AccessTokenGuard. */
export interface AuthenticatedUser {
  readonly userId: string;
  /** Refresh-token family of the sign-in; the `sid` claim. */
  readonly sessionId: string;
}
