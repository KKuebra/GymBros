import type { DeckFilter, SportLevel } from "@gymbro/shared";
import {
  findFilterErrors,
  isEmptyFilter,
  matchesDeckFilter,
} from "../domain/deck-filter";

const NO_FILTER: DeckFilter = {
  sportIds: [],
  disciplineIds: [],
  levelFrom: null,
  levelTo: null,
  goals: [],
};
const BODYBUILDING_INTERMEDIATE_PRO: DeckFilter = {
  ...NO_FILTER,
  sportIds: ["bodybuilding"],
  levelFrom: 2,
  levelTo: 3,
};
const BODYBUILDING_ANY_LEVEL: DeckFilter = {
  ...NO_FILTER,
  sportIds: ["bodybuilding"],
};

function rated(
  sportId: SportLevel["sportId"],
  level: SportLevel["level"],
  disciplineId: string | null = null,
): SportLevel {
  return { sportId, disciplineId, level };
}

describe("matchesDeckFilter", () => {
  it("lets everyone pass an empty filter", () => {
    expect(matchesDeckFilter(NO_FILTER, { ratings: [], goals: [] })).toBe(true);
  });

  it("rejects someone who only boxes when bodybuilding is chosen", () => {
    const candidate = { ratings: [rated("martial", 3, "boxing")], goals: [] };

    expect(matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, candidate)).toBe(
      false,
    );
  });

  it("accepts the chosen sport at the edges of the level range", () => {
    const at = (level: SportLevel["level"]) => ({
      ratings: [rated("bodybuilding", level)],
      goals: [],
    });

    expect([
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at(1)),
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at(2)),
      matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, at(3)),
    ]).toEqual([false, true, true]);
  });

  it("never matches an open level when a level range is set", () => {
    const candidate = { ratings: [rated("bodybuilding", null)], goals: [] };

    expect(matchesDeckFilter(BODYBUILDING_INTERMEDIATE_PRO, candidate)).toBe(
      false,
    );
  });

  it("matches any level, an open one included, for a sport without range", () => {
    expect([
      matchesDeckFilter(BODYBUILDING_ANY_LEVEL, {
        ratings: [rated("bodybuilding", null)],
        goals: [],
      }),
      matchesDeckFilter(BODYBUILDING_ANY_LEVEL, {
        ratings: [rated("bodybuilding", 1)],
        goals: [],
      }),
      matchesDeckFilter(BODYBUILDING_ANY_LEVEL, {
        ratings: [rated("powerlifting", 3)],
        goals: [],
      }),
    ]).toEqual([true, true, false]);
  });

  it("counts every discipline of the chosen sport", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["endurance"],
      levelFrom: 3,
      levelTo: 3,
    };
    const candidate = {
      ratings: [
        rated("endurance", 1, "running"),
        rated("endurance", 3, "cycling"),
      ],
      goals: [],
    };

    expect(matchesDeckFilter(filter, candidate)).toBe(true);
  });

  it("applies the level range to the chosen sport, not to other sports", () => {
    const candidate = {
      ratings: [rated("bodybuilding", 1), rated("martial", 3, "boxing")],
      goals: [],
    };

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
    const ratings = [rated("bodybuilding", 3)];

    expect([
      matchesDeckFilter(filter, { ratings, goals: ["muscle_gain"] }),
      matchesDeckFilter(filter, { ratings, goals: ["endurance"] }),
    ]).toEqual([true, false]);
  });
});

describe("matchesDeckFilter with a discipline", () => {
  const BOXING: DeckFilter = {
    ...NO_FILTER,
    sportIds: ["martial"],
    disciplineIds: ["boxing"],
  };

  it("passes only people who assessed exactly that discipline", () => {
    expect([
      matchesDeckFilter(BOXING, {
        ratings: [rated("martial", 2, "boxing")],
        goals: [],
      }),
      matchesDeckFilter(BOXING, {
        ratings: [rated("martial", 2, "bjj")],
        goals: [],
      }),
    ]).toEqual([true, false]);
  });

  it("applies the level range to the assessment of that discipline", () => {
    const filter: DeckFilter = { ...BOXING, levelFrom: 2, levelTo: 3 };
    const ratings = [rated("martial", 1, "boxing"), rated("martial", 3, "bjj")];

    expect(matchesDeckFilter(filter, { ratings, goals: [] })).toBe(false);
  });

  it("does not match an open level inside a level range", () => {
    const filter: DeckFilter = { ...BOXING, levelFrom: 1, levelTo: 3 };
    const ratings = [rated("martial", null, "boxing")];

    expect(matchesDeckFilter(filter, { ratings, goals: [] })).toBe(false);
  });

  it("accepts any discipline of the sport when none is chosen", () => {
    const filter: DeckFilter = { ...NO_FILTER, sportIds: ["martial"] };

    expect(
      matchesDeckFilter(filter, {
        ratings: [rated("martial", 1, "bjj")],
        goals: [],
      }),
    ).toBe(true);
  });
});

describe("matchesDeckFilter with several sports", () => {
  const BODYBUILDING_OR_BOXING_OR_RUNNING: DeckFilter = {
    ...NO_FILTER,
    sportIds: ["bodybuilding", "martial", "endurance"],
    disciplineIds: ["boxing"],
  };

  it("passes someone who did any one of the selected sports", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["bodybuilding", "hyrox"],
    };

    expect([
      matchesDeckFilter(filter, {
        ratings: [rated("hyrox", null)],
        goals: [],
      }),
      matchesDeckFilter(filter, {
        ratings: [rated("bodybuilding", 1)],
        goals: [],
      }),
      matchesDeckFilter(filter, {
        ratings: [rated("powerlifting", 1)],
        goals: [],
      }),
    ]).toEqual([true, true, false]);
  });

  it("counts a whole sport when none of its disciplines is chosen", () => {
    const candidate = (rating: SportLevel) => ({
      ratings: [rating],
      goals: [],
    });

    expect([
      matchesDeckFilter(
        BODYBUILDING_OR_BOXING_OR_RUNNING,
        candidate(rated("endurance", 1, "swimming")),
      ),
      matchesDeckFilter(
        BODYBUILDING_OR_BOXING_OR_RUNNING,
        candidate(rated("martial", 1, "boxing")),
      ),
      matchesDeckFilter(
        BODYBUILDING_OR_BOXING_OR_RUNNING,
        candidate(rated("martial", 1, "bjj")),
      ),
    ]).toEqual([true, true, false]);
  });

  it("keeps the discipline choice of one sport from narrowing another", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial", "endurance"],
      disciplineIds: ["boxing", "running"],
    };

    expect([
      matchesDeckFilter(filter, {
        ratings: [rated("endurance", 1, "cycling")],
        goals: [],
      }),
      matchesDeckFilter(filter, {
        ratings: [rated("endurance", 1, "running")],
        goals: [],
      }),
    ]).toEqual([false, true]);
  });

  it("accepts the level range if any matching assessment is in range", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["bodybuilding", "hyrox"],
      levelFrom: 3,
      levelTo: 3,
    };
    const ratings = [rated("bodybuilding", 1), rated("hyrox", 3)];

    expect(matchesDeckFilter(filter, { ratings, goals: [] })).toBe(true);
  });

  it("ignores in-range assessments of sports that are not selected", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["bodybuilding", "hyrox"],
      levelFrom: 3,
      levelTo: 3,
    };
    const ratings = [rated("bodybuilding", 1), rated("powerlifting", 3)];

    expect(matchesDeckFilter(filter, { ratings, goals: [] })).toBe(false);
  });

  it("never matches an open level inside a level range", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["bodybuilding", "hyrox"],
      levelFrom: 1,
      levelTo: 3,
    };

    expect(
      matchesDeckFilter(filter, {
        ratings: [rated("hyrox", null)],
        goals: [],
      }),
    ).toBe(false);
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
      levelFrom: 3,
      levelTo: 1,
    };

    expect(findFilterErrors(reversed)).toEqual([
      { field: "levelTo", code: "RANGE_INVALID" },
    ]);
  });

  it("accepts a sport without a level range", () => {
    expect(findFilterErrors(BODYBUILDING_ANY_LEVEL)).toEqual([]);
  });

  it("requires the other end of a half-set level range", () => {
    expect([
      findFilterErrors({ ...BODYBUILDING_ANY_LEVEL, levelFrom: 1 }),
      findFilterErrors({ ...BODYBUILDING_ANY_LEVEL, levelTo: 2 }),
    ]).toEqual([
      [{ field: "levelTo", code: "REQUIRED" }],
      [{ field: "levelFrom", code: "REQUIRED" }],
    ]);
  });

  it("rejects levels without a sport", () => {
    const orphan: DeckFilter = { ...NO_FILTER, levelFrom: 1 };

    expect(findFilterErrors(orphan)).toEqual([
      { field: "levelFrom", code: "NOT_ALLOWED_WITHOUT_SPORT" },
    ]);
  });
});

describe("findFilterErrors for disciplines", () => {
  it("accepts a discipline of the chosen sport", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["endurance"],
      disciplineIds: ["running"],
    };

    expect(findFilterErrors(filter)).toEqual([]);
  });

  it("rejects a discipline that belongs to another sport", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["endurance"],
      disciplineIds: ["boxing"],
    };

    expect(findFilterErrors(filter)).toEqual([
      { field: "disciplineIds", code: "INVALID_VALUE" },
    ]);
  });

  it("rejects a discipline for a sport without disciplines", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["bodybuilding"],
      disciplineIds: ["boxing"],
    };

    expect(findFilterErrors(filter)).toEqual([
      { field: "disciplineIds", code: "INVALID_VALUE" },
    ]);
  });

  it("accepts disciplines of several selected sports", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial", "endurance", "hyrox"],
      disciplineIds: ["boxing", "running"],
    };

    expect(findFilterErrors(filter)).toEqual([]);
  });

  it("rejects a discipline of a sport that is not selected", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial", "hyrox"],
      disciplineIds: ["boxing", "running"],
    };

    expect(findFilterErrors(filter)).toEqual([
      { field: "disciplineIds", code: "INVALID_VALUE" },
    ]);
  });

  it("rejects an unknown discipline", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial"],
      disciplineIds: ["parkour"],
    };

    expect(findFilterErrors(filter)).toEqual([
      { field: "disciplineIds", code: "INVALID_VALUE" },
    ]);
  });

  it("rejects a discipline without a sport", () => {
    expect(
      findFilterErrors({ ...NO_FILTER, disciplineIds: ["boxing"] }),
    ).toEqual([{ field: "disciplineIds", code: "NOT_ALLOWED_WITHOUT_SPORT" }]);
  });
});

describe("isEmptyFilter", () => {
  it("is empty without sports and goals", () => {
    expect(isEmptyFilter(NO_FILTER)).toBe(true);
  });

  it("is not empty with a goal", () => {
    expect(isEmptyFilter({ ...NO_FILTER, goals: ["strength"] })).toBe(false);
  });
});
