import { QUESTION_COUNT } from "@/shared/api";
import type {
  AnswerChoice,
  Sport,
  SportId,
  SubmitLevelAssessmentRequest,
} from "@/shared/api";

/** What the person has picked so far on the questionnaire screen. */
export interface Draft {
  readonly sportId: SportId | undefined;
  readonly disciplineId: string | undefined;
  /** One entry per regular question, `undefined` = not answered yet. */
  readonly answers: readonly (AnswerChoice | undefined)[];
  /** The API asked the follow-up question. */
  readonly followUpAsked: boolean;
  readonly followUp: AnswerChoice | undefined;
}

export const EMPTY_DRAFT: Draft = {
  sportId: undefined,
  disciplineId: undefined,
  answers: Array.from({ length: QUESTION_COUNT }, () => undefined),
  followUpAsked: false,
  followUp: undefined,
};

/** A new sport clears the discipline and every answer. */
export function chooseSport(sportId: SportId): Draft {
  return { ...EMPTY_DRAFT, sportId };
}

/** A new discipline clears every answer (the questions can differ per discipline). */
export function chooseDiscipline(draft: Draft, disciplineId: string): Draft {
  return { ...EMPTY_DRAFT, sportId: draft.sportId, disciplineId };
}

/** Changing a regular answer invalidates an asked follow-up. */
export function chooseAnswer(
  draft: Draft,
  index: number,
  choice: AnswerChoice,
): Draft {
  return {
    ...draft,
    answers: draft.answers.map((answer, i) => (i === index ? choice : answer)),
    followUpAsked: false,
    followUp: undefined,
  };
}

export function chooseFollowUp(draft: Draft, choice: AnswerChoice): Draft {
  return { ...draft, followUp: choice };
}

export function askFollowUp(draft: Draft): Draft {
  return { ...draft, followUpAsked: true };
}

/** Whether the questions of this sport (and discipline) are visible yet. */
export function showsQuestions(
  draft: Draft,
  sport: Sport | undefined,
): boolean {
  if (!sport) return false;
  return !sport.disciplines || draft.disciplineId !== undefined;
}

/** Ready to submit: questions shown, all answered, follow-up answered when asked. */
export function toRequest(
  draft: Draft,
  sport: Sport | undefined,
): SubmitLevelAssessmentRequest | undefined {
  if (!sport || !showsQuestions(draft, sport)) return undefined;
  const answers = draft.answers.filter((a) => a !== undefined);
  if (answers.length !== QUESTION_COUNT) return undefined;
  if (draft.followUpAsked && draft.followUp === undefined) return undefined;
  return {
    sportId: sport.id,
    ...(draft.disciplineId === undefined
      ? {}
      : { disciplineId: draft.disciplineId }),
    answers,
    ...(draft.followUpAsked && draft.followUp !== undefined
      ? { followUp: draft.followUp }
      : {}),
  };
}
