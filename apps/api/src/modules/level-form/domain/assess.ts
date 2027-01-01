import { AUTONOMY_QUESTION_INDEX } from "@gymbro/shared";
import type { TrainingLevel } from "@gymbro/shared";

/** Score of one answer; `null` = "Trifft auf mein Training nicht zu". */
export type Score = TrainingLevel | null;

export type AssessOutcome =
  | { readonly kind: "level"; readonly level: TrainingLevel | null }
  | { readonly kind: "follow-up-required" };

const BEGINNER: TrainingLevel = 1;

/**
 * Port of `assess` from docs/shared/reference/level-assessment.html (the source of truth).
 * `followUp`: `undefined` = not asked yet, `null` = skipped.
 */
export function assess(
  answers: readonly Score[],
  followUp?: Score,
): AssessOutcome {
  // "Ich brauche meistens Hilfe" on the autonomy question always means beginner.
  if (answers[AUTONOMY_QUESTION_INDEX] === BEGINNER) return levelOf(BEGINNER);
  const scores = answers.filter((score) => score !== null);
  if (scores.length < 2) return levelOf(null);

  const sorted = [...scores].sort((a, b) => a - b);
  if (!needsFollowUp(sorted)) return levelOf(medianOf(sorted));
  if (followUp === undefined) return { kind: "follow-up-required" };
  if (followUp === null) return levelOf(null);
  return levelOf(resolveWithFollowUp(sorted, followUp));
}

function levelOf(level: TrainingLevel | null): AssessOutcome {
  return { kind: "level", level };
}

/** Two answers that differ, or three answers that cover all three levels. */
function needsFollowUp(sorted: readonly TrainingLevel[]): boolean {
  const distinct = new Set(sorted).size;
  return (
    (sorted.length === 2 && distinct === 2) ||
    (sorted.length === 3 && distinct === 3)
  );
}

function medianOf(sorted: readonly TrainingLevel[]): TrainingLevel | null {
  return sorted[Math.floor(sorted.length / 2)] ?? null;
}

function resolveWithFollowUp(
  sorted: readonly TrainingLevel[],
  followUp: TrainingLevel,
): TrainingLevel | null {
  const all = [...sorted, followUp].sort((a, b) => a - b);
  // With one vote for each level, the fourth answer breaks the tie.
  if (all.length === 4 && all[1] !== all[2]) return followUp;
  return medianOf(all);
}

export type Evaluation =
  | {
      readonly kind: "level";
      readonly level: TrainingLevel | null;
      /** The follow-up answer took part in the result and is worth storing. */
      readonly usedFollowUp: boolean;
    }
  | { readonly kind: "follow-up-required" };

/** Scores the answers; asks for the follow-up only when the first answers do not settle the level. */
export function evaluate(
  answers: readonly Score[],
  followUp: Score | undefined,
): Evaluation {
  const first = assess(answers);
  if (first.kind === "level")
    return { kind: "level", level: first.level, usedFollowUp: false };
  const second = assess(answers, followUp);
  return second.kind === "level"
    ? { kind: "level", level: second.level, usedFollowUp: true }
    : second;
}
