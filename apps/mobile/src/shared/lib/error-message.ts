import type { TFunction } from "i18next";
import { ApiError } from "@/shared/api";

/** User-facing German text for any thrown value; never exposes internals. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    return t(`errors.${error.code}`, { defaultValue: t("errors.UNKNOWN") });
  }
  return t("errors.UNKNOWN");
}

/** Text for a field-level validation code, e.g. `password` + `TOO_SHORT`. */
export function fieldErrorMessage(
  error: unknown,
  field: string,
  t: TFunction,
): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const entry = error.fields.find((f) => f.field === field);
  if (entry === undefined) return undefined;
  return t(`fieldErrors.${field}.${entry.code}`, {
    defaultValue: t("errors.VALIDATION_ERROR"),
  });
}
