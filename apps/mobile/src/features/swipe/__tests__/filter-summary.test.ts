import { i18n } from "@/shared/i18n";
import type { DeckFilter } from "../api/deck-filter.api";
import { describeFilter, removeChip } from "../model/filter-summary";

const NO_FILTER: DeckFilter = {
  sportIds: [],
  disciplineIds: [],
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
      sportIds: ["bodybuilding"],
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

  it("shows one chip per sport", () => {
    expect(labels({ ...NO_FILTER, sportIds: ["hyrox", "martial"] })).toEqual([
      "HYROX",
      "Kampfsport",
    ]);
  });

  it("lists the chosen disciplines behind their sport", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial", "hyrox"],
      disciplineIds: ["boxing", "muaythai"],
    };

    expect(labels(filter)).toEqual(["Kampfsport: Boxen, Muay Thai", "HYROX"]);
  });

  it("summarises more than two disciplines with +N", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial"],
      disciplineIds: ["boxing", "muaythai", "bjj", "judo"],
    };

    expect(labels(filter)).toEqual(["Kampfsport: Boxen, Muay Thai +2"]);
  });

  it("collapses sports beyond the third into one +N chip", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: [
        "fitness",
        "bodybuilding",
        "powerlifting",
        "crossfit",
        "hyrox",
      ],
    };

    expect(labels(filter)).toEqual([
      "Fitness",
      "Bodybuilding",
      "Powerlifting",
      "+2",
    ]);
  });

  it("names a one-level range once by its short level name", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial"],
      levelFrom: 3,
      levelTo: 3,
    };

    expect(labels(filter)).toEqual(["Kampfsport", "Fortgeschritten"]);
  });

  it("leads a sport chip with its emoji, or the discipline emoji for a single discipline", () => {
    const filter: DeckFilter = {
      ...NO_FILTER,
      sportIds: ["martial", "hyrox"],
      disciplineIds: ["bjj"],
      goals: ["strength"],
    };

    expect(describeFilter(filter, i18n.t).map((chip) => chip.lead)).toEqual([
      { kind: "emoji", emoji: "🥋" },
      { kind: "emoji", emoji: "🏁" },
      { kind: "goal", goal: "strength" },
    ]);
  });

  it("lists only goals when no sport is chosen", () => {
    expect(labels({ ...NO_FILTER, goals: ["mobility"] })).toEqual([
      "Beweglichkeit",
    ]);
  });
});

describe("+N chip", () => {
  const many: DeckFilter = {
    ...NO_FILTER,
    sportIds: ["fitness", "bodybuilding", "powerlifting", "crossfit"],
  };

  it("opens the filter sheet instead of removing anything", () => {
    const chips = describeFilter(many, i18n.t);

    expect(chips.map((chip) => chip.action)).toEqual([
      "remove",
      "remove",
      "remove",
      "open",
    ]);
    expect(chips[3]?.label).toBe("+1");
  });

  it("leaves the filter untouched when its key is passed to removeChip", () => {
    expect(removeChip(many, "sports:more")).toEqual(many);
  });
});

describe("removeChip", () => {
  const filter: DeckFilter = {
    sportIds: ["hyrox", "martial"],
    disciplineIds: ["boxing"],
    levelFrom: 1,
    levelTo: 2,
    goals: ["strength", "endurance"],
  };

  it("drops a sport with its disciplines and keeps the other sport and the range", () => {
    expect(removeChip(filter, "sport:martial")).toEqual({
      ...filter,
      sportIds: ["hyrox"],
      disciplineIds: [],
    });
  });

  it("drops the level range together with the last sport", () => {
    const single = removeChip(
      removeChip(filter, "sport:martial"),
      "sport:hyrox",
    );

    expect(single).toEqual({ ...NO_FILTER, goals: ["strength", "endurance"] });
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
