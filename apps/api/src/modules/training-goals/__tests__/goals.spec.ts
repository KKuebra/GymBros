import { sortByGoalOrder, toTrainingGoal } from "../domain/goals";

describe("training goals", () => {
  it("narrows a known value to a goal", () => {
    expect(toTrainingGoal("muscle_gain")).toBe("muscle_gain");
  });

  it("rejects an unknown value", () => {
    expect(toTrainingGoal("flying")).toBeUndefined();
  });

  it("orders goals by the fixed list order", () => {
    expect(
      sortByGoalOrder(["general_fitness", "strength", "muscle_gain"]),
    ).toEqual(["muscle_gain", "strength", "general_fitness"]);
  });
});
