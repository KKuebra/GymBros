import {
  findDuplicateCategory,
  sortByCategoryOrder,
  toLevelRating,
} from "../domain/ratings";

describe("level ratings", () => {
  it("finds a category that appears twice", () => {
    expect(
      findDuplicateCategory([
        { category: "boxing", level: "pro" },
        { category: "boxing", level: "beginner" },
      ]),
    ).toBe("boxing");
  });

  it("finds no duplicate in distinct categories", () => {
    expect(
      findDuplicateCategory([
        { category: "boxing", level: "pro" },
        { category: "cardio", level: "pro" },
      ]),
    ).toBeUndefined();
  });

  it("orders by the fixed category order of the form", () => {
    const sorted = sortByCategoryOrder([
      { category: "strength", level: "pro" },
      { category: "bodybuilding", level: "beginner" },
    ]);

    expect(sorted.map((rating) => rating.category)).toEqual([
      "bodybuilding",
      "strength",
    ]);
  });

  it("ignores stored values outside the contract", () => {
    expect(toLevelRating("yoga", "pro")).toBeUndefined();
    expect(toLevelRating("boxing", "legend")).toBeUndefined();
  });
});
