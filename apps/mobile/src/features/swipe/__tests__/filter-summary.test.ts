import { i18n } from "@/shared/i18n";
import type { DeckFilter } from "../api/deck-filter.api";
import { describeFilter, removeChip } from "../model/filter-summary";

const NO_FILTER: DeckFilter = {
  sportId: null,
  disciplineId: null,
  levelFrom: null,
  levelTo: null,
  goals: [],
};

const labels = (filter: DeckFilter): string[] =>
  describeFilter(filter, i18n.t).map((chip) => chip.label);

describe("describeFilter", () => {
  it("names sport, level range (by short level names) and goals as chips", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportId: "bodybuilding",
      levelFrom: 2,
      levelTo: 3,
      goals: ["muscle_gain", "strength"],
    };

    expect(labels(filter)).toEqual([
      "Bodybuilding",
      "Erfahren – Fortgeschritten",
      "Muskelaufbau",
      "Kraft",
    ]);
  });

  it("joins sport and discipline in one chip", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportId: "martial",
      disciplineId: "boxing",
    };

    expect(labels(filter)).toEqual(["Kampfsport · Boxen"]);
  });

  it("names a one-level range once by its short level name", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportId: "martial",
      levelFrom: 3,
      levelTo: 3,
    };

    expect(labels(filter)).toEqual(["Kampfsport", "Fortgeschritten"]);
  });

  it("leads the sport chip with its emoji and goal chips with their goal", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportId: "martial",
      disciplineId: "bjj",
      goals: ["strength"],
    };

    expect(describeFilter(filter, i18n.t).map((chip) => chip.lead)).toEqual([
      { kind: "emoji", emoji: "🥋" },
      { kind: "goal", goal: "strength" },
    ]);
  });

  it("lists only goals when no sport is chosen", () => {
    expect(labels({ ...NO_FILTER, goals: ["mobility"] })).toEqual([
      "Beweglichkeit",
    ]);
  });
});

describe("removeChip", () => {
  const filter: DeckFilter = {
    sportId: "martial",
    disciplineId: "boxing",
    levelFrom: 1,
    levelTo: 2,
    goals: ["strength", "endurance"],
  };

  it("drops discipline and level range together with the sport", () => {
    expect(removeChip(filter, "sport")).toEqual({
      ...NO_FILTER,
      goals: ["strength", "endurance"],
    });
  });

  it("drops only the level range", () => {
    expect(removeChip(filter, "level")).toEqual({
      ...filter,
      levelFrom: null,
      levelTo: null,
    });
  });

  it("drops only the chosen goal", () => {
    expect(removeChip(filter, "goal:strength").goals).toEqual(["endurance"]);
  });
});
