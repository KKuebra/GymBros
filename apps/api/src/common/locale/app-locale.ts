import { SUPPORTED_LOCALES } from "@gymbro/shared";
import type { AppLocale } from "@gymbro/shared";

/** Locale of requests without one and of accounts created before locales existed. */
export const DEFAULT_LOCALE: AppLocale = "de";

function isAppLocale(value: string): value is AppLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * Narrows a stored value to a supported locale. The CHECK constraint on
 * `users.locale` makes the fallback unreachable; it only guards the type.
 */
export function toAppLocale(value: string): AppLocale {
  return isAppLocale(value) ? value : DEFAULT_LOCALE;
}
