import { levelKey, sportDisplay } from "../model/sport-display";

describe("sportDisplay", () => {
  it("shows a sport with its emoji, short name and full name", () => {
    expect(sportDisplay("powerlifting", null)).toEqual({
      emoji: "🏋️",
      shortName: "Powerlifting",
      fullName: "Powerlifting / Maximalkraft",
      category: "kraft",
    });
  });

  it("shows a discipline by its own name and emoji, the parent in the full name", () => {
    expect(sportDisplay("martial", "bjj")).toEqual({
      emoji: "🥋",
      shortName: "BJJ / Grappling",
      fullName: "Kampfsport · BJJ / Grappling",
      category: "kampf",
    });
  });

  it("keeps the sport emoji for a discipline without its own", () => {
    expect(sportDisplay("endurance", "running").emoji).toBe("🏃");
  });

  it("falls back to the sport for an unknown discipline", () => {
    expect(sportDisplay("hyrox", "unknown").shortName).toBe("HYROX");
  });
});

describe("levelKey", () => {
  it("uses short level words on cards and full ones in the profile", () => {
    expect(levelKey(2, "short")).toBe("levels.short.2");
    expect(levelKey(2, "full")).toBe("levels.level.2");
  });

  it("maps an open level to the open key", () => {
    expect(levelKey(null, "short")).toBe("levels.short.open");
  });
});
