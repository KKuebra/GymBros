import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { FieldError } from "@gymbro/shared";

/**
 * Version the TestFlight build still sends at sign-up. Accepted only there,
 * stored as sent (so the user must re-accept). GB-052 removes it.
 */
export const LEGACY_TERMS_VERSION = "2026-12-draft";

function isBlank(version: string): boolean {
  return version.trim() === "";
}

/** `true` unless the stored version is exactly the current one (older and newer both count). */
export function isTermsAcceptanceRequired(storedVersion: string): boolean {
  return storedVersion !== CURRENT_TERMS_VERSION;
}

/** Error code for `PUT /v1/me/terms-acceptance`, or `undefined` for the current version. */
export function checkAcceptedVersion(
  version: string,
): FieldError["code"] | undefined {
  if (isBlank(version)) return "REQUIRED";
  return version === CURRENT_TERMS_VERSION
    ? undefined
    : "TERMS_VERSION_OUTDATED";
}

/** Error code for the sign-up terms version, or `undefined` for the current or legacy one. */
export function checkTermsVersion(
  version: string,
): FieldError["code"] | undefined {
  if (version === CURRENT_TERMS_VERSION || version === LEGACY_TERMS_VERSION) {
    return undefined;
  }
  return isBlank(version) ? "TERMS_NOT_ACCEPTED" : "TERMS_VERSION_OUTDATED";
}
