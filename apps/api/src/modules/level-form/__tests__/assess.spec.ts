import { assess, evaluate } from "../domain/assess";
import type { Score } from "../domain/assess";

const open = { kind: "level", level: null };
const level = (value: 1 | 2 | 3) => ({ kind: "level", level: value });
const askFollowUp = { kind: "follow-up-required" };

describe("assess (port of the HTML sketch)", () => {
  it.each<[Score[], unknown]>([
    [[1, 1, 2], level(1)],
    [[2, 2, 1], level(2)],
    [[3, 3, 2], level(3)],
    [[3, 3, 3], level(3)],
    [[2, 2, 2], level(2)],
  ])(
    "%j settles on the middle value without a follow-up",
    (answers, outcome) => {
      expect(assess(answers)).toEqual(outcome);
    },
  );

  it("asks the follow-up when the three answers cover all three levels", () => {
    expect(assess([1, 2, 3])).toEqual(askFollowUp);
  });

  it("asks the follow-up when two valid answers differ", () => {
    expect(assess([2, null, 3])).toEqual(askFollowUp);
  });

  it("lets the follow-up answer break the tie (1 -> beginner)", () => {
    expect(assess([1, 2, 3], 1)).toEqual(level(1));
  });

  it("lets the follow-up answer break the tie (3 -> advanced)", () => {
    expect(assess([1, 2, 3], 3)).toEqual(level(3));
  });

  it("takes the middle of two differing answers and the follow-up", () => {
    expect(assess([2, null, 3], 3)).toEqual(level(3));
    expect(assess([3, null, 2], 2)).toEqual(level(2));
  });

  it("leaves the level open when the follow-up is skipped", () => {
    expect(assess([1, 2, 3], null)).toEqual(open);
  });

  it("takes the common level of two agreeing valid answers", () => {
    expect(assess([2, null, 2])).toEqual(level(2));
  });

  it("leaves the level open with fewer than two valid answers", () => {
    expect(assess([null, 2, null])).toEqual(open);
    expect(assess([null, null, null])).toEqual(open);
  });

  it("rates beginner when the person needs help (autonomy question), whatever the rest", () => {
    expect(assess([3, 1, 3])).toEqual(level(1));
    expect(assess([null, 1, null])).toEqual(level(1));
  });
});

describe("evaluate", () => {
  it("does not use a follow-up that was not needed", () => {
    expect(evaluate([2, 2, 3], 1)).toEqual({
      kind: "level",
      level: 2,
      usedFollowUp: false,
    });
  });

  it("reports that the follow-up decided the level", () => {
    expect(evaluate([1, 2, 3], 3)).toEqual({
      kind: "level",
      level: 3,
      usedFollowUp: true,
    });
  });

  it("asks for the follow-up while it is missing", () => {
    expect(evaluate([1, 2, 3], undefined)).toEqual(askFollowUp);
  });
});
