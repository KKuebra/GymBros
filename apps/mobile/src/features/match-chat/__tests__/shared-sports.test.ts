import type { LevelAssessment, SportId, SportLevel } from "@/shared/api";
import { sharedSports } from "../model/shared-sports";

const rating = (
  sportId: SportId,
  disciplineId: string | null = null,
  level: SportLevel["level"] = 2,
): SportLevel => ({ sportId, disciplineId, level });

const own = (
  sportId: SportId,
  disciplineId: string | null = null,
  level: LevelAssessment["level"] = 1,
): LevelAssessment => ({
  sportId,
  disciplineId,
  level,
  answers: [],
  followUp: null,
});

describe("sharedSports", () => {
  it("AC-7 is empty without a common sport", () => {
    expect(sharedSports([rating("hyrox")], [own("calisthenics")])).toEqual([]);
  });

  it("AC-7 is empty when the partner has no level answers", () => {
    expect(sharedSports([], [own("hyrox")])).toEqual([]);
  });

  it("AC-7 names one common sport in German", () => {
    const partner = [rating("hyrox"), rating("fitness")];

    expect(sharedSports(partner, [own("fitness")])).toEqual([
      "Allgemeines Fitnesstraining",
    ]);
  });

  it("AC-7 lists several common sports in the partner's order", () => {
    const partner = [rating("calisthenics"), rating("hyrox")];

    expect(
      sharedSports(partner, [own("hyrox"), own("calisthenics")]),
    ).toEqual(["Calisthenics", "HYROX"]);
  });

  it("AC-7 names a sport once, whatever the disciplines are", () => {
    const partner = [rating("martial", "boxing"), rating("martial", "judo")];

    expect(sharedSports(partner, [own("martial", "bjj")])).toEqual([
      "Kampfsport",
    ]);
  });

  it("AC-7 counts an open level as an answer", () => {
    const partner = [rating("hyrox", null, null)];

    expect(sharedSports(partner, [own("hyrox", null, null)])).toEqual([
      "HYROX",
    ]);
  });
});
