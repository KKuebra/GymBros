import { QUESTION_COUNT, SKIP_ANSWER_ID, SPORTS } from "@gymbro/shared";
import type { LevelQuestion } from "@gymbro/shared";

function allQuestions(): LevelQuestion[] {
  return SPORTS.flatMap((sport) => [
    ...sport.questions,
    sport.extra,
    ...(sport.disciplines ?? []).flatMap((d) => d.questions ?? []),
  ]);
}

describe("level questionnaire catalogue", () => {
  it("gives every sport three regular questions", () => {
    for (const sport of SPORTS)
      expect(sport.questions).toHaveLength(QUESTION_COUNT);
  });

  it("offers three options in score order for every question", () => {
    for (const question of allQuestions())
      expect(question.options.map((option) => option.score)).toEqual([1, 2, 3]);
  });

  it("uses unique option ids that never clash with the skip id", () => {
    // Questions shared by several sports are the same object, count them once.
    const questions = [...new Set(allQuestions())];
    const ids = questions.flatMap((q) => q.options.map((o) => o.id));

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(SKIP_ANSWER_ID);
  });

  it("keeps a known option id and text stable", () => {
    const [, autonomy] =
      SPORTS.find((s) => s.id === "bodybuilding")?.questions ?? [];

    expect(autonomy?.options[0]).toEqual({
      id: "bodybuilding.q2.1",
      score: 1,
      label: "Ich brauche dabei meistens Hilfe.",
    });
  });

  it("has disciplines only for martial arts and endurance", () => {
    const withDisciplines = SPORTS.filter((s) => s.disciplines).map(
      (s) => s.id,
    );

    expect(withDisciplines).toEqual(["martial", "endurance"]);
  });
});
