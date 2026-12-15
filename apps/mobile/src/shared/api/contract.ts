// Wire types of the REST contract. The single source is @gymbro/shared; the app keeps its
// short names (Category, Rating, ProblemField) as aliases.
import type { ProblemDetails as SharedProblemDetails } from "@gymbro/shared";

export type {
  FieldError as ProblemField,
  Level,
  LevelCategory as Category,
  LevelRating as Rating,
  Photo,
  TokenPair,
  TrainingGoal,
} from "@gymbro/shared";
export {
  LEVEL_CATEGORIES as CATEGORIES,
  LEVELS,
  TRAINING_GOALS,
} from "@gymbro/shared";

/** The parts of a problem+json body the app reads. */
export type ProblemDetails = Pick<
  SharedProblemDetails,
  "status" | "code" | "errors"
>;
