import type { TFunction } from "i18next";
import { ApiError } from "@/shared/api";
import { errorMessage } from "@/shared/lib";

const FILTER_FIELDS = ["sportIds", "disciplineIds", "levelFrom", "levelTo"];

/** Text for a failed save: the first filter field error the app can explain, else the generic message. */
export function filterErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    const entry = error.fields.find((field) =>
      FILTER_FIELDS.includes(field.field),
    );
    if (entry !== undefined) {
      return t(`swipe.filter.errors.${entry.code}`, {
        defaultValue: errorMessage(error, t),
      });
    }
  }
  return errorMessage(error, t);
}
