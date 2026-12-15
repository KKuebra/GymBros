import type {
  DeckFilter,
  FieldError,
  SportLevel,
  TrainingGoal,
  TrainingLevel,
} from "@gymbro/shared";

/** A filter that restricts nothing is not stored. */
export function isEmptyFilter(filter: DeckFilter): boolean {
  return filter.sportId === null && filter.goals.length === 0;
}

function levelsWithoutSport(filter: DeckFilter): FieldError[] {
  return [
    ...(filter.levelFrom === null
      ? []
      : [{ field: "levelFrom", code: "NOT_ALLOWED_WITHOUT_SPORT" }]),
    ...(filter.levelTo === null
      ? []
      : [{ field: "levelTo", code: "NOT_ALLOWED_WITHOUT_SPORT" }]),
  ];
}

/** Cross-field rules of a filter whose single fields are already valid. */
export function findFilterErrors(filter: DeckFilter): FieldError[] {
  const { sportId, levelFrom, levelTo } = filter;
  if (sportId === null) return levelsWithoutSport(filter);
  // The level range is optional with a sport, but only as a pair.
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

function matchesSport(
  filter: DeckFilter,
  ratings: readonly SportLevel[],
): boolean {
  const { sportId, levelFrom, levelTo } = filter;
  if (sportId === null) return true;
  // Disciplines are not filtered: any assessment of the sport counts.
  const inSport = ratings.filter((rating) => rating.sportId === sportId);
  if (levelFrom === null || levelTo === null) return inSport.length > 0;
  return inSport.some((rating) =>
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
 * Whether a candidate passes the filter: assessed the chosen sport (inside the
 * level range when one is set) and shares at least one selected goal. Empty parts pass.
 */
export function matchesDeckFilter(
  filter: DeckFilter,
  candidate: {
    readonly ratings: readonly SportLevel[];
    readonly goals: readonly TrainingGoal[];
  },
): boolean {
  return (
    matchesSport(filter, candidate.ratings) &&
    matchesGoals(filter, candidate.goals)
  );
}
