// Value tests against the built package (spec GB-003 AC-1, AC-2).
// The `test` script builds first, so this imports the real dist output.
import * as shared from "../dist/index.js";

const EXPECTED_CONSTANTS = {
  API_VERSION_PREFIX: "/v1",
  CURRENT_TERMS_VERSION: "2026-12-draft",
  MIN_AGE_YEARS: 18,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
  EMAIL_MAX_LENGTH: 254,
  VERIFICATION_CODE_LENGTH: 6,
  DISPLAY_NAME_MIN_LENGTH: 1,
  DISPLAY_NAME_MAX_LENGTH: 30,
  PHOTO_MAX_BYTES: 8388608,
  PHOTO_MAX_EDGE_PX: 1080,
  PHOTO_THUMB_EDGE_PX: 320,
  CORRELATION_ID_HEADER: "x-correlation-id",
  PROBLEM_TYPE_BASE_URL: "https://gymbros.app/problems/",
};

const EXPECTED_PROBLEM_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "NOT_FOUND",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "CODE_INVALID",
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_VERIFIED",
  "REFRESH_TOKEN_INVALID",
  "PROFILE_EXISTS",
  "PROFILE_NOT_FOUND",
];

const EXPECTED_FIELD_ERROR_CODES = [
  "REQUIRED",
  "INVALID_VALUE",
  "INVALID_FORMAT",
  "UNKNOWN_FIELD",
  "INVALID_EMAIL",
  "TOO_SHORT",
  "TOO_LONG",
  "TOO_COMMON",
  "INVALID_DATE",
  "UNDERAGE",
  "TERMS_NOT_ACCEPTED",
  "TERMS_VERSION_OUTDATED",
  "WRONG_PASSWORD",
  "UNKNOWN_GYM",
  "AT_LEAST_ONE_REQUIRED",
  "DUPLICATE_CATEGORY",
  "INVALID_CHARACTERS",
  "UNSUPPORTED_FORMAT",
  "TOO_LARGE",
];

const sorted = (values) => [...values].sort();

describe("constants", () => {
  it.each(Object.entries(EXPECTED_CONSTANTS))(
    "AC-1 %s has the exact value",
    (name, value) => {
      expect(shared[name]).toBe(value);
    },
  );

  it("AC-1 the fixed lists are in contract order", () => {
    expect(shared.SPORT_CATEGORIES).toEqual([
      "bodybuilding",
      "boxing",
      "cardio",
      "strength",
    ]);
    expect(shared.LEVELS).toEqual(["beginner", "intermediate", "pro"]);
    expect(shared.ONBOARDING_STEPS).toEqual(["gym", "levels", "profile"]);
  });
});

describe("error codes", () => {
  it("AC-2 PROBLEM_CODES equals the FR-3 set", () => {
    expect(sorted(shared.PROBLEM_CODES)).toEqual(
      sorted(EXPECTED_PROBLEM_CODES),
    );
  });

  it("AC-2 FIELD_ERROR_CODES equals the FR-4 set", () => {
    expect(sorted(shared.FIELD_ERROR_CODES)).toEqual(
      sorted(EXPECTED_FIELD_ERROR_CODES),
    );
  });

  it.each([
    ["PROBLEM_CODES", shared.PROBLEM_CODES],
    ["FIELD_ERROR_CODES", shared.FIELD_ERROR_CODES],
  ])("AC-2 every code of %s appears once", (_name, codes) => {
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("AC-2 PROBLEM_CODES has no CODE_EXPIRED", () => {
    expect(shared.PROBLEM_CODES).not.toContain("CODE_EXPIRED");
  });
});
