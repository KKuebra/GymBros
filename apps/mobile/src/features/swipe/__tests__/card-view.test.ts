import { badgeRatings, ratingKey, seekLine } from "../model/card-view";
import type { SportLevel } from "@/shared/api";

const hyrox: SportLevel = { sportId: "hyrox", disciplineId: null, level: 2 };
const boxing: SportLevel = {
  sportId: "martial",
  disciplineId: "boxing",
  level: 3,
};
const fitness: SportLevel = {
  sportId: "fitness",
  disciplineId: null,
  level: null,
};

describe("seekLine", () => {
  it("joins the short names of the sought sports", () => {
    expect(
      seekLine([
        { sportId: "hyrox", disciplineId: null },
        { sportId: "endurance", disciplineId: "running" },
      ]),
    ).toBe("HYROX · Laufen");
  });

  it("is undefined when nothing is sought, so the pill is not shown", () => {
    expect(seekLine([])).toBeUndefined();
  });
});

describe("badgeRatings", () => {
  it("keeps at most the limit on the deck card", () => {
    expect(badgeRatings([hyrox, boxing, fitness], 2)).toEqual([hyrox, boxing]);
  });

  it("keeps all sports without a limit (profile detail)", () => {
    expect(badgeRatings([hyrox, boxing, fitness])).toHaveLength(3);
  });
});

describe("ratingKey", () => {
  it("tells a sport and its discipline apart", () => {
    expect(ratingKey(boxing)).toBe("martial/boxing");
    expect(ratingKey(hyrox)).toBe("hyrox/");
  });
});
