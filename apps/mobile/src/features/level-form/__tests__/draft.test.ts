import { SPORTS } from "@/shared/api";
import {
  askFollowUp,
  chooseAnswer,
  chooseDiscipline,
  chooseFollowUp,
  chooseSport,
  EMPTY_DRAFT,
  showsQuestions,
  toRequest,
} from "../model/draft";
import { findDiscipline, findSport, questionsFor } from "../model/catalogue";

const martial = findSport("martial");
const bodybuilding = findSport("bodybuilding");

function firstPromptFor(disciplineId: string): string | undefined {
  if (!martial) return undefined;
  return questionsFor(martial, findDiscipline(martial, disciplineId))[0]
    ?.prompt;
}

describe("questionnaire catalogue in the app", () => {
  it("offers every sport of the questionnaire", () => {
    expect(SPORTS.map((sport) => sport.id)).toHaveLength(8);
  });

  it("asks BJJ about practice rounds (Kampfsport -> BJJ / Grappling)", () => {
    expect(firstPromptFor("bjj")).toBe(
      "Wie sehen deine Übungsrunden meist aus?",
    );
  });

  it("asks boxing about partner drills (Kampfsport -> Boxen)", () => {
    expect(firstPromptFor("boxing")).toBe(
      "Wie sehen deine Partnerübungen meist aus?",
    );
  });
});

describe("questionnaire draft", () => {
  it("shows the questions of a sport without discipline right away", () => {
    expect(showsQuestions(chooseSport("bodybuilding"), bodybuilding)).toBe(
      true,
    );
  });

  it("waits for the discipline before showing martial arts questions", () => {
    const draft = chooseSport("martial");

    expect(showsQuestions(draft, martial)).toBe(false);
    expect(showsQuestions(chooseDiscipline(draft, "bjj"), martial)).toBe(true);
  });

  it("resets the answers when the discipline changes (BJJ -> Boxen)", () => {
    const answered = chooseAnswer(
      chooseDiscipline(chooseSport("martial"), "bjj"),
      0,
      "martial.partner.grappling.2",
    );

    const switched = chooseDiscipline(answered, "boxing");

    expect(switched.answers).toEqual([undefined, undefined, undefined]);
    expect(switched.disciplineId).toBe("boxing");
  });

  it("resets discipline and answers when the sport changes", () => {
    const answered = chooseAnswer(
      chooseDiscipline(chooseSport("martial"), "bjj"),
      0,
      "martial.partner.grappling.2",
    );

    expect(chooseSport("bodybuilding")).toEqual({
      ...EMPTY_DRAFT,
      sportId: "bodybuilding",
    });
    expect(answered.disciplineId).toBe("bjj");
  });

  it("is not submittable before all three questions are answered", () => {
    const draft = chooseAnswer(
      chooseSport("bodybuilding"),
      0,
      "bodybuilding.q1.1",
    );

    expect(toRequest(draft, bodybuilding)).toBeUndefined();
  });

  it("builds the request from sport and answers; skip counts as an answer", () => {
    let draft = chooseSport("bodybuilding");
    draft = chooseAnswer(draft, 0, "bodybuilding.q1.1");
    draft = chooseAnswer(draft, 1, "skip");
    draft = chooseAnswer(draft, 2, "bodybuilding.q3.3");

    expect(toRequest(draft, bodybuilding)).toEqual({
      sportId: "bodybuilding",
      answers: ["bodybuilding.q1.1", "skip", "bodybuilding.q3.3"],
    });
  });

  it("includes the discipline for martial arts", () => {
    let draft = chooseDiscipline(chooseSport("martial"), "bjj");
    draft = chooseAnswer(draft, 0, "martial.partner.grappling.1");
    draft = chooseAnswer(draft, 1, "martial.guidance.1");
    draft = chooseAnswer(draft, 2, "martial.change.1");

    expect(toRequest(draft, martial)).toMatchObject({ disciplineId: "bjj" });
  });

  it("waits for the follow-up answer once the follow-up was asked", () => {
    let draft = chooseSport("bodybuilding");
    draft = chooseAnswer(draft, 0, "bodybuilding.q1.1");
    draft = chooseAnswer(draft, 1, "bodybuilding.q2.2");
    draft = askFollowUp(chooseAnswer(draft, 2, "bodybuilding.q3.3"));

    expect(toRequest(draft, bodybuilding)).toBeUndefined();
    expect(
      toRequest(chooseFollowUp(draft, "bodybuilding.extra.1"), bodybuilding),
    ).toMatchObject({ followUp: "bodybuilding.extra.1" });
  });

  it("drops an asked follow-up when a regular answer changes", () => {
    const asked = chooseFollowUp(
      askFollowUp(chooseSport("bodybuilding")),
      "bodybuilding.extra.1",
    );

    const changed = chooseAnswer(asked, 0, "bodybuilding.q1.2");

    expect(changed.followUpAsked).toBe(false);
    expect(changed.followUp).toBeUndefined();
  });
});
