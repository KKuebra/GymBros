import { LEVELS } from "@/shared/api";
import type { Category, Level, TrainingGoal } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

/** Editable state of the filter screen; the level range belongs to the sport. */
export type FilterForm = {
  readonly category: Category | undefined;
  readonly levelFrom: Level;
  readonly levelTo: Level;
  readonly goals: readonly TrainingGoal[];
};

const FIRST_LEVEL: Level = "beginner";
const LAST_LEVEL: Level = "pro";

export const EMPTY_FORM: FilterForm = {
  category: undefined,
  levelFrom: FIRST_LEVEL,
  levelTo: LAST_LEVEL,
  goals: [],
};

export function formFromFilter(filter: DeckFilter | null): FilterForm {
  if (filter === null) return EMPTY_FORM;
  return {
    category: filter.category ?? undefined,
    levelFrom: filter.levelFrom ?? FIRST_LEVEL,
    levelTo: filter.levelTo ?? LAST_LEVEL,
    goals: filter.goals,
  };
}

/** The level range is only sent together with a sport. */
export function filterFromForm(form: FilterForm): DeckFilter {
  const { category, levelFrom, levelTo, goals } = form;
  if (category === undefined)
    return { category: null, levelFrom: null, levelTo: null, goals };
  return { category, levelFrom, levelTo, goals };
}

/** Without a sport there is no range to get wrong. */
export function isRangeValid(form: FilterForm): boolean {
  return (
    form.category === undefined ||
    LEVELS.indexOf(form.levelFrom) <= LEVELS.indexOf(form.levelTo)
  );
}

/** Whether the form restricts anything (a form that does not is saved as "no filter"). */
export function restrictsDeck(form: FilterForm): boolean {
  return form.category !== undefined || form.goals.length > 0;
}
