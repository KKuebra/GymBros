import {
  GYM_CITY_MAX,
  GYM_ERROR_CODES,
  GYM_NAME_MAX,
  GYM_SEARCH_QUERY_MAX,
  GYM_SEARCH_QUERY_MIN,
  SUPPORTED_COUNTRIES,
} from "@gymbro/shared";
import type { FieldError } from "@gymbro/shared";

/** One error code, or `undefined` for a valid value. */
export type FieldCheck = (value: unknown) => FieldError["code"] | undefined;

interface LengthLimits {
  readonly min: number;
  readonly max: number;
}

const CONTROL_CHARACTER = /\p{Cc}/u;

/** Checks a trimmed text; lengths count Unicode characters, not UTF-16 units. */
function textCheck({ min, max }: LengthLimits): FieldCheck {
  return (value) => {
    if (typeof value !== "string" || value === "") return "REQUIRED";
    if (CONTROL_CHARACTER.test(value)) {
      return GYM_ERROR_CODES.INVALID_CHARACTERS;
    }
    const length = [...value].length;
    if (length < min) return "TOO_SHORT";
    return length > max ? "TOO_LONG" : undefined;
  };
}

export const checkSearchQuery = textCheck({
  min: GYM_SEARCH_QUERY_MIN,
  max: GYM_SEARCH_QUERY_MAX,
});

export const checkGymName = textCheck({ min: 1, max: GYM_NAME_MAX });

export const checkGymCity = textCheck({ min: 1, max: GYM_CITY_MAX });

/** Case-sensitive: `de` is not a supported country. */
export const checkCountryCode: FieldCheck = (value) => {
  if (value === undefined || value === null) return "REQUIRED";
  return SUPPORTED_COUNTRIES.some((country) => country === value)
    ? undefined
    : "INVALID_VALUE";
};
