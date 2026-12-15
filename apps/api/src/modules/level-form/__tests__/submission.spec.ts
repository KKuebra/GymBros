import { SKIP_ANSWER_ID, SPORTS } from "@gymbro/shared";
import { evaluate } from "../domain/assess";
import { questionsFor, resolveSubmission } from "../domain/submission";

function sportNamed(id: string) {
  const sport = SPORTS.find((candidate) => candidate.id === id);
  if (!sport) throw new Error(`Unknown sport ${id}`);
  return sport;
}

/** The documented examples: sport, answer scores in order, follow-up score. */
function levelFor(scores: number[], followUp?: number | null) {
  const result = resolveSubmission({
    sportId: "bodybuilding",
    answers: scores.map((score, i) => `bodybuilding.q${i + 1}.${score}`),
    ...(followUp === undefined
      ? {}
      : {
          followUp:
            followUp === null
              ? SKIP_ANSWER_ID
              : `bodybuilding.extra.${followUp}`,
        }),
  });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return evaluate(result.submission.scores, result.submission.followUpScore);
}

describe("examples from docs/shared/reference/level-assessment.md", () => {
  it("Bodybuilding 1 · 1 · 2 -> Anfänger", () => {
    expect(levelFor([1, 1, 2])).toMatchObject({ kind: "level", level: 1 });
  });

  it("Bodybuilding 2 · 2 · 1 -> Mit Trainingserfahrung", () => {
    expect(levelFor([2, 2, 1])).toMatchObject({ kind: "level", level: 2 });
  });

  it("Bodybuilding 3 · 3 · 2 -> Fortgeschritten", () => {
    expect(levelFor([3, 3, 2])).toMatchObject({ kind: "level", level: 3 });
  });

  it("Bodybuilding 1 · 2 · 3 -> follow-up question, then 1 -> Anfänger", () => {
    expect(levelFor([1, 2, 3])).toEqual({ kind: "follow-up-required" });
    expect(levelFor([1, 2, 3], 1)).toMatchObject({ kind: "level", level: 1 });
  });

  it("Bodybuilding 1 · 2 · 3 -> follow-up question, then 3 -> Fortgeschritten", () => {
    expect(levelFor([1, 2, 3])).toEqual({ kind: "follow-up-required" });
    expect(levelFor([1, 2, 3], 3)).toMatchObject({ kind: "level", level: 3 });
  });

  it("Bodybuilding 1 · 2 · 3, follow-up skipped -> Level offen", () => {
    expect(levelFor([1, 2, 3], null)).toMatchObject({
      kind: "level",
      level: null,
    });
  });

  it("Kampfsport -> BJJ shows the question about practice rounds", () => {
    const [first] = questionsFor(sportNamed("martial"), "bjj");

    expect(first?.prompt).toBe("Wie sehen deine Übungsrunden meist aus?");
  });

  it("Kampfsport -> Boxen shows the question about partner drills", () => {
    const [first] = questionsFor(sportNamed("martial"), "boxing");

    expect(first?.prompt).toBe("Wie sehen deine Partnerübungen meist aus?");
  });
});

describe("resolveSubmission", () => {
  const fitnessAnswers = ["fitness.q1.1", "fitness.q2.2", "fitness.q3.3"];

  it("accepts the skip answer as a missing value", () => {
    const result = resolveSubmission({
      sportId: "fitness",
      answers: [SKIP_ANSWER_ID, "fitness.q2.2", "fitness.q3.3"],
    });

    expect(result).toMatchObject({
      ok: true,
      submission: { scores: [null, 2, 3], disciplineId: null },
    });
  });

  it("rejects an answer id that belongs to another question", () => {
    const result = resolveSubmission({
      sportId: "fitness",
      answers: ["fitness.q2.1", "fitness.q2.2", "fitness.q3.3"],
    });

    expect(result).toEqual({
      ok: false,
      errors: [{ field: "answers[0]", code: "INVALID_VALUE" }],
    });
  });

  it("rejects an unknown follow-up answer", () => {
    const result = resolveSubmission({
      sportId: "fitness",
      answers: fitnessAnswers,
      followUp: "nonsense",
    });

    expect(result).toEqual({
      ok: false,
      errors: [{ field: "followUp", code: "INVALID_VALUE" }],
    });
  });

  it("requires a discipline for martial arts and endurance", () => {
    const result = resolveSubmission({
      sportId: "martial",
      answers: fitnessAnswers,
    });

    expect(result).toEqual({
      ok: false,
      errors: [{ field: "disciplineId", code: "REQUIRED" }],
    });
  });

  it("rejects a discipline for a sport without disciplines", () => {
    const result = resolveSubmission({
      sportId: "fitness",
      disciplineId: "boxing",
      answers: fitnessAnswers,
    });

    expect(result).toEqual({
      ok: false,
      errors: [{ field: "disciplineId", code: "NOT_ALLOWED" }],
    });
  });

  it("rejects a discipline of another sport", () => {
    const result = resolveSubmission({
      sportId: "endurance",
      disciplineId: "boxing",
      answers: fitnessAnswers,
    });

    expect(result).toMatchObject({ ok: false });
  });
});
