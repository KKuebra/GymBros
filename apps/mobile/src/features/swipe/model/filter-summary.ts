import type { TFunction } from "i18next";
import { levelKey, sportDisplay } from "@/features/level-form";
import type { SportId, TrainingGoal } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";
import { disciplineIdsOf } from "./filter-form";

/** What a chip shows in front of its label: the sport emoji or the goal icon. */
export type ChipLead =
  | { readonly kind: "emoji"; readonly emoji: string }
  | { readonly kind: "goal"; readonly goal: TrainingGoal }
  | { readonly kind: "none" };

/** One active part of a filter; `key` tells `removeChip` what to drop. */
export type FilterChip = {
  readonly key: string;
  /** "remove" drops the part on tap; "open" (the "+N" chip) opens the filter sheet and drops nothing. */
  readonly action: "remove" | "open";
  readonly label: string;
  readonly lead: ChipLead;
};

const SPORT_KEY_PREFIX = "sport:";
const MORE_SPORTS_KEY = "sports:more";
const LEVEL_KEY = "level";
const GOAL_KEY_PREFIX = "goal:";
const NO_LEAD: ChipLead = { kind: "none" };
/** More sports than this collapse into one "+N" chip so the bar stays short. */
const MAX_SPORT_CHIPS = 3;
/** More chosen disciplines than this are summarised as "Boxen, Muay Thai +1". */
const MAX_NAMED_DISCIPLINES = 2;

function chosenDisciplines(filter: DeckFilter, sportId: SportId): string[] {
  const ofSport = disciplineIdsOf(sportId);
  return filter.disciplineIds.filter((id) => ofSport.includes(id));
}

/** "Boxen, Muay Thai" or "Boxen, Muay Thai +2" (short names, styleguide §12). */
function nameDisciplines(sportId: SportId, ids: readonly string[]): string {
  const named = ids
    .slice(0, MAX_NAMED_DISCIPLINES)
    .map((id) => sportDisplay(sportId, id).shortName)
    .join(", ");
  const rest = ids.length - MAX_NAMED_DISCIPLINES;
  return rest > 0 ? `${named} +${rest}` : named;
}

/** "HYROX", or "Kampfsport: Boxen, Muay Thai" when disciplines are chosen. */
function describeSport(filter: DeckFilter, sportId: SportId): FilterChip {
  const sport = sportDisplay(sportId, null);
  const disciplines = chosenDisciplines(filter, sportId);
  const [only] = disciplines;
  const emoji =
    disciplines.length === 1 && only !== undefined
      ? sportDisplay(sportId, only).emoji
      : sport.emoji;
  const label =
    disciplines.length === 0
      ? sport.shortName
      : `${sport.shortName}: ${nameDisciplines(sportId, disciplines)}`;
  return {
    key: `${SPORT_KEY_PREFIX}${sportId}`,
    action: "remove",
    label,
    lead: { kind: "emoji", emoji },
  };
}

function describeSports(filter: DeckFilter): FilterChip[] {
  const shown = filter.sportIds.slice(0, MAX_SPORT_CHIPS);
  const chips = shown.map((sportId) => describeSport(filter, sportId));
  const hidden = filter.sportIds.length - shown.length;
  if (hidden <= 0) return chips;
  return [
    ...chips,
    {
      key: MORE_SPORTS_KEY,
      action: "open",
      label: `+${hidden}`,
      lead: NO_LEAD,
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
  return [{ key: LEVEL_KEY, action: "remove", label, lead: NO_LEAD }];
}

/** The filter as chips: one per sport (with disciplines), level range, then one chip per goal. */
export function describeFilter(filter: DeckFilter, t: TFunction): FilterChip[] {
  const goals = filter.goals.map((goal): FilterChip => ({
    key: `${GOAL_KEY_PREFIX}${goal}`,
    action: "remove",
    label: t(`goals.label.${goal}`),
    lead: { kind: "goal", goal },
  }));
  return [
    ...describeSports(filter),
    ...describeLevelRange(filter, t),
    ...goals,
  ];
}

/** Drops sports and their disciplines; without a sport left the level range goes too. */
function withoutSports(
  filter: DeckFilter,
  dropped: readonly SportId[],
): DeckFilter {
  const droppedDisciplines = dropped.flatMap(disciplineIdsOf);
  const sportIds = filter.sportIds.filter((id) => !dropped.includes(id));
  const range = sportIds.length === 0 ? { levelFrom: null, levelTo: null } : {};
  return {
    ...filter,
    sportIds,
    disciplineIds: filter.disciplineIds.filter(
      (id) => !droppedDisciplines.includes(id),
    ),
    ...range,
  };
}

/** The filter without one chip; dropping a sport drops its disciplines (and the range with the last sport). */
export function removeChip(filter: DeckFilter, key: string): DeckFilter {
  if (key.startsWith(SPORT_KEY_PREFIX))
    return withoutSports(
      filter,
      filter.sportIds.filter((id) => `${SPORT_KEY_PREFIX}${id}` === key),
    );
  if (key === LEVEL_KEY) return { ...filter, levelFrom: null, levelTo: null };
  return {
    ...filter,
    goals: filter.goals.filter((goal) => `${GOAL_KEY_PREFIX}${goal}` !== key),
  };
}
