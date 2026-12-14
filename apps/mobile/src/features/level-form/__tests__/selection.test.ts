import {
  hasAtLeastOneRating,
  ratingsFromSelection,
  selectionFromRatings,
} from "../model/selection";

describe("level selection", () => {
  it("returns ratings in the fixed category order and skips unrated ones", () => {
    const ratings = ratingsFromSelection({
      strength: "pro",
      boxing: "beginner",
    });

    expect(ratings).toEqual([
      { category: "boxing", level: "beginner" },
      { category: "strength", level: "pro" },
    ]);
  });

  it("round-trips stored ratings", () => {
    const ratings = [{ category: "cardio", level: "intermediate" }] as const;

    expect(ratingsFromSelection(selectionFromRatings(ratings))).toEqual(
      ratings,
    );
  });

  it("requires at least one rated category", () => {
    expect(hasAtLeastOneRating({})).toBe(false);
    expect(hasAtLeastOneRating({ cardio: "pro" })).toBe(true);
  });
});
