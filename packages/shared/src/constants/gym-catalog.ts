// Countries, time zones and gym catalog limits (design §6.1,
// ADR 2026-12-28 gym-country-and-time-zone).

/** Countries GymBro is released in; every gym belongs to exactly one. */
export const SUPPORTED_COUNTRIES = ["DE", "TH"] as const;
export type CountryCode = (typeof SUPPORTED_COUNTRIES)[number];

/** One time zone per country; a member's day and post time use the gym's country. */
export const COUNTRY_TIME_ZONES = {
  DE: "Europe/Berlin",
  TH: "Asia/Bangkok",
} as const satisfies Record<CountryCode, string>;

/** Languages of the app and of the mails to a user (ADR 2026-12-28 app-language-and-user-locale). */
export const SUPPORTED_LOCALES = ["de", "en"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

/** Gym search: minimum and maximum query length, maximum number of results. */
export const GYM_SEARCH_QUERY_MIN = 3;
export const GYM_SEARCH_QUERY_MAX = 60;
export const GYM_SEARCH_LIMIT = 20;

/** Limits for user input when creating a gym; the table itself allows 120 (OSM names). */
export const GYM_NAME_MAX = 80;
export const GYM_CITY_MAX = 80;

/** Gyms a user may have waiting for approval at the same time. */
export const MAX_PENDING_GYMS_PER_USER = 3;

/** Codes of the gym endpoints beyond the common field codes (`REQUIRED`, `TOO_LONG`, ...). */
export const GYM_ERROR_CODES = {
  /** `409`: the caller already has `MAX_PENDING_GYMS_PER_USER` pending gyms. */
  PENDING_GYM_LIMIT: "PENDING_GYM_LIMIT",
  /** `400`: a text field contains a control character. */
  INVALID_CHARACTERS: "INVALID_CHARACTERS",
} as const;
