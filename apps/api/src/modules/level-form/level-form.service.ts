import { Injectable } from "@nestjs/common";
import type {
  LevelAssessment,
  LevelAssessmentsResponse,
  SportLevel,
  SubmitLevelAssessmentRequest,
  SubmitLevelAssessmentResponse,
} from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { evaluate } from "./domain/assess";
import { sortAssessments, toAssessment, toSportLevel } from "./domain/rows";
import { resolveSubmission } from "./domain/submission";
import { LevelFormRepository } from "./level-form.repository";

@Injectable()
export class LevelFormService {
  constructor(private readonly repository: LevelFormRepository) {}

  async get(userId: string): Promise<LevelAssessmentsResponse> {
    return {
      assessments: (await this.getAssessmentsFor([userId])).get(userId) ?? [],
    };
  }

  /**
   * Scores the answers and stores the result for the sport (and discipline). When the first
   * answers do not settle the level, nothing is stored and the caller must ask the follow-up.
   */
  async submit(
    userId: string,
    request: SubmitLevelAssessmentRequest,
  ): Promise<SubmitLevelAssessmentResponse> {
    const resolved = resolveSubmission(request);
    if (!resolved.ok) throw new ValidationFailedError(resolved.errors);
    const { submission } = resolved;

    const outcome = evaluate(submission.scores, submission.followUpScore);
    if (outcome.kind === "follow-up-required")
      return { status: "follow-up-required" };

    const assessment: LevelAssessment = {
      sportId: submission.sportId,
      disciplineId: submission.disciplineId,
      answers: request.answers,
      followUp: outcome.usedFollowUp ? (request.followUp ?? null) : null,
      level: outcome.level,
    };
    await this.repository.upsert(userId, {
      sportId: assessment.sportId,
      disciplineId: assessment.disciplineId ?? "",
      answerIds: assessment.answers,
      followUpAnswerId: assessment.followUp,
      level: assessment.level,
    });
    return { status: "assessed", assessment };
  }

  /** Whether the user assessed at least one sport (a still open level counts). */
  async hasAssessment(userId: string): Promise<boolean> {
    return (await this.filterUserIdsWithAssessment([userId])).length > 0;
  }

  /** The subset of `userIds` that assessed at least one sport. */
  async filterUserIdsWithAssessment(
    userIds: readonly string[],
  ): Promise<string[]> {
    const assessed = await this.getAssessmentsFor(userIds);
    return userIds.filter((id) => assessed.has(id));
  }

  /**
   * Read path for deck cards and the deck filter: level per sport (and discipline),
   * `null` = level open. Users without any assessment are absent.
   */
  async getSportLevelsFor(
    userIds: readonly string[],
  ): Promise<Map<string, SportLevel[]>> {
    const byUser = await this.getAssessmentsFor(userIds);
    return new Map(
      [...byUser].map(([id, list]) => [id, list.map(toSportLevel)]),
    );
  }

  private async getAssessmentsFor(
    userIds: readonly string[],
  ): Promise<Map<string, LevelAssessment[]>> {
    const rows = await this.repository.listByUserIds(userIds);
    const byUser = new Map<string, LevelAssessment[]>();
    for (const row of rows) {
      const assessment = toAssessment(row);
      if (assessment)
        byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), assessment]);
    }
    return new Map(
      [...byUser].map(([id, list]) => [id, sortAssessments(list)]),
    );
  }
}
