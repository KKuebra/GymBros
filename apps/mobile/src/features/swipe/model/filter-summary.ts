import type { TFunction } from "i18next";
import { levelKey, sportDisplay } from "@/features/level-form";
import type { TrainingGoal } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

/** What a chip shows in front of its label: the sport emoji or the goal icon. */
export type ChipLead =
  | { readonly kind: "emoji"; readonly emoji: string }
  | { readonly kind: "goal"; readonly goal: TrainingGoal }
  | { readonly kind: "none" };

/** One active part of a filter; `key` tells `removeChip` what to drop. */
export type FilterChip = {
  readonly key: string;
  readonly label: string;
  readonly lead: ChipLead;
};

const SPORT_KEY = "sport";
const LEVEL_KEY = "level";
const GOAL_KEY_PREFIX = "goal:";
const NO_LEAD: ChipLead = { kind: "none" };

/** "HYROX", or "Kampfsport · Boxen" with a discipline (short names, styleguide §12). */
function describeSport(filter: DeckFilter): FilterChip[] {
  if (filter.sportId === null) return [];
  const sport = sportDisplay(filter.sportId, null);
  const discipline = sportDisplay(filter.sportId, filter.disciplineId);
  const label =
    filter.disciplineId === null
      ? sport.shortName
      : `${sport.shortName} · ${discipline.shortName}`;
  return [
    {
      key: SPORT_KEY,
      label,
      lead: { kind: "emoji", emoji: discipline.emoji },
    },
  ];
}

/** Level range by its short level names ("Erfahren – Fortgeschritten"), not numbers. */
function describeLevelRange(filter: DeckFilter, t: TFunction): FilterChip[] {
  const { levelFrom, levelTo } = filter;
  if (levelFrom === null || levelTo === null) return [];
  const from = t(levelKey(levelFrom, "short"));
  const label =
    levelFrom === levelTo
      ? from
      : t("swipe.filter.chipLevelRange", {
          from,
          to: t(levelKey(levelTo, "short")),
        });
  return [{ key: LEVEL_KEY, label, lead: NO_LEAD }];
}

/** The filter as chips: sport (with discipline), level range, then one chip per goal. */
export function describeFilter(filter: DeckFilter, t: TFunction): FilterChip[] {
  const goals = filter.goals.map((goal): FilterChip => ({
    key: `${GOAL_KEY_PREFIX}${goal}`,
    label: t(`goals.label.${goal}`),
    lead: { kind: "goal", goal },
  }));
  return [...describeSport(filter), ...describeLevelRange(filter, t), ...goals];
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
