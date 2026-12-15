import { QUESTION_COUNT, SKIP_ANSWER_ID, SPORTS } from "@gymbro/shared";
import type {
  FieldError,
  LevelQuestion,
  Sport,
  SubmitLevelAssessmentRequest,
} from "@gymbro/shared";
import type { Score } from "./assess";

/** A request checked against the questionnaire catalogue, answers turned into scores. */
export interface ResolvedSubmission {
  readonly sportId: Sport["id"];
  readonly disciplineId: string | null;
  readonly scores: readonly Score[];
  /** `undefined` = the follow-up was not answered. */
  readonly followUpScore: Score | undefined;
}

export type SubmissionResult =
  | { readonly ok: true; readonly submission: ResolvedSubmission }
  | { readonly ok: false; readonly errors: readonly FieldError[] };

/** Validates sport, discipline and answer ids against the catalogue. */
export function resolveSubmission(
  request: SubmitLevelAssessmentRequest,
): SubmissionResult {
  const sport = SPORTS.find((candidate) => candidate.id === request.sportId);
  if (!sport) return fail([{ field: "sportId", code: "INVALID_VALUE" }]);

  const disciplineErrors = checkDiscipline(sport, request.disciplineId);
  if (disciplineErrors.length > 0) return fail(disciplineErrors);

  const questions = questionsFor(sport, request.disciplineId);
  const scores = request.answers.map((choice, index) =>
    scoreOf(questions[index], choice),
  );
  const errors = scores.flatMap((score, index) =>
    score === undefined
      ? [{ field: `answers[${index}]`, code: "INVALID_VALUE" }]
      : [],
  );
  const followUpScore =
    request.followUp === undefined
      ? undefined
      : scoreOf(sport.extra, request.followUp);
  if (followUpScore === undefined && request.followUp !== undefined)
    errors.push({ field: "followUp", code: "INVALID_VALUE" });
  if (errors.length > 0) return fail(errors);

  return {
    ok: true,
    submission: {
      sportId: sport.id,
      disciplineId: request.disciplineId ?? null,
      scores: scores.map((score) => score ?? null),
      followUpScore,
    },
  };
}

function fail(errors: readonly FieldError[]): SubmissionResult {
  return { ok: false, errors };
}

function checkDiscipline(
  sport: Sport,
  disciplineId: string | undefined,
): FieldError[] {
  const field = "disciplineId";
  if (!sport.disciplines)
    return disciplineId === undefined ? [] : [{ field, code: "NOT_ALLOWED" }];
  if (disciplineId === undefined) return [{ field, code: "REQUIRED" }];
  const known = sport.disciplines.some((d) => d.id === disciplineId);
  return known ? [] : [{ field, code: "INVALID_VALUE" }];
}

/** The sport's regular questions, or the discipline's own set when it has one. */
export function questionsFor(
  sport: Sport,
  disciplineId: string | undefined,
): readonly LevelQuestion[] {
  const discipline = sport.disciplines?.find((d) => d.id === disciplineId);
  return (discipline?.questions ?? sport.questions).slice(0, QUESTION_COUNT);
}

/** Score of an answer id; `null` for skip, `undefined` when the id is not an option. */
function scoreOf(
  question: LevelQuestion | undefined,
  choice: string,
): Score | undefined {
  if (choice === SKIP_ANSWER_ID) return null;
  return question?.options.find((option) => option.id === choice)?.score;
}
