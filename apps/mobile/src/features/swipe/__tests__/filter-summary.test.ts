import { i18n } from "@/shared/i18n";
import { describeFilter } from "../model/filter-summary";

describe("describeFilter", () => {
  it("names sport, level range and goals in German", () => {
    const parts = describeFilter(
      {
        sportId: "bodybuilding",
        levelFrom: 2,
        levelTo: 3,
        goals: ["muscle_gain", "strength"],
      },
      i18n.t,
    );

    expect(parts).toEqual([
      "Bodybuilding / Muskelaufbau",
      "Mit Trainingserfahrung bis Fortgeschritten",
      "Muskelaufbau",
      "Kraft",
    ]);
  });

  it("names a one-level range once", () => {
    const parts = describeFilter(
      { sportId: "martial", levelFrom: 3, levelTo: 3, goals: [] },
      i18n.t,
    );

    expect(parts).toEqual(["Kampfsport", "Fortgeschritten"]);
  });

  it("names only the sport when every level is fine", () => {
    const parts = describeFilter(
      { sportId: "hyrox", levelFrom: null, levelTo: null, goals: [] },
      i18n.t,
    );

    expect(parts).toEqual(["HYROX"]);
  });

  it("lists only goals when no sport is chosen", () => {
    const parts = describeFilter(
      { sportId: null, levelFrom: null, levelTo: null, goals: ["mobility"] },
      i18n.t,
    );

    expect(parts).toEqual(["Beweglichkeit"]);
  });
});
