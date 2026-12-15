import { SPORTS } from "@gymbro/shared";
import type { FieldError, SportId } from "@gymbro/shared";

/**
 * Checks an optional discipline against the questionnaire catalogue.
 * `null` always passes ("all disciplines"); a discipline needs a sport that has some.
 */
export function findDisciplineErrors(
  sportId: SportId,
  disciplineId: string | null,
  field: string,
): FieldError[] {
  if (disciplineId === null) return [];
  const disciplines = SPORTS.find((sport) => sport.id === sportId)?.disciplines;
  if (!disciplines) return [{ field, code: "NOT_ALLOWED" }];
  return disciplines.some((discipline) => discipline.id === disciplineId)
    ? []
    : [{ field, code: "INVALID_VALUE" }];
}
