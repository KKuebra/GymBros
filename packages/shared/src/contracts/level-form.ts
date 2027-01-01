import type { SportId, TrainingLevel } from "./level-catalogue.js";

/** An answer option id of the question, or `SKIP_ANSWER_ID`. */
export type AnswerChoice = string;

/** The stored questionnaire result for one sport (and discipline). */
export interface LevelAssessment {
  readonly sportId: SportId;
  readonly disciplineId: string | null;
  readonly answers: readonly AnswerChoice[];
  /** Answer of the follow-up question; `null` when it was not asked. */
  readonly followUp: AnswerChoice | null;
  /** `null` = level still open. */
  readonly level: TrainingLevel | null;
}

export interface LevelAssessmentsResponse {
  readonly assessments: readonly LevelAssessment[];
}

export interface SubmitLevelAssessmentRequest {
  readonly sportId: SportId;
  /** Required for sports with disciplines, forbidden for the others. */
  readonly disciplineId?: string;
  /** One answer per regular question, in question order. */
  readonly answers: readonly AnswerChoice[];
  /** Answer to the follow-up question once the API asked for it. */
  readonly followUp?: AnswerChoice;
}

/** `follow-up-required`: nothing stored yet, ask the sport's follow-up question and submit again. */
export type SubmitLevelAssessmentResponse =
  | { readonly status: "follow-up-required" }
  | { readonly status: "assessed"; readonly assessment: LevelAssessment };
