import { i18n } from "@/shared/i18n";
import { describeFilter } from "../model/filter-summary";

describe("describeFilter", () => {
  it("names sport, level range and goals in German", () => {
    const parts = describeFilter(
      {
        category: "bodybuilding",
        levelFrom: "intermediate",
        levelTo: "pro",
        goals: ["muscle_gain", "strength"],
      },
      i18n.t,
    );

    expect(parts).toEqual([
      "Bodybuilding",
      "Fortgeschritten bis Profi",
      "Muskelaufbau",
      "Kraft",
    ]);
  });

  it("names a one-level range once", () => {
    const parts = describeFilter(
      { category: "boxing", levelFrom: "pro", levelTo: "pro", goals: [] },
      i18n.t,
    );

    expect(parts).toEqual(["Boxen", "Profi"]);
  });

  it("lists only goals when no sport is chosen", () => {
    const parts = describeFilter(
      { category: null, levelFrom: null, levelTo: null, goals: ["mobility"] },
      i18n.t,
    );

    expect(parts).toEqual(["Beweglichkeit"]);
  });
});
