import { LEVELS } from "@gymbro/shared";
import type {
  DeckFilter,
  FieldError,
  Level,
  LevelRating,
  TrainingGoal,
} from "@gymbro/shared";

/** A filter that restricts nothing is not stored. */
export function isEmptyFilter(filter: DeckFilter): boolean {
  return filter.category === null && filter.goals.length === 0;
}

/** Cross-field rules of a filter whose single fields are already valid. */
export function findFilterErrors(filter: DeckFilter): FieldError[] {
  const { category, levelFrom, levelTo } = filter;
  if (category === null) {
    return [
      ...(levelFrom === null
        ? []
        : [{ field: "levelFrom", code: "NOT_ALLOWED_WITHOUT_CATEGORY" }]),
      ...(levelTo === null
        ? []
        : [{ field: "levelTo", code: "NOT_ALLOWED_WITHOUT_CATEGORY" }]),
    ];
  }
  const missing = [
    ...(levelFrom === null ? [{ field: "levelFrom", code: "REQUIRED" }] : []),
    ...(levelTo === null ? [{ field: "levelTo", code: "REQUIRED" }] : []),
  ];
  if (missing.length > 0 || levelFrom === null || levelTo === null)
    return missing;
  return LEVELS.indexOf(levelFrom) > LEVELS.indexOf(levelTo)
    ? [{ field: "levelTo", code: "RANGE_INVALID" }]
    : [];
}

function isLevelInRange(level: Level, from: Level, to: Level): boolean {
  const position = LEVELS.indexOf(level);
  return position >= LEVELS.indexOf(from) && position <= LEVELS.indexOf(to);
}

function matchesSport(
  filter: DeckFilter,
  ratings: readonly LevelRating[],
): boolean {
  const { category, levelFrom, levelTo } = filter;
  if (category === null || levelFrom === null || levelTo === null) return true;
  const rating = ratings.find((r) => r.category === category);
  return (
    rating !== undefined && isLevelInRange(rating.level, levelFrom, levelTo)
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
 * Whether a candidate passes the filter: rated the chosen sport inside the
 * level range, and shares at least one selected goal. Empty parts pass.
 */
export function matchesDeckFilter(
  filter: DeckFilter,
  candidate: {
    readonly ratings: readonly LevelRating[];
    readonly goals: readonly TrainingGoal[];
  },
): boolean {
  return (
    matchesSport(filter, candidate.ratings) &&
    matchesGoals(filter, candidate.goals)
  );
}
