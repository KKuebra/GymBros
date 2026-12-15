import type { SportId, TrainingGoal, TrainingLevel } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

/** `any` = every level of the sport, an open one included; `range` = only levelFrom..levelTo. */
export type LevelMode = "any" | "range";

/** Editable state of the filter screen; the level range belongs to the sport. */
export type FilterForm = {
  readonly sportId: SportId | undefined;
  readonly levelMode: LevelMode;
  readonly levelFrom: TrainingLevel;
  readonly levelTo: TrainingLevel;
  readonly goals: readonly TrainingGoal[];
};

const FIRST_LEVEL: TrainingLevel = 1;
const LAST_LEVEL: TrainingLevel = 3;

export const EMPTY_FORM: FilterForm = {
  sportId: undefined,
  levelMode: "any",
  levelFrom: FIRST_LEVEL,
  levelTo: LAST_LEVEL,
  goals: [],
};

export function formFromFilter(filter: DeckFilter | null): FilterForm {
  if (filter === null) return EMPTY_FORM;
  const hasRange = filter.levelFrom !== null && filter.levelTo !== null;
  return {
    sportId: filter.sportId ?? undefined,
    levelMode: hasRange ? "range" : "any",
    levelFrom: filter.levelFrom ?? FIRST_LEVEL,
    levelTo: filter.levelTo ?? LAST_LEVEL,
    goals: filter.goals,
  };
}

/** The level range is only sent together with a sport and when it is switched on. */
export function filterFromForm(form: FilterForm): DeckFilter {
  const { sportId, levelMode, levelFrom, levelTo, goals } = form;
  if (sportId === undefined)
    return { sportId: null, levelFrom: null, levelTo: null, goals };
  if (levelMode === "any")
    return { sportId, levelFrom: null, levelTo: null, goals };
  return { sportId, levelFrom, levelTo, goals };
}

/** Without a sport or a range there is no range to get wrong. */
export function isRangeValid(form: FilterForm): boolean {
  return (
    form.sportId === undefined ||
    form.levelMode === "any" ||
    form.levelFrom <= form.levelTo
  );
}

/** Whether the form restricts anything (a form that does not is saved as "no filter"). */
export function restrictsDeck(form: FilterForm): boolean {
  return form.sportId !== undefined || form.goals.length > 0;
}
