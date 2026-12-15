import { toggleGoal } from "../model/goals";

describe("toggleGoal", () => {
  it("adds a goal in list order", () => {
    expect(toggleGoal(["strength"], "muscle_gain")).toEqual([
      "muscle_gain",
      "strength",
    ]);
  });

  it("removes a selected goal", () => {
    expect(toggleGoal(["muscle_gain", "strength"], "muscle_gain")).toEqual([
      "strength",
    ]);
  });
});
