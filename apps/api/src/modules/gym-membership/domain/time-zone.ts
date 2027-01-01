import { COUNTRY_TIME_ZONES } from "@gymbro/shared";
import type { CountryCode } from "@gymbro/shared";

/** Wellpass is Germany only, so a user without a gym counts as German (ADR 2026-12-28). */
const COUNTRY_WITHOUT_GYM: CountryCode = "DE";

/** IANA time zone of a member; `null` = no gym (Wellpass user or no membership). */
export function timeZoneOf(gymCountry: CountryCode | null): string {
  return COUNTRY_TIME_ZONES[gymCountry ?? COUNTRY_WITHOUT_GYM];
}
