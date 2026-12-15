import type { SportId, TrainingGoal, TrainingLevel } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

/** `any` = every level of the sport, an open one included; `range` = only levelFrom..levelTo. */
export type LevelMode = "any" | "range";

/** Editable state of the filter screen; the level range belongs to the sport. */
export type FilterForm = {
  readonly sportId: SportId | undefined;
  /** `undefined` = all disciplines of the sport. */
  readonly disciplineId: string | undefined;
  readonly levelMode: LevelMode;
  readonly levelFrom: TrainingLevel;
  readonly levelTo: TrainingLevel;
  readonly goals: readonly TrainingGoal[];
};

const NO_SPORT = {
  sportId: null,
  disciplineId: null,
  levelFrom: null,
  levelTo: null,
} as const;

const FIRST_LEVEL: TrainingLevel = 1;
const LAST_LEVEL: TrainingLevel = 3;

export const EMPTY_FORM: FilterForm = {
  sportId: undefined,
  disciplineId: undefined,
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
    disciplineId: filter.disciplineId ?? undefined,
    levelMode: hasRange ? "range" : "any",
    levelFrom: filter.levelFrom ?? FIRST_LEVEL,
    levelTo: filter.levelTo ?? LAST_LEVEL,
    goals: filter.goals,
  };
}

/** Discipline and level range are only sent together with a sport (the range when switched on). */
export function filterFromForm(form: FilterForm): DeckFilter {
  const { sportId, levelMode, levelFrom, levelTo, goals } = form;
  if (sportId === undefined) return { ...NO_SPORT, goals };
  const range =
    levelMode === "range"
      ? { levelFrom, levelTo }
      : { levelFrom: null, levelTo: null };
  return { sportId, disciplineId: form.disciplineId ?? null, ...range, goals };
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
