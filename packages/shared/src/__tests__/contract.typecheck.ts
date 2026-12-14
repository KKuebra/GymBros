// Compile-time contract tests (spec GB-003 AC-3, AC-4, AC-5).
// Checked by `tsc --noEmit` in `typecheck` and `lint`; excluded from the build.
// Each `Expect<...>` alias fails to compile when its check is false.

import type {
  AcceptedResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  GymListResponse,
  GymMembershipResponse,
  Level,
  LevelRatingsResponse,
  MeResponse,
  PasswordResetConfirmation,
  ProblemCode,
  ProfileResponse,
  PutGymMembershipRequest,
  PutLevelRatingsRequest,
  SignInRequest,
  SignUpRequest,
  SportCategory,
  TokenPair,
  UpdateDisplayNameRequest,
  VerifyEmailRequest,
} from "../index.js";

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

type Expect<T extends true> = T;

type HasExactKeys<T, K extends PropertyKey> = Equals<keyof T, K>;

// All keys at any depth, through arrays and nullable members.
type DeepKeys<T> = T extends readonly (infer U)[]
  ? DeepKeys<U>
  : T extends object
    ? { [K in keyof T]-?: K | DeepKeys<T[K]> }[keyof T]
    : never;

type HasNoKey<T, K extends PropertyKey> = Equals<
  Extract<DeepKeys<T>, K>,
  never
>;

// --- AC-3: wrong values are rejected by the compiler -----------------------

const withoutRefreshToken = {
  accessToken: "a",
  accessTokenExpiresAt: "2026-12-14T10:00:00Z",
  refreshTokenExpiresAt: "2027-01-13T10:00:00Z",
};

/** Valid counterparts, so the expected errors below are not vacuous. */
export const validValues: [SportCategory, Level, MeResponse, ProblemCode] = [
  "boxing",
  "pro",
  { userId: "u", nextOnboardingStep: null },
  "CODE_INVALID",
];
export const validTokens: TokenPair = {
  ...withoutRefreshToken,
  refreshToken: "r",
};

// @ts-expect-error AC-3: "swimming" is not a sport category
export const badCategory: SportCategory = "swimming";

// @ts-expect-error AC-3: "expert" is not a level
export const badLevel: Level = "expert";

// @ts-expect-error AC-3: "photo" is not an onboarding step
export const badStep: MeResponse["nextOnboardingStep"] = "photo";

// @ts-expect-error AC-3: "BAD" is not a problem code
export const badCode: ProblemCode = "BAD";

// @ts-expect-error AC-3: a TokenPair needs refreshToken
export const badTokens: TokenPair = withoutRefreshToken;

// --- AC-4: request types have exactly the keys of FR-6 / FR-7 --------------

export type AC4Requests = [
  Expect<
    HasExactKeys<
      SignUpRequest,
      "email" | "password" | "birthDate" | "acceptedTermsVersion"
    >
  >,
  Expect<HasExactKeys<VerifyEmailRequest, "email" | "code">>,
  Expect<HasExactKeys<SignInRequest, "email" | "password">>,
  Expect<
    HasExactKeys<PasswordResetConfirmation, "email" | "code" | "newPassword">
  >,
  Expect<
    HasExactKeys<ChangePasswordRequest, "currentPassword" | "newPassword">
  >,
  Expect<HasExactKeys<DeleteAccountRequest, "password">>,
  Expect<HasExactKeys<PutGymMembershipRequest, "gymId" | "hasWellpass">>,
  Expect<HasExactKeys<PutLevelRatingsRequest, "ratings">>,
  Expect<HasExactKeys<UpdateDisplayNameRequest, "displayName">>,
];

// --- AC-5: responses never carry sensitive keys (plan "Risks") -------------

type NeverReturned =
  | "email"
  | "password"
  | "passwordHash"
  | "birthDate"
  | "code";

export type AC5Responses = [
  Expect<HasNoKey<ProfileResponse, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<MeResponse, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<GymListResponse, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<LevelRatingsResponse, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<TokenPair, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<AcceptedResponse, NeverReturned | "hasWellpass">>,
  Expect<HasNoKey<GymMembershipResponse, NeverReturned>>,
];

// Guards the helper itself: it must find nested keys.
export type DeepKeysSelfCheck = Expect<
  Equals<HasNoKey<GymMembershipResponse, "hasWellpass">, false>
>;
