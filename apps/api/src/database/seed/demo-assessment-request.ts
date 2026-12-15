import { SKIP_ANSWER_ID, SPORTS } from "@gymbro/shared";
import type { SubmitLevelAssessmentRequest } from "@gymbro/shared";
import { questionsFor } from "../../modules/level-form/domain/submission";
import type { DemoAssessment } from "./demo-data";

/** Builds the API request that picks, per question, the option with the demo score. */
export function toRequest(demo: DemoAssessment): SubmitLevelAssessmentRequest {
  const sport = SPORTS.find((candidate) => candidate.id === demo.sportId);
  if (!sport) throw new Error(`Unknown demo sport ${demo.sportId}.`);
  const questions = questionsFor(sport, demo.disciplineId);
  const answers = demo.scores.map((score, index) => {
    const option = questions[index]?.options[score - 1];
    if (!option) throw new Error(`No option ${score} for ${demo.sportId}.`);
    return option.id;
  });
  return {
    sportId: demo.sportId,
    ...(demo.disciplineId ? { disciplineId: demo.disciplineId } : {}),
    answers,
    ...(demo.followUp === undefined
      ? {}
      : { followUp: followUpAnswer(sport.extra.options, demo.followUp) }),
  };
}

function followUpAnswer(
  options: readonly { id: string }[],
  followUp: number | null,
): string {
  return followUp === null
    ? SKIP_ANSWER_ID
    : (options[followUp - 1]?.id ?? SKIP_ANSWER_ID);
}
