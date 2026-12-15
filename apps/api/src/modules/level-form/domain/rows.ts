import { SPORT_IDS, SPORTS, TRAINING_LEVELS } from "@gymbro/shared";
import type { LevelAssessment, SportLevel } from "@gymbro/shared";

export interface AssessmentRow {
  readonly userId: string;
  readonly sportId: string;
  /** `""` for sports without discipline. */
  readonly disciplineId: string;
  readonly answerIds: string[];
  readonly followUpAnswerId: string | null;
  readonly level: number | null;
}

/** Narrows a stored row (CHECK-constrained in the database) to the contract; unknown rows are dropped. */
export function toAssessment(row: AssessmentRow): LevelAssessment | undefined {
  const sportId = SPORT_IDS.find((id) => id === row.sportId);
  if (!sportId) return undefined;
  return {
    sportId,
    disciplineId: row.disciplineId === "" ? null : row.disciplineId,
    answers: row.answerIds,
    followUp: row.followUpAnswerId,
    level: TRAINING_LEVELS.find((level) => level === row.level) ?? null,
  };
}

export function toSportLevel(assessment: LevelAssessment): SportLevel {
  const { sportId, disciplineId, level } = assessment;
  return { sportId, disciplineId, level };
}

/** Orders by the questionnaire's sport order, then by discipline order. */
export function sortAssessments(
  assessments: readonly LevelAssessment[],
): LevelAssessment[] {
  return [...assessments].sort(
    (a, b) =>
      SPORT_IDS.indexOf(a.sportId) - SPORT_IDS.indexOf(b.sportId) ||
      disciplineIndex(a) - disciplineIndex(b),
  );
}

function disciplineIndex({ sportId, disciplineId }: LevelAssessment): number {
  const disciplines = SPORTS.find((sport) => sport.id === sportId)?.disciplines;
  return disciplines?.findIndex((d) => d.id === disciplineId) ?? -1;
}
