// Full shape tests for FR-5 to FR-7: field names, field types and optionality
// (spec GB-003 AC-4, AC-5). Checked by `tsc --noEmit`; excluded from the build.

import type * as contract from "../index.js";

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

type Expect<T extends true> = T;

type Category = "bodybuilding" | "boxing" | "cardio" | "strength";
type Level = "beginner" | "intermediate" | "pro";
type Step = "gym" | "levels" | "profile";

type Gym = { id: string; name: string; locationLabel: string };
type Rating = { category: Category; level: Level };
type Photo = { mediaId: string; fullPath: string; thumbPath: string };

export type FR5Problem = [
  Expect<
    Equals<
      contract.ProblemDetails,
      {
        type: string;
        title: string;
        status: number;
        detail?: string;
        instance: string;
        code: contract.ProblemCode;
        errors?: contract.FieldError[];
        correlationId: string;
      }
    >
  >,
  Expect<
    Equals<
      contract.FieldError,
      { field: string; code: contract.FieldErrorCode }
    >
  >,
];

export type FR6Account = [
  Expect<
    Equals<
      contract.SignUpRequest,
      {
        email: string;
        password: string;
        birthDate: string;
        acceptedTermsVersion: string;
      }
    >
  >,
  Expect<Equals<contract.AcceptedResponse, { status: "accepted" }>>,
  Expect<Equals<contract.VerifyEmailRequest, { email: string; code: string }>>,
  Expect<Equals<contract.ResendCodeRequest, { email: string }>>,
  Expect<Equals<contract.SignInRequest, { email: string; password: string }>>,
  Expect<Equals<contract.RefreshRequest, { refreshToken: string }>>,
  Expect<
    Equals<
      contract.TokenPair,
      {
        accessToken: string;
        accessTokenExpiresAt: string;
        refreshToken: string;
        refreshTokenExpiresAt: string;
      }
    >
  >,
  Expect<Equals<contract.PasswordResetRequest, { email: string }>>,
  Expect<
    Equals<
      contract.PasswordResetConfirmation,
      { email: string; code: string; newPassword: string }
    >
  >,
  Expect<
    Equals<
      contract.ChangePasswordRequest,
      { currentPassword: string; newPassword: string }
    >
  >,
  Expect<Equals<contract.DeleteAccountRequest, { password: string }>>,
  Expect<
    Equals<
      contract.MeResponse,
      { userId: string; nextOnboardingStep: Step | null }
    >
  >,
];

export type FR7Features = [
  Expect<Equals<contract.Gym, Gym>>,
  Expect<Equals<contract.GymListResponse, { items: contract.Gym[] }>>,
  Expect<
    Equals<contract.GymMembership, { gym: contract.Gym; hasWellpass: boolean }>
  >,
  Expect<
    Equals<
      contract.GymMembershipResponse,
      { membership: contract.GymMembership | null }
    >
  >,
  Expect<
    Equals<
      contract.PutGymMembershipRequest,
      { gymId: string; hasWellpass: boolean }
    >
  >,
  Expect<Equals<contract.LevelRating, Rating>>,
  Expect<
    Equals<contract.LevelRatingsResponse, { ratings: contract.LevelRating[] }>
  >,
  Expect<
    Equals<contract.PutLevelRatingsRequest, { ratings: contract.LevelRating[] }>
  >,
  Expect<Equals<contract.ProfilePhoto, Photo>>,
  Expect<
    Equals<
      contract.Profile,
      { displayName: string; photo: contract.ProfilePhoto }
    >
  >,
  Expect<
    Equals<contract.ProfileResponse, { profile: contract.Profile | null }>
  >,
  Expect<Equals<contract.UpdateDisplayNameRequest, { displayName: string }>>,
];
