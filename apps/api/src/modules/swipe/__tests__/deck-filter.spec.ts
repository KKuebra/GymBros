import type { DeckFilter } from "@gymbro/shared";
import {
  findFilterErrors,
  isEmptyFilter,
  matchesDeckFilter,
} from "../domain/deck-filter";

const NO_FILTER: DeckFilter = {
  category: null,
  levelFrom: null,
  levelTo: null,
  goals: [],
};
const BODYBUILDING_INTERMEDIATE_PRO: DeckFilter = {
  ...NO_FILTER,
  category: "bodybuilding",
  levelFrom: "intermediate",
  levelTo: "pro",
};

describe("matchesDeckFilter", () => {
  it("lets everyone pass an empty filter", () => {
    expect(matchesDeckFilter(NO_FILTER, { ratings: [], goals: [] })).toBe(true);
  });

  it("rejects someone who only boxes when bodybuilding is chosen", () => {
    const candidate = {
      ratings: [{ category: "boxing", level: "pro" }],
      goals: [],
    } as const;

    expect(matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, candidate)).toBe(
      false,
    );
  });

  it("accepts the chosen sport at the edges of the level range", () => {
    const at = (level: "beginner" | "intermediate" | "pro") => ({
      ratings: [{ category: "bodybuilding" as const, level }],
      goals: [],
    });

    expect([
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at("beginner")),
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at("intermediate")),
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at("pro")),
    ]).toEqual([false, true, true]);
  });

  it("applies the level range to the chosen sport, not to other sports", () => {
    const candidate = {
      ratings: [
        { category: "bodybuilding", level: "beginner" },
        { category: "boxing", level: "pro" },
      ],
      goals: [],
    } as const;

    expect(matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, candidate)).toBe(
      false,
    );
  });

  it("needs at least one shared goal", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      goals: ["muscle_gain", "strength"],
    };

    expect([
      matchesDeckFilter(filter, {
        ratings: [],
        goals: ["strength", "mobility"],
      }),
      matchesDeckFilter(filter, { ratings: [], goals: ["mobility"] }),
      matchesDeckFilter(filter, { ratings: [], goals: [] }),
    ]).toEqual([true, false, false]);
  });

  it("combines sport, level and goals", () => {
    const filter: DeckFilter = {
      ...BODYBUILDING_INTERMEDIATE_PRO,
      goals: ["muscle_gain"],
    };
    const ratings = [{ category: "bodybuilding", level: "pro" }] as const;

    expect([
      matchesDeckFilter(filter, { ratings, goals: ["muscle_gain"] }),
      matchesDeckFilter(filter, { ratings, goals: ["endurance"] }),
    ]).toEqual([true, false]);
  });
});

describe("findFilterErrors", () => {
  it("accepts a sport with an ordered range", () => {
    expect(findFilterErrors(BODYBUILDING_INTERMEDIATE_PRO)).toEqual([]);
  });

  it("accepts a filter with goals only", () => {
    expect(findFilterErrors({ ...NO_FILTER, goals: ["strength"] })).toEqual([]);
  });

  it("rejects a reversed range", () => {
    const reversed: DeckFilter = {
      ...BODYBUILDING_INTERMEDIATE_PRO,
      levelFrom: "pro",
      levelTo: "beginner",
    };

    expect(findFilterErrors(reversed)).toEqual([
      { field: "levelTo", code: "RANGE_INVALID" },
    ]);
  });

  it("requires both levels with a sport", () => {
    const missing: DeckFilter = { ...NO_FILTER, category: "boxing" };

    expect(findFilterErrors(missing)).toEqual([
      { field: "levelFrom", code: "REQUIRED" },
      { field: "levelTo", code: "REQUIRED" },
    ]);
  });

  it("rejects levels without a sport", () => {
    const orphan: DeckFilter = { ...NO_FILTER, levelFrom: "beginner" };

    expect(findFilterErrors(orphan)).toEqual([
      { field: "levelFrom", code: "NOT_ALLOWED_WITHOUT_CATEGORY" },
    ]);
  });
});

describe("isEmptyFilter", () => {
  it("is empty without sport and goals", () => {
    expect(isEmptyFilter(NO_FILTER)).toBe(true);
  });

  it("is not empty with a goal", () => {
    expect(isEmptyFilter({ ...NO_FILTER, goals: ["strength"] })).toBe(false);
  });
});
