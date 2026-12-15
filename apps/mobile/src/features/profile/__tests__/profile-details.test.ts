import {
  describeFocus,
  draftFromProfile,
  EMPTY_DRAFT,
  hasDraftContent,
  patchFromDraft,
  toggleFocus,
} from "../model/profile-details";

describe("profile details draft", () => {
  it("starts empty without a profile", () => {
    expect(draftFromProfile(null)).toEqual(EMPTY_DRAFT);
    expect(hasDraftContent(EMPTY_DRAFT)).toBe(false);
  });

  it("restores the stored texts and focus", () => {
    const draft = draftFromProfile({
      strengthText: "Boxen",
      seekingText: null,
      seekingFocus: [{ sportId: "hyrox", disciplineId: null }],
    });

    expect(draft).toEqual({
      strengthText: "Boxen",
      seekingText: "",
      seekingFocus: [{ sportId: "hyrox", disciplineId: null }],
    });
  });

  it("trims the texts and turns blank ones into null so they get cleared", () => {
    const patch = patchFromDraft({
      strengthText: "  Boxen, Technik ",
      seekingText: "   ",
      seekingFocus: [],
    });

    expect(patch).toEqual({
      strengthText: "Boxen, Technik",
      seekingText: null,
      seekingFocus: [],
    });
  });

  it("counts a focus entry alone as content", () => {
    const draft = {
      ...EMPTY_DRAFT,
      seekingFocus: [{ sportId: "hyrox", disciplineId: null }],
    } as const;

    expect(hasDraftContent(draft)).toBe(true);
  });
});

describe("toggleFocus", () => {
  const ALL_MARTIAL = { sportId: "martial", disciplineId: null } as const;
  const BOXING = { sportId: "martial", disciplineId: "boxing" } as const;
  const BJJ = { sportId: "martial", disciplineId: "bjj" } as const;

  it("adds and removes an entry", () => {
    const added = toggleFocus([], BOXING);

    expect(added).toEqual([BOXING]);
    expect(toggleFocus(added, BOXING)).toEqual([]);
  });

  it("keeps several disciplines of one sport", () => {
    expect(toggleFocus([BOXING], BJJ)).toEqual([BOXING, BJJ]);
  });

  it("replaces single disciplines when all disciplines are chosen, and the other way round", () => {
    const all = toggleFocus([BOXING, BJJ], ALL_MARTIAL);

    expect(all).toEqual([ALL_MARTIAL]);
    expect(toggleFocus(all, BOXING)).toEqual([BOXING]);
  });

  it("leaves other sports alone", () => {
    const hyrox = { sportId: "hyrox", disciplineId: null } as const;

    expect(toggleFocus([hyrox], ALL_MARTIAL)).toEqual([hyrox, ALL_MARTIAL]);
  });
});

describe("describeFocus", () => {
  it("names sport and discipline", () => {
    const text = describeFocus([
      { sportId: "martial", disciplineId: "boxing" },
      { sportId: "hyrox", disciplineId: null },
    ]);

    expect(text).toBe("Kampfsport · Boxen, HYROX");
  });
});
