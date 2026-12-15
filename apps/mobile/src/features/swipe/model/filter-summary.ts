import type { TFunction } from "i18next";
import { assessmentTitle } from "@/features/level-form";
import type { DeckFilter } from "../api/deck-filter.api";

/** One active part of a filter; `key` tells `removeChip` what to drop. */
export type FilterChip = {
  readonly key: string;
  readonly label: string;
};

const SPORT_KEY = "sport";
const LEVEL_KEY = "level";
const GOAL_KEY_PREFIX = "goal:";

function describeLevelRange(filter: DeckFilter, t: TFunction): FilterChip[] {
  const { levelFrom, levelTo } = filter;
  if (levelFrom === null || levelTo === null) return [];
  const label =
    levelFrom === levelTo
      ? t("swipe.filter.chipLevelSingle", { level: levelFrom })
      : t("swipe.filter.chipLevelRange", { from: levelFrom, to: levelTo });
  return [{ key: LEVEL_KEY, label }];
}

/** The filter as chips: sport (with discipline), level range, then one chip per goal. */
export function describeFilter(filter: DeckFilter, t: TFunction): FilterChip[] {
  const sport =
    filter.sportId === null
      ? []
      : [
          {
            key: SPORT_KEY,
            label: assessmentTitle(filter.sportId, filter.disciplineId),
          },
        ];
  const goals = filter.goals.map((goal) => ({
    key: `${GOAL_KEY_PREFIX}${goal}`,
    label: t(`goals.label.${goal}`),
  }));
  return [...sport, ...describeLevelRange(filter, t), ...goals];
}

/** The filter without one chip; dropping the sport drops its discipline and level range too. */
export function removeChip(filter: DeckFilter, key: string): DeckFilter {
  if (key === SPORT_KEY)
    return {
      ...filter,
      sportId: null,
      disciplineId: null,
      levelFrom: null,
      levelTo: null,
    };
  if (key === LEVEL_KEY) return { ...filter, levelFrom: null, levelTo: null };
  return {
    ...filter,
    goals: filter.goals.filter((goal) => `${GOAL_KEY_PREFIX}${goal}` !== key),
  };
}
