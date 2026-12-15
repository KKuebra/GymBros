// Wire types of the REST contract. The single source is @gymbro/shared; the app keeps its
// short names (ProblemField) as aliases.
import type { ProblemDetails as SharedProblemDetails } from "@gymbro/shared";

export type {
  AnswerChoice,
  Discipline,
  FieldError as ProblemField,
  LevelAssessment,
  LevelAssessmentsResponse,
  LevelQuestion,
  Photo,
  Sport,
  SportId,
  SportLevel,
  SubmitLevelAssessmentRequest,
  SubmitLevelAssessmentResponse,
  TokenPair,
  TrainingGoal,
  TrainingLevel,
} from "@gymbro/shared";
export {
  QUESTION_COUNT,
  SKIP_ANSWER_ID,
  SPORTS,
  TRAINING_GOALS,
  TRAINING_LEVELS,
} from "@gymbro/shared";

/** The parts of a problem+json body the app reads. */
export type ProblemDetails = Pick<
  SharedProblemDetails,
  "status" | "code" | "errors"
>;
