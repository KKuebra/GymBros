import { SUPPORTED_COUNTRIES } from "@gymbro/shared";
import type { CountryCode, Gym, GymStatus } from "@gymbro/shared";

/** The stored fields the contract is built from (no creator, no OSM ids); DB strings unchecked. */
export interface StoredGym {
  readonly id: string;
  readonly name: string;
  readonly city: string | null;
  readonly countryCode: string;
  readonly status: string;
  readonly isWellpass: boolean;
}

/** The database CHECK guarantees a supported country; anything else is a broken invariant. */
export function toCountryCode(value: string): CountryCode {
  const match = SUPPORTED_COUNTRIES.find((country) => country === value);
  if (match === undefined) {
    throw new Error(`Gym has an unsupported country code: ${value}`);
  }
  return match;
}

/** `hidden` (App Review gym) has no contract value and is sent as "active" (FR-14b). */
export function toGymStatus(value: string): GymStatus {
  return value === "pending" ? "pending" : "active";
}

/** Builds the `Gym` contract; `locationLabel` is the deprecated alias of `city`. */
export function toGym(row: StoredGym): Gym {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    countryCode: toCountryCode(row.countryCode),
    isWellpass: row.isWellpass,
    status: toGymStatus(row.status),
    locationLabel: row.city ?? "",
  };
}
