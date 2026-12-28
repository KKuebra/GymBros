export interface SignUpRequest {
  readonly email: string;
  readonly password: string;
  /** `YYYY-MM-DD`; the API checks 18+ and discards the value. */
  readonly birthDate: string;
  readonly acceptedTermsVersion: string;
}

export interface AcceptedResponse {
  readonly status: "accepted";
}

export interface VerifyEmailRequest {
  readonly email: string;
  readonly code: string;
}

export interface ResendCodeRequest {
  readonly email: string;
}

export interface SignInRequest {
  readonly email: string;
  readonly password: string;
}

export interface RefreshRequest {
  readonly refreshToken: string;
}

/** Timestamps are ISO 8601 UTC. */
export interface TokenPair {
  readonly accessToken: string;
  readonly accessTokenExpiresAt: string;
  readonly refreshToken: string;
  readonly refreshTokenExpiresAt: string;
}

export type OnboardingStep = "gym" | "levels" | "profile";

export interface MeResponse {
  readonly userId: string;
  readonly nextOnboardingStep: OnboardingStep | null;
  /** `true` when the stored terms version is not `CURRENT_TERMS_VERSION`. */
  readonly termsAcceptanceRequired: boolean;
}

/** Body of `PUT /v1/me/terms-acceptance`; only `CURRENT_TERMS_VERSION` is accepted. */
export interface AcceptTermsRequest {
  readonly version: string;
}
