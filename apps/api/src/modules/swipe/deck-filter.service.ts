import { Injectable } from "@nestjs/common";
import { SPORT_IDS, TRAINING_LEVELS } from "@gymbro/shared";
import type { DeckFilter, DeckFilterResponse } from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import {
  sortByGoalOrder,
  toTrainingGoal,
} from "../training-goals/domain/goals";
import { LevelFormService } from "../level-form/level-form.service";
import { TrainingGoalsService } from "../training-goals/training-goals.service";
import {
  findFilterErrors,
  isEmptyFilter,
  matchesDeckFilter,
  sortDisciplines,
  sortSports,
} from "./domain/deck-filter";
import { DeckFilterRepository } from "./deck-filter.repository";
import type { DeckFilterRow } from "./deck-filter.repository";

@Injectable()
export class DeckFilterService {
  constructor(
    private readonly repository: DeckFilterRepository,
    private readonly levelForm: LevelFormService,
    private readonly trainingGoals: TrainingGoalsService,
  ) {}

  /** The saved filter of the viewer, or the stored-nothing case as `null`. */
  async get(userId: string): Promise<DeckFilterResponse> {
    const row = await this.repository.find(userId);
    return { filter: row ? toFilter(row) : null };
  }

  /** Saves the filter; a filter that restricts nothing removes the saved one. */
  async put(userId: string, filter: DeckFilter): Promise<DeckFilterResponse> {
    const errors = findFilterErrors(filter);
    if (errors.length > 0) throw new ValidationFailedError(errors);
    if (isEmptyFilter(filter)) {
      await this.repository.delete(userId);
      return { filter: null };
    }
    const sorted = toCatalogueOrder(filter);
    await this.repository.upsert(userId, sorted);
    return { filter: sorted };
  }

  /** The candidates that pass the viewer's saved filter; all of them without one. */
  async filterCandidates(
    userId: string,
    candidateIds: readonly string[],
  ): Promise<string[]> {
    const { filter } = await this.get(userId);
    if (!filter) return [...candidateIds];
    const [ratings, goals] = await Promise.all([
      this.levelForm.getSportLevelsFor(candidateIds),
      this.trainingGoals.getGoalsFor(candidateIds),
    ]);
    return candidateIds.filter((id) =>
      matchesDeckFilter(filter, {
        ratings: ratings.get(id) ?? [],
        goals: goals.get(id) ?? [],
      }),
    );
  }

  async clear(userId: string): Promise<void> {
    await this.repository.delete(userId);
  }
}

function toCatalogueOrder(filter: DeckFilter): DeckFilter {
  const sportIds = sortSports(filter.sportIds);
  return {
    ...filter,
    sportIds,
    disciplineIds: sortDisciplines(sportIds, filter.disciplineIds),
    goals: sortByGoalOrder(filter.goals),
  };
}

/** Narrows stored text values (CHECK-constrained in the database) to the contract types. */
function toFilter(row: DeckFilterRow): DeckFilter {
  const sportIds = SPORT_IDS.filter((id) => row.sportIds.includes(id));
  return {
    sportIds,
    disciplineIds: sortDisciplines(sportIds, row.disciplineIds),
    levelFrom: TRAINING_LEVELS.find((level) => level === row.levelFrom) ?? null,
    levelTo: TRAINING_LEVELS.find((level) => level === row.levelTo) ?? null,
    goals: sortByGoalOrder(
      row.goals.flatMap((goal) => toTrainingGoal(goal) ?? []),
    ),
  };
}
