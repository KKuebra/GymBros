// Account and auth contract: sign-up, verification, sessions, password, deletion, `GET /v1/me`.
// Source: docs/features/account/design.md "API contract" and "Rules behind the contract".

/** Terms version the app must send at sign-up until B-15 ships the texts (D16, spec GB-003 A3). */
export const CURRENT_TERMS_VERSION = "2026-12-draft";

/** Minimum age in full years at sign-up (account design "Rules", D20). */
export const MIN_AGE_YEARS = 18;

/** Minimum password length in characters (account design "Rules", architecture §4). */
export const PASSWORD_MIN_LENGTH = 8;

/** Maximum password length in characters (account design "Rules", architecture §4). */
export const PASSWORD_MAX_LENGTH = 128;

/** Maximum email length in characters (account design "Rules"). */
export const EMAIL_MAX_LENGTH = 254;

/** Number of digits of a verification or reset code (account design "Rules", "Codes"). */
export const VERIFICATION_CODE_LENGTH = 6;

/** Onboarding steps in the order the app walks them (account design "API contract", `GET /v1/me`). */
export const ONBOARDING_STEPS = ["gym", "levels", "profile"] as const;

/** One of `ONBOARDING_STEPS` (account design "API contract"). */
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** `POST /v1/accounts` body; `birthDate` is `YYYY-MM-DD` (account design "API contract"). */
export interface SignUpRequest {
  email: string;
  password: string;
  birthDate: string;
  acceptedTermsVersion: string;
}

/** `202` body of the enumeration-safe endpoints (account design "API contract"). */
export interface AcceptedResponse {
  status: "accepted";
}

/** `POST /v1/accounts/email-verification` body (account design "API contract"). */
export interface VerifyEmailRequest {
  email: string;
  code: string;
}

/** `POST /v1/accounts/email-verification/code` body (account design "API contract"). */
export interface ResendCodeRequest {
  email: string;
}

/** `POST /v1/auth/sessions` body (account design "API contract"). */
export interface SignInRequest {
  email: string;
  password: string;
}

/** `POST /v1/auth/sessions/refresh` body (account design "API contract"). */
export interface RefreshRequest {
  refreshToken: string;
}

/** Tokens returned by sign-in, verification and refresh; `…ExpiresAt` are ISO 8601 UTC (account design "API contract"). */
export interface TokenPair {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

/** `POST /v1/auth/password-resets` body (account design "API contract"). */
export interface PasswordResetRequest {
  email: string;
}

/** `POST /v1/auth/password-resets/confirmation` body (account design "API contract"). */
export interface PasswordResetConfirmation {
  email: string;
  code: string;
  newPassword: string;
}

/** `PUT /v1/me/password` body (account design "API contract"). */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** `POST /v1/me/deletion` body (account design "API contract"). */
export interface DeleteAccountRequest {
  password: string;
}

/** `GET /v1/me` body; `null` step means onboarding is done (account design "API contract"). */
export interface MeResponse {
  userId: string;
  nextOnboardingStep: OnboardingStep | null;
}
