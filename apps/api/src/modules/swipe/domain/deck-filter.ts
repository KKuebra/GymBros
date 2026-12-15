import { SPORT_IDS, SPORTS } from "@gymbro/shared";
import type {
  DeckFilter,
  FieldError,
  SportId,
  SportLevel,
  TrainingGoal,
  TrainingLevel,
} from "@gymbro/shared";

/** A filter that restricts nothing is not stored. */
export function isEmptyFilter(filter: DeckFilter): boolean {
  return filter.sportIds.length === 0 && filter.goals.length === 0;
}

/** Disciplines of the selected sports in catalogue order; the only ones a filter may name. */
function selectableDisciplines(sportIds: readonly SportId[]): string[] {
  return SPORTS.filter((sport) => sportIds.includes(sport.id)).flatMap(
    (sport) => (sport.disciplines ?? []).map((discipline) => discipline.id),
  );
}

/** Orders the discipline ids like the catalogue; unknown ids cannot reach a valid filter. */
export function sortDisciplines(
  sportIds: readonly SportId[],
  disciplineIds: readonly string[],
): string[] {
  return selectableDisciplines(sportIds).filter((id) =>
    disciplineIds.includes(id),
  );
}

/** Orders the sport ids like the questionnaire. */
export function sortSports(sportIds: readonly SportId[]): SportId[] {
  return SPORT_IDS.filter((id) => sportIds.includes(id));
}

function levelsWithoutSport(filter: DeckFilter): FieldError[] {
  return [
    ...(filter.disciplineIds.length === 0
      ? []
      : [{ field: "disciplineIds", code: "NOT_ALLOWED_WITHOUT_SPORT" }]),
    ...(filter.levelFrom === null
      ? []
      : [{ field: "levelFrom", code: "NOT_ALLOWED_WITHOUT_SPORT" }]),
    ...(filter.levelTo === null
      ? []
      : [{ field: "levelTo", code: "NOT_ALLOWED_WITHOUT_SPORT" }]),
  ];
}

function findDisciplineErrors(filter: DeckFilter): FieldError[] {
  const allowed = selectableDisciplines(filter.sportIds);
  return filter.disciplineIds.some((id) => !allowed.includes(id))
    ? [{ field: "disciplineIds", code: "INVALID_VALUE" }]
    : [];
}

/** Cross-field rules of a filter whose single fields are already valid. */
export function findFilterErrors(filter: DeckFilter): FieldError[] {
  if (filter.sportIds.length === 0) return levelsWithoutSport(filter);
  return [
    ...findDisciplineErrors(filter),
    ...findLevelRangeErrors(filter.levelFrom, filter.levelTo),
  ];
}

// The level range is optional with a sport, but only as a pair.
function findLevelRangeErrors(
  levelFrom: TrainingLevel | null,
  levelTo: TrainingLevel | null,
): FieldError[] {
  if (levelFrom === null && levelTo === null) return [];
  if (levelFrom === null) return [{ field: "levelFrom", code: "REQUIRED" }];
  if (levelTo === null) return [{ field: "levelTo", code: "REQUIRED" }];
  return levelFrom > levelTo
    ? [{ field: "levelTo", code: "RANGE_INVALID" }]
    : [];
}

function isLevelInRange(
  level: TrainingLevel | null,
  from: TrainingLevel,
  to: TrainingLevel,
): boolean {
  // An open level ("Level offen") never fits a level range (team decision).
  return level !== null && level >= from && level <= to;
}

/**
 * Whether an assessment is one the filter asks for: its sport is selected and, when
 * disciplines of that sport are chosen, its discipline is one of them.
 */
function isSelectedAssessment(filter: DeckFilter, rating: SportLevel): boolean {
  if (!filter.sportIds.includes(rating.sportId)) return false;
  const chosen = selectableDisciplines([rating.sportId]).filter((id) =>
    filter.disciplineIds.includes(id),
  );
  return (
    chosen.length === 0 ||
    (rating.disciplineId !== null && chosen.includes(rating.disciplineId))
  );
}

function matchesSports(
  filter: DeckFilter,
  ratings: readonly SportLevel[],
): boolean {
  const { sportIds, levelFrom, levelTo } = filter;
  if (sportIds.length === 0) return true;
  const selected = ratings.filter((rating) =>
    isSelectedAssessment(filter, rating),
  );
  if (levelFrom === null || levelTo === null) return selected.length > 0;
  return selected.some((rating) =>
    isLevelInRange(rating.level, levelFrom, levelTo),
  );
}

function matchesGoals(
  filter: DeckFilter,
  goals: readonly TrainingGoal[],
): boolean {
  return (
    filter.goals.length === 0 ||
    filter.goals.some((wanted) => goals.includes(wanted))
  );
}

/**
 * Whether a candidate passes the filter: assessed ANY selected sport (narrowed by the chosen
 * disciplines, inside the level range when one is set) and shares at least one selected goal.
 * Empty parts pass.
 */
export function matchesDeckFilter(
  filter: DeckFilter,
  candidate: {
    readonly ratings: readonly SportLevel[];
    readonly goals: readonly TrainingGoal[];
  },
): boolean {
  return (
    matchesSports(filter, candidate.ratings) &&
    matchesGoals(filter, candidate.goals)
  );
}
