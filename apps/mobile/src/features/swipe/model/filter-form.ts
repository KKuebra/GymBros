import { SPORTS } from "@/shared/api";
import type { SportId, TrainingGoal, TrainingLevel } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

/** `any` = every level of the sports, an open one included; `range` = only levelFrom..levelTo. */
export type LevelMode = "any" | "range";

/** Editable state of the filter screen; disciplines and the level range belong to the chosen sports. */
export type FilterForm = {
  /** Empty = all sports. */
  readonly sportIds: readonly SportId[];
  /** Empty = all disciplines of every chosen sport; only ids of chosen sports. */
  readonly disciplineIds: readonly string[];
  readonly levelMode: LevelMode;
  readonly levelFrom: TrainingLevel;
  readonly levelTo: TrainingLevel;
  readonly goals: readonly TrainingGoal[];
};

const FIRST_LEVEL: TrainingLevel = 1;
const LAST_LEVEL: TrainingLevel = 3;

export const EMPTY_FORM: FilterForm = {
  sportIds: [],
  disciplineIds: [],
  levelMode: "any",
  levelFrom: FIRST_LEVEL,
  levelTo: LAST_LEVEL,
  goals: [],
};

/** Discipline ids of one sport, in catalogue order (empty for sports without disciplines). */
export function disciplineIdsOf(sportId: SportId): string[] {
  const sport = SPORTS.find((candidate) => candidate.id === sportId);
  return (sport?.disciplines ?? []).map((discipline) => discipline.id);
}

function inCatalogueOrder(sportIds: readonly SportId[]): SportId[] {
  return SPORTS.map((sport) => sport.id).filter((id) => sportIds.includes(id));
}

function disciplinesInCatalogueOrder(
  sportIds: readonly SportId[],
  disciplineIds: readonly string[],
): string[] {
  return inCatalogueOrder(sportIds)
    .flatMap(disciplineIdsOf)
    .filter((id) => disciplineIds.includes(id));
}

export function formFromFilter(filter: DeckFilter | null): FilterForm {
  if (filter === null) return EMPTY_FORM;
  const hasRange = filter.levelFrom !== null && filter.levelTo !== null;
  return {
    sportIds: filter.sportIds,
    disciplineIds: filter.disciplineIds,
    levelMode: hasRange ? "range" : "any",
    levelFrom: filter.levelFrom ?? FIRST_LEVEL,
    levelTo: filter.levelTo ?? LAST_LEVEL,
    goals: filter.goals,
  };
}

/** Disciplines and the level range are only sent with at least one sport (the range when switched on). */
export function filterFromForm(form: FilterForm): DeckFilter {
  const { levelMode, levelFrom, levelTo, goals } = form;
  const sportIds = inCatalogueOrder(form.sportIds);
  if (sportIds.length === 0)
    return {
      sportIds: [],
      disciplineIds: [],
      levelFrom: null,
      levelTo: null,
      goals,
    };
  const range =
    levelMode === "range"
      ? { levelFrom, levelTo }
      : { levelFrom: null, levelTo: null };
  return {
    sportIds,
    disciplineIds: disciplinesInCatalogueOrder(sportIds, form.disciplineIds),
    ...range,
    goals,
  };
}

/** Adds or removes a sport; removing it also drops its chosen disciplines. */
export function toggleSport(form: FilterForm, sportId: SportId): FilterForm {
  if (!form.sportIds.includes(sportId))
    return { ...form, sportIds: inCatalogueOrder([...form.sportIds, sportId]) };
  const dropped = disciplineIdsOf(sportId);
  return {
    ...form,
    sportIds: form.sportIds.filter((id) => id !== sportId),
    disciplineIds: form.disciplineIds.filter((id) => !dropped.includes(id)),
  };
}

/** "Alle": no sport chosen, so no disciplines either. */
export function clearSports(form: FilterForm): FilterForm {
  return { ...form, sportIds: [], disciplineIds: [] };
}

export function toggleDiscipline(
  form: FilterForm,
  disciplineId: string,
): FilterForm {
  const disciplineIds = form.disciplineIds.includes(disciplineId)
    ? form.disciplineIds.filter((id) => id !== disciplineId)
    : [...form.disciplineIds, disciplineId];
  return { ...form, disciplineIds };
}

/** Without a sport or a range there is no range to get wrong. */
export function isRangeValid(form: FilterForm): boolean {
  return (
    form.sportIds.length === 0 ||
    form.levelMode === "any" ||
    form.levelFrom <= form.levelTo
  );
}

/** Whether the form restricts anything (a form that does not is saved as "no filter"). */
export function restrictsDeck(form: FilterForm): boolean {
  return form.sportIds.length > 0 || form.goals.length > 0;
}
